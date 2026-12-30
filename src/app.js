"use strict";
const ALGOS=window.MLU_ALGORITHMS,CATS=window.MLU_CATEGORIES;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{return JSON.parse(localStorage.getItem("mlu_"+k))??d}catch{return d}},set(k,v){localStorage.setItem("mlu_"+k,JSON.stringify(v))}};
let completed=new Set(store.get("completed",[])),bookmarks=new Set(store.get("bookmarks",[])),notes=store.get("notes",{}),quiz=store.get("quiz",{});
const save=()=>{store.set("completed",[...completed]);store.set("bookmarks",[...bookmarks]);store.set("notes",notes);store.set("quiz",quiz)};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let rngState=42;const rand=()=>{rngState=(rngState*1103515245+12345)%2147483648;return rngState/2147483648};
const gauss=()=> (rand()+rand()+rand()-1.5)*1.15;

/* theme */
const applyTheme=t=>{document.documentElement.dataset.theme=t;$("#themeBtn").textContent=t==="dark"?"☀️":"🌙";store.set("theme",t)};
applyTheme(store.get("theme","dark"));
$("#themeBtn").onclick=()=>applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");

/* tabs */
function showView(v){$$("#tabs button").forEach(b=>b.classList.toggle("active",b.dataset.view===v));$$(".view").forEach(s=>s.classList.toggle("active",s.id==="view-"+v));if(v==="progress")renderProgress()}
$$("#tabs button").forEach(b=>b.onclick=()=>showView(b.dataset.view));

/* ---------- Universe (canvas 3D-ish orbit) ---------- */
const uc=$("#universeCanvas"),uctx=uc.getContext("2d");
let angle=0,tilt=0.42,zoom=1,uniPaused=false,drag=null,hoverPlanet=null;
const stars=Array.from({length:220},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.6+0.3}));
function planetPos(i,t){const a=t+i*(Math.PI*2/CATS.length),rx=uc.width*0.36*zoom,ry=rx*tilt;
  return{x:uc.width/2+Math.cos(a)*rx,y:uc.height/2+Math.sin(a)*ry,z:Math.sin(a),r:(26+CATS[i].count)*zoom*(0.82+0.18*Math.sin(a))}}
function drawUniverse(){const w=uc.width,h=uc.height;uctx.clearRect(0,0,w,h);
  uctx.fillStyle="#fff";stars.forEach(s=>{uctx.globalAlpha=.35+.4*Math.abs(Math.sin(angle*2+s.x*9));uctx.beginPath();uctx.arc(s.x*w,s.y*h,s.r,0,7);uctx.fill()});uctx.globalAlpha=1;
  uctx.strokeStyle="rgba(148,163,255,.25)";uctx.beginPath();uctx.ellipse(w/2,h/2,w*.36*zoom,w*.36*zoom*tilt,0,0,7);uctx.stroke();
  const sun=uctx.createRadialGradient(w/2-8,h/2-8,4,w/2,h/2,46);sun.addColorStop(0,"#fef9c3");sun.addColorStop(.6,"#f59e0b");sun.addColorStop(1,"rgba(245,158,11,0)");
  uctx.fillStyle=sun;uctx.beginPath();uctx.arc(w/2,h/2,46,0,7);uctx.fill();
  uctx.fillStyle="#fff7ed";uctx.font="bold 13px system-ui";uctx.textAlign="center";uctx.fillText("ML",w/2,h/2+4);
  const order=CATS.map((c,i)=>i).sort((a,b)=>planetPos(a,angle).z-planetPos(b,angle).z);
  order.forEach(i=>{const c=CATS[i],p=planetPos(i,angle);
    uctx.strokeStyle=c.color+"55";uctx.beginPath();uctx.moveTo(w/2,h/2);uctx.lineTo(p.x,p.y);uctx.stroke();
    const g=uctx.createRadialGradient(p.x-p.r*.35,p.y-p.r*.35,2,p.x,p.y,p.r);g.addColorStop(0,"#ffffff");g.addColorStop(.35,c.color);g.addColorStop(1,"#0b1026");
    uctx.fillStyle=g;uctx.shadowColor=c.color;uctx.shadowBlur=hoverPlanet===i?34:16;
    uctx.beginPath();uctx.arc(p.x,p.y,p.r,0,7);uctx.fill();uctx.shadowBlur=0;
    uctx.strokeStyle=c.color+"aa";uctx.beginPath();uctx.ellipse(p.x,p.y,p.r*1.45,p.r*.42,-.35,0,7);uctx.stroke();
    uctx.fillStyle="#eef2ff";uctx.font="600 12px system-ui";
    const label=c.name.replace(" Learning","").replace(" & Probabilistic Models","").replace(" & Optimisation Algorithms"," & Optimisation");
    uctx.fillText(label,p.x,p.y+p.r+18);uctx.fillStyle="#9aa7c7";uctx.font="11px system-ui";uctx.fillText(c.count+" algorithms",p.x,p.y+p.r+33)});
  if(!uniPaused&&!drag)angle+=0.0016;
  requestAnimationFrame(drawUniverse)}
