/*!
 * floatdock.js（全部入り・設定込み1ファイル）
 * - HTML側は <script src=".../floatdock.js" defer></script> の1行だけ
 * - PC: フローティング（bottom-bar / expand-fab も選択可）
 * - スマホ: bottom-bar / floating / expand-fab（展開メニュー）を設定で選択
 * - スクロール時に隠れる（設定でON/OFF・条件調整可）
 * - 依存なし（バニラJS）
 * - ページ側から window.FLOATDOCK_CONFIG で設定を上書き可能
 */

/*!
 * FloatDock v1.1.0
 * Copyright (c) 2026 門王 (https://monou.jp)
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice,
 *    this list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 */

(function () {
    "use strict";

    // 二重読み込み防止（同じページで2回 <script> されても1つだけ動かす）
    if (window.FloatDock && window.FloatDock.__floatdock) return;

    var VERSION = "1.1.0";
    var CURRENT_SCRIPT = document.currentScript;
    var SCRIPT_NONCE = CURRENT_SCRIPT ? (CURRENT_SCRIPT.nonce || CURRENT_SCRIPT.getAttribute("nonce") || "") : "";

    // =========================================================
    // 1) 設定（ここだけ編集してください）
    //    ※ ページ側で window.FLOATDOCK_CONFIG を定義すると、その値で上書きされます
    //       優先順位: DEFAULTS < CONFIG（ここ） < window.FLOATDOCK_CONFIG < FloatDock.update(config)
    // =========================================================
    var CONFIG = {
        // 共通
        zIndex: 99999,
        breakpoint: 768, // px未満をスマホ扱い
        lineUrl: "https://lin.ee/xxxxxxx",  // ← 公式LINEの友だち追加URLに置き換えてください
        contactUrl: "/contact",              // ← お問い合わせページ（tel: も可）

        // どの表示方式を使うか（デバイス別）
        display: {
            desktop: "floating",   // "floating" | "bottom-bar" | "expand-fab" | "none"
            mobile: "bottom-bar"   // "bottom-bar" | "floating" | "expand-fab" | "none"
        },

        // 表示しないページ（location.pathname と比較）
        //   "/contact"   … 完全一致（末尾スラッシュは無視）
        //   "/blog/*"    … 前方一致
        //   /^\/lp\d+/   … 正規表現
        excludePaths: [],

        // スクロール時に隠す（全部のUIに共通で適用）
        hideOnScroll: {
            enabled: true,
            hideDirection: "down",     // "down"（下スクロールで隠す）| "up"
            hideAfter: 120,            // このpx以上スクロールしたら隠す判定を開始
            minDelta: 10,              // スクロール差分がこのpx未満なら無視（ガタつき防止）
            showAtTop: true,           // ページ最上部付近では必ず表示
            topThreshold: 40,          // 最上部判定のpx
            showAtBottom: true,        // ページ最下部付近では必ず表示
            bottomThreshold: 40,       // 最下部判定のpx
            animationMs: 180           // 表示/非表示アニメーション時間
        },

        // PC フローティング設定
        desktopFloating: {
            enabled: true,
            position: "right-bottom", // "right-bottom" | "right-top" | "left-bottom" | "left-top"
            offsetX: 24,
            offsetY: 24,
            width: 260,
            height: 64,
            label: "公式LINE",
            subLabel: "らくに相談する",
            showIcon: true,
            icon: "line",
            bg: "#06C755",
            color: "#FFFFFF",
            scheme: "auto",           // "auto" | "new-tab" | "same-tab"
            url: "" // 空なら lineUrl を使用
        },

        // スマホ bottom-bar（下部固定）設定
        mobileBottomBar: {
            enabled: true,
            height: 64,
            safeArea: true,
            reserveSpace: true,       // bodyに下余白を付けてコンテンツが隠れないようにする
            ariaLabel: "お問い合わせメニュー",
            left:  { label: "お電話でのご予約", url: "tel:0120-000-0000", scheme: "auto", icon: "phone", bg: "#E53935", color: "#FFFFFF" },
            right: { label: "LINEでのご予約",   url: "",               scheme: "auto", icon: "line",  bg: "#06C755", color: "#FFFFFF" } // 空なら lineUrl
        },

        // スマホ floating（丸/角丸）設定
        mobileFloating: {
            enabled: true,
            position: "right-bottom", // "right-bottom" | "left-bottom" | "right-top" | "left-top"
            offsetX: 16,
            offsetY: 16,
            size: 56,                 // 直径 or 高さ
            shape: "circle",          // "circle" | "rounded"
            bg: "#06C755",
            color: "#FFFFFF",
            icon: "line",
            label: null,              // nullでテキスト無し（アイコンのみ） / 文字列で表示
            ariaLabel: "公式LINEを開く", // アイコンのみの場合の読み上げテキスト
            scheme: "auto",
            url: ""                   // 空なら lineUrl
        },

        // スマホ expand-fab（展開メニュー）設定
        mobileExpandFab: {
            enabled: true,
            position: "right-bottom",
            offsetX: 16,
            offsetY: 16,
            size: 56,
            shape: "circle",
            mainBg: "#06C755",
            mainColor: "#FFFFFF",
            mainIcon: "menu",         // "menu" | "plus" など
            mainLabel: "メニュー",     // メインボタンの読み上げテキスト
            // 展開アイテム（縦展開）
            items: [
                { label: "お電話", icon: "phone", url: "tel:0120-000-0000", scheme: "auto", bg: "#E53935", color: "#FFFFFF" },
                { label: "LINE",   icon: "line",  url: "",               scheme: "auto", bg: "#06C755", color: "#FFFFFF" }, // 空なら lineUrl
                { label: "予約",   icon: "calendar", url: "/contact",    scheme: "auto", bg: "#1E88E5", color: "#FFFFFF" }
            ],
            closeOnOutsideTap: true,
            closeOnNavigate: true,
            closeOnEscape: true
        },

        // 見た目（共通）
        theme: {
            shadow: "0 10px 25px rgba(0,0,0,.18)",
            radius: 14,              // desktop floating の角丸
            barRadiusTop: 18,        // bottom-bar 上端の角丸
            fontFamily:
                "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'Noto Sans JP','Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif"
        },

        // クリック計測
        //   - 常に window に "floatdock:click" イベント（CustomEvent）を発火します
        //   - onClick: function (detail, event) { ... } を指定可能（false を返すと遷移をキャンセル）
        analytics: {
            dataLayer: false,          // true で GTM の dataLayer に push
            gtag: false,               // true で gtag("event", ...) を送信（gtag が存在する場合）
            eventName: "floatdock_click"
        },

        debug: false
    };

    // =========================================================
    // 2) デフォルト（変更しない）
    // =========================================================
    var DEFAULTS = {
        zIndex: 99999,
        breakpoint: 768,
        lineUrl: "",
        contactUrl: "",
        display: { desktop: "floating", mobile: "bottom-bar" },
        excludePaths: [],
        // リンクとして許可するプロトコル（javascript: 等はブロック）。ページ自身のプロトコルは常に許可
        allowedProtocols: ["http:", "https:", "tel:", "mailto:", "sms:"],
        cspNonce: "",              // 空なら <script nonce> の値を自動で使用
        onClick: null,
        hideOnScroll: {
            enabled: false,
            hideDirection: "down",
            hideAfter: 120,
            minDelta: 10,
            showAtTop: true,
            topThreshold: 40,
            showAtBottom: true,
            bottomThreshold: 40,
            animationMs: 180
        },
        desktopFloating: {
            enabled: true,
            position: "right-bottom",
            offsetX: 24,
            offsetY: 24,
            width: 260,
            height: 64,
            label: "公式LINE",
            subLabel: "",
            showIcon: true,
            icon: "line",
            bg: "#06C755",
            color: "#FFFFFF",
            scheme: "auto",
            ariaLabel: "",
            url: ""
        },
        mobileBottomBar: {
            enabled: true,
            height: 64,
            safeArea: true,
            reserveSpace: true,
            ariaLabel: "お問い合わせメニュー",
            left:  { label: "問い合わせ", url: "", scheme: "auto", icon: "phone", bg: "#E53935", color: "#FFFFFF" },
            right: { label: "公式LINE",  url: "", scheme: "auto", icon: "line",  bg: "#06C755", color: "#FFFFFF" }
        },
        mobileFloating: {
            enabled: true,
            position: "right-bottom",
            offsetX: 16,
            offsetY: 16,
            size: 56,
            shape: "circle",
            bg: "#06C755",
            color: "#FFFFFF",
            icon: "line",
            label: null,
            ariaLabel: "公式LINEを開く",
            scheme: "auto",
            url: ""
        },
        mobileExpandFab: {
            enabled: true,
            position: "right-bottom",
            offsetX: 16,
            offsetY: 16,
            size: 56,
            shape: "circle",
            mainBg: "#06C755",
            mainColor: "#FFFFFF",
            mainIcon: "menu",
            mainLabel: "メニュー",
            items: [],
            closeOnOutsideTap: true,
            closeOnNavigate: true,
            closeOnEscape: true
        },
        theme: {
            shadow: "0 10px 25px rgba(0,0,0,.18)",
            radius: 14,
            barRadiusTop: 18,
            fontFamily:
                "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'Noto Sans JP','Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif"
        },
        analytics: {
            dataLayer: false,
            gtag: false,
            eventName: "floatdock_click"
        },
        debug: false
    };

    // =========================================================
    // 3) ユーティリティ
    // =========================================================
    var cfg = null;
    var overrides = {};

    function log() {
        if (!cfg || !cfg.debug) return;
        try { console.log.apply(console, ["[floatdock]"].concat([].slice.call(arguments))); } catch (e) {}
    }

    function isPlainObject(x) {
        return Object.prototype.toString.call(x) === "[object Object]";
    }

    var UNSAFE_KEYS = { "__proto__": 1, "constructor": 1, "prototype": 1 };

    // 常に新しいオブジェクトを返す（元の設定オブジェクトは変更しない）
    function deepMerge(base, over) {
        var out = {};
        [base, over].forEach(function (src) {
            if (!isPlainObject(src)) return;
            Object.keys(src).forEach(function (k) {
                if (UNSAFE_KEYS[k]) return;
                var v = src[k];
                if (v === undefined) return;
                if (isPlainObject(v)) out[k] = deepMerge(isPlainObject(out[k]) ? out[k] : {}, v);
                else if (Array.isArray(v)) out[k] = v.map(function (x) { return isPlainObject(x) ? deepMerge({}, x) : x; });
                else out[k] = v;
            });
        });
        return out;
    }

    function num(v, def, min, max) {
        if (v === null || v === "" || v === undefined) return def;
        var n = Number(v);
        if (!isFinite(n)) return def;
        return Math.min(max, Math.max(min, n));
    }

    function str(v) {
        return typeof v === "string" ? v.trim() : "";
    }

    function scrollY() {
        return window.pageYOffset || document.documentElement.scrollTop || 0;
    }

    // URL を検証。許可されていないプロトコル（javascript:, data: など）は空文字を返す
    function safeUrl(url) {
        var s = str(url);
        if (s === "" || s === "#") return "";
        try {
            var u = new URL(s, window.location.href);
            var allowed = (Array.isArray(cfg.allowedProtocols) ? cfg.allowedProtocols : DEFAULTS.allowedProtocols)
                .map(function (p) { return String(p).toLowerCase(); })
                .concat([window.location.protocol]);
            if (allowed.indexOf(u.protocol) === -1) {
                log("blocked url:", s);
                return "";
            }
            return s;
        } catch (e) {
            return "";
        }
    }

    // "auto": 外部オリジンは新規タブ / 同一オリジン・tel・mailto は同じタブ
    function linkTarget(url, scheme) {
        if (scheme === "new-tab") return "_blank";
        if (scheme === "same-tab") return "";
        try {
            var u = new URL(url, window.location.href);
            if (u.protocol !== "http:" && u.protocol !== "https:") return "";
            return u.origin !== window.location.origin ? "_blank" : "";
        } catch (e) {
            return "";
        }
    }

    // =========================================================
    // 4) アイコン（innerHTML を使わず DOM API で生成）
    // =========================================================
    var SVG_NS = "http://www.w3.org/2000/svg";
    var CHAT_PATHS = [
        "M20 11.8c0 3.7-3.6 6.7-8 6.7-1 0-2-.2-2.9-.5L4 19.4l1.3-3.1C4.5 15.2 4 13.6 4 11.8 4 8.1 7.6 5.1 12 5.1s8 3 8 6.7Z",
        "M9 12h6",
        "M9 9.8h6"
    ];
    var ICONS = {
        phone: ["M6.5 3.5l3 2-1.2 2.4c-.2.4-.1.9.2 1.2l3.4 3.4c.3.3.8.4 1.2.2L15.5 12l2 3c.4.6.3 1.4-.2 1.9l-1.3 1.3c-.7.7-1.7 1-2.7.7-2.6-.7-5.2-2.5-7.5-4.8S2.7 9.2 2 6.6c-.3-1 0-2 .7-2.7L4 2.6c.5-.5 1.3-.6 2-.1Z"],
        mail: ["M4 6h16v12H4V6Z", "m4 7 8 6 8-6"],
        calendar: ["M7 3v3M17 3v3", "M4 8h16v12H4V8Z", "M4 11h16"],
        chat: CHAT_PATHS,
        line: CHAT_PATHS,
        map: ["M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21Z", "M12 7.5a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z"],
        home: ["M4 11 12 4l8 7", "M6 9.5V20h12V9.5"],
        menu: ["M5 7h14M5 12h14M5 17h14"],
        plus: ["M12 5v14M5 12h14"],
        close: ["M6 6l12 12M18 6L6 18"],
        chevronUp: ["M6 14l6-6 6 6"],
        dot: [{ d: "M12 6a6 6 0 1 1 0 12 6 6 0 1 1 0-12Z", fill: true }]
    };

    function svgIcon(name) {
        var defs = ICONS[name] || ICONS.chat;
        var svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        defs.forEach(function (p) {
            var path = document.createElementNS(SVG_NS, "path");
            path.setAttribute("d", typeof p === "string" ? p : p.d);
            if (p.fill) {
                path.setAttribute("fill", "currentColor");
            } else {
                path.setAttribute("stroke", "currentColor");
                path.setAttribute("stroke-width", "2");
                path.setAttribute("stroke-linecap", "round");
                path.setAttribute("stroke-linejoin", "round");
            }
            svg.appendChild(path);
        });
        return svg;
    }

    function setIcon(el, name) {
        while (el.firstChild) el.removeChild(el.firstChild);
        el.appendChild(svgIcon(name));
    }

    // =========================================================
    // 5) CSS 注入（設定値は CSS 変数として要素側に渡すので、ここは静的）
    // =========================================================
    var SHADOW = "var(--fd-shadow,0 10px 25px rgba(0,0,0,.18))";
    var ANIM = "var(--fd-anim,180ms)";
    var CSS_TEXT = [
        "#lw-root{position:fixed;top:0;left:0;width:0;height:0;overflow:visible;z-index:99999;pointer-events:none;}",
        "#lw-root *{box-sizing:border-box;}",
        ".lw-font{font-family:var(--fd-font,system-ui,sans-serif);}",

        // hide-on-scroll animation（visibility も切り替えて、隠れている間はクリック・フォーカス不可）
        ".lw-anim{transition:transform " + ANIM + " ease,opacity " + ANIM + " ease,visibility 0s linear 0s;}",
        ".lw-hidden,.lw-hidden-up{opacity:0;visibility:hidden;pointer-events:none !important;" +
        "transition:transform " + ANIM + " ease,opacity " + ANIM + " ease,visibility 0s linear " + ANIM + ";}",
        ".lw-hidden{transform:translateY(14px);}",
        ".lw-hidden-up{transform:translateY(-14px);}",
        ".lw-m-bar.lw-hidden{transform:translateY(100%);}",

        // focus
        "#lw-root a:focus-visible,#lw-root button:focus-visible{outline:3px solid #1A73E8;outline-offset:3px;}",
        "#lw-root .lw-m-btn:focus-visible{outline:3px solid currentColor;outline-offset:-6px;}",

        // Desktop floating
        ".lw-d-float{position:fixed;pointer-events:auto;display:flex;align-items:center;gap:12px;padding:10px 14px;" +
        "max-width:calc(100vw - 32px);border-radius:var(--fd-radius,14px);box-shadow:" + SHADOW + ";text-decoration:none;}",
        ".lw-d-float:hover{filter:brightness(.96);}",
        ".lw-d-ico{width:34px;height:34px;flex:0 0 34px;border-radius:10px;background:rgba(255,255,255,.18);" +
        "display:flex;align-items:center;justify-content:center;}",
        ".lw-d-ico svg{display:block;width:18px;height:18px;}",
        ".lw-d-txt{display:flex;flex-direction:column;line-height:1.15;min-width:0;}",
        ".lw-d-lbl{font-size:16px;font-weight:800;letter-spacing:.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
        ".lw-d-sub{font-size:12px;opacity:.92;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",

        // Mobile bottom-bar
        ".lw-m-bar{pointer-events:auto;position:fixed;left:0;right:0;bottom:0;display:flex;width:100%;overflow:hidden;" +
        "border-top-left-radius:var(--fd-bar-radius,18px);border-top-right-radius:var(--fd-bar-radius,18px);box-shadow:" + SHADOW + ";}",
        ".lw-m-btn{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:10px;padding:0 8px;" +
        "height:var(--fd-bar-h,64px);font-weight:800;font-size:14px;line-height:1.2;text-align:center;text-decoration:none;" +
        "user-select:none;-webkit-tap-highlight-color:transparent;}",
        ".lw-m-safe .lw-m-btn{height:calc(var(--fd-bar-h,64px) + env(safe-area-inset-bottom,0px));padding-bottom:env(safe-area-inset-bottom,0px);}",
        ".lw-m-btn:active{filter:brightness(.96);}",
        ".lw-m-ico{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;flex:0 0 22px;}",
        ".lw-m-ico svg{display:block;width:100%;height:100%;}",
        "body.lw-has-mbar{padding-bottom:var(--fd-bar-space,64px);}",

        // Mobile floating button
        ".lw-mf{position:fixed;pointer-events:auto;display:flex;align-items:center;justify-content:center;gap:10px;" +
        "box-shadow:" + SHADOW + ";text-decoration:none;user-select:none;-webkit-tap-highlight-color:transparent;}",
        ".lw-mf-ico{display:inline-flex;align-items:center;justify-content:center;}",
        ".lw-mf svg{display:block;width:22px;height:22px;}",
        ".lw-mf-label{font-weight:800;font-size:14px;white-space:nowrap;}",

        // Expand FAB
        ".lw-fab-wrap{position:fixed;pointer-events:none;display:flex;flex-direction:column;align-items:flex-end;gap:10px;}",
        ".lw-fab-wrap.lw-fab-left{align-items:flex-start;}",
        ".lw-fab-main{pointer-events:auto;display:flex;align-items:center;justify-content:center;padding:0;border:0;cursor:pointer;" +
        "box-shadow:" + SHADOW + ";user-select:none;-webkit-tap-highlight-color:transparent;}",
        ".lw-fab-main svg{display:block;width:22px;height:22px;}",
        ".lw-fab-items{display:flex;flex-direction:column;gap:10px;align-items:inherit;}",
        ".lw-fab-closed .lw-fab-items{display:none;}",
        ".lw-fab-item{pointer-events:auto;display:flex;align-items:center;gap:10px;text-decoration:none;-webkit-tap-highlight-color:transparent;}",
        ".lw-fab-left .lw-fab-item{flex-direction:row-reverse;}",
        ".lw-fab-item svg{display:block;width:20px;height:20px;}",
        ".lw-fab-pill{padding:10px 12px;border-radius:999px;font-weight:800;font-size:13px;white-space:nowrap;" +
        "background:rgba(0,0,0,.72);color:#FFFFFF;box-shadow:" + SHADOW + ";}",
        ".lw-fab-dot{width:44px;height:44px;flex:0 0 44px;display:flex;align-items:center;justify-content:center;border-radius:999px;box-shadow:" + SHADOW + ";}",

        "@media (prefers-reduced-motion:reduce){#lw-root .lw-anim{transition:none !important;}}",
        "@media print{#lw-root{display:none !important;}}"
    ].join("\n");

    var styleEl = null;

    function injectCss() {
        if (styleEl && styleEl.parentNode) return;
        styleEl = document.createElement("style");
        styleEl.setAttribute("data-floatdock", "true");
        styleEl.setAttribute("data-line-widget", "true"); // 後方互換
        var nonce = str(cfg.cspNonce) || SCRIPT_NONCE;
        if (nonce) styleEl.setAttribute("nonce", nonce);
        styleEl.textContent = CSS_TEXT;
        (document.head || document.documentElement).appendChild(styleEl);
    }

    // =========================================================
    // 6) 設定の構築
    // =========================================================
    function buildConfig() {
        var c = deepMerge(DEFAULTS, CONFIG);
        c = deepMerge(c, window.FLOATDOCK_CONFIG);
        c = deepMerge(c, overrides);

        ["display", "hideOnScroll", "desktopFloating", "mobileBottomBar", "mobileFloating", "mobileExpandFab", "theme", "analytics"]
            .forEach(function (k) { if (!isPlainObject(c[k])) c[k] = deepMerge({}, DEFAULTS[k]); });

        // URL の補完
        var line = str(c.lineUrl);
        var contact = str(c.contactUrl);
        var bar = c.mobileBottomBar;
        if (isPlainObject(bar.left) && !str(bar.left.url)) bar.left.url = contact;
        if (isPlainObject(bar.right) && !str(bar.right.url)) bar.right.url = line;
        if (!str(c.desktopFloating.url)) c.desktopFloating.url = line;
        if (!str(c.mobileFloating.url)) c.mobileFloating.url = line;
        c.mobileExpandFab.items = (Array.isArray(c.mobileExpandFab.items) ? c.mobileExpandFab.items : [])
            .filter(isPlainObject)
            .map(function (it) {
                if (!str(it.url)) {
                    if (it.icon === "line" || it.label === "LINE") it.url = line;
                    else if (it.icon === "phone" || it.label === "お電話") it.url = contact;
                }
                return it;
            });
        return c;
    }

    // =========================================================
    // 7) DOM 構築・破棄
    // =========================================================
    var ROOT_ID = "lw-root";
    var root = null;
    var teardowns = [];    // 再構築時に外すイベントなど
    var hideTargets = [];  // {el, dir}
    var fabApi = null;
    var renderedKey = null;
    var scrollHidden = false;
    var forcedHidden = false;

    function ensureRoot() {
        var r = document.getElementById(ROOT_ID);
        if (!r) {
            r = document.createElement("div");
            r.id = ROOT_ID;
            r.setAttribute("data-floatdock-version", VERSION);
            document.body.appendChild(r);
        }
        return r;
    }

    function applyRootVars() {
        var t = cfg.theme;
        var z = Math.round(num(cfg.zIndex, 99999, -2147483647, 2147483647));
        root.style.zIndex = String(z);
        root.style.setProperty("--lw-z", String(z));
        root.style.setProperty("--fd-font", str(t.fontFamily) || DEFAULTS.theme.fontFamily);
        root.style.setProperty("--fd-shadow", str(t.shadow) || "none");
        root.style.setProperty("--fd-radius", num(t.radius, 14, 0, 30) + "px");
        root.style.setProperty("--fd-bar-radius", num(t.barRadiusTop, 18, 0, 30) + "px");
        root.style.setProperty("--fd-bar-h", num(cfg.mobileBottomBar.height, 64, 44, 88) + "px");
        root.style.setProperty("--fd-anim", num(cfg.hideOnScroll.animationMs, 180, 0, 600) + "ms");
    }

    function clearAll() {
        teardowns.forEach(function (fn) { try { fn(); } catch (e) {} });
        teardowns = [];
        hideTargets = [];
        fabApi = null;
        scrollHidden = false;
        if (root) root.textContent = "";
        if (document.body) {
            document.body.classList.remove("lw-has-mbar");
            document.body.style.removeProperty("--fd-bar-space");
        }
    }

    function listen(target, type, fn, opts) {
        target.addEventListener(type, fn, opts);
        teardowns.push(function () { target.removeEventListener(type, fn, opts); });
    }

    function setInset(el, side, px) {
        el.style[side] = px + "px";
        // safe-area 対応（未対応ブラウザでは無視され、上の px 指定が残る）
        el.style[side] = "calc(" + px + "px + env(safe-area-inset-" + side + ", 0px))";
    }

    function setFixedPosition(el, position, ox, oy, defX, defY) {
        var pos = String(position || "right-bottom").toLowerCase();
        var h = pos.indexOf("left") === 0 ? "left" : "right";
        var v = pos.indexOf("top") > -1 ? "top" : "bottom";
        el.style.top = el.style.right = el.style.bottom = el.style.left = "auto";
        setInset(el, h, num(ox, defX, -1000, 10000));
        setInset(el, v, num(oy, defY, -1000, 10000));
        return { h: h, v: v };
    }

    // ---- クリック計測 ----
    function handleClick(e, a, info) {
        var detail = { id: info.id, mode: info.mode, label: info.label || "", url: a.href };
        var cancel = false;

        if (typeof cfg.onClick === "function") {
            try { if (cfg.onClick(detail, e) === false) cancel = true; } catch (err) { log("onClick error", err); }
        }
        try {
            var ev = new CustomEvent("floatdock:click", { detail: detail, cancelable: true });
            if (!window.dispatchEvent(ev)) cancel = true;
        } catch (err) {}

        var an = cfg.analytics || {};
        var name = str(an.eventName) || "floatdock_click";
        var params = { floatdock_id: detail.id, floatdock_mode: detail.mode, link_text: detail.label, link_url: detail.url };
        if (an.dataLayer) {
            try {
                window.dataLayer = window.dataLayer || [];
                window.dataLayer.push(Object.assign({ event: name }, params));
            } catch (err) {}
        }
        if (an.gtag && typeof window.gtag === "function") {
            try { window.gtag("event", name, Object.assign({ transport_type: "beacon" }, params)); } catch (err) {}
        }

        log("click", detail);
        if (cancel) e.preventDefault();
    }

    // ネイティブの <a> として遷移させる（Ctrl+クリック・長押しメニュー等もそのまま使える）
    function makeLink(url, scheme, info, className) {
        var a = document.createElement("a");
        a.className = className;
        a.href = url;
        var target = linkTarget(url, scheme || "auto");
        if (target) {
            a.target = target;
            a.rel = "noopener noreferrer";
        }
        a.setAttribute("data-floatdock-id", info.id);
        a.addEventListener("click", function (e) { handleClick(e, a, info); });
        return a;
    }

    // ---- Desktop floating ----
    function buildDesktopFloating() {
        var d = cfg.desktopFloating;
        if (!d.enabled) return;

        var url = safeUrl(d.url);
        if (!url) return;

        var label = str(d.label) || "公式LINE";
        var a = makeLink(url, d.scheme, { id: str(d.id) || "desktop-floating", mode: "floating", label: label },
            "lw-d-float lw-font lw-anim");
        a.style.background = d.bg || "#06C755";
        a.style.color = d.color || "#FFFFFF";
        a.style.width = num(d.width, 260, 80, 2000) + "px";
        a.style.minHeight = num(d.height, 64, 32, 400) + "px";
        if (str(d.ariaLabel)) a.setAttribute("aria-label", str(d.ariaLabel));

        if (d.showIcon) {
            var ico = document.createElement("span");
            ico.className = "lw-d-ico";
            ico.appendChild(svgIcon(d.icon || "line"));
            a.appendChild(ico);
        }

        var txt = document.createElement("span");
        txt.className = "lw-d-txt";
        var lbl = document.createElement("span");
        lbl.className = "lw-d-lbl";
        lbl.textContent = label;
        txt.appendChild(lbl);

        if (str(d.subLabel)) {
            var sub = document.createElement("span");
            sub.className = "lw-d-sub";
            sub.textContent = str(d.subLabel);
            txt.appendChild(sub);
        }
        a.appendChild(txt);

        var p = setFixedPosition(a, d.position, d.offsetX, d.offsetY, 24, 24);
        root.appendChild(a);
        trackForHide(a, p.v);
    }

    // ---- Mobile bottom bar ----
    function buildBottomBar() {
        var m = cfg.mobileBottomBar;
        if (!m.enabled) return;

        var bar = document.createElement("div");
        bar.className = "lw-m-bar lw-font lw-anim" + (m.safeArea ? " lw-m-safe" : "");
        bar.setAttribute("role", "navigation");
        bar.setAttribute("aria-label", str(m.ariaLabel) || "お問い合わせメニュー");

        [["left", "問い合わせ", "#E53935"], ["right", "公式LINE", "#06C755"]].forEach(function (s) {
            var def = m[s[0]];
            if (!isPlainObject(def) || def.enabled === false) return;
            var url = safeUrl(def.url);
            if (!url) return;

            var label = str(def.label) || s[1];
            var a = makeLink(url, def.scheme, { id: str(def.id) || "bar-" + s[0], mode: "bottom-bar", label: label }, "lw-m-btn");
            a.style.background = def.bg || s[2];
            a.style.color = def.color || "#FFFFFF";
            if (str(def.ariaLabel)) a.setAttribute("aria-label", str(def.ariaLabel));

            var ico = document.createElement("span");
            ico.className = "lw-m-ico";
            ico.appendChild(svgIcon(def.icon || "chat"));

            var text = document.createElement("span");
            text.textContent = label;

            a.appendChild(ico);
            a.appendChild(text);
            bar.appendChild(a);
        });

        if (!bar.firstChild) return;

        root.appendChild(bar);

        if (m.reserveSpace !== false) {
            var h = num(m.height, 64, 44, 88);
            document.body.style.setProperty("--fd-bar-space",
                m.safeArea ? "calc(" + h + "px + env(safe-area-inset-bottom, 0px))" : h + "px");
            document.body.classList.add("lw-has-mbar");
        }

        trackForHide(bar, "bottom");
    }

    // ---- Mobile floating ----
    function buildMobileFloating() {
        var f = cfg.mobileFloating;
        if (!f.enabled) return;

        var url = safeUrl(f.url);
        if (!url) return;

        var label = str(f.label);
        var a = makeLink(url, f.scheme, { id: str(f.id) || "mobile-floating", mode: "floating", label: label || str(f.ariaLabel) },
            "lw-mf lw-font lw-anim");

        var size = num(f.size, 56, 44, 88);
        a.style.height = size + "px";
        a.style.minWidth = size + "px";
        a.style.background = f.bg || "#06C755";
        a.style.color = f.color || "#FFFFFF";
        a.style.borderRadius = String(f.shape || "circle").toLowerCase() === "rounded" ? "16px" : "999px";

        var ico = document.createElement("span");
        ico.className = "lw-mf-ico";
        ico.appendChild(svgIcon(f.icon || "line"));
        a.appendChild(ico);

        if (label) {
            a.style.padding = "0 16px";
            var t = document.createElement("span");
            t.className = "lw-mf-label";
            t.textContent = label;
            a.appendChild(t);
            if (str(f.ariaLabel) && f.ariaLabel !== DEFAULTS.mobileFloating.ariaLabel) a.setAttribute("aria-label", str(f.ariaLabel));
        } else {
            // アイコンのみ
            a.style.padding = "0";
            a.style.width = size + "px";
            a.setAttribute("aria-label", str(f.ariaLabel) || "公式LINEを開く");
        }

        var p = setFixedPosition(a, f.position, f.offsetX, f.offsetY, 16, 16);
        root.appendChild(a);
        trackForHide(a, p.v);
    }

    // ---- Mobile expand-fab ----
    function buildExpandFab() {
        var fab = cfg.mobileExpandFab;
        if (!fab.enabled) return;

        var size = num(fab.size, 56, 44, 88);
        var radius = String(fab.shape || "circle").toLowerCase() === "rounded" ? "16px" : "999px";
        var mainIcon = fab.mainIcon || "menu";

        var wrap = document.createElement("div");
        wrap.className = "lw-fab-wrap lw-font lw-anim lw-fab-closed";
        var p = setFixedPosition(wrap, fab.position, fab.offsetX, fab.offsetY, 16, 16);
        if (p.h === "left") wrap.classList.add("lw-fab-left");

        var itemsEl = document.createElement("div");
        itemsEl.className = "lw-fab-items";
        itemsEl.id = "lw-fab-items";

        var main = document.createElement("button");

        function isOpen() { return wrap.classList.contains("lw-fab-open"); }
        function setOpen(open) {
            wrap.classList.toggle("lw-fab-open", !!open);
            wrap.classList.toggle("lw-fab-closed", !open);
            main.setAttribute("aria-expanded", open ? "true" : "false");
            setIcon(main, open ? "close" : mainIcon);
        }

        fab.items.forEach(function (it, i) {
            var url = safeUrl(it.url);
            if (!url) return;

            var label = str(it.label);
            var a = makeLink(url, it.scheme, { id: str(it.id) || "fab-item-" + i, mode: "expand-fab", label: label }, "lw-fab-item");
            if (str(it.ariaLabel)) a.setAttribute("aria-label", str(it.ariaLabel));
            else if (!label) a.setAttribute("aria-label", "メニュー項目");

            if (label) {
                var pill = document.createElement("span");
                pill.className = "lw-fab-pill";
                pill.textContent = label;
                a.appendChild(pill);
            }

            var dot = document.createElement("span");
            dot.className = "lw-fab-dot";
            dot.style.background = it.bg || "#333333";
            dot.style.color = it.color || "#FFFFFF";
            dot.appendChild(svgIcon(it.icon || "chat"));
            a.appendChild(dot);

            if (fab.closeOnNavigate) {
                a.addEventListener("click", function () { setOpen(false); });
            }
            itemsEl.appendChild(a);
        });

        if (!itemsEl.firstChild) return; // 有効な項目が無ければ表示しない

        main.type = "button";
        main.className = "lw-fab-main";
        main.setAttribute("aria-label", str(fab.mainLabel) || "メニュー");
        main.setAttribute("aria-controls", itemsEl.id);
        main.setAttribute("aria-expanded", "false");
        main.style.width = size + "px";
        main.style.height = size + "px";
        main.style.borderRadius = radius;
        main.style.background = fab.mainBg || "#06C755";
        main.style.color = fab.mainColor || "#FFFFFF";
        setIcon(main, mainIcon);
        main.addEventListener("click", function () { setOpen(!isOpen()); });

        // 下配置ならメインボタンの上に、上配置なら下に展開
        if (p.v === "top") { wrap.appendChild(main); wrap.appendChild(itemsEl); }
        else { wrap.appendChild(itemsEl); wrap.appendChild(main); }

        if (fab.closeOnOutsideTap) {
            listen(document, "click", function (e) {
                if (isOpen() && !wrap.contains(e.target)) setOpen(false);
            }, true);
        }
        if (fab.closeOnEscape !== false) {
            listen(document, "keydown", function (e) {
                if ((e.key === "Escape" || e.key === "Esc") && isOpen()) {
                    setOpen(false);
                    main.focus();
                }
            });
        }

        root.appendChild(wrap);
        fabApi = { isOpen: isOpen, setOpen: setOpen };
        trackForHide(wrap, p.v);
    }

    // =========================================================
    // 8) スクロール時に隠す
    // =========================================================
    function trackForHide(el, vertical) {
        // 上側に配置された要素は上へ、下側は下へ隠す
        hideTargets.push({ el: el, dir: vertical === "top" ? "up" : "down" });
    }

    function applyHidden() {
        var hidden = forcedHidden || scrollHidden;
        hideTargets.forEach(function (t) {
            t.el.classList.toggle("lw-hidden", hidden && t.dir !== "up");
            t.el.classList.toggle("lw-hidden-up", hidden && t.dir === "up");
        });
        if (hidden) closeFab();
    }

    function setScrollHidden(h) {
        if (scrollHidden === h) return;
        scrollHidden = h;
        applyHidden();
    }

    function closeFab() {
        if (fabApi && fabApi.isOpen()) fabApi.setOpen(false);
    }

    var lastY = 0;
    var ticking = false;

    function evaluateScroll() {
        var hs = cfg.hideOnScroll;
        if (!hs.enabled || renderedKey === null) return;

        var y = Math.max(0, scrollY());

        // 最上部付近では必ず表示
        if (hs.showAtTop && y <= num(hs.topThreshold, 40, 0, 300)) { lastY = y; setScrollHidden(false); return; }

        // ある程度スクロールしてから有効化
        if (y < num(hs.hideAfter, 120, 0, 5000)) { lastY = y; setScrollHidden(false); return; }

        // 最下部付近では必ず表示（ページ末尾で CTA が出てこない問題の対策）
        if (hs.showAtBottom) {
            var docH = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
            if (window.innerHeight + y >= docH - num(hs.bottomThreshold, 40, 0, 1000)) { lastY = y; setScrollHidden(false); return; }
        }

        // 差分が小さい間は lastY を更新しない（ゆっくりスクロールでも累積で判定される）
        var dy = y - lastY;
        if (Math.abs(dy) < num(hs.minDelta, 10, 0, 200)) return;
        lastY = y;

        var hideOnUp = String(hs.hideDirection || "down").toLowerCase() === "up";
        setScrollHidden(hideOnUp ? dy < 0 : dy > 0);

        // 展開FABが開いている時にスクロールしたら閉じる（UX安定）
        closeFab();
    }

    function onScroll() {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () {
            ticking = false;
            evaluateScroll();
        });
    }

    // =========================================================
    // 9) マウント・更新（表示モード切替）
    // =========================================================
    function normalizePath(p) {
        return p.length > 1 ? p.replace(/\/+$/, "") : p;
    }

    function isExcluded() {
        var list = cfg.excludePaths;
        if (!Array.isArray(list) || !list.length) return false;
        var path = window.location.pathname;
        return list.some(function (p) {
            if (p instanceof RegExp) { p.lastIndex = 0; return p.test(path); }
            if (typeof p !== "string" || p === "") return false;
            if (p.charAt(p.length - 1) === "*") return path.indexOf(p.slice(0, -1)) === 0;
            return normalizePath(path) === normalizePath(p);
        });
    }

    function currentKey() {
        if (isExcluded()) return "excluded";
        var mobile = window.innerWidth < num(cfg.breakpoint, 768, 0, 100000);
        var display = cfg.display;
        var mode = String((mobile ? display.mobile : display.desktop) || (mobile ? "bottom-bar" : "floating")).toLowerCase();
        return (mobile ? "m:" : "d:") + mode;
    }

    function render(force) {
        if (!document.body) return;
        var key = currentKey();
        // 幅が変わってもモードが同じなら作り直さない（iOS のアドレスバー伸縮による resize 対策）
        if (!force && key === renderedKey) return;

        clearAll();
        renderedKey = key;
        if (key === "excluded") return;

        root = ensureRoot();
        applyRootVars();

        var mode = key.slice(2);
        if (mode !== "none") {
            if (mode === "expand-fab") buildExpandFab();
            else if (mode === "bottom-bar") buildBottomBar();
            else if (mode === "floating") {
                if (key.charAt(0) === "d") buildDesktopFloating();
                else buildMobileFloating();
            } else {
                // 不明な値はデバイスごとの既定にフォールバック
                if (key.charAt(0) === "d") buildDesktopFloating();
                else buildBottomBar();
            }
        }

        lastY = scrollY();
        applyHidden();
        log("render", key);
    }

    var resizeTimer = null;
    var mounted = false;

    function onResize() {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () { render(false); }, 120);
    }

    function onLocationChange() { render(false); }

    function mount() {
        if (mounted || !document.body) return;
        mounted = true;
        cfg = buildConfig();
        injectCss();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onResize);
        window.addEventListener("popstate", onLocationChange);
        window.addEventListener("hashchange", onLocationChange);
        render(true);
    }

    function destroy() {
        if (!mounted) return;
        mounted = false;
        clearAll();
        renderedKey = null;
        window.removeEventListener("scroll", onScroll, { passive: true });
        window.removeEventListener("resize", onResize);
        window.removeEventListener("popstate", onLocationChange);
        window.removeEventListener("hashchange", onLocationChange);
        window.clearTimeout(resizeTimer);
        if (root && root.parentNode) root.parentNode.removeChild(root);
        root = null;
        if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
        styleEl = null;
    }

    // 設定を読み直して作り直す。引数を渡すとその内容で上書き（以降の update でも保持）
    function update(newConfig) {
        if (isPlainObject(newConfig)) overrides = deepMerge(overrides, newConfig);
        if (!mounted) { mount(); return; }
        cfg = buildConfig();
        render(true);
    }

    // =========================================================
    // 10) 公開API
    // =========================================================
    var api = {
        __floatdock: true,
        version: VERSION,
        update: update,
        refresh: function () { if (mounted) render(false); },
        destroy: destroy,
        show: function () { forcedHidden = false; scrollHidden = false; applyHidden(); },
        hide: function () { forcedHidden = true; applyHidden(); },
        openMenu: function () { if (fabApi) fabApi.setOpen(true); },
        closeMenu: closeFab,
        getConfig: function () { return cfg ? deepMerge({}, cfg) : null; }
    };

    window.FloatDock = api;
    window.LineWidget = api; // 後方互換（旧API名）

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mount);
    } else {
        mount();
    }
})();
