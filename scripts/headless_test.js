// Headless Electron QA: clicks through every view/control, fails on console errors.
// Run: xvfb-run -a npx electron --no-sandbox scripts/headless_test.js   (Linux)
//      npx electron scripts/headless_test.js                              (macOS/Windows)
const { app, BrowserWindow } = require("electron");
const path = require("path");
app.disableHardwareAcceleration();
let failures = 0;
const check = (name, ok, extra = "") => {
  console.log((ok ? "PASS " : "FAIL ") + name + (extra ? " — " + extra : ""));
  if (!ok) failures++;
};
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1280, height: 900, show: false,
    webPreferences: { sandbox: true, contextIsolation: true } });
  const errors = [];
  win.webContents.on("console-message", (e, level, msg) => { if (level >= 2) errors.push(msg); });
  await win.loadFile(path.join(__dirname, "..", "src", "index.html"));
  await new Promise(r => setTimeout(r, 1200));
  const js = s => win.webContents.executeJavaScript(s);

  let r = await js(`({algos:MLU_ALGORITHMS.length,cats:MLU_CATEGORIES.length,
    cards:document.querySelectorAll('#categoryCards .tile').length,
    labs:document.querySelectorAll('#labGrid .tile').length})`);
  check("registry 145/10, cards+labs rendered", r.algos === 145 && r.cats === 10 && r.cards === 10 && r.labs === 145, JSON.stringify(r));

  // Universe controls
  r = await js(`(()=>{document.querySelector('#uniPause').click();const p=document.querySelector('#uniPause').textContent;
    document.querySelector('#uniPause').click();document.querySelector('#uniZoomIn').click();
    document.querySelector('#uniZoomOut').click();inspectPlanet(0);
    return{p,info:document.querySelector('#planetInfo').textContent}})()`);
  check("universe pause/zoom/inspect", r.p === "Play" && r.info.includes("Supervised"), r.info.slice(0, 60));

  // Search + category filter
  r = await js(`(()=>{const s=document.querySelector('#globalSearch');s.value='k-means';s.dispatchEvent(new Event('input'));
    const n=document.querySelectorAll('#labGrid .tile').length;s.value='';s.dispatchEvent(new Event('input'));
    openCategory('Deep Learning');const d=document.querySelectorAll('#labGrid .tile').length;
    document.querySelector('#categoryFilter').value='';renderLabs();return{n,d}})()`);
  check("search filters, category filter (21 deep)", r.n === 1 && r.d === 21, JSON.stringify(r));

  // Labs across families + controls
  for (const name of ["Linear Regression","K-Nearest Neighbours","K-Means","Transformer",
                      "Q-Learning","GARCH","Isolation Forest","Collaborative Filtering",
                      "Gaussian Processes","Genetic Algorithms","Self-Training","PCA"]) {
    r = await js(`(()=>{openLab(${JSON.stringify(name)});
      document.querySelector('#simStep').click();document.querySelector('#simStep').click();
      const param=document.querySelector('#simParam');param.value=8;param.dispatchEvent(new Event('input'));
      const noise=document.querySelector('#simNoise');noise.value=60;noise.dispatchEvent(new Event('input'));
      document.querySelector('#simReset').click();
      return{readout:document.querySelector('#simReadout').textContent,
             title:document.querySelector('#labDetail h2').textContent}})()`);
    check("lab+controls: " + name, r.title === name && r.readout.length > 5, r.readout.slice(0, 70));
  }
  // Play/pause, maths levels, quiz, complete, bookmark, notes
  r = await js(`(async()=>{openLab('Linear Regression');
    document.querySelector('#simPlay').click();await new Promise(r=>setTimeout(r,950));
    const playing=document.querySelector('#simPlay').textContent;
    document.querySelector('#simPlay').click();
    document.querySelectorAll('.mathBtn')[2].click();
    const math=document.querySelector('#mathText').textContent;
    const correct=[...document.querySelectorAll('.quizBtn')].find(b=>b.dataset.ok==='true');correct.click();
    const quizMsg=document.querySelector('#quizMsg').textContent;
    if(!document.querySelector('#completeBtn').textContent.includes('Completed'))document.querySelector('#completeBtn').click();
    if(!document.querySelector('#bookmarkBtn').textContent.includes('Bookmarked'))document.querySelector('#bookmarkBtn').click();
    const note=document.querySelector('#noteBox');note.value='weights shrink error';note.dispatchEvent(new Event('input'));
    return{playing,math,quizMsg,stored:localStorage.getItem('mlu_completed')}})()`);
  check("play/pause toggles", r.playing.includes("Pause"), r.playing);
  check("advanced maths level", r.math.length > 10, r.math.slice(0, 60));
  check("quiz correct path", r.quizMsg.includes("Correct"), r.quizMsg);
  check("complete/bookmark/notes persist", (r.stored || "").includes("Linear Regression"), r.stored);

  // Comparison lab both tasks
  for (const task of ["regression", "classification"]) {
    r = await js(`(()=>{showView('compare');document.querySelector('#cmpTask').value='${task}';
      document.querySelector('#cmpRun').click();
      return document.querySelector('#cmpResults').textContent})()`);
    check("comparison " + task, r.includes("wins here") && r.includes("MAE"), r.replace(/\s+/g, " ").slice(0, 90));
  }
  // Dataset: synthetic switch, train, CSV upload parse
  r = await js(`(async()=>{showView('dataset');
    const sel=document.querySelector('#dsSelect');sel.value='fraud';sel.dispatchEvent(new Event('change'));
    document.querySelector('#dsTrain').click();
    const res=document.querySelector('#dsResult').textContent;
    const csv='a,b,target\\n1,2,3\\n4,5,9\\n7,8,15\\n10,11,21';
    const dt=new DataTransfer();dt.items.add(new File([csv],'t.csv',{type:'text/csv'}));
    const up=document.querySelector('#dsUpload');up.files=dt.files;up.dispatchEvent(new Event('change'));
    await new Promise(r=>setTimeout(r,400));
    return{res,stats:document.querySelector('#dsStats').textContent}})()`);
  check("dataset synthetic+train", r.res.includes("test MAE"), r.res.slice(0, 80));
  check("dataset CSV upload parse", r.stats.includes("4 rows") && r.stats.includes("target"), r.stats.slice(0, 80));

  // Finance: every indicator
  for (const ind of ["sma", "ema", "rsi", "macd", "atr"]) {
    r = await js(`(()=>{showView('finance');document.querySelector('#finInd').value='${ind}';
      document.querySelector('#finRun').click();
      return document.querySelector('#finResults').textContent})()`);
    check("finance walk-forward " + ind, r.includes("Sharpe") && r.includes("no look-ahead"),
      r.replace(/\s+/g, " ").slice(0, 80));
  }
  // Theme + progress + flashcard
  r = await js(`(()=>{document.querySelector('#themeBtn').click();
    const t=document.documentElement.dataset.theme;document.querySelector('#themeBtn').click();
    showView('progress');const before=document.querySelector('#flashcard').textContent;
    document.querySelector('#flashNext').click();
    return{t,prog:document.querySelector('#progressStats').textContent,
           flashChanged:before!==document.querySelector('#flashcard').textContent}})()`);
  check("theme toggle", r.t === "light" || r.t === "dark", r.t);
  check("progress+flashcard", r.prog.includes("/145") && r.flashChanged, r.prog.slice(0, 60));

  check("zero console errors", errors.length === 0, errors.join(" | ").slice(0, 200));
  console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL HEADLESS CHECKS PASSED");
  app.exit(failures ? 1 : 0);
});