drawUniverse();
function planetAt(ev){const r=uc.getBoundingClientRect(),x=(ev.clientX-r.left)*uc.width/r.width,y=(ev.clientY-r.top)*uc.height/r.height;
  for(let i=0;i<CATS.length;i++){const p=planetPos(i,angle);if(Math.hypot(x-p.x,y-p.y)<p.r+8)return i}return null}
uc.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,moved:false};uc.setPointerCapture(e.pointerId)});
uc.addEventListener("pointermove",e=>{hoverPlanet=planetAt(e);uc.style.cursor=hoverPlanet!=null?"pointer":"grab";
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;angle+=dx*0.005;tilt=Math.min(.85,Math.max(.15,tilt+dy*0.002));drag.x=e.clientX;drag.y=e.clientY}});
uc.addEventListener("pointerup",e=>{if(drag&&!drag.moved){const i=planetAt(e);if(i!=null)inspectPlanet(i)}drag=null});
uc.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.min(1.8,Math.max(.55,zoom*(e.deltaY<0?1.08:0.93)))},{passive:false});
$("#uniPause").onclick=e=>{uniPaused=!uniPaused;e.target.textContent=uniPaused?"Play":"Pause"};
$("#uniZoomIn").onclick=()=>zoom=Math.min(1.8,zoom*1.15);$("#uniZoomOut").onclick=()=>zoom=Math.max(.55,zoom/1.15);
function inspectPlanet(i){const c=CATS[i],done=ALGOS.filter(a=>a.category===c.name&&completed.has(a.name)).length;
  $("#planetInfo").innerHTML=`<strong style="color:${c.color}">${esc(c.name)}</strong> — ${esc(c.blurb)} ${c.count} algorithms · ${done} completed. <button class="primary" onclick="openCategory('${esc(c.name)}')">Enter planet →</button>`}
window.openCategory=name=>{$("#categoryFilter").value=name;renderLabs();showView("labs")};

/* category cards + filter */
$("#categoryCards").innerHTML=CATS.map(c=>`<button class="tile" onclick="openCategory('${esc(c.name)}')"><span class="dot" style="background:${c.color};color:${c.color}"></span><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p><p><strong>${c.count}</strong> algorithms</p></button>`).join("");
$("#categoryFilter").innerHTML='<option value="">All categories</option>'+CATS.map(c=>`<option>${esc(c.name)}</option>`).join("");
$("#categoryFilter").onchange=renderLabs;
$("#globalSearch").addEventListener("input",()=>{showView("labs");renderLabs()});

function renderLabs(){const q=$("#globalSearch").value.toLowerCase(),cat=$("#categoryFilter").value;
  const list=ALGOS.filter(a=>(!cat||a.category===cat)&&(!q||a.name.toLowerCase().includes(q)||a.category.toLowerCase().includes(q)));
  $("#labCount").textContent=list.length+" labs";
  $("#labGrid").innerHTML=list.map(a=>{const c=CATS.find(x=>x.name===a.category);
    return `<button class="tile" onclick="openLab('${esc(a.name)}')"><span class="dot" style="background:${c.color};color:${c.color}"></span> <span class="chip">${esc(a.category)}</span>${completed.has(a.name)?'<span class="chip">✓ done</span>':""}<h3>${esc(a.name)}</h3><p>${esc(a.what)}</p></button>`}).join("")||"<p>No matches.</p>"}

