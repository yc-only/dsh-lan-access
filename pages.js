/** Self-contained pages served by the LAN gateway. No external assets or user-controlled HTML. */

export const LOGIN_PATH = '/__dsh_lan_login'
export const LOGIN_EXCHANGE_PATH = '/__dsh_lan_exchange'

/** Pick the two supported page languages from a plain Accept-Language header. */
export function pickLanguage(acceptLanguage) {
  const first = String(acceptLanguage ?? '').split(',')[0]?.trim().toLowerCase() ?? ''
  if (first.startsWith('zh')) return 'zh'
  if (first === '' || first === '*') return 'zh'
  return 'en'
}

const COPY = {
  zh: {
    htmlLang: 'zh-CN',
    title: 'DeepSeek Harness · 局域网访问',
    brand: 'DeepSeek Harness',
    badge: '局域网访问',
    accessHeading: '这台设备需要先获得访问权限',
    accessLead: '请在这台电脑的 DSH 中打开「设置 → 局域网访问」，然后用手机重新扫描页面上的二维码。',
    accessNote: '登录码一次有效，只在 DSH 本次运行期间可用。请只在自己的可信设备上使用。',
    accessFootnote: '仅限局域网访问 · 不会暴露到公网',
    exchangeHeading: '正在进入 DSH',
    exchangeLead: '正在验证登录码…',
    exchangeError: '登录码无效或已过期。请在电脑端刷新二维码后重新扫码。',
    exchangeNetworkError: '无法连接到电脑上的 DSH，或登录服务暂时不可用。请确认手机和电脑仍在同一局域网、电脑上的 DSH 正在运行，然后再试。',
    exchangeNote: '验证成功后会跳转到 DSH。请不要关闭这个页面。',
    exchangeFootnote: '一次性登录码 · 仅在本次 DSH 运行期间有效',
  },
  en: {
    htmlLang: 'en',
    title: 'DeepSeek Harness · LAN access',
    brand: 'DeepSeek Harness',
    badge: 'LAN access',
    accessHeading: 'This device needs access first',
    accessLead: 'On this computer, open DSH and go to Settings → LAN access, then scan the QR code shown there with your phone.',
    accessNote: 'Sign-in codes are single-use and only work while this DSH instance is running. Only use them on devices you trust.',
    accessFootnote: 'Private network only · not exposed to the internet',
    exchangeHeading: 'Signing in to DSH',
    exchangeLead: 'Checking your sign-in code…',
    exchangeError: 'This sign-in code is invalid or has expired. Refresh the QR code on your computer and scan again.',
    exchangeNetworkError: 'Cannot reach DSH on your computer, or the sign-in service is temporarily unavailable. Make sure both devices are on the same local network and DSH is running, then try again.',
    exchangeNote: 'You will be redirected to DSH when verification succeeds. Keep this page open.',
    exchangeFootnote: 'Single-use sign-in code · valid for this DSH run',
  },
}

const CSS = `
:root {
  color-scheme: light dark;
  --bg: #f1f5f7;
  --surface: #ffffff;
  --ink: #13232b;
  --muted: #586973;
  --line: #dbe5e9;
  --accent: #0e7770;
  --accent-soft: #e4f4f0;
  --halo: rgba(14, 119, 112, .13);
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #081014;
    --surface: #111b21;
    --ink: #eef6f7;
    --muted: #9babb4;
    --line: #26373f;
    --accent: #66d7c5;
    --accent-soft: #12342f;
    --halo: rgba(52, 177, 158, .12);
  }
}
* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
body {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px 16px;
  background:
    radial-gradient(circle at 12% 8%, var(--halo), transparent 36%),
    radial-gradient(circle at 88% 90%, var(--halo), transparent 34%),
    var(--bg);
  color: var(--ink);
  font-family: "Segoe UI", "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
.card {
  width: min(480px, 100%);
  padding: 28px;
  border: 1px solid var(--line);
  border-radius: 24px;
  background: var(--surface);
  box-shadow: 0 24px 70px rgba(8, 24, 31, .10);
}
.topline { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 28px; }
.mark { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 11px; background: var(--accent-soft); color: var(--accent); flex: none; }
.brand { font-size: 15px; font-weight: 650; letter-spacing: -.01em; }
.badge { margin-left: auto; padding: 4px 9px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); font-size: 12px; font-weight: 600; white-space: nowrap; }
h1 { margin: 0 0 12px; font-size: clamp(24px, 6vw, 29px); line-height: 1.25; letter-spacing: -.025em; font-weight: 650; }
.lead { margin: 0 0 18px; color: var(--muted); font-size: 15px; }
.callout { display: flex; gap: 12px; align-items: flex-start; margin: 0 0 18px; padding: 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--accent-soft); color: var(--ink); font-size: 14px; }
.callout svg { flex: none; margin-top: 2px; color: var(--accent); }
.note { margin: 0; color: var(--muted); font-size: 13px; }
.small { margin: 0; color: var(--muted); font-size: 12.5px; }
.divider { height: 1px; margin: 22px 0 14px; background: var(--line); }
.foot { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 12px; }
.dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); flex: none; }
.spinner { width: 18px; height: 18px; margin-right: 10px; vertical-align: -3px; display: inline-block; border: 2px solid var(--line); border-top-color: var(--accent); border-radius: 50%; animation: spin .9s linear infinite; }
[hidden] { display: none !important; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spinner { animation: none; } }
@media (max-width: 420px) { .card { padding: 22px 20px; border-radius: 20px; } .topline { margin-bottom: 22px; } }
`

