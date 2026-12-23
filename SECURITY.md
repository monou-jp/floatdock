# Security Policy

## Supported Versions

| Version | Supported |
| ------- | :-------: |
| 1.1.x   | ✅ |
| < 1.1   | ❌ |

## Reporting a Vulnerability

脆弱性を発見された場合は、公開 Issue ではなく、GitHub の
[Private vulnerability reporting](https://github.com/monou-jp/floatdock/security/advisories/new)
または [https://monou.jp/contact](https://monou.jp/contact) からご連絡ください。

可能であれば以下をお知らせください。

- 影響するバージョン
- 再現手順（設定値・ブラウザ）
- 想定される影響

## Security notes for users

- floatdock はリンクとして `http:` / `https:` / `tel:` / `mailto:` / `sms:`（およびページ自身のプロトコル）のみ許可します。`allowedProtocols` を広げる場合は、信頼できない値が設定に入らないようにしてください。
- ラベル等のテキストは `textContent` で挿入されるため HTML として解釈されません。
- CSP で `style-src` を制限している場合は、`<script nonce="...">` で読み込むか `cspNonce` を指定してください。