/* ---------- Lab detail + simulation ---------- */
let sim={timer:null,step:0,algo:null,points:[]};
window.openLab=name=>{const a=ALGOS.find(x=>x.name===name);if(!a)return;showView("labs");sim.algo=a;sim.step=0;
  const others=ALGOS.filter(x=>x.category===a.category&&x.name!==a.name);
  const quizOpts=[a.analogy,others[0]?.analogy||"—",others[1]?.analogy||"—"].sort(()=>0.5-Math.random());
  $("#labDetail").classList.remove("hidden");
  $("#labDetail").innerHTML=`
   <span class="chip">${esc(a.category)}</span><span class="chip">${esc(a.family)}</span>
   <h2>${esc(a.name)}</h2>
   <p><strong>What it is:</strong> ${esc(a.what)}</p>
   <p><strong>Everyday analogy:</strong> ${esc(a.analogy)}</p>
   <p><strong>Use it when:</strong> ${esc(a.use)}<br><strong>Avoid it when:</strong> ${esc(a.avoid)}</p>
   <p><strong>Strength:</strong> ${esc(a.strength)}<br><strong>Limitation:</strong> ${esc(a.limit)}</p>
   <canvas id="simCanvas" width="1000" height="380"></canvas>
   <div class="sim-controls">
     <button id="simPlay" class="primary">▶ Play</button><button id="simStep">Step</button><button id="simReset">Reset</button>
     <label>Parameter <input id="simParam" type="range" min="1" max="10" value="4"></label>
     <label>Noise <input id="simNoise" type="range" min="0" max="100" value="30"></label>
     <label>Samples <input id="simSamples" type="range" min="20" max="220" value="110"></label>
     <span id="simReadout" class="hint"></span>
   </div>
   <h3>Maths, progressively</h3>
   <div class="toolbar">${["Beginner","Intermediate","Advanced"].map((l,i)=>`<button class="mathBtn" data-i="${i}">${l}</button>`).join("")}</div>
   <p id="mathText">${esc(a.math[0])}</p>
   <h3>Python implementation (run on your own machine)</h3>
   <pre>${esc(a.code)}</pre><button id="copyCode">Copy code</button>
   <h3>Quick check</h3><p>Which analogy fits ${esc(a.name)}?</p>
   ${quizOpts.map(o=>`<button class="quizBtn" data-ok="${o===a.analogy}">${esc(o)}</button>`).join(" ")}
   <span id="quizMsg"></span>
   <h3>Your notes</h3><textarea id="noteBox" placeholder="Write what clicked for you…">${esc(notes[a.name]||"")}</textarea>
   <div class="toolbar"><button id="completeBtn" class="primary">${completed.has(a.name)?"✓ Completed":"Mark complete"}</button>
   <button id="bookmarkBtn">${bookmarks.has(a.name)?"★ Bookmarked":"☆ Bookmark"}</button></div>`;
  $$(".mathBtn").forEach(b=>b.onclick=()=>$("#mathText").textContent=a.math[+b.dataset.i]);
  $("#copyCode").onclick=()=>navigator.clipboard?.writeText(a.code);
  $$(".quizBtn").forEach(b=>b.onclick=()=>{const ok=b.dataset.ok==="true";quiz[a.name]=ok;save();$("#quizMsg").textContent=ok?"✅ Correct!":"❌ Not quite — re-read the analogy above."});
  $("#noteBox").oninput=e=>{notes[a.name]=e.target.value;save()};
  $("#completeBtn").onclick=e=>{completed.has(a.name)?completed.delete(a.name):completed.add(a.name);save();e.target.textContent=completed.has(a.name)?"✓ Completed":"Mark complete";renderLabs()};
  $("#bookmarkBtn").onclick=e=>{bookmarks.has(a.name)?bookmarks.delete(a.name):bookmarks.add(a.name);save();e.target.textContent=bookmarks.has(a.name)?"★ Bookmarked":"☆ Bookmark"};
  ["simParam","simNoise","simSamples"].forEach(id=>$("#"+id).oninput=()=>{genSimPoints();drawSim()});
  $("#simReset").onclick=()=>{sim.step=0;genSimPoints();drawSim()};
  $("#simStep").onclick=()=>{sim.step++;drawSim()};
  $("#simPlay").onclick=e=>{if(sim.timer){clearInterval(sim.timer);sim.timer=null;e.target.textContent="▶ Play"}
    else{sim.timer=setInterval(()=>{sim.step++;drawSim()},420);e.target.textContent="⏸ Pause"}};
  genSimPoints();drawSim();
  $("#labDetail").scrollIntoView({behavior:"smooth"})};
document.addEventListener("click",e=>{const b=e.target.closest("[data-open-lab]");if(b)openLab(b.dataset.openLab)});

function genSimPoints(){const n=+($("#simSamples")?.value||110),noise=+($("#simNoise")?.value||30)/100;rngState=1234;
  sim.points=Array.from({length:n},(_,i)=>{const cluster=i%3,cx=[.25,.55,.8][cluster],cy=[.65,.3,.6][cluster];
    const x=rand(),y=Math.min(.97,Math.max(.03,0.85-0.62*x+gauss()*noise*.45));
    const px=Math.min(.97,Math.max(.03,cx+gauss()*(.06+noise*.12))),py=Math.min(.97,Math.max(.03,cy+gauss()*(.06+noise*.12)));return{x,y,cx:px,cy:py,cluster,label:px+py>1?1:0,reward:rand()}})}

