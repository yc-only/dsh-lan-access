/**
 * A private-LAN reverse gateway for the local DSH Web server.
 *
 * The gateway owns its own short-lived QR invitations and browser sessions. Requests
 * that present a valid LAN session receive an internal grant header; the matching
 * Cordis Connection authentication provider turns that grant into an owner Peer.
 * Built-in DSH authentication, APIs, workspace state and live WebSockets remain in
 * the same Host process, which is what keeps both screens on one session.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { createServer, request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'
import { isIP } from 'node:net'
import { networkInterfaces } from 'node:os'
import { qrMatrix } from './qr.js'
import {
  LOGIN_EXCHANGE_PATH,
  LOGIN_PATH,
  loginPageHeaders,
  pickLanguage,
  renderAccessPage,
  renderLoginPage,
} from './pages.js'

/** Header read only by the Host-side authentication provider, never accepted from a LAN client. */
export const GRANT_HEADER = 'x-dsh-lan-grant'

const STATUS_TEXT = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  413: 'Payload Too Large',
  415: 'Unsupported Media Type',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
}

const VIRTUAL_INTERFACE = /(^|[^a-z])(tun|tap|singbox|sing-box|tailscale|zerotier|docker|wsl|vethernet|hyper-v|hyperv|vmware|vmnet|vbox|virtualbox|wireguard|clash|mihomo|utun|nebula|hamachi|radmin|loopback|isatap|teredo|bluetooth)([^a-z]|$)/i
const ZERO_MAC = /^0{2}(:0{2}){5}$/
const MAX_LOGIN_BODY = 4096
const MAX_SESSIONS = 16

/** An expected gateway failure with a stable code that the RPC layer can return. */
export class GatewayError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'GatewayError'
    this.code = code
  }
}

/** Read a header from either a Fetch Headers instance or a Node header bag. */
export function readHeader(headers, name) {
  if (headers === undefined || headers === null) return undefined
  if (typeof headers.get === 'function') {
    const value = headers.get(name)
    return value === null ? undefined : value
  }
  const wanted = name.toLowerCase()
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() !== wanted) continue
    const value = headers[key]
    if (Array.isArray(value)) return value.length > 0 ? String(value[0]) : undefined
    return value === undefined || value === null ? undefined : String(value)
  }
  return undefined
}

function parseIPv4(address) {
  const parts = String(address).split('.')
  if (parts.length !== 4) return null
  const octets = parts.map(part => (/^\d{1,3}$/.test(part) ? Number(part) : NaN))
  if (octets.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return null
  return octets
}

/** RFC1918 private IPv4. */
export function isRfc1918(address) {
  const octets = parseIPv4(address)
  if (octets === null) return false
  return octets[0] === 10
    || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
    || (octets[0] === 192 && octets[1] === 168)
}

/** Addresses accepted as a LAN client or an explicit bind target. */
export function isPrivateAddress(address) {
  const raw = String(address ?? '').split('%')[0]
  let ip = raw
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice(7)
    if (isIP(mapped) === 4) ip = mapped
  }
  const family = isIP(ip)
  if (family === 4) {
    const octets = parseIPv4(ip)
    if (octets === null) return false
    return octets[0] === 10
      || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
      || (octets[0] === 192 && octets[1] === 168)
      || (octets[0] === 169 && octets[1] === 254)
      || (octets[0] === 100 && octets[1] >= 64 && octets[1] <= 127)
      || octets[0] === 127
  }
  if (family === 6) {
    const lower = ip.toLowerCase()
    if (lower === '::1' || lower === '::') return true
    const firstText = lower.split(':')[0]
    const first = firstText === '' ? 0 : Number.parseInt(firstText, 16)
    if (Number.isNaN(first)) return false
    if ((first & 0xfe00) === 0xfc00) return true // unique local fc00::/7
    if ((first & 0xffc0) === 0xfe80) return true // link local fe80::/10
  }
  return false
}

/** IPv4 literal suitable for a URL authority; IPv6 gets brackets. */
export function formatAuthorityHost(host) {
  return String(host).includes(':') ? `[${String(host)}]` : String(host)
}

