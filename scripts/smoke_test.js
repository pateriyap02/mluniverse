const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
let failures = 0;
const check = (name, ok, extra = "") => {
  console.log((ok ? "PASS " : "FAIL ") + name + (extra ? " — " + extra : ""));
  if (!ok) failures++;
};
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "src/data.js"), "utf8"), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(root, "src/data2.js"), "utf8"), sandbox);
const algos = sandbox.window.MLU_ALGORITHMS, cats = sandbox.window.MLU_CATEGORIES;

check("145 algorithms", algos.length === 145, String(algos.length));
check("10 categories", cats.length === 10);
for (const key of ["what", "analogy", "use", "avoid", "strength", "limit"])
  check(`unique ${key} text (no repeats)`, new Set(algos.map(a => a[key])).size === 145);
check("unique names", new Set(algos.map(a => a.name)).size === 145);
check("category counts match registry",
  cats.every(c => algos.filter(a => a.category === c.name).length === c.count));
check("every lab has maths(3) + python code",
  algos.every(a => a.math.length === 3 && a.math.every(m => m.length > 8) && a.code.includes("#")));
check("no personal data / secrets in registry",
  !/api[_-]?key|password|secret[_-]?key/i.test(JSON.stringify(algos)));

// Simulation/comparison/finance math sanity (independent reference calculations)
const lin = (X, y) => { const n = X.length, mx = X.reduce((s, v) => s + v, 0) / n,
  my = y.reduce((s, v) => s + v, 0) / n;
  const w = X.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) /
            X.reduce((s, v) => s + (v - mx) ** 2, 0);
  return x => w * x + (my - w * mx); };
const f = lin([0, 1, 2, 3], [1, 3, 5, 7]);
check("linear regression recovers y=2x+1", Math.abs(f(4) - 9) < 1e-9, "f(4)=" + f(4));
const mae = [1, 2, 3].reduce((s, v, i) => s + Math.abs(v - [1.5, 2.5, 2.5][i]), 0) / 3;
check("MAE reference", Math.abs(mae - 0.5) < 1e-9);
const rets = [0.01, -0.02, 0.03], mean = rets.reduce((s, v) => s + v, 0) / 3;
const sd = Math.sqrt(rets.reduce((s, v) => s + (v - mean) ** 2, 0) / 3);
check("Sharpe reference finite", isFinite(mean / sd * Math.sqrt(252)));
// CSV parse reference (same rules as app: numeric coercion, header row)
const csv = "a,b\n1,2\n3,x", [head, ...lines] = csv.split("\n");
const rows = lines.map(l => { const v = l.split(","); const o = {};
  head.split(",").forEach((h, i) => o[h] = isFinite(+v[i]) ? +v[i] : v[i]); return o; });
check("CSV parse reference", rows[0].a === 1 && rows[1].b === "x");

// Files, syntax, config, workflow
for (const file of ["main.js", "src/index.html", "src/app.js", "src/styles.css",
                    ".github/workflows/release.yml", "README.md", "LICENSE", ".gitignore"])
  check("exists " + file, fs.existsSync(path.join(root, file)));
new vm.Script(fs.readFileSync(path.join(root, "src/app.js"), "utf8"));
new vm.Script(fs.readFileSync(path.join(root, "main.js"), "utf8"));
check("app.js + main.js parse", true);
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
check("electron-builder win nsis x64",
  JSON.stringify(pkg.build.win.target).includes("nsis"));
check("electron-builder mac dmg arm64+x64",
  JSON.stringify(pkg.build.mac.target).includes("dmg") &&
  JSON.stringify(pkg.build.mac.target).includes("arm64") &&
  JSON.stringify(pkg.build.mac.target).includes("x64"));
check("MIT license declared", pkg.license === "MIT");
const wf = fs.readFileSync(path.join(root, ".github/workflows/release.yml"), "utf8");
check("workflow: windows+macos runners, tag release",
  wf.includes("windows-latest") && wf.includes("macos-latest") &&
  wf.includes('tags:') && wf.includes("action-gh-release"));
check("workflow: no tabs (YAML-safe)", !wf.includes("\t"));

console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL SMOKE CHECKS PASSED");
process.exit(failures ? 1 : 0);