function drawSim(){const cv=$("#simCanvas");if(!cv||!sim.algo)return;const ctx=cv.getContext("2d"),W=cv.width,H=cv.height,a=sim.algo;
  const param=+($("#simParam")?.value||4),t=Math.min(1,sim.step/14),P=sim.points;
  ctx.clearRect(0,0,W,H);ctx.strokeStyle="rgba(148,163,255,.25)";ctx.strokeRect(50,20,W-80,H-70);
  ctx.fillStyle="#9aa7c7";ctx.font="12px system-ui";ctx.fillText("feature →",W/2,H-14);ctx.save();ctx.translate(16,H/2);ctx.rotate(-Math.PI/2);ctx.fillText("value / class →",0,0);ctx.restore();
  const X=v=>50+v*(W-80),Y=v=>20+(1-v)*(H-70),cols=["#38bdf8","#f472b6","#4ade80","#facc15","#a78bfa"];
  let readout="";
  if(["regression","boosting","tree","forest"].includes(a.family)){
    P.forEach(p=>{ctx.fillStyle="#e2e8f0";ctx.beginPath();ctx.arc(X(p.x),Y(p.y),3.4,0,7);ctx.fill()});
    const slope=-0.62*t-0.05*(1-t),intercept=0.85*t+0.55*(1-t);
    ctx.strokeStyle="#f59e0b";ctx.lineWidth=3;ctx.beginPath();
    if(a.family==="tree"||a.family==="forest"){for(let i=0;i<=param;i++){const x0=i/param,x1=(i+1)/param,seg=P.filter(p=>p.x>=x0&&p.x<x1),m=seg.length?seg.reduce((s,p)=>s+p.y,0)/seg.length:.5;
      ctx.moveTo(X(x0),Y(m));ctx.lineTo(X(x1),Y(m))}}
    else if(a.name.includes("Polynomial")){for(let i=0;i<=60;i++){const x=i/60,y=intercept+slope*x+0.35*t*(x-.5)**2;i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y))}}
    else{ctx.moveTo(X(0),Y(intercept));ctx.lineTo(X(1),Y(intercept+slope))}
    ctx.stroke();ctx.lineWidth=1;
    const err=P.reduce((s,p)=>s+Math.abs(p.y-(intercept+slope*p.x)),0)/P.length;
    ctx.strokeStyle="rgba(244,114,182,.5)";P.slice(0,40).forEach(p=>{ctx.beginPath();ctx.moveTo(X(p.x),Y(p.y));ctx.lineTo(X(p.x),Y(intercept+slope*p.x));ctx.stroke()});
    readout=`step ${sim.step} · mean |residual| ${err.toFixed(3)} · weights adjusting toward lower error`;
  }else if(a.family==="classification"||a.family==="bayesian"||a.family==="semisupervised"){
    for(let gx=0;gx<44;gx++)for(let gy=0;gy<22;gy++){const x=gx/44,y=gy/22;
      const score=a.name.includes("K-Nearest")?P.slice().sort((p,q)=>(p.cx-x)**2+(p.cy-y)**2-((q.cx-x)**2+(q.cy-y)**2)).slice(0,param).reduce((s,p)=>s+p.label,0)/param
        :1/(1+Math.exp(-((x+y-1)* (2+param) *t - (1-t)*2)));
      ctx.fillStyle=score>.5?"rgba(244,114,182,.20)":"rgba(56,189,248,.20)";ctx.fillRect(X(x),Y(y+1/22),(W-80)/44,(H-70)/22)}
    P.forEach(p=>{ctx.fillStyle=p.label?"#f472b6":"#38bdf8";ctx.beginPath();ctx.arc(X(p.cx),Y(p.cy),4,0,7);ctx.fill()});
    const acc=P.filter(p=>(p.cx+p.cy>1?1:0)===p.label).length/P.length;
    readout=`decision regions · parameter ${param} · training accuracy ${(acc*100).toFixed(0)}%`;
  }else if(a.family==="clustering"||a.family==="dimred"||a.family==="anomaly"){
    const k=Math.min(5,Math.max(2,param-1));
    P.forEach((p,i)=>{const c=i%k;const x=p.cx+(0.5-p.cx)*(a.family==="dimred"?t*.55:0),y=p.cy+(0.5-p.cy)*(a.family==="dimred"?t*.2:0);
      ctx.fillStyle=a.family==="anomaly"&&(p.cx>.9||p.cy<.08)?"#ef4444":cols[c];ctx.beginPath();ctx.arc(X(x),Y(y),4,0,7);ctx.fill()});
    for(let c=0;c<k;c++){const seg=P.filter((_,i)=>i%k===c),mx=seg.reduce((s,p)=>s+p.cx,0)/seg.length,my=seg.reduce((s,p)=>s+p.cy,0)/seg.length;
      ctx.strokeStyle=cols[c];ctx.lineWidth=2;ctx.beginPath();ctx.arc(X(mx),Y(my),12+8*Math.sin(sim.step/2),0,7);ctx.stroke();ctx.lineWidth=1}
    readout=a.family==="dimred"?`projection keeps main variance · step ${sim.step}`:a.family==="anomaly"?`${k} groups · red = anomaly candidates`:`${k} clusters · centres pulsing · step ${sim.step}`;
  }else if(a.family==="neural"){
    const layers=[3,Math.min(8,param+2),Math.min(8,param+1),2],pos=layers.map((n,li)=>Array.from({length:n},(_,i)=>({x:.12+li*.25,y:.15+.7*(n===1?.5:i/(n-1))})));
    pos.forEach((layer,li)=>{if(li===pos.length-1)return;layer.forEach(p=>pos[li+1].forEach(q=>{
      ctx.strokeStyle=`rgba(56,189,248,${.12+.5*Math.abs(Math.sin(sim.step/3+p.y*5+q.y*3))})`;ctx.beginPath();ctx.moveTo(X(p.x),Y(p.y));ctx.lineTo(X(q.x),Y(q.y));ctx.stroke()}))});
    pos.flat().forEach(p=>{ctx.fillStyle="#f472b6";ctx.beginPath();ctx.arc(X(p.x),Y(p.y),11,0,7);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(X(p.x)-3,Y(p.y)-3,3.5,0,7);ctx.fill()});
    readout=`forward signal + backprop · hidden width ${param+2} · step ${sim.step}`;
  }else if(a.family==="rl"){
    const G=8,cell=(H-90)/G,ox=W/2-cell*G/2;
    for(let i=0;i<G;i++)for(let j=0;j<G;j++){ctx.fillStyle=(i===G-1&&j===G-1)?"#4ade80":((i*7+j*3)%11===0?"#7f1d1d":"rgba(148,163,255,.12)");
      ctx.fillRect(ox+j*cell,25+i*cell,cell-3,cell-3)}
    let x=0,y=0;ctx.strokeStyle="#facc15";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(ox+cell/2,25+cell/2);
    for(let s=0;s<Math.min(sim.step,26);s++){if(x<G-1&&(s%2===0||y>=G-1))x++;else if(y<G-1)y++;ctx.lineTo(ox+x*cell+cell/2,25+y*cell+cell/2)}
    ctx.stroke();ctx.lineWidth=1;readout=`agent exploring gridworld · exploration ${param}/10 · step ${sim.step} · goal = green`;
  }else if(a.family==="timeseries"){
    ctx.strokeStyle="#38bdf8";ctx.lineWidth=2;ctx.beginPath();const vals=[];
    P.slice(0,90).forEach((p,i)=>{const v=.5+.22*Math.sin(i/6)+.12*Math.sin(i/17)+ (p.y-.5)*.35;vals.push(v);i?ctx.lineTo(X(i/110),Y(v)):ctx.moveTo(X(0),Y(v))});ctx.stroke();
    ctx.strokeStyle="#f59e0b";ctx.beginPath();vals.forEach((v,i)=>{const m=vals.slice(Math.max(0,i-param),i+1).reduce((s,x)=>s+x,0)/Math.min(i+1,param+1);i?ctx.lineTo(X(i/110),Y(m)):ctx.moveTo(X(0),Y(m))});ctx.stroke();ctx.lineWidth=1;
    ctx.fillStyle="rgba(244,114,182,.25)";ctx.fillRect(X(.82),20,X(1)-X(.82),H-70);
    readout=`history (blue) · smoothed/forecast (amber) · window ${param} · shaded = forecast horizon`;
  }else if(a.family==="recommender"){
    const rows=8,colsN=12,cw=(W-140)/colsN,ch=(H-110)/rows;
    for(let i=0;i<rows;i++)for(let j=0;j<colsN;j++){const v=(Math.sin(i*2.1+j*1.3+sim.step/4)+1)/2;
      ctx.fillStyle=`rgba(250,204,21,${.08+v*.75})`;ctx.fillRect(90+j*cw,35+i*ch,cw-4,ch-4)}
    ctx.fillStyle="#e2e8f0";ctx.fillText("users ↓   items →   brighter = predicted liking",90,H-24);
    readout=`latent taste factors ${param} · matrix filling in as it learns`;
  }else{ /* optimization */
    ctx.strokeStyle="rgba(148,163,255,.6)";ctx.beginPath();
    for(let i=0;i<=100;i++){const x=i/100,y=.55-.38*Math.exp(-((x-.72)**2)/.01)-.2*Math.exp(-((x-.25)**2)/.02)+.08*Math.sin(x*14);i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y))}ctx.stroke();
    for(let i=0;i<param*4;i++){const x=.08+.84*((i*37+sim.step*13)%100)/100*(1-t*.55)+.72*t*.55,y=.55-.38*Math.exp(-((x-.72)**2)/.01)-.2*Math.exp(-((x-.25)**2)/.02)+.08*Math.sin(x*14);
      ctx.fillStyle="#4ade80";ctx.beginPath();ctx.arc(X(x),Y(y+.03),4.5,0,7);ctx.fill()}
    readout=`population searching the landscape · candidates ${param*4} · converging to the deepest valley`;
  }
  const r=$("#simReadout");if(r)r.textContent=readout;
}