/** Choose the best physical private IPv4 address available on this machine. */
export function detectLanAddresses(interfaces = networkInterfaces()) {
  const candidates = []
  for (const [name, entries] of Object.entries(interfaces ?? {})) {
    for (const entry of entries ?? []) {
      const family = entry.family
      if (family !== 'IPv4' && family !== 4) continue
      if (entry.internal === true) continue
      const address = String(entry.address ?? '')
      if (isIP(address) !== 4 || !isRfc1918(address)) continue
      const virtual = VIRTUAL_INTERFACE.test(name)
      const virtualMac = !entry.mac || ZERO_MAC.test(String(entry.mac).toLowerCase())
      let score = 100
      if (virtual) score -= 1000
      if (virtualMac) score -= 200
      if (/wi-?fi|wlan|wireless|ethernet|以太网|无线/i.test(name)) score += 20
      if (address.startsWith('192.168.')) score += 5
      candidates.push({ address, interface: name, score, virtual })
    }
  }
  candidates.sort((a, b) => b.score - a.score || a.address.localeCompare(b.address))
  // Do not suggest a VPN/virtual adapter as an alternative LAN address when a
  // physical private address exists. If only virtual adapters are present they
  // remain a last-resort choice rather than making the gateway disappear.
  const physical = candidates.filter(candidate => !candidate.virtual)
  const offered = physical.length > 0 ? physical : candidates
  return {
    host: offered.length > 0 ? offered[0].address : null,
    candidates: offered.map(({ address, interface: name }) => ({ address, interface: name })),
  }
}

/**
 * Interpret the plugin's `lanHost` setting. `auto` picks a private address from a
 * physical interface and rejects everything that could widen exposure to the internet.
 */
export function resolveLanHostChoice(configured, interfaces = networkInterfaces()) {
  const value = configured === undefined || configured === null ? 'auto' : String(configured).trim()
  if (value === '' || value.toLowerCase() === 'auto') {
    const detected = detectLanAddresses(interfaces)
    if (detected.host === null) {
      return {
        host: null,
        automatic: true,
        candidates: [],
        error: '未找到可用的局域网 IPv4 地址。请先连接 Wi‑Fi 或以太网，或在插件配置中把 lanHost 设为这台电脑的私有 IPv4 地址。',
      }
    }
    return { host: detected.host, automatic: true, candidates: detected.candidates, error: null }
  }
  if (isIP(value) !== 4) {
    throw new GatewayError('lan-access/invalid-host', 'lanHost 必须是具体的 IPv4 地址（例如 192.168.1.20），不能是域名、通配地址或 IPv6。')
  }
  if (!isPrivateAddress(value)) {
    throw new GatewayError('lan-access/invalid-host', 'lanHost 必须是私有局域网地址（192.168.x.x、10.x.x.x 或 172.16–31.x.x）。')
  }
  return { host: value, automatic: false, candidates: [{ address: value, interface: 'manual' }], error: null }
}

function parseCookieHeader(header) {
  const result = new Map()
  if (typeof header !== 'string') return result
  for (const segment of header.split(';')) {
    const index = segment.indexOf('=')
    if (index === -1) continue
    const name = segment.slice(0, index).trim()
    const value = segment.slice(index + 1).trim()
    if (name && !result.has(name)) result.set(name, value)
  }
  return result
}

