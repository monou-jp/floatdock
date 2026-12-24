// Copy floatdock.js into docs/ (GitHub Pages publishes docs/ only).
// Usage: npm run sync-docs        -> copy
//        node scripts/sync-docs.js --check -> exit 1 if docs/floatdock.js is out of date
"use strict";
var fs = require("fs");
var path = require("path");

var root = path.join(__dirname, "..");
var src = path.join(root, "floatdock.js");
var dst = path.join(root, "docs", "floatdock.js");

if (process.argv.indexOf("--check") !== -1) {
  var same = fs.existsSync(dst) && fs.readFileSync(src).equals(fs.readFileSync(dst));
  if (!same) {
    console.error("docs/floatdock.js is out of sync with floatdock.js. Run `npm run sync-docs`.");
    process.exit(1);
  }
  console.log("docs/floatdock.js is in sync.");
} else {
  fs.copyFileSync(src, dst);
  console.log("Copied floatdock.js -> docs/floatdock.js");
}