/* ---------- Compare lab (real JS models) ---------- */
function linReg(X,y){const n=X.length,mx=X.reduce((s,v)=>s+v[0],0)/n,my=y.reduce((s,v)=>s+v,0)/n;
  let num=0,den=0;X.forEach((v,i)=>{num+=(v[0]-mx)*(y[i]-my);den+=(v[0]-mx)**2});const w=den?num/den:0,b=my-w*mx;return x=>w*x[0]+b}
function knn(X,y,k=5){return x=>{const s=X.map((v,i)=>({d:(v[0]-x[0])**2+(v[1]-x[1])**2,y:y[i]})).sort((a,b)=>a.d-b.d).slice(0,k);
  return s.reduce((a,v)=>a+v.y,0)/k}}
$("#cmpRun").onclick=()=>{rngState=777;const task=$("#cmpTask").value,noise=+$("#cmpNoise").value/100,n=260;
  const data=Array.from({length:n},()=>{const x=rand(),z=rand();
    return task==="regression"?{x:[x,z],y:2*x+0.6*Math.sin(x*6)+gauss()*noise*.8}:{x:[x,z],y:(x+z+gauss()*noise*.5>1)?1:0}});
  const train=data.slice(0,200),test=data.slice(200);
  const models=[["Linear/Logistic-style",linReg(train.map(d=>d.x),train.map(d=>d.y))],
    ["KNN (k=5)",knn(train.map(d=>d.x),train.map(d=>d.y),5)],
    ["KNN (k=15)",knn(train.map(d=>d.x),train.map(d=>d.y),15)],
    ["Mean baseline",()=>train.reduce((s,d)=>s+d.y,0)/train.length]];
  const rows=models.map(([name,f])=>{const t0=performance.now(),pred=test.map(d=>f(d.x)),ms=performance.now()-t0;
    const mae=pred.reduce((s,p,i)=>s+Math.abs(p-test[i].y),0)/test.length;
    const rmse=Math.sqrt(pred.reduce((s,p,i)=>s+(p-test[i].y)**2,0)/test.length);
    const my=test.reduce((s,d)=>s+d.y,0)/test.length,ss=test.reduce((s,d)=>s+(d.y-my)**2,0);
    const r2=1-pred.reduce((s,p,i)=>s+(p-test[i].y)**2,0)/ss;
    const acc=pred.filter((p,i)=>(p>.5?1:0)===test[i].y).length/test.length;
    return{name,mae,rmse,r2,acc,ms}});
  const best=rows.reduce((a,b)=>task==="regression"?(b.rmse<a.rmse?b:a):(b.acc>a.acc?b:a));
  $("#cmpResults").innerHTML=`<table><tr><th>Model</th><th>MAE</th><th>RMSE</th><th>R²</th><th>Accuracy</th><th>Time</th></tr>
    ${rows.map(r=>`<tr${r===best?' style="font-weight:700"':""}><td>${r.name}</td><td>${r.mae.toFixed(3)}</td><td>${r.rmse.toFixed(3)}</td><td>${r.r2.toFixed(3)}</td><td>${(r.acc*100).toFixed(0)}%</td><td>${r.ms.toFixed(1)} ms</td></tr>`).join("")}</table>
    <p><strong>${best.name}</strong> wins here. Flexible neighbours capture curves/boundaries; the linear model wins when the true pattern is straight and noise is high. Try raising noise and re-running.</p>`;
  const cv=$("#cmpCanvas"),ctx=cv.getContext("2d");ctx.clearRect(0,0,cv.width,cv.height);
  data.forEach(d=>{ctx.fillStyle=task==="classification"?(d.y?"#f472b6":"#38bdf8"):"#e2e8f0";
    ctx.beginPath();ctx.arc(50+d.x[0]*(cv.width-80),20+(1-(task==="regression"?Math.min(1,d.y/3):d.x[1]))*(cv.height-60),3.6,0,7);ctx.fill()})};

