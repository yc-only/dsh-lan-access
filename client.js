window.__ModuleLoader__.load({
  id: '@local/dsh-lan-access',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const NS = 'dsh-lan-access'
    const zh = {
      eyebrow: '连接',
      title: '局域网访问',
      subtitle: '让同一局域网里的手机或电脑直接打开这台电脑上的 DSH。工作区和会话与电脑端共用，不会复制出另一份。',
      loading: '正在读取局域网访问状态…',
      statusOn: '局域网网关正在运行',
      devices: '已登录会话',
      devicesUnit: '台',
      sessionsHint: '这是尚未过期的局域网登录会话数量，不代表此刻都在线。',
      announcePending: '已生成登录二维码，请用手机扫描。',
      announceUsed: '新设备已登录。',
      announceExpired: '二维码已过期，请刷新二维码。',
      loginHeading: '扫码登录',
      loginUsedHeading: '新设备已登录',
      loginExpiredHeading: '二维码已过期',
      loginIdleHeading: '生成登录二维码',
      loginHint: '用手机相机或浏览器扫描。登录码一次有效，过期后请刷新。',
      loginUsedHint: '新设备已登录。需要添加另一台设备时，生成新的二维码。',
      loginExpiredHint: '这张二维码已失效，请刷新后重新扫码。',
      inviteIdleHint: '生成一张一次性的登录二维码。',
      refreshQr: '刷新二维码',
      newQr: '生成新二维码',
      createQr: '生成二维码',
      busyCreating: '正在生成…',
      busyWorking: '正在处理…',
      expiresPrefix: '登录码剩余',
      secondsUnit: '秒',
      addressHeading: '局域网地址',
      linkHint: '登录链接与二维码等同于这台设备的所有者访问权限，请勿转发。',
      copyAddress: '复制地址',
      copyLink: '复制登录链接',
      copied: '已复制',
      copyFailed: '复制失败，请手动选择链接复制。',
      inviteFailed: '生成登录二维码失败，请稍后重试。',
      retry: '重试',
      rpcErrorHeading: '无法读取局域网访问状态',
      rpcErrorHint: '请确认插件已启用并与 DSH 保持连接，然后重试。',
      errorHeading: '局域网网关无法启动',
      errorHint: '请检查端口是否被其他程序占用，或在插件配置中修改 port / lanHost 后重试。',
      loopbackWarning: '当前绑定的是本机回环地址，其他设备无法通过它访问。请把插件配置中的 lanHost 改为这台电脑的局域网 IPv4 地址。',
      guideHeading: '使用方式',
      guide1: '让手机和电脑连接同一个 Wi-Fi（同一局域网）。',
      guide2: '扫描二维码，手机上会打开同一个 DSH Web 界面。',
      guide3: '在手机上打开工作区和会话，看到的对话与电脑端实时同步。',
      securityHeading: '安全提醒',
      security1: '只监听本机的私有局域网地址，不会暴露到公网；本机没有可用私有地址时，网关不会启动。',
      security2: '局域网 HTTP 不会加密传输。请只在可信的家庭或办公 Wi-Fi 中使用，不要在公共网络登录。',
      security3: '关闭或卸载插件、重启 DSH 后，所有局域网登录会话都会失效。不要转发二维码或登录链接。',
      firewallLead: '手机打不开？请确认手机与电脑在同一局域网，并允许 Windows 防火墙的专用网络访问端口：',
      listSeparator: '、',
      candidatesLead: '如果自动选择的地址不在手机所在网段，可以在插件配置中把 lanHost 改为本机的另一个私有 IPv4 地址：',
      revokeAll: '撤销所有局域网登录',
      revokeHint: '将撤销所有已通过局域网登录的浏览器，并作废当前二维码；它们下次访问时需要重新扫码。电脑端不受影响。',
      confirmRevoke: '确认撤销全部',
      cancel: '取消',
      revokeDone: '已撤销所有局域网登录，并作废旧二维码。',
      revokeFailed: '操作失败，请稍后重试。',
    }
    const en = {
      eyebrow: 'Connectivity',
      title: 'LAN access',
      subtitle: 'Open DSH from a phone or another computer on the same local network. Workspaces and sessions are shared with this computer, not copied.',
      loading: 'Reading LAN access status…',
      statusOn: 'LAN gateway is running',
      devices: 'Signed-in sessions',
      devicesUnit: '',
      sessionsHint: 'Counts unexpired LAN sign-in sessions, not necessarily browsers that are online right now.',
      announcePending: 'Sign-in QR code created. Scan it with your phone.',
      announceUsed: 'A new device signed in.',
      announceExpired: 'The QR code expired. Refresh it to scan again.',
      loginHeading: 'Sign in by scanning',
      loginUsedHeading: 'Device signed in',
      loginExpiredHeading: 'QR code expired',
      loginIdleHeading: 'Create a sign-in QR code',
      loginHint: 'Scan with your phone camera or browser. Each sign-in code works once; refresh it after it expires.',
      loginUsedHint: 'The new device is signed in. Create another QR code to add a different device.',
      loginExpiredHint: 'This QR code is no longer valid. Refresh it and scan again.',
      inviteIdleHint: 'Create a single-use sign-in QR code.',
      refreshQr: 'Refresh QR code',
      newQr: 'Create new QR code',
      createQr: 'Create QR code',
      busyCreating: 'Creating…',
      busyWorking: 'Working…',
      expiresPrefix: 'Code expires in',
      secondsUnit: 's',
      addressHeading: 'LAN address',
      linkHint: 'The sign-in link and QR code grant owner access to this device. Do not forward them.',
      copyAddress: 'Copy address',
      copyLink: 'Copy sign-in link',
      copied: 'Copied',
      copyFailed: 'Copy failed. Select and copy the link manually.',
      inviteFailed: 'Could not create a sign-in QR code. Try again.',
      retry: 'Retry',
      rpcErrorHeading: 'Cannot read LAN access status',
      rpcErrorHint: 'Make sure the plugin is enabled and connected to DSH, then try again.',
      errorHeading: 'The LAN gateway could not start',
      errorHint: 'Check whether another program is using the port, or change port or lanHost in the plugin configuration and try again.',
      loopbackWarning: 'The gateway is bound to a loopback address, so other devices cannot reach it. Set lanHost to this computer’s LAN IPv4 address.',
      guideHeading: 'How it works',
      guide1: 'Connect your phone and computer to the same Wi‑Fi (the same local network).',
      guide2: 'Scan the QR code to open the same DSH Web interface on your phone.',
      guide3: 'Open a workspace or session on your phone; messages stay in sync with this computer in real time.',
      securityHeading: 'Security notes',
      security1: 'Listens only on a private local address, never on the public internet. The gateway does not start if no private address is available.',
      security2: 'LAN HTTP is not encrypted. Use it only on trusted home or office Wi‑Fi, never on public Wi‑Fi.',
      security3: 'Disabling or removing the plugin, or restarting DSH, invalidates every LAN sign-in. Do not forward the QR code or sign-in link.',
      firewallLead: 'Phone cannot connect? Make sure both devices are on the same LAN, and allow this port on Windows Firewall’s private network profile:',
      listSeparator: ', ',
      candidatesLead: 'If the detected address is not on your phone’s network, set lanHost to another private IPv4 address of this computer in the plugin configuration:',
      revokeAll: 'Revoke all LAN sign-ins',
      revokeHint: 'Revokes every browser signed in over the LAN and invalidates the current QR code. They must scan again next time. This computer stays signed in.',
      confirmRevoke: 'Revoke all',
      cancel: 'Cancel',
      revokeDone: 'All LAN sign-ins were revoked and the current QR code was invalidated.',
      revokeFailed: 'The operation failed. Try again.',
    }

    const CSS = `
.dlan { box-sizing: border-box; width: 100%; max-width: 880px; margin: 0 auto; padding: 28px 28px 56px; color: var(--dsw-alias-label-primary); font-family: inherit; }
.dlan *, .dlan *::before, .dlan *::after { box-sizing: border-box; }
.dlan-eyebrow { margin: 0 0 8px; color: var(--dsw-alias-brand-primary); font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
.dlan-title { margin: 0 0 10px; color: var(--dsw-alias-label-primary); font-size: 26px; font-weight: 650; line-height: 1.25; letter-spacing: -.02em; }
.dlan-sub { max-width: 700px; margin: 0; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 1.7; }
.dlan-card { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 16px; padding: 20px; }
.dlan-overview { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px 20px; margin-top: 22px; }
.dlan-overview-lead { display: flex; align-items: center; gap: 12px; min-width: 0; }
.dlan-live-dot { width: 10px; height: 10px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-success-primary); box-shadow: 0 0 0 3px var(--dsw-alias-bg-layer-2); }
.dlan-overview-title { font-size: 14px; font-weight: 600; line-height: 1.4; }
.dlan-overview-meta { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; overflow-wrap: anywhere; }
.dlan-chip { display: inline-flex; align-items: center; min-height: 28px; padding: 4px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.3; white-space: nowrap; }
.dlan-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 246px), 1fr)); gap: 16px; align-items: stretch; margin-top: 16px; }
.dlan-login-card { display: flex; flex-direction: column; align-items: stretch; min-width: 0; }
.dlan-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.dlan-h2 { margin: 0 0 10px; font-size: 15px; font-weight: 650; line-height: 1.45; }
.dlan-card-head .dlan-h2 { margin-bottom: 0; }
.dlan-countdown { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; white-space: nowrap; padding-top: 1px; }
.dlan-qr-frame { width: min(100%, 220px); margin: 0 auto 12px; padding: 10px; border-radius: 16px; background: #fff; box-shadow: 0 0 0 1px var(--dsw-alias-border-l1); }
.dlan-qr-frame svg { display: block; width: 100%; height: auto; }
.dlan-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.65; }
.dlan-center { text-align: center; }
.dlan-invite-muted { display: flex; flex: 1; flex-direction: column; align-items: center; justify-content: center; min-height: 198px; padding: 16px 0 8px; text-align: center; }
.dlan-muted-icon { display: grid; place-items: center; width: 44px; height: 44px; margin-bottom: 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.dlan-muted-icon[data-success="true"] { color: var(--dsw-alias-state-success-primary); }
.dlan-invite-muted p { max-width: 290px; margin: 0 0 16px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.65; }
.dlan-address-card { display: flex; flex-direction: column; align-items: stretch; min-width: 0; }
.dlan-code { display: block; width: 100%; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; line-height: 1.6; overflow-wrap: anywhere; }
.dlan-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.dlan-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 34px; padding: 7px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 9px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; font-weight: 550; line-height: 1.3; cursor: pointer; transition: background-color .15s ease, border-color .15s ease, opacity .15s ease; }
.dlan-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-overlay); border-color: var(--dsw-alias-label-secondary); }
.dlan-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.dlan-btn:disabled { opacity: .55; cursor: default; }
.dlan-btn-primary { border-color: var(--dsw-alias-brand-primary); background: transparent; color: var(--dsw-alias-brand-primary); }
.dlan-btn-primary:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); }
.dlan-btn-quiet { align-self: center; margin-top: 12px; border-color: transparent; background: transparent; color: var(--dsw-alias-brand-primary); }
.dlan-btn-quiet:hover:not(:disabled) { border-color: var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); }
.dlan-btn-danger { border-color: var(--dsw-alias-state-error-primary); background: transparent; color: var(--dsw-alias-state-error-primary); }
.dlan-btn-danger:hover:not(:disabled) { border-color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-bg-layer-2); }
.dlan-note { margin: 12px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.65; }
.dlan-guide-card, .dlan-security-card { margin-top: 16px; }
.dlan-steps { display: grid; gap: 11px; margin: 0; padding: 0; list-style: none; }
.dlan-steps li { display: flex; align-items: flex-start; gap: 11px; color: var(--dsw-alias-label-primary); font-size: 13.5px; line-height: 1.65; }
.dlan-stepnum { display: grid; place-items: center; flex: none; width: 24px; height: 24px; margin-top: 1px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 50%; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 650; line-height: 1; }
.dlan-bullets { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.dlan-bullets li { position: relative; padding-left: 16px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.65; }
.dlan-bullets li::before { position: absolute; top: .66em; left: 1px; width: 5px; height: 5px; border-radius: 50%; background: var(--dsw-alias-label-secondary); content: ""; }
.dlan-notice { margin-top: 14px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.6; }
.dlan-warning { margin-top: 12px; padding: 10px 12px; border: 1px solid var(--dsw-alias-state-warn-primary); border-radius: 11px; color: var(--dsw-alias-state-warn-primary); font-size: 13px; line-height: 1.65; background: var(--dsw-alias-bg-layer-2); }
.dlan-candidates { margin: 10px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.65; }
.dlan-error-card { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; margin-top: 22px; }
.dlan-error-card .dlan-h2 { margin: 0; font-size: 17px; }
.dlan-error-card p { margin: 0; max-width: 690px; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.65; }
.dlan-error-detail { width: 100%; padding: 11px 13px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.dlan-loading { display: flex; align-items: center; gap: 10px; margin-top: 22px; color: var(--dsw-alias-label-secondary); font-size: 13.5px; }
.dlan-spinner { display: inline-block; width: 16px; height: 16px; flex: none; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); border-radius: 50%; animation: dlan-spin .9s linear infinite; }
@keyframes dlan-spin { to { transform: rotate(360deg); } }
.dlan-confirm { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--dsw-alias-border-l1); }
.dlan-confirm p { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.65; }
.dlan-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (max-width: 700px) {
  .dlan { padding: 20px 16px 40px; }
  .dlan-title { font-size: 23px; }
  .dlan-grid { grid-template-columns: 1fr; }
  .dlan-card { padding: 16px; border-radius: 14px; }
  .dlan-overview { margin-top: 18px; }
  .dlan-card-head { align-items: center; }
}
@media (prefers-reduced-motion: reduce) { .dlan-spinner { animation: none; } }
`

    function QrGlyph({ size = 18, active = false }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true,
        style: { display: 'block', color: active ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-secondary)' },
      },
      h('rect', { x: 2.2, y: 4.2, width: 13.6, height: 9.8, rx: 2.2, stroke: 'currentColor', strokeWidth: 1.7 }),
      h('path', { d: 'M6.5 17.8h5.5M9.25 14.1v3.7', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
      h('rect', { x: 16.2, y: 8.2, width: 5.6, height: 11.6, rx: 1.8, fill: 'currentColor' }),
      h('circle', { cx: 19, cy: 16.9, r: 0.65, fill: 'var(--dsw-alias-bg-base)' }))
    }

    function QRCode({ qr, label }) {
      const d = useMemo(() => {
        if (!qr || !Number.isInteger(qr.size) || typeof qr.bits !== 'string') return ''
        const n = qr.size
        const parts = []
        for (let row = 0; row < n; row++) {
          let col = 0
          while (col < n) {
            if (qr.bits[row * n + col] !== '1') { col++; continue }
            const start = col
            while (col < n && qr.bits[row * n + col] === '1') col++
            parts.push(`M${start + 4} ${row + 4}h${col - start}v1h-${col - start}z`)
          }
        }
        return parts.join('')
      }, [qr])
      if (!qr || !Number.isInteger(qr.size) || d === '') return null
      return h('svg', {
        viewBox: `0 0 ${qr.size + 8} ${qr.size + 8}`,
        role: 'img',
        'aria-label': label,
        shapeRendering: 'crispEdges',
        preserveAspectRatio: 'xMidYMid meet',
        style: { width: '100%', height: 'auto', display: 'block' },
      },
      h('rect', { x: 0, y: 0, width: qr.size + 8, height: qr.size + 8, fill: '#ffffff' }),
      h('path', { d, fill: '#0b1620' }))
    }

    function LockGlyph() {
      return h('svg', { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 5, y: 10.2, width: 14, height: 9.8, rx: 2.4, stroke: 'currentColor', strokeWidth: 1.7 }),
        h('path', { d: 'M8.5 10.2V7.6a3.5 3.5 0 0 1 7 0v2.6', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }))
    }

    function CheckGlyph() {
      return h('svg', { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'm5 12.5 4.3 4.3L19 7', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function ExpiredGlyph() {
      return h('svg', { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('circle', { cx: 12, cy: 12, r: 8.4, stroke: 'currentColor', strokeWidth: 1.8 }),
        h('path', { d: 'M12 7.7v4.8l3.1 1.8', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function CopyGlyph() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 8.2, y: 8.2, width: 11.5, height: 11.5, rx: 2.4, stroke: 'currentColor', strokeWidth: 1.8 }),
        h('path', { d: 'M15.5 8.2V6.6a2.4 2.4 0 0 0-2.4-2.4H6.6a2.4 2.4 0 0 0-2.4 2.4v6.5a2.4 2.4 0 0 0 2.4 2.4h1.6', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }))
    }

    function Panel({ rpc, t }) {
      const [phase, setPhase] = useState('loading')
      const [status, setStatus] = useState(null)
      const [rpcError, setRpcError] = useState('')
      const [notice, setNotice] = useState('')
      const [busy, setBusy] = useState(false)
      const [attempt, setAttempt] = useState(0)
      const [copied, setCopied] = useState('')
      const [confirmRevoke, setConfirmRevoke] = useState(false)
      const [focusLoginAction, setFocusLoginAction] = useState(false)
      const copiedTimer = useRef(null)
      const revokeTriggerRef = useRef(null)
      const confirmRevokeRef = useRef(null)
      const loginActionRef = useRef(null)
      const wasConfirmingRef = useRef(false)

      useEffect(() => () => {
        if (copiedTimer.current !== null) clearTimeout(copiedTimer.current)
      }, [])

      useEffect(() => {
        if (confirmRevoke) {
          wasConfirmingRef.current = true
          if (confirmRevokeRef.current !== null) confirmRevokeRef.current.focus()
        } else if (wasConfirmingRef.current) {
          wasConfirmingRef.current = false
          if (revokeTriggerRef.current !== null) revokeTriggerRef.current.focus()
        }
      }, [confirmRevoke])

      useEffect(() => {
        if (!focusLoginAction || loginActionRef.current === null) return
        loginActionRef.current.focus()
        setFocusLoginAction(false)
      }, [focusLoginAction, status])

      const callStatus = useCallback(async (signal) => {
        let result
        try {
          result = await rpc.call('/lan-access', 'status', null, signal)
        } catch (error) {
          if (signal?.aborted) throw error
          throw new Error('transport')
        }
        if (signal?.aborted) throw new Error('aborted')
        if (!result || result.ok !== true) throw new Error('rpc')
        return result.value
      }, [rpc])

      useEffect(() => {
        const controller = new AbortController()
        setPhase('loading')
        setRpcError('')
        setNotice('')
        ;(async () => {
          try {
            let next = await callStatus(controller.signal)
            if (controller.signal.aborted) return
            if (next.state === 'listening' && next.inviteState !== 'pending') {
              let created
              try {
                created = await rpc.call('/lan-access', 'createInvite', null, controller.signal)
              } catch {
                created = null
              }
              if (controller.signal.aborted) return
              if (created && created.ok === true) {
                next = { ...next, invite: created.value, inviteState: 'pending' }
              } else if (created && created.ok === false) {
                setNotice(created.error?.message || t('inviteFailed'))
              }
            }
            setStatus(next)
            setPhase('ready')
          } catch (error) {
            if (controller.signal.aborted) return
            setRpcError(error?.message || 'rpc')
            setPhase('error')
          }
        })()
        return () => controller.abort()
      }, [attempt, callStatus, rpc, t])

      const canPoll = phase === 'ready' && status !== null && status.state === 'listening'
      useEffect(() => {
        if (!canPoll) return
        const controller = new AbortController()
        let inFlight = false
        const timer = setInterval(() => {
          if (inFlight || controller.signal.aborted) return
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          inFlight = true
          callStatus(controller.signal).then((next) => {
            if (!controller.signal.aborted) setStatus(next)
          }).catch(() => {
            // A transient transport failure keeps the last known state; the next tick retries.
          }).finally(() => { inFlight = false })
        }, 1000)
        return () => {
          clearInterval(timer)
          controller.abort()
        }
      }, [callStatus, canPoll])

      const createInvite = useCallback(async () => {
        if (busy) return
        setBusy(true)
        setNotice('')
        try {
          const created = await rpc.call('/lan-access', 'createInvite', null)
          if (created && created.ok === true) {
            setStatus(prev => prev === null ? prev : { ...prev, invite: created.value, inviteState: 'pending' })
          } else {
            setNotice(created?.error?.message || t('inviteFailed'))
          }
        } catch {
          setNotice(t('inviteFailed'))
        } finally {
          setBusy(false)
        }
      }, [busy, rpc, t])

      const copyText = useCallback(async (text, key) => {
        let ok = false
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(text)
            ok = true
          }
        } catch { /* fall back below */ }
        if (!ok) {
          try {
            const area = document.createElement('textarea')
            area.value = text
            area.setAttribute('readonly', '')
            area.style.position = 'fixed'
            area.style.opacity = '0'
            document.body.appendChild(area)
            area.select()
            ok = document.execCommand('copy')
            area.remove()
          } catch { ok = false }
        }
        if (!ok) {
          setNotice(t('copyFailed'))
          return
        }
        setNotice('')
        setCopied(key)
        if (copiedTimer.current !== null) clearTimeout(copiedTimer.current)
        copiedTimer.current = setTimeout(() => { setCopied(''); copiedTimer.current = null }, 1800)
      }, [t])

      const revokeAll = useCallback(async () => {
        if (busy) return
        setBusy(true)
        try {
          const result = await rpc.call('/lan-access', 'revokeAll', null)
          if (result && result.ok === true) {
            setStatus(prev => prev === null ? prev : { ...prev, sessions: 0, invite: null, inviteState: 'expired' })
            setConfirmRevoke(false)
            setNotice(t('revokeDone'))
            setFocusLoginAction(true)
          } else {
            setNotice(t('revokeFailed'))
          }
        } catch {
          setNotice(t('revokeFailed'))
        } finally {
          setBusy(false)
        }
      }, [busy, rpc, t])

      const header = h('header', null,
        h('p', { className: 'dlan-eyebrow' }, t('eyebrow')),
        h('h1', { className: 'dlan-title' }, t('title')),
        h('p', { className: 'dlan-sub' }, t('subtitle')))

      if (phase === 'loading') {
        return h('section', { className: 'dlan', 'aria-busy': true },
          h('style', null, CSS), header,
          h('div', { className: 'dlan-card dlan-loading', role: 'status' },
            h('span', { className: 'dlan-spinner', 'aria-hidden': true }), t('loading')))
      }

      if (phase === 'error') {
        return h('section', { className: 'dlan' },
          h('style', null, CSS), header,
          h('div', { className: 'dlan-card dlan-error-card', role: 'alert' },
            h('h2', { className: 'dlan-h2' }, t('rpcErrorHeading')),
            h('p', null, t('rpcErrorHint')),
            h('div', { className: 'dlan-error-detail' }, rpcError),
            h('div', { className: 'dlan-actions' },
              h('button', { className: 'dlan-btn dlan-btn-primary', type: 'button', onClick: () => setAttempt(value => value + 1) }, t('retry')))))
      }

      if (status === null) return null

      if (status.state !== 'listening') {
        return h('section', { className: 'dlan' },
          h('style', null, CSS), header,
          h('div', { className: 'dlan-card dlan-error-card', role: 'alert' },
            h('h2', { className: 'dlan-h2' }, t('errorHeading')),
            h('p', null, t('errorHint')),
            h('div', { className: 'dlan-error-detail' }, status.error || t('errorHint')),
            h('div', { className: 'dlan-actions' },
              h('button', { className: 'dlan-btn dlan-btn-primary', type: 'button', onClick: () => setAttempt(value => value + 1) }, t('retry')))))
      }

      const invite = status.invite
      const inviteState = invite !== null && invite !== undefined ? 'pending' : (status.inviteState || 'none')
      const pending = inviteState === 'pending' && invite !== null && invite !== undefined
      const remaining = pending ? Math.max(0, Math.ceil((invite.expiresAt - Date.now()) / 1000)) : 0
      let loginHeading = t('loginIdleHeading')
      let loginHint = t('inviteIdleHint')
      let actionLabel = t('createQr')
      let showAction = true
      if (pending) {
        loginHeading = t('loginHeading')
        loginHint = t('loginHint')
        showAction = false
      } else if (inviteState === 'used') {
        loginHeading = t('loginUsedHeading')
        loginHint = t('loginUsedHint')
        actionLabel = t('newQr')
      } else if (inviteState === 'expired') {
        loginHeading = t('loginExpiredHeading')
        loginHint = t('loginExpiredHint')
        actionLabel = t('refreshQr')
      }

      const countText = `${t('devices')} ${status.sessions}${t('devicesUnit') === '' ? '' : ' ' + t('devicesUnit')}`
      const otherCandidates = Array.isArray(status.candidates)
        ? status.candidates.map(item => item.address).filter(address => address !== status.host)
        : []

      const loginCard = h('section', { className: 'dlan-card dlan-login-card' },
        h('div', { className: 'dlan-card-head' },
          h('h2', { className: 'dlan-h2' }, loginHeading),
          pending ? h('span', { className: 'dlan-countdown' }, `${t('expiresPrefix')} ${remaining} ${t('secondsUnit')}`) : null),
        pending
          ? h(React.Fragment, null,
            h('div', { className: 'dlan-qr-frame' }, h(QRCode, { qr: invite.qr, label: t('loginHeading') })),
            h('p', { className: 'dlan-hint dlan-center' }, loginHint),
            h('button', { className: 'dlan-btn dlan-btn-quiet', type: 'button', onClick: createInvite, disabled: busy },
              busy ? t('busyCreating') : t('refreshQr')))
          : h('div', { className: 'dlan-invite-muted' },
            h('div', { className: 'dlan-muted-icon', 'data-success': inviteState === 'used' ? 'true' : 'false' },
              inviteState === 'used' ? h(CheckGlyph) : h(ExpiredGlyph)),
            h('p', null, loginHint),
            showAction ? h('button', { ref: loginActionRef, className: 'dlan-btn dlan-btn-primary', type: 'button', onClick: createInvite, disabled: busy },
              busy ? t('busyCreating') : actionLabel) : null))

      const addressCard = h('section', { className: 'dlan-card dlan-address-card' },
        h('div', { className: 'dlan-card-head' }, h('h2', { className: 'dlan-h2' }, t('addressHeading'))),
        h('code', { className: 'dlan-code' }, status.address || `${status.host}:${status.port}`),
        h('div', { className: 'dlan-actions' },
          h('button', { className: 'dlan-btn dlan-btn-primary', type: 'button', onClick: () => copyText(status.address, 'address') },
            copied === 'address' ? t('copied') : t('copyAddress')),
          pending ? h('button', { className: 'dlan-btn', type: 'button', onClick: () => copyText(invite.url, 'link') },
            copied === 'link' ? t('copied') : t('copyLink')) : null),
        h('p', { className: 'dlan-note' }, t('linkHint')),
        status.loopbackOnly ? h('div', { className: 'dlan-warning', role: 'status' }, t('loopbackWarning')) : null,
        otherCandidates.length > 0 ? h('p', { className: 'dlan-candidates' }, `${t('candidatesLead')} ${otherCandidates.join(t('listSeparator'))}`) : null)

      const guideCard = h('section', { className: 'dlan-card dlan-guide-card' },
        h('h2', { className: 'dlan-h2' }, t('guideHeading')),
        h('ol', { className: 'dlan-steps' },
          [t('guide1'), t('guide2'), t('guide3')].map((text, index) =>
            h('li', { key: 'guide-' + index },
              h('span', { className: 'dlan-stepnum', 'aria-hidden': true }, String(index + 1)),
              h('span', null, text)))))

      const bullets = [t('security1'), t('security2'), t('security3')]
      const securityCard = h('section', { className: 'dlan-card dlan-security-card' },
        h('h2', { className: 'dlan-h2' }, t('securityHeading')),
        h('ul', { className: 'dlan-bullets' }, bullets.map((text, index) => h('li', { key: 'security-' + index }, text))),
        h('p', { className: 'dlan-note' }, `${t('firewallLead')} ${status.port}`),
        status.sessions > 0 ? h('div', { className: 'dlan-confirm' },
          !confirmRevoke
            ? h('button', { ref: revokeTriggerRef, className: 'dlan-btn dlan-btn-danger', type: 'button', onClick: () => setConfirmRevoke(true) }, t('revokeAll'))
            : h('div', {
              role: 'group',
              'aria-label': t('revokeAll'),
              onKeyDown: (event) => {
                if (event.key === 'Escape' && !busy) {
                  event.stopPropagation()
                  setConfirmRevoke(false)
                }
              },
            },
              h('p', null, t('revokeHint')),
              h('div', { className: 'dlan-actions' },
                h('button', { ref: confirmRevokeRef, className: 'dlan-btn dlan-btn-danger', type: 'button', onClick: revokeAll, disabled: busy },
                  busy ? t('busyWorking') : t('confirmRevoke')),
                h('button', { className: 'dlan-btn', type: 'button', onClick: () => setConfirmRevoke(false), disabled: busy }, t('cancel'))))) : null)

      const announcement = pending
        ? t('announcePending')
        : inviteState === 'used' ? t('announceUsed') : inviteState === 'expired' ? t('announceExpired') : ''

      return h('section', { className: 'dlan', 'aria-busy': busy },
        h('style', null, CSS),
        header,
        h('p', { className: 'dlan-sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }, announcement),
        h('div', { className: 'dlan-card dlan-overview' },
          h('div', { className: 'dlan-overview-lead' },
            h('span', { className: 'dlan-live-dot', 'aria-hidden': true }),
            h('div', null,
              h('div', { className: 'dlan-overview-title' }, t('statusOn')),
              h('div', { className: 'dlan-overview-meta' }, `${status.host}:${status.port}`))),
          h('span', { className: 'dlan-chip', title: t('sessionsHint'), 'aria-label': `${countText} ${t('sessionsHint')}` }, countText)),
        notice ? h('div', { className: 'dlan-notice', role: 'status' }, notice) : null,
        h('div', { className: 'dlan-grid' }, loginCard, addressCard),
        guideCard,
        securityCard)
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'lan-access: client locale')
      const t = ctx.locale.bind(NS)
      const rpc = ctx.connection.rpc

      function SettingsPanel() {
        return h(Panel, { rpc, t })
      }

      function SettingsIcon({ size, active }) {
        return h(QrGlyph, { size, active })
      }

      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'lan-access',
        order: 25,
        label: () => t('title'),
        locale: NS,
      }, SettingsPanel))

      ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
        name: 'settings.section.icon',
        id: 'lan-access',
        order: 25,
      }, SettingsIcon))

    }

    return {
      inject: ['slots', 'connection', 'locale'],
      apply,
    }
  },
})
