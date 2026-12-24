# Changelog

このプロジェクトの主な変更点を記録します。
形式は [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/) に準拠し、バージョン番号は [Semantic Versioning](https://semver.org/lang/ja/) に従います。

## [Unreleased]

## [1.1.1] - 2026-12-24

### Fixed
- デモページ（GitHub Pages）が `../floatdock.js` を参照して 404 になっていた問題を修正。`docs/floatdock.js` にコピーを置き、それを読み込むように変更（jsDelivr へのフォールバックは廃止）
- デモページに favicon（`docs/favicon.svg`）を追加し、`/favicon.ico` の 404 を解消

### Added
- `npm run sync-docs`: `floatdock.js` を `docs/` にコピー。`npm test` で同期チェックも実施

## [1.1.0] - 2026-12-23

### Added
- `window.FLOATDOCK_CONFIG` による設定の上書きに対応（優先順位: `DEFAULTS` < ファイル内 `CONFIG` < `window.FLOATDOCK_CONFIG` < `FloatDock.update(config)`）
- `excludePaths`: 表示しないページを指定（完全一致 / `"/path/*"` 前方一致 / 正規表現）
- クリック計測
  - `window` に `floatdock:click` イベント（`CustomEvent`、`detail: { id, mode, label, url }`）を発火。`preventDefault()` で遷移キャンセル可
  - `onClick(detail, event)` コールバック（`false` を返すと遷移キャンセル）
  - `analytics.dataLayer` / `analytics.gtag` で GTM・GA4 へ `floatdock_click` を送信
  - 各ボタンに `id` 設定と `data-floatdock-id` 属性
- 公開 API `window.FloatDock`: `update(config)` / `refresh()` / `hide()` / `show()` / `openMenu()` / `closeMenu()` / `destroy()` / `getConfig()` / `version`
- PC でも `bottom-bar` / `expand-fab` を選択可能に。全デバイスで `none`（非表示）を追加
- `desktopFloating` に `bg` / `color` / `icon` / `scheme` / `ariaLabel` を追加
- `hideOnScroll.showAtBottom` / `bottomThreshold`: ページ最下部付近では必ず表示
- `mobileBottomBar.reserveSpace` / `ariaLabel`、`mobileFloating.ariaLabel` / `scheme`、`mobileExpandFab.mainLabel` / `closeOnEscape`
- `allowedProtocols`: リンクとして許可するプロトコルの指定
- `cspNonce`: 注入する `<style>` の nonce（省略時は `<script nonce>` の値を自動使用）
- アイコン `map` / `home`
- `prefers-reduced-motion` でアニメーション無効化、印刷時は非表示
- 自動テスト（`npm test`）

### Changed
- リンクを JavaScript で遷移させる方式から、ネイティブの `<a target>` による遷移に変更（Ctrl+クリック・長押しメニューなどが使えるように）
- 画面幅の変化でウィジェットを作り直すのは、表示モードが変わったときだけに変更
- ファイル内 `CONFIG` の既定値を作者の URL からサンプル値（`https://lin.ee/xxxxxxx` 等）に変更
- 隠れる方向は「要素の配置（上/下）」で決まるように変更
- 全要素を `#lw-root` 内に配置するよう変更
- `window.LineWidget` は `window.FloatDock` のエイリアスに（後方互換）

### Fixed
- README 記載の `window.FLOATDOCK_CONFIG` が実際には読み込まれていなかった
- ゆっくりスクロールすると `minDelta` に届かず、いつまでも隠れなかった
- スマホのアドレスバー伸縮（resize）のたびに DOM が作り直され、ちらつき・展開メニューが閉じる
- `hideDirection: "up"` のとき、下部の要素が上方向へ隠れていた
- 隠れている間もボタンがクリック・キーボードフォーカスできた
- expand-fab: メインボタンの位置ずれ、項目全体に四角い影が付く、ラベル無しで空の吹き出しが出る、左配置・上配置でのレイアウト崩れ、有効な項目が無くてもボタンが出る
- 展開メニューの外側タップ時に `stopPropagation` でページ側のクリック処理を止めていた
- スクリプトの二重読み込みでウィジェットが重複表示された
- デモページ（GitHub Pages）で `../floatdock.js` が 404 となり、実ウィジェットが読み込まれていなかった

### Security
- `javascript:` / `data:` など許可されていないプロトコルの URL をブロック
- SVG アイコン生成で `innerHTML` と文字列連結を廃止し、DOM API で生成
- 設定値（`zIndex` / `theme.*` など）を CSS テキストへ文字列連結せず、CSS 変数・CSSOM 経由で適用
- 設定マージ時に `__proto__` / `constructor` / `prototype` キーを無視し、ユーザーの設定オブジェクトを変更しないように

### Accessibility
- 展開メニューに `aria-expanded` / `aria-controls`、Esc キーで閉じる
- `outline: none` を廃止し、`:focus-visible` のフォーカスリングを追加
- リンクに付いていた不適切な `role="button"` を削除、固定文言だった `aria-label` を設定可能に

## [1.0.3] - 2026-01-30
### Changed
- README のデモ URL を修正

## [1.0.2] - 2026-01-30
### Added
- BSD-3-Clause ライセンスヘッダーを追加

## [1.0.1] - 2026-01-30
### Changed
- README を修正

## [1.0.0] - 2026-01-30
### Added
- 初回リリース
- PC: フローティング / スマホ: `bottom-bar`・`floating`・`expand-fab`
- スクロール時に隠す機能

[Unreleased]: https://github.com/monou-jp/floatdock/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/monou-jp/floatdock/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/monou-jp/floatdock/compare/1bf3acb...v1.1.0
[1.0.3]: https://github.com/monou-jp/floatdock/commit/1bf3acb
[1.0.2]: https://github.com/monou-jp/floatdock/commit/80bac6c
[1.0.1]: https://github.com/monou-jp/floatdock/commit/6922a24
[1.0.0]: https://github.com/monou-jp/floatdock/commit/5b5e9d7
