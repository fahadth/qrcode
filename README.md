# QR Studio

Free, private QR code generator. Everything runs in the browser.

**Live:** https://qrcode.mizugo.xyz

## Features
- Link, Text, Email (subject + message), Wi-Fi (WPA/WEP/open, special characters escaped)
- Custom colors with a low-contrast warning
- Quiet-zone control; 1000×1000 PNG download
- No CDN at runtime: QR library bundled at `dist/vendor/qrcode.min.js` (qrcode 1.4.4)

## Layout
```
dist/                 the whole site (served as-is)
  index.html
  favicon.svg
  vendor/qrcode.min.js
docker-compose.yml    nginx container behind the server's Traefik proxy
tests/live.test.js    end-to-end test against the live site
```

## Deploy
The site runs on this server (65.21.25.122). DNS `qrcode.mizugo.xyz` → that IP.
Traefik (network `proxy`) routes the domain and issues the Let's Encrypt cert.

```
docker compose up -d     # start / recreate
```
`dist/` is mounted read-only, so edits to it go live immediately.

## Test
```
npm install
npm run test:live                        # tests https://qrcode.mizugo.xyz
SITE_URL=http://localhost:8080/ npm run test:live
```
The test generates every QR type, decodes each image and compares it with the expected value. It also checks the contrast warning, the too-long error, the download, and page errors.