/* ---------- Dataset playground ---------- */
let dsRows=[],dsCols=[];
function synthDataset(kind){rngState=99;const rows=[];
  for(let i=0;i<140;i++){if(kind==="house"){const size=600+rand()*2400,rooms=1+Math.floor(rand()*5);rows.push({size:Math.round(size),rooms,age:Math.round(rand()*40),price:Math.round(size*4.2+rooms*18000+gauss()*25000)})}
    else if(kind==="iris"){const sp=i%3;rows.push({sepal:+(4.5+sp*.7+gauss()*.3).toFixed(2),petal:+(1.4+sp*1.8+gauss()*.35).toFixed(2),species:sp})}
    else if(kind==="customers"){const seg=i%3;rows.push({spend:Math.round(200+seg*700+gauss()*160),visits:Math.round(2+seg*5+rand()*4),segment:seg})}
    else if(kind==="fraud"){const fraud=rand()<.06;rows.push({amount:Math.round(fraud?4000+rand()*9000:100+rand()*1800),hour:Math.floor(rand()*24),fraud:fraud?1:0})}
    else{const day=i;rows.push({day,temp:+(24+7*Math.sin(day/9)+gauss()*1.6).toFixed(1),humidity:Math.round(55+20*Math.sin(day/13)+gauss()*7)})}}
  return rows}
