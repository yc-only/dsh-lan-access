# dsh-lan-access

**Open the DeepSeek Harness Web UI running on your computer from a phone or another computer on the same local network.**

[简体中文](README.md) · [Security policy](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [MIT License](LICENSE)

`dsh-lan-access` is an independent DeepSeek Harness (DSH) plugin that adds a private-LAN entry point to the current DSH Host. Once a phone signs in, the **workspaces, sessions, task status and live messages are the same data the desktop is using** — not a screen cast and not a copy of your history. There is no second session store.

> **Status:** verified on DSH Desktop `0.3.0-rc.3` on Windows. DSH's plugin APIs are evolving quickly; re-check compatibility after upgrading DSH.

## Features

- **One Host, one set of sessions.** Phone and desktop share workspaces, session logs, background jobs and the WebSocket live stream.
- **Single-use QR sign-in.** The Settings page creates a short-lived QR code; a sign-in code can be used once and expires after 2 minutes by default.
- **Private LAN only.** Binds one concrete private IPv4 address — never `0.0.0.0` — and leaves DSH's original loopback Web listener untouched.
- **Strict entry checks.** Validates the peer address, `Host`, `Origin`, same-origin Fetch Metadata and the gateway's own `HttpOnly` session, including WebSocket upgrades.
- **Built-in Settings UI.** Adds a **LAN access** page with the address, QR code, expiry countdown, session count, and a revoke-all action.
- **No runtime npm dependencies.** Host and Client use Node built-ins and the existing DSH Client runtime; the QR generator is vendored with its license.

## Requirements

- DSH Desktop `0.3.0-rc.3` (tested on Windows; other platforms may work but are untested).
- The computer running DSH and the device opening it are on the same local network, e.g. the same Wi‑Fi.
- A modern browser on the phone/other computer (Fetch, WebSocket and ES modules).
- The computer firewall lets the chosen port accept inbound traffic on the **private network** profile.

## Install

This is a local DSH bundle. There is no `npm install`/`pnpm install` step (it has no runtime dependencies).

1. Clone the repository:

   ```sh
   git clone https://github.com/yc-only/dsh-lan-access.git
   cd dsh-lan-access
   ```

2. In DSH, open the plugin manager (**Plugins → Add plugin**), choose **install from local directory**, and point it at the cloned `dsh-lan-access` folder. Enable the bundle.
   When using DSH's `plugin_manager` tool, pass the absolute folder path as the `install_bundle` target.
3. The plugin row id is `lan-access`. No build step is required.

> Installing from a local directory is the path verified on DSH Desktop `0.3.0-rc.3`. For Git-URL installation, follow the instructions of your DSH version's plugin manager.

## Usage

1. Make sure DSH is running on the computer.
2. In DSH on the computer, open **account menu (bottom-left avatar) → Settings → LAN access**.
3. The page picks a LAN IPv4 address and creates a one-time sign-in QR code. The URL has the form `http://<LAN-IP>:3280/` (the port is configurable).
4. Connect the phone to the same Wi‑Fi and scan the QR code with the camera or browser. After verification the phone opens DSH.
5. Browse workspaces and sessions on the phone — it is the same DSH as on the desktop. An unused QR code remains available until it expires; reopening Settings automatically creates a fresh one when needed.

Actions on the page:

| Action | Effect |
|---|---|
| **Copy address** | Copies the LAN address without sign-in credentials. Opening that clean address only shows a "scan again" notice. |
| **Copy sign-in link** | Copies a link containing a one-time sign-in code. It is equivalent to the QR code — **do not forward it**. |
| **Refresh code / Create new QR code** | Replaces any unused invitation with a fresh one. |
| **Revoke all LAN sign-ins** | Requires confirmation. Immediately revokes every browser session and invalidates the current QR code. The desktop's own sign-in is not affected. |

If phone sign-in fails, generate a fresh QR code and scan it again. Do not edit or reuse an old sign-in code.

## Configuration

In the active DSH profile's `cordis.patch.yml`, override the `lan-access` row's `config`:

```yaml
- id: lan-access
  name: '@local/dsh-lan-access'
  config:
    lanHost: auto              # or a concrete private IPv4, e.g. 192.168.1.20
    port: 3280                 # port used by the phone; 0 lets the OS choose
    inviteLifetimeMs: 120000   # one-time QR lifetime (10000–3600000 ms)
    sessionMaxAgeDays: 30      # absolute LAN browser session lifetime (1–365 days)
```

| Field | Default | Meaning |
|---|---|---|
| `lanHost` | `auto` | Picks a private IPv4 address on a physical interface, or a concrete private IPv4 (`10.x.x.x`, `172.16–31.x.x`, `192.168.x.x`). Host names, wildcard addresses and public addresses are rejected. |
| `port` | `3280` | TCP port of the LAN gateway. `0` lets the OS assign a temporary port; mainly useful for tests. |
| `inviteLifetimeMs` | `120000` | Time from QR creation until it expires. |
| `sessionMaxAgeDays` | `30` | Absolute lifetime of a browser session cookie and gateway session. |

After editing, turn the plugin off and on again in the Plugins page (or restart DSH) so the gateway reads the new configuration and rebinds. `lanHost: auto` detects the address again on reload; if your router changes the computer's DHCP address often, reserve a fixed address on the router or pin `lanHost`.

If `port` is occupied, the plugin stays enabled and Settings shows the startup error; pick a free port and reload. The same applies to an invalid `lanHost` or when `auto` finds no usable private address.

## Security boundary

Read these limits before enabling it:

- **Private network only.** The gateway binds one private IPv4 address. It rejects non-private peers, mismatched `Host`, cross-site `Origin`/`Referer`, and strips forwarding headers (`X-Forwarded-*`, `Forwarded`, `CF-Connecting-IP`, etc.). Unauthenticated requests can only see an instruction page, not DSH content.
- **One-time invitations.** The QR sign-in code is 24 random bytes and lives in the URL fragment (never sent to a server as part of the URL); the landing page redeems it with a same-origin POST. It is invalid after a successful exchange and a new code replaces an unused old one. Sign-in URLs are never logged.
- **Browser sessions.** A successful exchange sets a 256-bit random opaque session cookie with `HttpOnly; SameSite=Lax; Path=/`. Sessions live only in DSH process memory and have an absolute lifetime of 30 days by default.
- **Owner access.** For an authenticated request, the gateway strips any client-supplied internal grant header and attaches a random in-process grant. The Host's DSH connection authentication provider maps that grant to an **owner** peer. The phone therefore has the same owner authority as the desktop — there is **no read-only role or multi-user isolation**. Only scan on devices you trust.
- **Plain HTTP on the LAN.** Codes, cookies and DSH content are not encrypted over Wi‑Fi. Use it only on trusted home/office private networks, never public Wi‑Fi. This plugin is not a TLS terminator or an internet tunnel.
- **Session count is not online presence.** "Signed-in sessions" counts unexpired gateway sessions. A closed browser still counts until its session expires or is revoked. Individual-device revocation is not offered.
- **Lifecycle.** Disabling/removing or reloading the plugin, or restarting DSH, clears all gateway sessions and unused invitations. "Revoke all LAN sign-ins" clears sessions, invalidates the current invitation and closes existing WebSockets immediately.
- **Privacy.** The plugin contains no telemetry, analytics, external scripts or upload logic; QR codes are generated locally. It forwards LAN HTTP requests to the local DSH Host. Whether DSH later contacts external models, tools or sites depends on your DSH configuration, as it always does.

See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Limitations

- **No internet exposure.** There is no relay, tunnel, port mapping, certificate management or public-URL setting. For access outside your LAN, use a VPN or a proper HTTPS reverse-proxy setup — do not expose this gateway port to the internet.
- **Single-user plugin.** Every signed-in browser receives owner access. There are no per-device roles, read-only guests or audit logs.
- **Tight DSH version coupling.** It relies on DSH `0.3.0-rc.3` owner `connection.createPeer`, Connection RPC and plugin config interfaces; newer DSH releases may change them.
- **Third-party loopback fences.** Some third-party plugins restrict HTTP routes to loopback-only requests. The gateway adds same-origin Fetch Metadata to authenticated requests, which makes common cases (for example the task board) work, but not every third-party plugin is guaranteed; check that plugin's local-only restriction if you see a 403.
- **One LAN address.** `auto` chooses one private IPv4 address on one physical interface. Multi-subnet/VPN setups can pin `lanHost`.

## Troubleshooting

- **The phone cannot open the address.** Make sure both devices are on the same subnet (not merely the same Wi‑Fi name); disable phone VPN/hotspot or the router's client/AP isolation; confirm DSH is running. On Windows, allow **private networks** when the firewall asks and permit inbound TCP on the chosen port (default `3280`).
- **"Sign-in code invalid or expired".** Codes expire after 2 minutes by default and work once. Refresh the QR code in desktop Settings and scan again. If the page says it cannot reach DSH, check that the computer is awake, DSH is running and both devices are still on the same LAN.
- **The IP address changed.** Reload the plugin with `lanHost: auto`, or configure a fixed private IPv4. The phone URL changes too, so sign in again.
- **The gateway failed to start.** Read the error shown in Settings (usually a busy port or invalid `lanHost`), change `port`/`lanHost`, then toggle the plugin or restart DSH.
- **The phone page freezes after "Revoke all LAN sign-ins".** Its session is gone; the next request will ask it to sign in again. Generate a new QR code on the desktop and scan it on the phone.
- **The desktop window.** It does not use the gateway. Revoking LAN sign-ins does not sign the desktop out.

## How it works

```mermaid
flowchart LR
    A[Phone / another computer<br/>same private LAN] -->|HTTP + gateway cookie| B[LAN gateway<br/>private IPv4:3280]
    B -->|validate peer / Host / Origin / session<br/>attach internal random grant| C[DSH Host WebServer<br/>127.0.0.1: ephemeral port]
    C --> D[Same DSH Host<br/>workspaces · sessions · WebSocket streams]
    B -.->|one-time QR redemption<br/>fragment stays in the browser| A
```

The Host gateway proxies validated HTTP and WebSocket traffic back to DSH's own loopback Web listener, rewriting `Host`/`Origin` to the loopback authority and rewriting loopback `Location` redirects back to the LAN address. Authenticated requests carry a per-login random grant that exists only in gateway memory; DSH's Connection authentication provider maps it to the matching `owner` Peer. Because it reuses DSH's existing Host, session log and WebSocket gateway, a message, tool run or background update on either side reaches the other through the same live stream.

DSH cookies issued for the loopback authority are not forwarded to the browser; the LAN browser authenticates only through the gateway's own one-time code and `HttpOnly` session.

## Repository layout

```text
dsh-lan-access/
├── index.js                 # Host entry: config, gateway lifecycle, auth provider, RPC
├── gateway.js               # LAN HTTP/WebSocket reverse gateway and sessions
├── pages.js                 # Signed-out and QR redemption pages (local HTML/CSS/JS)
├── qr.js                    # QR matrix wrapper
├── client.js                # DSH Client: Settings page and nav icon
├── cordis.patch.yml         # DSH bundle patch and defaults
├── locale/                  # Chinese/English plugin-manager metadata
├── vendor/                  # vendored qrcode-generator (MIT, see NOTICE.md)
├── icon.svg                 # Plugin icon
├── README.md / README.en.md
├── SECURITY.md
├── CONTRIBUTING.md
├── NOTICE.md / LICENSE
└── .gitignore
```

## Development

There is no build step and no dependency install:

```sh
node --check index.js
node --check gateway.js
node --check pages.js
node --check qr.js
node --check client.js
```

`client.js` uses DSH's `window.__ModuleLoader__` factory format and therefore runs only inside the DSH Client runtime; the other Host files can be syntax-checked with Node.js. After editing a locally linked plugin, disable and re-enable it in the DSH Plugins page (or restart DSH) so the Host modules and Client bundle reload.

The repository does not currently include automated test scripts. Before sending a change, run the syntax checks above and follow the checklist in [CONTRIBUTING.md](CONTRIBUTING.md) against a real DSH profile. Issues and pull requests are welcome; report security problems privately as described in [SECURITY.md](SECURITY.md).

## License and acknowledgements

Released under the [MIT License](LICENSE).

QR matrices are generated by the vendored [qrcode-generator](https://www.npmjs.com/package/qrcode-generator) 1.4.4 (MIT); see [NOTICE.md](NOTICE.md) for its copyright and license text. DeepSeek Harness and its names/logos belong to their respective owners. This is an independent community plugin, not an official DeepSeek project.
