# Security policy

## Reporting a vulnerability

Please **do not** open a public issue for a vulnerability, and never post a
real sign-in QR code, invite URL, session cookie, or full log containing them.
Use the repository's **Security → Report a vulnerability** form (GitHub private
vulnerability reporting) instead.

Include the affected version, steps to reproduce, the impact, and any
suggested mitigation. Please allow time for a fix before public disclosure.

## Security model in brief

- The gateway listens on one private IPv4 address only; it is not an internet
  tunnel or a TLS terminator.
- LAN sign-in uses single-use, short-lived invitations and opaque HttpOnly
  browser sessions. After authentication, the gateway attaches a random
  internal grant that the Host maps to an **owner** DSH peer.
- The gateway is intended for trusted private networks. Plain HTTP does not
  protect cookies or content from someone who can observe the LAN traffic.
- The Settings page can revoke every LAN sign-in. Reloading the plugin or
  restarting DSH also clears all in-memory LAN sessions and invitations.

See [README.md](README.md#安全边界) for the full security notes and limitations.
