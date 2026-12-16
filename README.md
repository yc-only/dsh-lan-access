# dsh-lan-access

**在局域网里，用手机或另一台电脑打开电脑上正在运行的 DeepSeek Harness Web。**

[English](README.en.md) · [安全策略](SECURITY.md) · [贡献指南](CONTRIBUTING.md) · [MIT License](LICENSE)

`dsh-lan-access` 是一个独立的 DeepSeek Harness（DSH）插件。它给当前 DSH Host 增加一个只对私有局域网开放的入口：手机扫码后看到的**工作区、会话、任务状态和实时消息，就是电脑端正在使用的那一份**。不是投屏，也不是把历史记录同步到另一台设备；不存在第二份会话数据。

> **状态**：在 Windows 上的 DSH Desktop `0.3.0-rc.3` 验证。DSH 插件 API 仍在快速迭代，升级 DSH 后请重新验证兼容性。

## 功能

- **同一个 Host**：手机和电脑共用工作区、会话日志、后台任务和 WebSocket 实时流。在任一端打开同一个会话，看到的内容一致。
- **一次性二维码登录**：设置页生成短时有效的登录二维码；登录码默认 2 分钟过期、只能成功使用一次。
- **只监听私有局域网地址**：绑定一个具体的私有 IPv4 地址，不监听 `0.0.0.0`，不修改 DSH 原本只监听本机的 Web 服务器。
- **严格入口校验**：校验来源地址、`Host`、`Origin`、同源 Fetch Metadata 和网关自身的 `HttpOnly` 会话；WebSocket 同样受保护。
- **开箱即用的设置界面**：在 DSH 设置中加入「局域网访问」页面，显示地址、二维码、有效期和已登录会话数，支持撤销所有局域网登录。
- **没有运行时 npm 依赖**：Host 与 Client 只使用 Node 内置模块和 DSH 已有的 Client 运行环境；二维码生成库已内置并注明许可证。

## 环境要求

- DSH Desktop `0.3.0-rc.3`（Windows 实测；其他系统可能可用，但未验证）。
- 运行 DSH 的电脑与要访问它的手机/电脑位于同一局域网，例如连接到同一个 Wi‑Fi。
- 手机或另一台电脑使用现代浏览器（支持 Fetch、WebSocket 与 ES modules）。
- 电脑端防火墙允许该端口在**专用网络**中入站。

## 安装

插件以本地 bundle 方式安装，不需要执行 `npm install` 或 `pnpm install`（仓库没有运行时依赖）。

1. 克隆仓库：

   ```sh
   git clone https://github.com/yc-only/dsh-lan-access.git
   cd dsh-lan-access
   ```

2. 打开 DSH 的插件管理页面（**插件 → 添加插件**），选择「从本地目录安装」，指向克隆下来的 `dsh-lan-access` 目录并启用。
   通过 DSH 的 `plugin_manager` 工具安装时，把该目录的绝对路径作为 `install_bundle` 的 target。
3. 启用后插件以 `lan-access` 作为 row id；无需额外安装包或构建步骤。

> 只使用**本地目录**安装方式已在 DSH Desktop `0.3.0-rc.3` 验证。若通过 Git URL 安装，请遵循 DSH 当前版本插件管理器的说明。

## 使用

1. 确认电脑上的 DSH 正在运行。
2. 打开电脑端 DSH 的 **账号菜单（左下角头像）→ 设置 → 局域网访问**。
3. 页面会自动选择局域网 IPv4 地址并生成一次性登录二维码。示例格式为 `http://<本机局域网 IP>:3280/`（端口可配置）。
4. 让手机连接同一个 Wi‑Fi，用相机或浏览器扫描二维码。验证成功后手机会跳转到 DSH。
5. 在手机端使用工作区与会话列表即可；这里就是电脑端的 DSH。关闭设置页后，未使用的二维码仍会保留到过期；重新打开设置页时会自动生成新的二维码。

页面上的三个操作：

| 操作 | 作用 |
|---|---|
| **复制地址** | 复制不含登录凭据的局域网地址。直接访问该地址只能看到「请重新扫码」的提示页。 |
| **复制登录链接** | 复制与二维码等价、含一次性登录码的链接。**不要转发**。 |
| **刷新二维码 / 生成新二维码** | 作废此前的未使用二维码并生成新的。 |
| **撤销所有局域网登录** | 需要二次确认；会立即撤销所有浏览器会话并作废当前二维码，电脑端自己的登录不受影响。 |

手机端扫码失败时，重新生成一个二维码再扫；不要重复使用旧二维码或手工拼改链接。

## 配置

在正在使用的 DSH profile 中，找到 `cordis.patch.yml`，覆盖 `lan-access` 这一行的 `config`（或添加下面这段）：

