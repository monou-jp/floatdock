const { JSDOM } = require("jsdom");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "floatdock.js"), "utf8");
let fail = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fail++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function mk(width, cfgScript, path) {
  const dom = new JSDOM(`<!doctype html><html><head></head><body><div style="height:5000px"></div></body></html>`,
    { url: "https://site.example" + (path || "/"), runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window;
  Object.defineProperty(w, "innerWidth", { value: width, configurable: true, writable: true });
  if (cfgScript) w.eval(cfgScript);
  w.eval(src);
  if (w.document.readyState === "loading") await new Promise(r => w.document.addEventListener("DOMContentLoaded", r));
  return w;
}
(async () => {
  let w = await mk(1200, `window.FLOATDOCK_CONFIG={lineUrl:"https://line.example/abc"}`);
  let a = w.document.querySelector(".lw-d-float");
  ok(a && a.getAttribute("href") === "https://line.example/abc", "desktop uses FLOATDOCK_CONFIG.lineUrl");
  ok(a.target === "_blank" && a.rel.includes("noopener"), "external link opens new tab natively");
  ok(!a.hasAttribute("role"), "no role=button on link");
  ok(w.document.querySelectorAll("style[data-floatdock]").length === 1, "style injected once");
  w.eval(src);
  ok(w.document.querySelectorAll("style[data-floatdock]").length === 1 && w.document.querySelectorAll(".lw-d-float").length === 1, "double load guarded");

  w = await mk(1200, `window.FLOATDOCK_CONFIG={lineUrl:"javascript:alert(1)"}`);
  ok(!w.document.querySelector(".lw-d-float"), "javascript: url blocked");
  w = await mk(1200, `window.FLOATDOCK_CONFIG={lineUrl:" JaVa\\tScript:alert(1)"}`);
  ok(!w.document.querySelector(".lw-d-float"), "obfuscated javascript: url blocked");

  w = await mk(1200, `window.FLOATDOCK_CONFIG={lineUrl:"/same", desktopFloating:{label:'<img src=x onerror=alert(1)>', bg:'red;}</style><script>'}}`);
  a = w.document.querySelector(".lw-d-float");
  ok(a && !a.querySelector("img") && a.textContent.includes("<img"), "label rendered as text");
  ok(!a.target, "same-origin link same tab");

  w = await mk(375, `window.FLOATDOCK_CONFIG={lineUrl:"https://line.example/x", contactUrl:"tel:000"}`);
  ok(w.document.querySelectorAll(".lw-m-btn").length === 2, "bottom bar 2 buttons");
  ok(w.document.body.classList.contains("lw-has-mbar"), "body padding class");

  w.FLOATDOCK_CONFIG.display = { mobile: "expand-fab" };
  w.LineWidget.update();
  ok(!w.document.querySelector(".lw-m-bar") && w.document.querySelector(".lw-fab-wrap"), "update() re-reads config -> expand-fab (LineWidget alias)");
  ok(!w.document.body.classList.contains("lw-has-mbar"), "body class removed");
  let main = w.document.querySelector(".lw-fab-main");
  ok(main.getAttribute("aria-expanded") === "false", "aria-expanded false");
  main.click();
  ok(main.getAttribute("aria-expanded") === "true" && w.document.querySelector(".lw-fab-open"), "fab opens");
  w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape" }));
  ok(main.getAttribute("aria-expanded") === "false", "Escape closes fab");
  main.click();
  let outsideHit = false;
  w.document.body.firstElementChild.addEventListener("click", () => outsideHit = true);
  w.document.body.firstElementChild.click();
  ok(!w.document.querySelector(".lw-fab-open") && outsideHit, "outside tap closes without swallowing page click");
  ok(w.document.querySelectorAll(".lw-fab-item").length === 3, "3 fab items (lineUrl/contact filled)");
  ok(w.document.querySelector(".lw-fab-items").nextElementSibling === main, "bottom position: items above main");

  let got = null;
  w.addEventListener("floatdock:click", e => { got = e.detail; });
  w.FloatDock.update({ onClick: () => false, analytics: { dataLayer: true } });
  const ev = new w.MouseEvent("click", { bubbles: true, cancelable: true });
  w.document.querySelector(".lw-fab-item").dispatchEvent(ev);
  ok(got && got.mode === "expand-fab" && got.id === "fab-item-0", "floatdock:click detail");
  ok(ev.defaultPrevented, "onClick false cancels navigation");
  ok(w.dataLayer && w.dataLayer[0].event === "floatdock_click", "dataLayer push");
  ok(w.FLOATDOCK_CONFIG.mobileExpandFab === undefined, "user config not mutated");

  w = await mk(375, `window.FLOATDOCK_CONFIG={lineUrl:"https://line.example/x", display:{mobile:"expand-fab"}, mobileExpandFab:{position:"left-top"}}`);
  const wrap = w.document.querySelector(".lw-fab-wrap");
  ok(wrap.classList.contains("lw-fab-left") && wrap.firstElementChild.classList.contains("lw-fab-main"), "left-top: main first, left aligned");
  w.document.querySelector(".lw-fab-main").click();
  w.innerWidth = 380; w.dispatchEvent(new w.Event("resize"));
  await sleep(200);
  ok(w.document.querySelector(".lw-fab-wrap") === wrap && wrap.classList.contains("lw-fab-open"), "same-mode resize keeps DOM/state");
  w.innerWidth = 1200; w.dispatchEvent(new w.Event("resize"));
  await sleep(200);
  ok(w.document.querySelector(".lw-d-float") && !w.document.querySelector(".lw-fab-wrap"), "resize to desktop switches mode");

  w = await mk(1200, `window.FLOATDOCK_CONFIG={lineUrl:"https://l.example", display:{desktop:"none"}}`);
  ok(!w.document.querySelector("#lw-root").firstChild, "display none");
  w = await mk(1200, `window.FLOATDOCK_CONFIG={lineUrl:"https://l.example", excludePaths:["/contact"]}`, "/contact/");
  ok(!w.document.querySelector(".lw-d-float"), "excludePaths exact (trailing slash)");
  w = await mk(1200, `window.FLOATDOCK_CONFIG={lineUrl:"https://l.example", excludePaths:[/^\\/lp/, "/blog/*"]}`, "/blog/a");
  ok(!w.document.querySelector(".lw-d-float"), "excludePaths prefix");
  w = await mk(1200, `window.FLOATDOCK_CONFIG={lineUrl:"https://l.example", excludePaths:["/contact"]}`, "/contact-us");
  ok(w.document.querySelector(".lw-d-float"), "excludePaths not over-matching");

  const w3 = await mk(375, `window.FLOATDOCK_CONFIG={lineUrl:"https://l.example", display:{mobile:"floating"}, hideOnScroll:{enabled:true, showAtBottom:false}}`);
  const el = w3.document.querySelector(".lw-mf");
  let y = 200;
  Object.defineProperty(w3, "pageYOffset", { get: () => y, configurable: true });
  for (let i = 0; i < 10; i++) { y += 4; w3.dispatchEvent(new w3.Event("scroll")); await sleep(30); }
  await sleep(50);
  ok(el.classList.contains("lw-hidden"), "slow scroll (4px/frame) eventually hides");
  for (let i = 0; i < 4; i++) { y -= 5; w3.dispatchEvent(new w3.Event("scroll")); await sleep(30); }
  await sleep(50);
  ok(!el.classList.contains("lw-hidden"), "scroll up shows");
  w3.FloatDock.hide();
  ok(el.classList.contains("lw-hidden"), "FloatDock.hide()");
  w3.FloatDock.show();
  ok(!el.classList.contains("lw-hidden"), "FloatDock.show()");
  w3.FloatDock.destroy();
  ok(!w3.document.getElementById("lw-root") && !w3.document.querySelector("style[data-floatdock]"), "destroy cleans up");
  w3.FloatDock.update();
  ok(w3.document.querySelector(".lw-mf"), "update after destroy remounts");

  const w4 = await mk(1200, `window.FLOATDOCK_CONFIG=JSON.parse('{"lineUrl":"https://l.example","__proto__":{"polluted":1}}')`);
  ok(w4.Object.prototype.polluted === undefined && w4.FloatDock.getConfig().polluted === undefined, "__proto__ ignored");

  const w5 = await mk(1200, null);
  ok(w5.document.querySelector(".lw-d-float").getAttribute("href") === "https://lin.ee/xxxxxxx", "in-file CONFIG placeholder used when no page config");

  console.log(fail ? `\n${fail} FAILED` : "\nALL PASSED");
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
