# floatdock

Tiny CTA widget for existing websites.

`floatdock` は、既存のウェブサイトに 1 行のスクリプトタグを追加するだけで、フローティングボタンやボトムバーなどの CTA（Call To Action）UI を表示できる軽量な JavaScript ライブラリです。

## 特徴

- **1 ファイルで完結**: 依存ライブラリなし、設定込みで 1 ファイルの JavaScript を読み込むだけ。
- **マルチデバイス対応**: PC ではフローティング、スマホではボトムバーや拡張 FAB など、デバイスごとに最適な表示を選択可能。
- **スクロール追従**: スクロールに合わせて表示・非表示を切り替え可能（設定で変更可）。
- **カスタマイズ性**: 色、アイコン、リンク先、表示位置、表示しないページなどを詳細に設定可能。
- **計測対応**: クリック時にイベントを発火。GTM（dataLayer）/ gtag への送信もワンタッチ。
- **安全・アクセシブル**: `javascript:` などの危険な URL をブロック、`innerHTML` 不使用、CSP nonce 対応、キーボード操作・スクリーンリーダー対応。

## 使い方

1. `floatdock.js` を自身のサーバーにアップロードします。
2. 表示させたい HTML の `<head>` 内（`defer` 付き）または `<body>` 終了タグ直前で読み込みます。

```html
<script src="path/to/floatdock.js" defer></script>
```

> **Note**
> `floatdock.js` 内の `CONFIG` にはサンプル値（`https://lin.ee/xxxxxxx` など）が入っています。
> 必ず自分の URL に書き換えるか、`window.FLOATDOCK_CONFIG` で上書きしてください。

## デモ

以下のURLより、実際の動作を確認できるデモページをご覧いただけます。