function loadDataset(rows,label){dsRows=rows;dsCols=rows.length?Object.keys(rows[0]):[];
  $("#dsStats").innerHTML=`<p><strong>${esc(label)}</strong> · ${rows.length} rows · columns: ${dsCols.map(esc).join(", ")}</p>`;
  $("#dsTable").innerHTML=`<table><tr>${dsCols.map(c=>`<th>${esc(c)}</th>`).join("")}</tr>${rows.slice(0,12).map(r=>`<tr>${dsCols.map(c=>`<td>${esc(r[c])}</td>`).join("")}</tr>`).join("")}</table>`;
  const cv=$("#dsCanvas"),ctx=cv.getContext("2d");ctx.clearRect(0,0,cv.width,cv.height);
  const num=dsCols.filter(c=>rows.every(r=>isFinite(+r[c])));
  if(num.length>=2){const[a,b]=num,xs=rows.map(r=>+r[a]),ys=rows.map(r=>+r[b]);
    const norm=(v,arr)=>(v-Math.min(...arr))/((Math.max(...arr)-Math.min(...arr))||1);
    rows.forEach((r,i)=>{ctx.fillStyle=["#38bdf8","#f472b6","#4ade80"][i%3];ctx.beginPath();
      ctx.arc(50+norm(xs[i],xs)*(cv.width-90),20+(1-norm(ys[i],ys))*(cv.height-60),4,0,7);ctx.fill()});
    ctx.fillStyle="#9aa7c7";ctx.fillText(`${a} →`,cv.width/2,cv.height-12);ctx.fillText(b,12,24)}}
$("#dsSelect").onchange=e=>loadDataset(synthDataset(e.target.value),e.target.selectedOptions[0].textContent);
$("#dsUpload").onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(txt=>{
  const lines=txt.trim().split(/\r?\n/),head=lines[0].split(",").map(s=>s.trim());
  const rows=lines.slice(1,2000).map(l=>{const v=l.split(",");const o={};head.forEach((h,i)=>o[h]=isFinite(+v[i])?+v[i]:v[i]);return o});
  loadDataset(rows,"Uploaded CSV: "+f.name+" (stays on this device)")})};
$("#dsTrain").onclick=()=>{const num=dsCols.filter(c=>dsRows.every(r=>isFinite(+r[c])));
  if(num.length<2){$("#dsResult").textContent="Need at least two numeric columns.";return}
  const target=num[num.length-1],feat=num[0],split=Math.floor(dsRows.length*.8);
  const train=dsRows.slice(0,split),test=dsRows.slice(split);
  const f=linReg(train.map(r=>[+r[feat]]),train.map(r=>+r[target]));
  const mae=test.reduce((s,r)=>s+Math.abs(f([+r[feat]])-r[target]),0)/Math.max(1,test.length);
  $("#dsResult").innerHTML=`<p>Chronological/order split 80/20 · predicting <strong>${esc(target)}</strong> from <strong>${esc(feat)}</strong> with linear regression · test MAE <strong>${mae.toFixed(2)}</strong>. Standardising features and adding more of them is your next experiment.</p>`};
loadDataset(synthDataset("house"),"House prices (synthetic)");

