/** Host half of LAN access: gateway lifecycle, owner authentication grant, and Settings RPC. */
import { GatewayError, LanGateway, resolveLanHostChoice } from './gateway.js'

export const name = 'lan-access'
export const inject = ['webServer', 'connection', 'connection.authentication']

const RPC_CHANNEL = '/lan-access'
const DEFAULTS = Object.freeze({
  lanHost: 'auto',
  port: 3280,
  inviteLifetimeMs: 120_000,
  sessionMaxAgeDays: 30,
})

function readInteger(value, fallback, minimum, maximum, field) {
  if (value === undefined || value === null) return fallback
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new GatewayError('lan-access/invalid-config', `${field} 必须是 ${minimum} 到 ${maximum} 之间的整数。`)
  }
  return value
}

function resolveSettings(config) {
  const input = config !== null && typeof config === 'object' ? config : {}
  const lanHost = input.lanHost === undefined || input.lanHost === null ? 'auto' : input.lanHost
  if (typeof lanHost !== 'string') {
    throw new GatewayError('lan-access/invalid-config', 'lanHost 必须是 "auto" 或具体的私有 IPv4 地址。')
  }
  return {
    lanHost,
    port: readInteger(input.port, DEFAULTS.port, 0, 65_535, 'port'),
    inviteLifetimeMs: readInteger(input.inviteLifetimeMs, DEFAULTS.inviteLifetimeMs, 10_000, 3_600_000, 'inviteLifetimeMs'),
    sessionMaxAgeDays: readInteger(input.sessionMaxAgeDays, DEFAULTS.sessionMaxAgeDays, 1, 365, 'sessionMaxAgeDays'),
  }
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

function rpcFailure(code, message) {
  return { ok: false, error: { code, message, details: {} } }
}

/**
 * Resolve the private listener before activating anything. An invalid configuration
 * or unavailable LAN address stays inspectable through the Settings RPC instead of
 * disappearing as a failed plugin activation.
 */
function createGateway(ctx, rawConfig) {
  let settings = { ...DEFAULTS }
  let configError = null
  try {
    settings = resolveSettings(rawConfig)
  } catch (error) {
    configError = errorMessage(error)
  }
  let choice = { host: null, automatic: true, candidates: [], error: configError }
  if (configError === null) {
    try {
      choice = resolveLanHostChoice(settings.lanHost)
    } catch (error) {
      choice = { host: null, automatic: false, candidates: [], error: errorMessage(error) }
    }
  }
  const gateway = new LanGateway({
    upstreamOrigin: ctx.webServer.getOrigin(),
    host: choice.host,
    port: settings.port,
    candidates: choice.candidates,
    automatic: choice.automatic,
    initialError: choice.error,
    inviteLifetimeMs: settings.inviteLifetimeMs,
    sessionTtlMs: settings.sessionMaxAgeDays * 24 * 60 * 60 * 1000,
    createPeer: () => ctx.connection.createPeer({ principal: { kind: 'owner' }, interactions: 'answer' }),
    logger: ctx.logger,
  })
  return gateway
}

/**
 * @param {object} ctx - plugin Context
 * @param {object} config - lanHost, port, inviteLifetimeMs, sessionMaxAgeDays
 */
export async function apply(ctx, config) {
  const gateway = createGateway(ctx, config)

  // The gateway never forwards a client-supplied grant. It strips that header and
  // adds a fresh per-session value only after validating its own HttpOnly cookie.
  ctx.connection.authentication.register({
    authenticate(request) {
      return gateway.authenticate(request.headers)
    },
  })

  ctx.connection.rpc.handle(RPC_CHANNEL, async (endpoint, _payload, signal, peer) => {
    if (peer?.principal?.kind !== 'owner') return rpcFailure('lan-access/forbidden', 'Only an owner can manage LAN access.')
    if (signal?.aborted) return rpcFailure('lan-access/cancelled', 'The request was cancelled.')
    try {
      if (endpoint === 'status') return { ok: true, value: gateway.status() }
      if (endpoint === 'createInvite') return { ok: true, value: gateway.createInvite() }
      if (endpoint === 'revokeAll') {
        const revoked = gateway.sessions.size
        // Let this RPC response leave first when the caller is itself a LAN browser.
        // The next request (or WebSocket) from that browser is then unauthenticated.
        const timer = setTimeout(() => {
          if (gateway.currentInvite !== null) gateway.inviteState = 'expired'
          gateway.currentInvite = null
          void gateway.revokeAllSessions().catch((error) => {
            ctx.logger.warn(`lan-access: revoke failed: ${errorMessage(error)}`)
          })
        }, 75)
        timer.unref?.()
        return { ok: true, value: { revoked } }
      }
      return rpcFailure('lan-access/not-found', `Unknown LAN access endpoint: ${endpoint}`)
    } catch (error) {
      if (error instanceof GatewayError) return rpcFailure(error.code, error.message)
      return rpcFailure('lan-access/internal', errorMessage(error))
    }
  })

  await ctx.effect(async () => {
    const started = await gateway.start()
    if (started) ctx.logger.info(`lan-access: listening on ${gateway.origin}/`)
    else ctx.logger.warn(`lan-access: ${gateway.error ?? 'gateway did not start'}`)
    return async () => { await gateway.stop() }
  }, 'lan-access: private LAN gateway')
}