```yaml
- id: lan-access
  name: '@local/dsh-lan-access'
  config:
    lanHost: auto              # 或本机具体私有 IPv4，例如 192.168.1.20
    port: 3280                 # 手机访问端口；0 表示由系统分配
    inviteLifetimeMs: 120000   # 一次性二维码有效期（10000–3600000 毫秒）
    sessionMaxAgeDays: 30      # 局域网登录会话有效期（1–365 天）
```

| 字段 | 默认值 | 说明 |
|---|---|---|
| `lanHost` | `auto` | 自动选择物理网卡上的私有 IPv4 地址；也可填具体私有 IPv4（`10.x.x.x`、`172.16–31.x.x`、`192.168.x.x`）。不接受域名、通配地址或公网地址。 |
| `port` | `3280` | 局域网网关的 TCP 端口。`0` 会临时分配端口，通常只用于测试。 |
| `inviteLifetimeMs` | `120000` | 一次性二维码从创建到过期的时长。 |
| `sessionMaxAgeDays` | `30` | 浏览器会话 Cookie 与对应网关会话的绝对有效期。 |

修改配置后，在插件页面关闭再启用「局域网访问」，或重启 DSH，让网关重新读取配置并开始监听。`lanHost: auto` 在重新加载时会重新检测地址；如果 IP 由路由器 DHCP 经常变化，建议在路由器上为电脑保留固定地址，或在确认当前地址后固定配置 `lanHost`。

如果 `port` 已被占用，插件仍会保持启用，设置页会显示启动错误；改一个空闲端口并重载插件即可。`lanHost` 无效或 `auto` 找不到可用私有地址时同理。

## 安全边界

请先理解以下限制，再决定是否开启：

- **仅限私有网络**：网关只绑定一个私有 IPv4 地址，拒绝非私有来源、不匹配的 `Host`、跨站 `Origin` 与 `Referer`；请求里的 `X-Forwarded-*`、`Forwarded`、`CF-Connecting-IP` 等转发头会被丢弃。未认证请求只能看到说明页，不能读取 DSH 内容。
- **一次性登录码**：二维码中的登录码由 24 字节随机数生成，只放在 URL fragment 里（不会作为 HTTP 请求发送给服务器）；扫描页通过同源 POST 兑换它。成功兑换后立即失效，新的二维码会替换旧的。二维码永远不会写入日志。
- **浏览器会话**：兑换成功后网关签发 256 位随机会话 Cookie，带 `HttpOnly; SameSite=Lax; Path=/`。会话只保存在 DSH 进程内存中，默认 30 天绝对过期。
- **所有者权限**：收到已认证请求时，网关会去掉客户端自带的内部 grant 头，再附加一个只存在于进程内的随机 grant；Host 侧的 DSH 登录验证提供者把它映射为一个 `owner` 对等方。也就是说，手机浏览器拥有与电脑端同等的所有者权限，**不是只读、不是多用户隔离**。只在自己信任的设备上扫码。
- **局域网 HTTP 不加密**：登录码、Cookie 和 DSH 内容在 Wi‑Fi 链路上都是明文。请只在可信的家庭或办公私有网络中使用，不要在公共 Wi‑Fi 开启。此插件不是 HTTPS 终结器，也不是公网穿透工具。
- **会话不统计在线状态**：设置页的「已登录会话」数表示尚未过期的网关登录会话数量；即使浏览器已关闭，只要会话尚未过期或撤销，它仍会被计数。目前不支持查看或单独撤销某一台设备。
- **生命周期**：禁用/卸载插件、重载插件代码或重启 DSH 会清除全部网关会话与未使用二维码；需要重新扫码。设置页的「撤销所有局域网登录」会立即清除会话、作废当前二维码并断开现有 WebSocket。
- **隐私**：插件本身不包含遥测、分析、外部脚本或对外上传逻辑，二维码在本地生成。它只把你经局域网的 HTTP 请求转发到本机 DSH；这些请求随后是否会访问外部模型、工具或网站，取决于你的 DSH 配置和使用方式。

完整安全策略与漏洞报告方式见 [SECURITY.md](SECURITY.md)。

## 适用边界与已知限制

- **不能跨公网使用**：没有中继、穿透、端口映射、TLS 证书管理或公网 URL 配置。需要远程访问时请使用 VPN 或带 HTTPS 的正式反向代理方案，不要直接把本网关端口暴露到公网。
- **单用户插件**：所有已登录浏览器共享所有者权限。没有按设备分权、只读访客或审计日志。
- **DSH 版本耦合**：依赖 DSH `0.3.0-rc.3` 的 owner `connection.createPeer`、Connection RPC 与插件配置接口；新版本 DSH 可能调整这些接口。
- **第三方插件的本机校验**：有些第三方插件把 HTTP 路由限制为「仅本机回环」。网关会为已认证请求补充同源 Fetch Metadata，常见情况（例如任务看板）可以工作，但无法保证所有第三方插件都兼容；如遇到 403，请先确认是否来自该插件的本机限制。
- **仅一个局域网地址**：`auto` 选择一块物理网卡上的一个私有 IPv4 地址；多网段或 VPN 场景可在配置中固定 `lanHost`。