function html(lang, { heading, lead, error, note, footnote, spinner, script }) {
  const c = COPY[lang]
  const mark = `<span class="mark" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 36 36" fill="none"><rect x="3.25" y="6.25" width="20.5" height="14.5" rx="3.25" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="M11 23.25h5M13.5 20.75v2.5M9.25 26.25h8.5" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><rect x="23" y="14.5" width="10" height="17" rx="2.8" fill="currentColor"/><rect x="25" y="17.2" width="6" height="10.4" rx="1.1" fill="var(--surface)"/><circle cx="28" cy="29.3" r=".85" fill="var(--surface)"/></svg></span>`
  const info = spinner
    ? `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 7v5l3.2 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/></svg>`
    : `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2.5" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
  const status = spinner
    ? `<p class="lead" id="lan-status" role="status"><span class="spinner" aria-hidden="true"></span>${lead}</p><p class="lead" id="lan-error-invalid" role="alert" hidden>${c.exchangeError}</p><p class="lead" id="lan-error-network" role="alert" hidden>${c.exchangeNetworkError}</p>`
    : `<p class="lead">${lead}</p>`
  return `<!doctype html>
<html lang="${c.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#0e7770">
<title>${c.title}</title>
<style>${CSS}</style>
</head>
<body>
<main class="card">
  <div class="topline">${mark}<span class="brand">${c.brand}</span><span class="badge">${c.badge}</span></div>
  <h1>${heading}</h1>
  ${status}
  <div class="callout">${info}<div>${spinner ? c.exchangeNote : c.accessNote}</div></div>
  ${note ? `<p class="small">${note}</p>` : ''}
  <div class="divider"></div>
  <div class="foot"><span class="dot"></span>${footnote ?? c.accessFootnote}</div>
</main>
${script ?? ''}
</body>
</html>`
}

/** Root page for an unauthenticated LAN browser without a current invitation. */
export function renderAccessPage(lang) {
  const c = COPY[lang]
  return html(lang, {
    heading: c.accessHeading,
    lead: c.accessLead,
    note: '',
    footnote: c.accessFootnote,
  })
}

/** Landing page for a scanned invitation. The ticket lives only in the URL fragment. */
export function renderLoginPage(lang) {
  const c = COPY[lang]
  const script = `<script>
(function () {
  var statusEl = document.getElementById('lan-status')
  var invalidEl = document.getElementById('lan-error-invalid')
  var networkEl = document.getElementById('lan-error-network')
  var params = new URLSearchParams(location.hash.slice(1))
  var ticket = params.get('ticket')
  function showError(kind) {
    if (statusEl) statusEl.hidden = true
    if (kind === 'network') {
      if (networkEl) networkEl.hidden = false
    } else if (invalidEl) {
      invalidEl.hidden = false
    }
  }
  if (!ticket) { showError('invalid'); return }
  fetch(${JSON.stringify(LOGIN_EXCHANGE_PATH)}, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ticket: ticket }),
    credentials: 'same-origin',
    cache: 'no-store'
  }).then(function (response) {
    if (response.status === 401 || response.status === 403) { showError('invalid'); return }
    if (!response.ok) throw new Error('network')
    return response.json().then(function (body) {
      if (body && body.ok === true) { location.replace('/'); return }
      showError('invalid')
    })
  }).catch(function () { showError('network') })
})()
</script>`
  return html(lang, {
    heading: c.exchangeHeading,
    lead: c.exchangeLead,
    note: '',
    footnote: c.exchangeFootnote,
    spinner: true,
    script,
  })
}

export function loginPageHeaders() {
  return {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  }
}