/* ---------- Finance lab ---------- */
$("#finRun").onclick=()=>{rngState=2026;const n=520,price=[100];let vol=.012;
  for(let i=1;i<n;i++){vol=Math.max(.004,vol*.94+Math.abs(gauss())*.004);price.push(price[i-1]*Math.exp(gauss()*vol+.0004))}
  const ind=$("#finInd").value,cost=+$("#finCost").value/10000;
  const sma=(arr,i,w)=>arr.slice(Math.max(0,i-w+1),i+1).reduce((s,v)=>s+v,0)/Math.min(i+1,w);
  const emaArr=[];price.forEach((p,i)=>emaArr.push(i?p*.12+emaArr[i-1]*.88:p));
  let equity=1,peak=1,maxDD=0,position=0,trades=0,wins=0;const curve=[],rets=[];
  for(let i=30;i<n;i++){let signal=0;
    if(ind==="sma")signal=sma(price,i,10)>sma(price,i,30)?1:0;
    else if(ind==="ema")signal=emaArr[i]>sma(price,i,30)?1:0;
    else if(ind==="macd"){const m=sma(price,i,12)-sma(price,i,26);signal=m>0?1:0}
    else if(ind==="atr"){const atr=sma(price.map((p,j)=>j?Math.abs(p-price[j-1]):0),i,14);signal=price[i]>price[i-1]+atr*.5?1:position}
    else{const gains=[],losses=[];for(let j=i-13;j<=i;j++){const d=price[j]-price[j-1];gains.push(Math.max(d,0));losses.push(Math.max(-d,0))}
      const rsi=100-100/(1+(gains.reduce((s,v)=>s+v,0)/14)/((losses.reduce((s,v)=>s+v,0)/14)||1e-9));signal=rsi<32?1:rsi>68?0:position}
    if(signal!==position){trades++;equity*=1-cost;position=signal}
    const r=position*(price[i]/price[i-1]-1);rets.push(r);if(r>0)wins++;
    equity*=1+r;peak=Math.max(peak,equity);maxDD=Math.min(maxDD,equity/peak-1);curve.push(equity)}
  const mean=rets.reduce((s,v)=>s+v,0)/rets.length,sd=Math.sqrt(rets.reduce((s,v)=>s+(v-mean)**2,0)/rets.length)||1e-9;
  const down=rets.filter(r=>r<0),dsd=Math.sqrt(down.reduce((s,v)=>s+v*v,0)/Math.max(1,down.length))||1e-9;
  const sharpe=mean/sd*Math.sqrt(252),sortino=mean/dsd*Math.sqrt(252),bh=price[n-1]/price[30];
  $("#finResults").innerHTML=`<table><tr><th>Strategy equity</th><th>Buy &amp; hold</th><th>Max drawdown</th><th>Sharpe</th><th>Sortino</th><th>Calmar</th><th>Win rate (days)</th><th>Trades</th></tr>
   <tr><td>${equity.toFixed(3)}×</td><td>${bh.toFixed(3)}×</td><td>${(maxDD*100).toFixed(1)}%</td><td>${sharpe.toFixed(2)}</td><td>${sortino.toFixed(2)}</td><td>${maxDD?((equity-1)/Math.abs(maxDD)).toFixed(2):"—"}</td><td>${(wins/rets.length*100).toFixed(0)}%</td><td>${trades}</td></tr></table>
   <p>Walk-forward style: signal at day <em>i</em> uses only data up to <em>i</em>, applied to the next move — no look-ahead. Costs charged on every switch.</p>`;
  const cv=$("#finCanvas"),ctx=cv.getContext("2d");ctx.clearRect(0,0,cv.width,cv.height);
  const draw=(arr,color,base)=>{const mn=Math.min(...arr),mx=Math.max(...arr);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();
    arr.forEach((v,i)=>{const x=50+i/(arr.length-1)*(cv.width-80),y=20+(1-(v-mn)/((mx-mn)||1))*(base-50);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();ctx.lineWidth=1};
  draw(price.slice(30),"#38bdf8",230);draw(curve,"#4ade80",cv.height-40);
  ctx.fillStyle="#38bdf8";ctx.fillText("synthetic price",56,34);ctx.fillStyle="#4ade80";ctx.fillText("strategy equity",56,250)};

/* ---------- Progress ---------- */
let flashIdx=0;
function renderProgress(){const done=completed.size,correct=Object.values(quiz).filter(Boolean).length;
  $("#progressStats").innerHTML=`<p><strong>${done}/145</strong> labs completed (${(done/145*100).toFixed(0)}%) · ${bookmarks.size} bookmarks · ${correct} quiz answers correct · streak data stored locally on this device.</p>
   <div style="height:14px;border-radius:999px;background:rgba(148,163,255,.25)"><div style="height:100%;width:${done/145*100}%;border-radius:999px;background:linear-gradient(90deg,#2563eb,#7c3aed)"></div></div>`;
  const a=ALGOS[flashIdx%ALGOS.length];
  $("#flashcard").innerHTML=`<strong>${esc(a.name)}</strong><br>Formula clue: ${esc(a.math[1])}<br><span class="hint">Recall the analogy, then open the lab to check.</span> <button onclick="openLab('${esc(a.name)}')">Open lab</button>`;
  $("#bookmarkList").innerHTML=[...bookmarks].map(n=>`<button onclick="openLab('${esc(n)}')">${esc(n)}</button>`).join(" ")||"<p class='hint'>No bookmarks yet.</p>"}
$("#flashNext").onclick=()=>{flashIdx=(flashIdx+7)%ALGOS.length;renderProgress()};

renderLabs();
console.log("MLU ready:",ALGOS.length,"algorithms,",CATS.length,"categories");