## 故障排查

- **手机打不开地址**：确认手机和电脑连接同一网段（不只是同名 Wi‑Fi），关闭手机的 VPN/热点或路由器的「AP 隔离」；确认 DSH 正在运行。Windows 首次监听时请在防火墙提示中允许**专用网络**，或按需放行入站 TCP 端口（默认 `3280`）。
- **提示登录码无效或已过期**：二维码默认 2 分钟过期且只能使用一次。在电脑端设置页刷新二维码，再重新扫码。如果页面提示无法连接 DSH，检查电脑是否休眠、DSH 是否仍在运行以及两台设备是否仍在同一局域网。
- **IP 地址变了**：让 `lanHost: auto` 在重载插件时重新检测，或者直接配置一个固定的私有 IPv4 地址。手机端地址也随之变化，需要重新扫码。
- **页面提示网关启动失败**：看设置页显示的错误（常见是端口被占用或 `lanHost` 无效）。修改 `port` / `lanHost`，然后关闭再启用插件或重启 DSH。
- **点了「撤销所有局域网登录」后手机页面不动**：该手机会话已经被撤销；下一次请求会被要求重新扫码。请在电脑端重新生成二维码，并在这台手机上重新扫码。
- **电脑端自己的窗口**：电脑上的 DSH 不经过这个网关。撤销局域网登录不会让电脑端退出。

## 工作原理

```mermaid
flowchart LR
    A[手机 / 另一台电脑<br/>同一私有局域网] -->|HTTP + 网关 Cookie| B[LAN gateway<br/>私有 IPv4:3280]
    B -->|校验来源 / Host / Origin / 会话<br/>附加内部随机 grant| C[DSH Host WebServer<br/>127.0.0.1: 随机端口]
    C --> D[同一个 DSH Host<br/>工作区 · 会话 · WebSocket 实时流]
    B -.->|一次性二维码兑换<br/>仅存于 URL fragment| A
```

Host 端的网关把通过校验的 HTTP 与 WebSocket 连接代理回 DSH 自己的回环 Web 监听；`Host`/`Origin` 被改写成 DSH 的回环来源，`Location` 重定向会被改回局域网地址。已认证请求会携带一个每次登录随机生成、只存在于网关内存中的 grant 头；DSH 的 Connection 登录验证提供者用该 grant 找到对应的 `owner` Peer。因为复用的是 DSH 已有的 Host、会话日志和 WebSocket 网关，所以任何一端新建消息、运行工具或更新后台任务，另一端都会通过现有实时流看到变化。

网关不把 DSH 针对回环来源签发的 Cookie 透传给浏览器；局域网浏览器的认证完全由网关自己的一次性登录码和 `HttpOnly` 会话负责。

## 仓库结构

```text
dsh-lan-access/
├── index.js                 # Host 入口：配置、网关生命周期、认证提供者、RPC
├── gateway.js               # 局域网 HTTP/WebSocket 反向网关与会话管理
├── pages.js                 # 未认证提示页、二维码兑换页（本地 HTML/CSS/JS）
├── qr.js                    # 二维码矩阵生成封装
├── client.js                # DSH Client：设置页面与导航图标
├── cordis.patch.yml         # DSH bundle patch 与默认配置
├── locale/                  # 插件管理器的中英文显示元数据
├── vendor/                  # 内置 qrcode-generator（MIT，见 NOTICE.md）
├── icon.svg                 # 插件图标
├── README.md / README.en.md
├── SECURITY.md
├── CONTRIBUTING.md
├── NOTICE.md / LICENSE
└── .gitignore
```

## 开发

没有构建步骤，也不需要安装依赖：

```sh
node --check index.js
node --check gateway.js
node --check pages.js
node --check qr.js
node --check client.js
```

`client.js` 按 DSH 的 `window.__ModuleLoader__` 工厂格式加载，因此只能在 DSH Client 运行时里执行；其余 Host 文件可由 Node.js 直接做语法检查。修改本地链接安装的插件后，在 DSH 插件页面关闭再启用该插件（或重启 DSH），使 Host 模块与 Client bundle 重新加载。

目前仓库不包含自动化测试脚本。提交改动前请至少执行上面的语法检查，并按 [CONTRIBUTING.md](CONTRIBUTING.md) 的检查清单在真实 DSH 环境中验证。欢迎提交改进或问题报告；涉及安全问题的内容请走私密报告渠道，见 [SECURITY.md](SECURITY.md)。

## 许可证与致谢

本项目以 [MIT License](LICENSE) 发布。

二维码矩阵由内置的 [qrcode-generator](https://www.npmjs.com/package/qrcode-generator) 1.4.4 生成，同样为 MIT 许可；版权与许可文本见 [NOTICE.md](NOTICE.md)。DeepSeek Harness 及其名称、标识归其各自权利人所有；本项目是独立的社区插件，并非 DeepSeek 官方项目。
