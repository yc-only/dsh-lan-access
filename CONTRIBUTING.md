# Contributing

Thanks for considering a contribution.

1. Open an issue for behaviour changes or larger design changes first.
2. Keep the security boundary intact: private IPv4 bind only, strict Host /
   Origin / session checks, one-use invitations, no wildcard listener, and no
   forwarding of client-supplied internal grant headers.
3. Match the existing style: Host code uses Node built-ins only; the Client is
   a plain `window.__ModuleLoader__` bundle with no Harness UI package imports.
4. Run at least:

   ```sh
   node --check index.js
   node --check gateway.js
   node --check pages.js
   node --check qr.js
   node --check client.js
   ```

5. Test in a real DSH profile, including the unauthenticated access page, QR
   sign-in, the Settings page, a workspace/session, and the invalid/expired
   invitation paths. Do not commit test artifacts, real LAN addresses, device
   names, cookies, invite URLs, or screenshots of your workspace.
6. Keep locale resources (`locale/*.json` and the Client dictionaries) in sync.