[https://monou-jp.github.io/floatdock/](https://monou-jp.github.io/floatdock/)

ローカルで確認する場合は、`docs/index.html` をブラウザで開いてください。

## 機能・設定の詳細

### 表示モード
デバイスごとに以下の表示モードを選択できます（`display.desktop` / `display.mobile`）。

| モード | 説明 | PC | スマホ |
| --- | --- | :---: | :---: |
| `floating` | 画面端に常駐するボタン（PC は横長、スマホは丸/角丸） | ✅ (既定) | ✅ |
| `bottom-bar` | 画面下部に固定される 2 ボタンのバー | ✅ | ✅ (既定) |
| `expand-fab` | タップするとメニューが展開するアクションボタン | ✅ | ✅ |
| `none` | 表示しない | ✅ | ✅ |

スマホ判定は `window.innerWidth < breakpoint` で行い、画面幅の変化でモードが変わったときだけ作り直します。

### スクロール時の挙動
- **スクロールで隠す**: 下スクロール（または上スクロール）時にウィジェットを自動的に隠し、コンテンツの閲覧を邪魔しません。
- **最上部・最下部で表示**: ページ最上部／最下部付近では必ず表示させることができます（`showAtTop` / `showAtBottom`）。
- `prefers-reduced-motion` が有効な環境ではアニメーションを無効化します。印刷時は非表示になります。

### 設定方法
`floatdock.js` 内の `CONFIG` オブジェクトを直接編集するか、スクリプトを読み込む前に `window.FLOATDOCK_CONFIG` を定義することで上書き設定が可能です。

優先順位: `DEFAULTS` < `CONFIG`（ファイル内） < `window.FLOATDOCK_CONFIG` < `FloatDock.update(config)`

```javascript
window.FLOATDOCK_CONFIG = {
    lineUrl: "https://lin.ee/your-id",
    contactUrl: "/contact",
    display: {
        mobile: "expand-fab"
    },
    excludePaths: ["/contact", "/thanks/*"]
};
```

主な設定項目：

| キー | 説明 |
| --- | --- |
| `zIndex` | ウィジェットの重なり順 |
| `breakpoint` | スマホとPCを切り替える画面幅（px 未満がスマホ） |
| `lineUrl` / `contactUrl` | 各ボタンの URL が空のときに使われる既定リンク |
| `display` | デバイスごとの表示モード |
| `excludePaths` | 表示しないページ。`"/contact"`（完全一致）、`"/blog/*"`（前方一致）、正規表現 `/^\/lp/` が使えます |
| `hideOnScroll` | スクロール追随設定（`enabled`, `hideDirection`, `hideAfter`, `minDelta`, `showAtTop`, `showAtBottom`, `animationMs` など） |
| `desktopFloating` | PC フローティングの文言・色（`bg` / `color`）・アイコン・位置・サイズ |
| `mobileBottomBar` | ボトムバーの左右ボタン（`left` / `right`）、高さ、safe-area、`reserveSpace`（body 下余白） |
| `mobileFloating` | スマホ丸ボタンの位置・形・色・`ariaLabel` |
| `mobileExpandFab` | 展開メニューの `items`、メインボタンの色・アイコン、外側タップ／Esc で閉じる |
| `theme` | シャドウ、角丸、フォント |
| `analytics` | `dataLayer: true` で GTM へ、`gtag: true` で GA4 へ `floatdock_click` を送信 |
| `onClick` | `function (detail, event) {}` クリック時のコールバック。`false` を返すと遷移をキャンセル |
| `allowedProtocols` | リンクとして許可するプロトコル（既定: http, https, tel, mailto, sms） |
| `cspNonce` | `<style>` に付与する nonce（省略時は `<script nonce>` の値を自動使用） |

リンクの開き方は各ボタンの `scheme` で指定できます：`"auto"`（外部ドメインは新規タブ、それ以外は同じタブ）/ `"new-tab"` / `"same-tab"`。

使えるアイコン: `phone`, `mail`, `calendar`, `chat`, `line`, `map`, `home`, `menu`, `plus`, `close`, `chevronUp`, `dot`

### JavaScript API

```javascript
FloatDock.update({ display: { mobile: "floating" } }); // 設定を上書きして再描画（引数なしなら設定を読み直すだけ）
FloatDock.refresh();   // SPA のページ遷移後などに excludePaths・画面幅を再判定
FloatDock.hide();      // 強制的に隠す
FloatDock.show();      // 表示に戻す
FloatDock.openMenu();  // expand-fab を開く
FloatDock.closeMenu(); // expand-fab を閉じる
FloatDock.destroy();   // DOM・イベント・スタイルをすべて削除
FloatDock.getConfig(); // 現在の設定（コピー）を取得
FloatDock.version;     // "1.1.0"
```

旧 API 名 `window.LineWidget` も同じオブジェクトを指すため、そのまま動作します。

### イベント

```javascript
window.addEventListener("floatdock:click", function (e) {
    console.log(e.detail); // { id, mode, label, url }
    // e.preventDefault() で遷移をキャンセル可能
});
```

各ボタンには `id` を設定でき、`detail.id` と `data-floatdock-id` 属性に入ります（未指定時は `desktop-floating`, `bar-left`, `bar-right`, `mobile-floating`, `fab-item-0` など）。

### SPA で使う場合
`popstate` / `hashchange` では自動で再判定します。`history.pushState` を使うルーターでは、遷移後に `FloatDock.refresh()` を呼んでください。

## 更新履歴

変更点は [CHANGELOG.md](CHANGELOG.md) を参照してください。

> **v1.0.x から更新する場合**
> ファイル内 `CONFIG` の既定値がサンプル値（`https://lin.ee/xxxxxxx` 等）に変わっています。URL を再設定してください。

## 開発

```bash
npm install
npm test          # 構文チェック + docs/floatdock.js の同期チェック + jsdom による動作テスト
npm run sync-docs # floatdock.js を docs/ にコピー（デモページ用）
```

GitHub Pages は `docs/` のみを公開するため、デモページは `docs/floatdock.js`（ルートの `floatdock.js` のコピー）を読み込みます。
`floatdock.js` を変更したら `npm run sync-docs` を実行してください。

## セキュリティ

脆弱性の報告方法は [SECURITY.md](SECURITY.md) を参照してください。

## 制作

**門王 (monou.jp)**
URL: [https://monou.jp](https://monou.jp)

このような JavaScript ツールやウィジェットの制作依頼も受け付けております。お気軽にご連絡ください。

## ライセンス

BSD 3-Clause License