function secretsMatch(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string') return false
  const a = Buffer.from(actual, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  return a.length === b.length && timingSafeEqual(a, b)
}

function errorMessage(error) {
  if (error instanceof Error) {
    const code = typeof error.code === 'string' ? error.code : ''
    return code ? `${code}: ${error.message}` : error.message
  }
  return String(error)
}

function isThenable(value) {
  return value !== null && typeof value === 'object' && typeof value.then === 'function'
}

/** Gateway that listens on a private LAN address and proxies to the loopback DSH listener. */
export class LanGateway {
  /**
   * @param {object} options
   * @param {string} options.upstreamOrigin loopback origin of the running DSH Web server.
   * @param {string|null} options.host private IPv4 address selected for the listener.
   * @param {number} options.port fixed port; zero asks the OS for a free port.
   * @param {number} options.inviteLifetimeMs
   * @param {number} options.sessionTtlMs
   * @param {() => object} options.createPeer creates an owner PeerScope owned by the plugin context.
   * @param {{ warn?: Function, info?: Function }} [options.logger]
   * @param {Array<{address:string,interface:string}>} [options.candidates]
   * @param {boolean} [options.automatic]
   * @param {string|null} [options.initialError]
   */
  constructor(options) {
    const upstream = new URL(options.upstreamOrigin)
    if ((upstream.protocol !== 'http:' && upstream.protocol !== 'https:') || upstream.pathname !== '/') {
      throw new GatewayError('lan-access/invalid-upstream', 'upstreamOrigin must be an http(s) origin')
    }
    this.upstream = upstream
    this.upstreamHostname = upstream.hostname.replace(/^\[|\]$/gu, '')
    this.upstreamPort = upstream.port !== '' ? Number(upstream.port) : (upstream.protocol === 'https:' ? 443 : 80)
    this.host = options.host ?? null
    this.configPort = options.port
    this.candidates = options.candidates ?? []
    this.automatic = options.automatic === true
    this.createPeer = options.createPeer
    this.logger = options.logger ?? {}
    this.inviteLifetimeMs = options.inviteLifetimeMs
    this.sessionTtlMs = options.sessionTtlMs
    this.maxSessions = options.maxSessions ?? MAX_SESSIONS
    this.state = options.initialError ? 'error' : 'idle'
    this.error = options.initialError ?? null
    this.boundPort = null
    this.origin = null
    this.authority = null
    this.cookieName = 'dsh_lan_session'
    this.server = null
    this.allSockets = new Set()
    this.upgradedSockets = new Set()
    this.socketSessions = new Map()
    this.outgoing = new Set()
    this.sessions = new Map()
    this.grants = new Map()
    this.currentInvite = null
    this.inviteState = 'none'
    this.cleanupTimer = null
    this.pendingDisposals = new Set()
    this.stopPromise = null
  }

  /** Start listening. A bind failure becomes reported state rather than a thrown error. */
  async start() {
    if (this.state === 'listening') return true
    if (this.host === null) return false
    this.state = 'starting'
    const server = createServer((req, res) => {
      void this.handleRequest(req, res).catch((error) => {
        this.logger.warn?.(`lan-access: request failed: ${errorMessage(error)}`)
        if (!res.headersSent) this.respondText(res, 500, 'Internal Server Error\n')
        else res.destroy()
      })
    })
    this.server = server
    server.on('connection', (socket) => {
      this.allSockets.add(socket)
      socket.once('close', () => { this.allSockets.delete(socket) })
    })
    server.on('upgrade', (req, socket, head) => {
      this.handleUpgrade(req, socket, head)
    })
    server.on('clientError', (_error, socket) => {
      if (!socket.destroyed) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n')
    })
    try {
      await new Promise((resolve, reject) => {
        const cleanup = () => {
          server.off('listening', onListening)
          server.off('error', onError)
        }
        const onListening = () => { cleanup(); resolve() }
        const onError = (error) => { cleanup(); reject(error) }
        server.once('listening', onListening)
        server.once('error', onError)
        server.listen({ host: this.host, port: this.configPort, exclusive: true })
      })
      const address = server.address()
      if (address === null || typeof address === 'string') throw new Error('listener reported no TCP address')
      this.boundPort = address.port
      this.authority = `${formatAuthorityHost(this.host)}:${this.boundPort}`
      this.origin = `http://${this.authority}`
      this.cookieName = `dsh_lan_${createHash('sha256').update(this.origin).digest('hex').slice(0, 12)}`
      this.state = 'listening'
      this.error = null
      this.cleanupTimer = setInterval(() => { this.expire() }, 60_000)
      this.cleanupTimer.unref?.()
      return true
    } catch (error) {
      this.state = 'error'
      this.error = errorMessage(error)
      for (const socket of this.allSockets) socket.destroy()
      this.allSockets.clear()
      this.server = null
      try { server.close() } catch { /* not listening */ }
      return false
    }
  }

  /** Stop accepting requests, close upgraded sockets, clear sessions, and dispose their peers. */
  async stop() {
    if (this.stopPromise !== null) return this.stopPromise
    this.stopPromise = (async () => {
      if (this.cleanupTimer !== null) {
        clearInterval(this.cleanupTimer)
        this.cleanupTimer = null
      }
      this.state = 'stopping'
      this.currentInvite = null
      this.inviteState = 'none'
      const records = [...this.sessions.values()]
      this.sessions.clear()
      this.grants.clear()
      for (const request of [...this.outgoing]) {
        try { request.destroy() } catch { /* already closed */ }
      }
      this.outgoing.clear()
      for (const socket of [...this.allSockets]) {
        try { socket.destroy() } catch { /* already closed */ }
      }
      this.allSockets.clear()
      this.upgradedSockets.clear()
      this.socketSessions.clear()
      const server = this.server
      this.server = null
      if (server !== null && server.listening) {
        await new Promise((resolve) => {
          let settled = false
          let timer = null
          const finish = () => {
            if (settled) return
            settled = true
            if (timer !== null) clearTimeout(timer)
            resolve()
          }
          server.close(finish)
          server.closeAllConnections?.()
          timer = setTimeout(finish, 2000)
          timer.unref?.()
        })
      }
      await Promise.allSettled(records.map(record => this.disposePeer(record.peer)))
      await Promise.allSettled([...this.pendingDisposals])
      this.state = 'stopped'
    })()
    return this.stopPromise
  }

  /** Cancel the current invitation and return the cleared session count. */
  async revokeAllSessions() {
    const records = [...this.sessions.values()]
    for (const socket of [...this.upgradedSockets]) {
      try { socket.destroy() } catch { /* already closed */ }
    }
    this.sessions.clear()
    this.grants.clear()
    await Promise.allSettled(records.map(record => this.disposePeer(record.peer)))
    return records.length
  }

  /** Expire invitations and sessions whose absolute deadline has passed. */
  expire(now = Date.now()) {
    if (this.currentInvite !== null && this.currentInvite.expiresAt <= now) {
      this.currentInvite = null
      this.inviteState = 'expired'
    }
    for (const record of [...this.sessions.values()]) {
      if (record.expiresAt <= now) this.removeSession(record)
    }
  }

  /** Public, token-free status for the Settings page. */
  status() {
    this.expire()
    const invite = this.currentInvite !== null && this.currentInvite.expiresAt > Date.now()
      ? this.inviteView(this.currentInvite)
      : null
    if (invite === null && this.inviteState === 'pending') this.inviteState = 'expired'
    return {
      state: this.state,
      error: this.error,
      host: this.host,
      port: this.boundPort ?? this.configPort,
      address: this.origin === null ? null : `${this.origin}/`,
      invite,
      inviteState: this.inviteState,
      sessions: this.sessions.size,
      automatic: this.automatic,
      candidates: this.candidates,
      loopbackOnly: this.host === '127.0.0.1' || this.host === '::1',
    }
  }

  inviteView(record) {
    return {
      id: record.id,
      url: record.url,
      expiresAt: record.expiresAt,
      lifetimeMs: this.inviteLifetimeMs,
      state: 'pending',
      qr: record.qr,
    }
  }

  /** Mint a fresh single-use QR invitation, invalidating any previous unused one. */
  createInvite() {
    if (this.state !== 'listening' || this.origin === null) {
      throw new GatewayError('lan-access/unavailable', '局域网网关当前没有在监听，请先处理启动错误。')
    }
    const secret = randomBytes(24).toString('base64url')
    const id = randomBytes(9).toString('base64url')
    const expiresAt = Date.now() + this.inviteLifetimeMs
    const url = `${this.origin}${LOGIN_PATH}#ticket=${secret}`
    const qr = qrMatrix(url, 'M')
    this.currentInvite = { id, secret, url, expiresAt, qr }
    this.inviteState = 'pending'
    return this.inviteView(this.currentInvite)
  }

  /** Authenticate the internal gateway grant consumed by the Host Connection provider. */
  authenticate(headers) {
    const grant = readHeader(headers, GRANT_HEADER)
    if (grant === undefined) return undefined
    const record = this.grants.get(grant)
    if (record === undefined) return undefined
    if (record.expiresAt <= Date.now() || record.peer?.signal?.aborted === true) {
      this.removeSession(record)
      return undefined
    }
    return record.peer
  }

  removeSession(record) {
    if (this.sessions.get(record.token) !== record) return
    this.sessions.delete(record.token)
    this.grants.delete(record.grant)
    for (const [socket, owner] of this.socketSessions) {
      if (owner === record) {
        this.socketSessions.delete(socket)
        try { socket.destroy() } catch { /* already closed */ }
      }
    }
    void this.disposePeer(record.peer)
  }

  disposePeer(peer) {
    let result
    try {
      result = peer?.dispose?.()
    } catch (error) {
      this.logger.warn?.(`lan-access: peer disposal failed: ${errorMessage(error)}`)
      return Promise.resolve()
    }
    if (!isThenable(result)) return Promise.resolve()
    const tracked = Promise.resolve(result)
      .catch((error) => { this.logger.warn?.(`lan-access: peer disposal failed: ${errorMessage(error)}`) })
      .finally(() => { this.pendingDisposals.delete(tracked) })
    this.pendingDisposals.add(tracked)
    return tracked
  }

  createSession() {
    this.expire()
    while (this.sessions.size >= this.maxSessions) {
      const oldest = [...this.sessions.values()].sort((a, b) => a.createdAt - b.createdAt)[0]
      if (oldest === undefined) break
      this.removeSession(oldest)
    }
    let peer
    try {
      peer = this.createPeer()
    } catch (error) {
      throw new GatewayError('lan-access/session-failed', `无法创建局域网登录会话：${errorMessage(error)}`)
    }
    if (peer === undefined || peer === null) {
      throw new GatewayError('lan-access/session-failed', '无法创建局域网登录会话。')
    }
    const now = Date.now()
    const token = randomBytes(32).toString('base64url')
    const grant = randomBytes(32).toString('base64url')
    const record = { token, grant, peer, createdAt: now, expiresAt: now + this.sessionTtlMs }
    this.sessions.set(token, record)
    this.grants.set(grant, record)
    return record
  }

  cookieHeader(token) {
    const seconds = Math.max(1, Math.floor(this.sessionTtlMs / 1000))
    const expires = new Date(Date.now() + this.sessionTtlMs).toUTCString()
    return `${this.cookieName}=${token}; Max-Age=${seconds}; Expires=${expires}; Path=/; HttpOnly; SameSite=Lax`
  }

  sessionFromRequest(req) {
    const cookies = parseCookieHeader(readHeader(req.headers, 'cookie'))
    const token = cookies.get(this.cookieName)
    if (token === undefined) return undefined
    const record = this.sessions.get(token)
    if (record === undefined) return undefined
    if (record.expiresAt <= Date.now() || record.peer?.signal?.aborted === true) {
      this.removeSession(record)
      return undefined
    }
    return record
  }

  validateRequest(req) {
    if (!isPrivateAddress(req.socket?.remoteAddress)) {
      return { status: 403, message: 'Forbidden\n' }
    }
    const host = readHeader(req.headers, 'host')
    if (host === undefined) return { status: 403, message: 'Forbidden\n' }
    const normalizedHost = host.toLowerCase()
    const portSuffix = this.boundPort === 80 ? '' : `:${String(this.boundPort)}`
    const withoutPort = normalizedHost.endsWith(portSuffix) && portSuffix !== ''
      ? normalizedHost.slice(0, -portSuffix.length)
      : normalizedHost
    if (normalizedHost !== this.authority.toLowerCase()
      && !(this.boundPort === 80 && withoutPort === formatAuthorityHost(this.host).toLowerCase())) {
      return { status: 403, message: 'Forbidden\n' }
    }
    const origin = readHeader(req.headers, 'origin')
    if (origin !== undefined && origin !== this.origin) {
      return { status: 403, message: 'Forbidden\n' }
    }
    if (readHeader(req.headers, 'sec-fetch-site') === 'cross-site') {
      return { status: 403, message: 'Forbidden\n' }
    }
    const referer = readHeader(req.headers, 'referer')
    if (referer !== undefined) {
      try {
        if (new URL(referer).origin !== this.origin) return { status: 403, message: 'Forbidden\n' }
      } catch {
        return { status: 403, message: 'Forbidden\n' }
      }
    }
    if (typeof req.url !== 'string' || !req.url.startsWith('/') || req.url.startsWith('//')) {
      return { status: 400, message: 'Bad Request\n' }
    }
    return null
  }

  upstreamHeaders(req, session, upgrade) {
    const headers = {}
    for (const [key, value] of Object.entries(req.headers)) {
      if (value === undefined) continue
      const lower = key.toLowerCase()
      if (lower === 'cookie' || lower === 'host' || lower === 'origin' || lower === 'referer'
        || lower === GRANT_HEADER || lower === 'forwarded' || lower.startsWith('x-forwarded-')
        || lower === 'cf-connecting-ip' || lower === 'proxy-authorization'
        || lower === 'proxy-connection' || lower === 'cdn-loop') continue
      headers[lower] = value
    }
    headers.host = this.upstream.host
    if (readHeader(req.headers, 'origin') !== undefined) headers.origin = this.upstream.origin
    // Fetch Metadata headers are not present on every fetch (and some browser
    // modes omit them). This gateway has already validated the real source and
    // session, so give local-only third-party route fences their same-origin
    // marker instead of letting them reject an authenticated LAN request.
    if (headers['sec-fetch-site'] === undefined) headers['sec-fetch-site'] = 'same-origin'
    if (upgrade) {
      // Preserve the connection/upgrade pair needed for a WebSocket handshake.
    } else {
      headers.connection = 'close'
      delete headers.upgrade
    }
    headers[GRANT_HEADER] = session.grant
    return headers
  }

  rewriteLocation(value) {
    if (typeof value !== 'string') return value
    try {
      const resolved = new URL(value, `${this.upstream.origin}/`)
      if (resolved.origin !== this.upstream.origin) return value
      return new URL(`${resolved.pathname}${resolved.search}${resolved.hash}`, this.origin).href
    } catch {
      return value
    }
  }

  responseHeaders(proxyRes) {
    const headers = { ...proxyRes.headers }
    // LAN browser authentication is owned by this gateway; do not let upstream token
    // Cookies created for the loopback authority accumulate in the LAN browser.
    delete headers['set-cookie']
    if (headers.location !== undefined) headers.location = this.rewriteLocation(headers.location)
    if (headers['access-control-allow-origin'] === this.upstream.origin) {
      headers['access-control-allow-origin'] = this.origin
    }
    return headers
  }

  async handleRequest(req, res) {
    const rejection = this.validateRequest(req)
    if (rejection !== null) {
      this.respondText(res, rejection.status, rejection.message)
      return
    }
    let pathname
    try {
      pathname = new URL(req.url, 'http://lan.invalid').pathname
    } catch {
      this.respondText(res, 400, 'Bad Request\n')
      return
    }
    if (pathname === LOGIN_PATH) {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        this.respondText(res, 405, 'Method Not Allowed\n', { allow: 'GET, HEAD' })
        return
      }
      const language = pickLanguage(readHeader(req.headers, 'accept-language'))
      this.respondHtml(req, res, 200, renderLoginPage(language))
      return
    }
    if (pathname === LOGIN_EXCHANGE_PATH) {
      if (req.method !== 'POST') {
        this.respondText(res, 405, 'Method Not Allowed\n', { allow: 'POST' })
        return
      }
      await this.handleExchange(req, res)
      return
    }
    const session = this.sessionFromRequest(req)
    if (session === undefined) {
      if (pathname === '/' || pathname === '/index.html') {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          this.respondText(res, 405, 'Method Not Allowed\n', { allow: 'GET, HEAD' })
          return
        }
        const language = pickLanguage(readHeader(req.headers, 'accept-language'))
        this.respondHtml(req, res, 200, renderAccessPage(language))
        return
      }
      if (pathname === '/favicon.ico') {
        res.writeHead(204, { 'cache-control': 'no-store' })
        res.end()
        return
      }
      const message = req.headers.accept?.includes('application/json')
        ? JSON.stringify({ error: 'Authentication required' })
        : 'Authentication required\n'
      this.respondText(res, 401, message, req.headers.accept?.includes('application/json') ? { 'content-type': 'application/json; charset=utf-8' } : undefined)
      return
    }
    this.forwardHttp(req, res, session)
  }

  async handleExchange(req, res) {
    const contentType = readHeader(req.headers, 'content-type') ?? ''
    if (!contentType.toLowerCase().startsWith('application/json')) {
      this.respondJson(res, 415, { ok: false, error: 'unsupported-media-type' })
      return
    }
    let data
    try {
      const raw = await this.readBody(req, MAX_LOGIN_BODY)
      data = JSON.parse(raw.toString('utf8'))
    } catch (error) {
      const status = error instanceof GatewayError && error.code === 'lan-access/body-too-large' ? 413 : 400
      this.respondJson(res, status, { ok: false, error: 'bad-request' })
      return
    }
    const ticket = data !== null && typeof data === 'object' && typeof data.ticket === 'string'
      ? data.ticket
      : ''
    const now = Date.now()
    const current = this.currentInvite
    const valid = current !== null && current.expiresAt > now && secretsMatch(ticket, current.secret)
    if (!valid) {
      if (current !== null && current.expiresAt <= now) this.expire(now)
      this.respondJson(res, 401, { ok: false, error: 'invalid-ticket' })
      return
    }
    let session
    try {
      session = this.createSession()
    } catch (error) {
      this.logger.warn?.(`lan-access: ${errorMessage(error)}`)
      // A failed session must not consume the invitation or show a success
      // state on the desktop. The same still-unexpired code may be retried.
      this.respondJson(res, 503, { ok: false, error: 'session-unavailable' })
      return
    }
    this.currentInvite = null
    this.inviteState = 'used'
    const body = JSON.stringify({ ok: true })
    res.writeHead(200, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': Buffer.byteLength(body),
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
      'set-cookie': this.cookieHeader(session.token),
    })
    res.end(body)
  }

  readBody(req, limit) {
    return new Promise((resolve, reject) => {
      const chunks = []
      let size = 0
      let settled = false
      const fail = (error) => {
        if (settled) return
        settled = true
        reject(error)
      }
      req.on('data', (chunk) => {
        if (settled) return
        size += chunk.length
        if (size > limit) {
          fail(new GatewayError('lan-access/body-too-large', 'request body is too large'))
          req.resume()
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => {
        if (settled) return
        settled = true
        resolve(Buffer.concat(chunks))
      })
      req.on('error', fail)
      req.on('aborted', () => fail(new Error('request aborted')))
    })
  }

  forwardHttp(req, res, session) {
    const headers = this.upstreamHeaders(req, session, false)
    const requestFn = this.upstream.protocol === 'https:' ? httpsRequest : httpRequest
    let proxyReq
    try {
      proxyReq = requestFn({
        protocol: this.upstream.protocol,
        hostname: this.upstreamHostname,
        port: this.upstreamPort,
        method: req.method,
        path: req.url,
        headers,
        agent: false,
        rejectUnauthorized: this.upstream.protocol !== 'https:',
      }, (proxyRes) => {
        if (res.destroyed) {
          proxyRes.destroy()
          return
        }
        const responseHeaders = this.responseHeaders(proxyRes)
        try {
          const status = proxyRes.statusCode ?? 502
          if (typeof proxyRes.statusMessage === 'string' && proxyRes.statusMessage !== '') {
            res.writeHead(status, proxyRes.statusMessage, responseHeaders)
          } else {
            res.writeHead(status, responseHeaders)
          }
        } catch {
          res.destroy()
          proxyRes.destroy()
          return
        }
        proxyRes.on('error', () => { res.destroy() })
        res.once('close', () => { proxyRes.destroy() })
        proxyRes.pipe(res)
      })
    } catch (error) {
      this.logger.warn?.(`lan-access: could not open upstream request: ${errorMessage(error)}`)
      if (!res.headersSent) this.respondText(res, 502, 'Bad Gateway\n')
      return
    }
    this.outgoing.add(proxyReq)
    proxyReq.once('close', () => { this.outgoing.delete(proxyReq) })
    proxyReq.on('error', (error) => {
      this.logger.warn?.(`lan-access: upstream request failed: ${errorMessage(error)}`)
      if (res.headersSent) res.destroy()
      else this.respondText(res, 502, 'Bad Gateway\n')
    })
    req.once('aborted', () => { proxyReq.destroy() })
    req.once('error', () => { proxyReq.destroy() })
    res.once('close', () => { if (!res.writableEnded) proxyReq.destroy() })
    req.pipe(proxyReq)
  }

  handleUpgrade(req, socket, head) {
    socket.on('error', () => { /* sockets are torn down below */ })
    const rejection = this.validateRequest(req)
    if (rejection !== null) {
      this.rejectUpgrade(socket, rejection.status, rejection.message)
      return
    }
    const session = this.sessionFromRequest(req)
    if (session === undefined) {
      this.rejectUpgrade(socket, 401, 'Authentication required\n')
      return
    }
    this.upgradedSockets.add(socket)
    this.socketSessions.set(socket, session)
    socket.once('close', () => {
      this.upgradedSockets.delete(socket)
      this.socketSessions.delete(socket)
    })
    const headers = this.upstreamHeaders(req, session, true)
    const requestFn = this.upstream.protocol === 'https:' ? httpsRequest : httpRequest
    let upstreamReq
    let upgraded = false
    try {
      upstreamReq = requestFn({
        protocol: this.upstream.protocol,
        hostname: this.upstreamHostname,
        port: this.upstreamPort,
        method: req.method,
        path: req.url,
        headers,
        agent: false,
        rejectUnauthorized: this.upstream.protocol !== 'https:',
      })
    } catch (error) {
      this.logger.warn?.(`lan-access: could not open upstream upgrade: ${errorMessage(error)}`)
      this.rejectUpgrade(socket, 502, 'Bad Gateway\n')
      return
    }
    this.outgoing.add(upstreamReq)
    upstreamReq.once('close', () => { this.outgoing.delete(upstreamReq) })
    socket.once('close', () => { upstreamReq.destroy() })
    const destroyBoth = () => {
      upstreamReq.destroy()
      socket.destroy()
    }
    upstreamReq.on('upgrade', (upRes, upstreamSocket, upstreamHead) => {
      upgraded = true
      if (socket.destroyed) {
        upstreamSocket.destroy()
        return
      }
      upstreamSocket.on('error', destroyBoth)
      socket.on('error', destroyBoth)
      upstreamSocket.once('close', () => { socket.destroy() })
      socket.once('close', () => { upstreamSocket.destroy() })
      let raw = `HTTP/1.1 ${upRes.statusCode ?? 101} ${upRes.statusMessage ?? 'Switching Protocols'}\r\n`
      for (let i = 0; i < upRes.rawHeaders.length; i += 2) {
        raw += `${upRes.rawHeaders[i]}: ${upRes.rawHeaders[i + 1]}\r\n`
      }
      raw += '\r\n'
      socket.write(raw)
      if (upstreamHead.length > 0) upstreamSocket.unshift(upstreamHead)
      if (head.length > 0) upstreamSocket.write(head)
      upstreamSocket.pipe(socket)
      socket.pipe(upstreamSocket)
    })
    upstreamReq.on('response', (upRes) => {
      upgraded = true
      if (socket.destroyed) return
      let raw = `HTTP/1.1 ${upRes.statusCode ?? 502} ${upRes.statusMessage ?? ''}\r\n`
      for (let i = 0; i < upRes.rawHeaders.length; i += 2) {
        raw += `${upRes.rawHeaders[i]}: ${upRes.rawHeaders[i + 1]}\r\n`
      }
      raw += '\r\n'
      socket.write(raw)
      upRes.on('error', () => { socket.destroy() })
      upRes.pipe(socket)
      upRes.once('end', () => { socket.end() })
    })
    upstreamReq.on('error', (error) => {
      this.logger.warn?.(`lan-access: upstream upgrade failed: ${errorMessage(error)}`)
      if (!upgraded && !socket.destroyed) this.rejectUpgrade(socket, 502, 'Bad Gateway\n')
      else socket.destroy()
    })
    upstreamReq.end()
  }

  rejectUpgrade(socket, status, message) {
    if (socket.destroyed) return
    const reason = STATUS_TEXT[status] ?? 'Error'
    const body = message.endsWith('\n') ? message : `${message}\n`
    socket.end(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\nCache-Control: no-store\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`)
  }

  respondText(res, status, message, extra) {
    if (res.destroyed) return
    const body = Buffer.from(message)
    const headers = {
      'content-type': 'text/plain; charset=utf-8',
      'content-length': body.length,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...extra,
    }
    res.writeHead(status, headers)
    if (res.req?.method === 'HEAD') res.end()
    else res.end(body)
  }

  respondHtml(req, res, status, html) {
    const body = Buffer.from(html)
    const headers = loginPageHeaders()
    headers['content-length'] = body.length
    res.writeHead(status, headers)
    if (req.method === 'HEAD') res.end()
    else res.end(body)
  }

  respondJson(res, status, value) {
    if (res.destroyed) return
    const body = Buffer.from(JSON.stringify(value))
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': body.length,
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    })
    res.end(body)
  }
}
