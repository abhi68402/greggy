'use strict';
(() => {
const {R,MINE,F,V,ALT,BAR}=window.GYM;
const C={red:'var(--red)',blue:'var(--blue)',yellow:'var(--yellow)',green:'var(--green)',orange:'var(--orange)',char:'var(--char)'};
const HEX={red:'#d7262e',blue:'#1f5fbf',yellow:'#f2b705',green:'#1f9a54',orange:'#e8651a',char:'#3a3f46'};
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const TYPE={};
const byDay=d=>Object.entries(R).find(([,r])=>r.day===d);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
/* v27: a new visitor starts with no plan and builds one in setup. Installs from v26 and earlier (any gymlog.* key) keep MINE as their plan. */
if(!localStorage.getItem('gymlog.seeded')){const old=Object.keys(localStorage).some(k=>k.startsWith('gymlog.'));if(old&&!localStorage.getItem('gymlog.routines'))LS.set('gymlog.routines',MINE);LS.set('gymlog.seeded',old?2:1)}
const DEF=LS.get('gymlog.seeded',1)===2?JSON.parse(JSON.stringify(MINE)):{};
{const sv=LS.get('gymlog.routines',null);if(sv)Object.assign(R,sv)}
for(const r of Object.values(R))for(const e of r.ex)if(!TYPE[e.n])TYPE[e.n]=e;
for(const r of Object.values(MINE))for(const e of r.ex)if(!TYPE[e.n])TYPE[e.n]={...e,note:''};
const saveR=()=>LS.set('gymlog.routines',R);
if(!LS.get('gymlog.nohevy',false)&&!LS.get('gymlog.program',null)){for(const k of Object.keys(R))for(const e of R[k].ex)if(e.t==='w'||e.t==='bw')e.sets=e.sets.map(()=>[null,null]);if(LS.get('gymlog.routines',null))saveR();LS.set('gymlog.nohevy',true)}
if(!LS.get('gymlog.absmig2',false)&&!LS.get('gymlog.program',null)){const ab=n=>(F[n]&&F[n].m==='abdominals')||/crunch|leg raise|plank/i.test(n);
  for(const k of Object.keys(R)){const want=!!DEF[k]&&!!DEF[k].abs;if(!!R[k].abs===want)continue;R[k].abs=want;
    if(!want)R[k].ex=R[k].ex.filter(e=>!ab(e.n));else if(!R[k].ex.some(e=>ab(e.n)))R[k].ex.push(...JSON.parse(JSON.stringify(DEF[k].ex.filter(e=>ab(e.n)))))}
  if(LS.get('gymlog.routines',null))saveR();LS.set('gymlog.absmig2',true)}
const planN=()=>Object.keys(R).length,wkGoal=()=>Math.max(1,Math.min(4,planN()||4)),absN=()=>Object.values(R).filter(r=>r.abs).length;
const absDayTxt=(long)=>Object.values(R).filter(r=>r.abs).sort((a,b)=>((a.day+6)%7)-((b.day+6)%7)).map(r=>long?DAYS[r.day]:DAYS[r.day].slice(0,3));
const SET=Object.assign({sound:true,vibe:true,awake:true,ready:true,focus:false,voice:false},LS.get('gymlog.settings',{}));
const vib=p=>{if(SET.vibe)try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const isLt=c=>c==='yellow';
const fmtT=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const dstr=ts=>new Date(ts).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
const unit=t=>t==='time'?'sec':t==='steps'?'steps':'reps';
const r1=x=>Math.round(x*100)/100;
const r25=x=>Math.round(x/2.5)*2.5;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

let S={view:'week',active:LS.get('gymlog.active',null),rest:LS.get('gymlog.rest',null),profile:LS.get('gymlog.profile',{weight:null}),bw:LS.get('gymlog.bw',[]),sumW:null,sheet:null,swap:null};
let workouts=LS.get('gymlog.workouts',[]).sort((a,b)=>b.start-a.start);
let EQ=LS.get('gymlog.eq',{});
const curU=n=>EQ[n]&&EQ[n].mode==='pin'?'pin':'kg';
const stepOf=n=>curU(n)==='pin'?1:(EQ[n]&&EQ[n].step)||2.5;
const roundTo=(n,x)=>curU(n)==='pin'?Math.max(1,Math.round(x)):Math.max(stepOf(n),Math.round(x/stepOf(n))*stepOf(n));
const plTxt=k=>`${k??0} plate${k==1?'':'s'}`;
function normU(){let ch=false;for(const w of workouts)for(const e of w.ex||[])if(e.t==='w'&&!e.u){e.u='kg';ch=true}if(ch)LS.set('gymlog.workouts',workouts)}
normU();
let armDel=null,armDiscard=false,msg='',armReset=false,armEd=null;
const APPV=30;
let RD=LS.get('gymlog.ready',{});S.rq={};S.fi=null;
const rdLevel=()=>{const r=RD[today()];if(!r||r.skip){const X=readinessC();return X&&X.sc<45?'low':null}const v=(r.sleep+r.sore+r.energy)/3;return v<=2.3?'low':v>=4.3?'high':'ok'};
const WG={maintain:{lo:-0.25,hi:0.25,kc:0,l:'Maintain'},bulk:{lo:0.15,hi:0.5,kc:250,l:'Lean bulk'},cut:{lo:-0.75,hi:-0.25,kc:-400,l:'Cut'}};
let MEAS=LS.get('gymlog.meas',[]),DL=Object.assign({until:0,snooze:0,last:0},LS.get('gymlog.deload',{}));
const isAbs=n=>(F[n]&&F[n].m==='abdominals')||/crunch|leg raise|plank|sit.?up|ab wheel/i.test(n);
const deloadOn=()=>Date.now()<DL.until;
let armAbs=false,armFin=false;
let NOTES=LS.get('gymlog.notes',{});S.ptab='over';S.wtab='plan';S.scr={};S.hv='list';S.noteEd=null;
if(S.active)S.view='workout';

/* ---------- progression ---------- */
const RR0=n=>/^(Squat|Romanian Deadlift|Bench Press|Incline Dumbbell Press|Leg Press|Lat Pulldown|Seated Cable Row|Chest Supported Row|Shoulder Press|Bulgarian Split Squat|Hip Thrust)/.test(n)?[6,10]:/^(Lateral Raise|Calf Raise|Crunch|Rear Delt Fly|Leg Extension|Hyperextension|Pec Fly)/.test(n)?[10,15]:[8,12];
const RR=n=>{for(const r of Object.values(R))for(const e of r.ex)if(e.n===n&&e.rr)return e.rr;return RR0(n)};
const score=(t,s)=>!s?0:t==='w'?((s.kg||0)*(1+(s.reps||0)/30)):(s.reps||0)+(s.kg||0)*0.4;
const topSet=(t,sets)=>(sets||[]).filter(x=>x&&x.reps!=null&&x.ty!=='w').reduce((a,x)=>!a||score(t,x)>score(t,a)?x:a,null);
function goalCalc(n,t,prev){
  const fin=x=>{if(x&&t==='w')x.u=curU(n);return x};
  const g=goalBase(n,t,prev),lv=rdLevel();if(!g||deloadOn()||!lv||lv==='ok'||(t!=='w'&&t!=='bw'))return fin(g);
  const top=topSet(t,prev);
  if(lv==='low')return fin({kg:t==='w'?top.kg:(top.kg||null),reps:top.reps,why:'Low readiness today, so match last time. A solid session still counts.'});
  return fin(Object.assign({},g,{why:g.why+' You feel strong today, so go for a record.'}));
}
function goalBase(n,t,prev){
  const top=topSet(t,prev),rr=RR(n);
  if(!top)return null;
  if(deloadOn()&&(t==='w'||t==='bw'))return t==='w'&&top.kg!=null?{kg:roundTo(n,top.kg*0.6),reps:top.reps,why:'Deload week: about 60% weight. Stop 2 to 3 reps before failure.'}:{kg:null,reps:Math.max(1,Math.round(top.reps*0.6)),why:'Deload week: easy sets, stop well before failure.'};
  const short=(prev||[]).some(x=>x&&x.f==='r');
  if(t==='w'){if(top.kg==null)return null;
    if(top.rir>=3)return {kg:r1(top.kg+stepOf(n)),reps:top.reps,why:curU(n)==='pin'?'Last time felt easy (3+ reps left), so go one plate heavier.':`Last time felt easy (3+ reps left), so add ${stepOf(n)} kg.`};
    if(short&&top.reps<rr[1])return {kg:top.kg,reps:Math.min(top.reps+2,rr[1]),why:'You stopped with reps left last time. Take today\'s sets to real failure.'};
    if(top.reps>=rr[1])return {kg:r1(top.kg+stepOf(n)),reps:rr[0],why:curU(n)==='pin'?`You got ${top.reps} reps last time, so go one plate heavier.`:`You got ${top.reps} reps last time, so add ${stepOf(n)} kg.`};
    return {kg:top.kg,reps:top.reps+1,why:curU(n)==="pin"?`Same plates, 1 more rep. At ${rr[1]} reps, add a plate.`:`Same weight, 1 more rep. At ${rr[1]} reps, add weight.`}}
  if(t==='bw')return short?{kg:top.kg||null,reps:top.reps+2,why:'You stopped with reps left last time. Go to real failure today.'}:{kg:top.kg||null,reps:top.reps+1,why:'One more rep than last time.'};
  if(t==='time')return {reps:top.reps+5,why:'Hold 5 seconds longer.'};
  return null;
}
const goalTxt=(t,g)=>t==='w'?(g.u==='pin'?`${plTxt(g.kg)} × ${g.reps}`:`${g.kg} kg × ${g.reps}`):t==='bw'?(g.kg?`+${g.kg} kg × `:'')+`${g.reps} reps`:`${g.reps} sec`;
function sessions(name,excl){const u=curU(name);return workouts.filter(w=>w.id!==excl&&!w.deload).map(w=>({w,e:(w.ex||[]).find(e=>e.n===name)})).filter(x=>x.e&&x.e.sets&&x.e.sets.length&&(x.e.t!=='w'||(x.e.u||'kg')===u))}
function prevFor(name){const s=sessions(name)[0];return s?s.e.sets:null}
function stalled(name,t){if(t==='steps')return false;const ss=sessions(name).slice(0,3);if(ss.length<3)return false;const sc=ss.map(x=>score(t,topSet(t,x.e.sets)));return sc[0]<=sc[2]}
function warmup(n,g){if(curU(n)==='pin')return '';if(!g||g.kg==null||RR0(n)[0]!==6||g.kg<20)return '';return [[.5,10],[.7,5],[.85,2]].map(([p,r])=>`${Math.max(r25(g.kg*p),BAR.includes(n)?20:2.5)}×${r}`).join(' · ')}
function plates(kg){let side=(kg-20)/2;if(side<0)return '';const out=[];for(const p of [25,20,15,10,5,2.5,1.25]){while(side>=p-1e-9){out.push(p);side-=p}}return out.length?out.join(' + '):'empty bar'}
function exState(n,t,rest,note,template){
  rest=(EQ[n]&&EQ[n].rest)||rest;
  const p=prevFor(n)||(template||[]).map(s=>({kg:s[0],reps:s[1]}));
  const n0=Math.max((template||[]).length,2);
  const pv=p.slice(0,n0+2).map(s=>({kg:s.kg??null,reps:s.reps??null,...(s.f?{f:s.f}:{}),...(s.rir!=null?{rir:s.rir}:{}),...(s.ty?{ty:s.ty}:{})}));
  return {n,t,u:t==='w'?curU(n):undefined,rest,note,prev:pv,goal:goalCalc(n,t,pv),sets:Array.from({length:t==='steps'?1:n0},(_,i)=>({kg:'',reps:t==='steps'||t==='time'?String(template?.[i]?.[1]??''):'',done:false}))};
}
function newSession(id){const r=R[id]||{name:'Quick workout',col:'blue',ex:[]};return {id:'w'+Date.now(),rid:id,name:r.name,col:r.col,start:Date.now(),ex:r.ex.map(e=>Object.assign(exState(e.n,e.t,e.rest,e.note,e.sets),e.ss?{ss:true}:{}))}}
function prevTxt(p,t){if(!p)return '–';if(t==='w')return p.kg!=null&&p.reps!=null?`${p.kg}×${p.reps}`:'–';if(t==='bw')return p.reps!=null?(p.kg?`+${p.kg}×${p.reps}`:`${p.reps}`):'–';return p.reps!=null?`${p.reps}`:'–'}
function stats(w){let sets=0,vol=0;for(const e of w.ex)for(const s of e.sets){if(s.ty==='w')continue;sets++;if(e.t==='w'&&e.u!=='pin'&&s.kg&&s.reps)vol+=s.kg*s.reps}return {sets,vol:Math.round(vol)}}
function setTxt(e,s){s=s||{};if(e.t==='w')return (e.u||(e.n?curU(e.n):'kg'))==='pin'?`${plTxt(s.kg)} × ${s.reps??0}`:`${s.kg??0} kg × ${s.reps??0}`;if(e.t==='bw')return (s.kg?`+${s.kg} kg × `:'')+`${s.reps??0} reps`;return `${(s.reps??0).toLocaleString()} ${unit(e.t)}`}

/* ---------- small graphics ---------- */
function plateSVG(col,label){
  return `<svg class="plate spin" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="104" r="92" fill="#0003"/><circle cx="100" cy="100" r="92" fill="${HEX[col]}"/><circle cx="100" cy="100" r="92" fill="none" stroke="#fff3" stroke-width="3"/><circle cx="100" cy="100" r="70" fill="none" stroke="#0002" stroke-width="10"/>${[0,60,120,180,240,300].map(a=>`<rect x="97" y="18" width="6" height="14" rx="3" fill="#fff4" transform="rotate(${a} 100 100)"/>`).join('')}<circle cx="100" cy="100" r="34" fill="#c9ced4"/><circle cx="100" cy="100" r="24" fill="#8e959d"/><circle cx="100" cy="100" r="16" fill="#2b2f35"/><text x="100" y="56" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="22" fill="${isLt(col)?'#15171a':'#fff'}">${esc(label.toUpperCase())}</text></svg>`;
}
function spark(vals,w=120,h=34){
  if(vals.length<2)return '';
  const mn=Math.min(...vals),mx=Math.max(...vals),rg=mx-mn||1;
  const pts=vals.map((v,i)=>[i/(vals.length-1)*(w-6)+3,h-3-(v-mn)/rg*(h-6)]);
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="3.5" fill="currentColor"/></svg>`;
}

/* ---------- views ---------- */
function exMin(r){let m=0;for(const e of r.ex){if(e.t==='steps')continue;m+=e.sets.length*(40+(e.rest||60))/60+1}return Math.max(5,Math.round(m/5)*5)}
function exMus(r){const o=[];for(const e of r.ex){const g=grpOf(e.n);if(g&&!o.includes(g))o.push(g)}return o.slice(0,3).join(', ')}
function renderWeek(){
  const now=new Date(),d=now.getDay(),t=byDay(d),ws=weekStart(Date.now());
  let h=`<div class="phd"><div><span class="small muted">${now.toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric'})}</span><h1 class="pt">Today</h1></div><button class="avatar" data-v="coach" aria-label="Open Coach"><img src="icon.svg" alt="" width="40" height="40"></button></div>`;
  h+=`<div class="wstrip">${[1,2,3,4,5,6,0].map(i=>{const e=byDay(i),dn=workouts.find(w=>w.start>=ws&&new Date(w.start).getDay()===i),cls='wsd'+(i===d?' td':'')+(dn?' dn':''),st=dn?`style="background:${C[dn.col]||'var(--acc)'}"`:'',inner=`<span class="wl">${'SMTWTFS'[i]}</span><span class="wc" ${st}>${dn?ic('check',16):''}</span>`;
    return e?`<button class="${cls}" data-pv="${e[0]}" aria-label="${DAYS[i]}: ${esc(e[1].name)}${dn?', done':''}">${inner}</button>`:`<span class="${cls}" aria-label="${DAYS[i]}: rest">${inner}</span>`}).join('')}</div>`;
  h+=readyCard();
  if(t){const [id,r]=t,ex=r.ex.filter(e=>e.t!=='steps');
    h+=`<section class="tcard hero" style="--dc:${C[r.col]}"><div class="thead"><i class="tdot" style="background:${C[r.col]}"></i><div><b>${esc(r.name)}</b><span class="small muted">${DAYS[d]}${r.abs?' · with abs':''}</span></div></div><p class="meta">${r.ex.length} exercises · ~${exMin(r)} min${exMus(r)?' · '+esc(exMus(r)):''}</p>${r.note?`<p class="small muted" style="margin:-4px 0 12px">${esc(r.note)}</p>`:''}<div class="thumbs" aria-hidden="true">${ex.slice(0,6).map(e=>thumb(e.n)).join('')}${ex.length>6?`<span class="th more">+${ex.length-6}</span>`:''}</div><button class="btn full" data-start="${id}">${S.active?'Resume workout':'Start workout'}</button><button class="lnk" data-pv="${id}">Preview exercises</button></section>`;
  }else h+=`<section class="tcard"><div class="thead"><i class="tdot" style="background:var(--soft)"></i><div><b>Rest day</b><span class="small muted">${DAYS[d]}</span></div></div><p class="meta">Recover, eat well and walk a little. Pick any day below to train anyway.</p></section>`;
  h+=([deloadPanel(),reportCard(),coachTeaser(),weightNudge(),backupNag()].find(x=>x)||'')+streakPanel();
  h+=`<h3 class="gl">This week</h3><ul class="group lrows">`;
  for(const i of [1,2,3,4,5,6,0]){const e=byDay(i);
    if(!e){h+=`<li class="lrow offday"><span class="li dim">${ic('pause')}</span><span class="rt"><b>${DAYS[i]}</b><small>Rest</small></span></li>`;continue}
    const [id,r]=e,done=workouts.find(w=>w.rid===id&&w.start>=ws);
    h+=`<li class="lrow ${i===d?'td':''}"><button class="dayinfo" data-pv="${id}" aria-label="Preview ${esc(r.name)}"><span class="li" style="--c:${C[r.col]}"><i></i></span><span class="rt"><b>${DAYS[i]}: ${esc(r.name)}</b><small>${done?'Done this week · ':i===d?'Today · ':''}${r.ex.length} exercises${r.abs?' · abs':''}</small></span></button>${done?`<span class="okc">${ic('check',18)}</span>`:''}<button class="chip sm" data-start="${id}" aria-label="Start ${esc(r.name)}">Start</button></li>`;
  }
  return h+'</ul>';
}
function bodyPanel(){
  const log=S.bw.slice(-60),last=log.at(-1),w=last?last.kg:S.profile.weight;
  const first=log.find(x=>Date.now()-new Date(x.d).getTime()<=31*864e5);
  const ch=last&&first&&first!==last?r1(last.kg-first.kg):null;
  return `<section class="panel"><h2>Body weight and calories</h2><div class="seg wgseg">${Object.entries(WG).map(([k,v])=>`<button data-wg="${k}" aria-pressed="${(S.profile.goal||'maintain')===k}">${v.l}</button>`).join('')}</div><div class="calc"><div><label for="bw">Today's weight (kg)</label><div class="row2"><input id="bw" type="number" inputmode="decimal" min="30" max="250" step="0.1" value="${last&&last.d===today()?last.kg:''}" placeholder="${w??'e.g. 70'}"><button class="btn ghost" id="savebw">Log</button></div></div>${weightAdvice()?'':`<div><div class="muted small">Maintenance estimate</div><div class="big" id="kcal">${w?Math.round(w*33).toLocaleString()+' kcal':'–'}</div></div>`}</div>${(()=>{const a=weightAdvice();return a?`<div class="wadv ${a.state}"><b>${a.G.l}: about ${a.kcal.toLocaleString()} kcal a day</b><span class="small">${esc(a.line)}</span></div>`:''})()}${log.length>1?`<div class="bwtrend"><span class="acc">${spark(log.map(x=>x.kg),220,48)}</span><span class="small">${log.length} weigh-ins${ch!=null?` · ${ch>0?'+':''}${ch} kg in 30 days`:''}</span></div>`:'<p class="muted small" style="margin:10px 0 0">Log a few weigh-ins to see a trend.</p>'}</section>`;
}
function deloadPanel(){
  if(deloadOn())return `<section class="panel dlon"><div><b>Deload week</b><p class="small muted" style="margin:2px 0 0">Goals are set to about 60% weight with no sets to failure. Ends ${dstr(DL.until)}. These workouts won't count toward records.</p></div><button class="btn ghost" id="dlend">End early</button></section>`;
  if(Date.now()<DL.snooze)return '';
  const by={};for(const w of workouts){if(w.deload)continue;const k=weekStart(w.start);by[k]=(by[k]||0)+1}
  let hard=0;for(let k=weekStart(weekStart(Date.now())-1),n=0;n<52&&(by[k]||0)>=3&&k>DL.last;k=weekStart(k-1),n++)hard++;
  const names=[...new Set(Object.values(R).flatMap(r=>r.ex.filter(e=>e.t==='w').map(e=>e.n)))],st=names.filter(n=>stalled(n,'w'));
  if(hard<7&&st.length<3)return '';
  const why=hard>=7?`You've trained hard for ${hard} weeks in a row.`:`${st.length} lifts haven't moved in 3 sessions: ${st.slice(0,3).join(', ')}.`;
  return `<section class="panel dlcard"><b>Time for a lighter week?</b><p class="small" style="margin:4px 0 10px">${esc(why)} One week at about 60% weight, same exercises, no failure. Joints recover and strength usually jumps after.</p><div class="row2"><button class="btn" id="dlstart">Start deload week</button><button class="btn ghost" id="dlsnooze">Not now</button></div></section>`;
}
function weekText(){
  const now=new Date(),mon=new Date(now);mon.setHours(0,0,0,0);mon.setDate(mon.getDate()-((mon.getDay()+6)%7));
  const ws=workouts.filter(w=>w.start>=mon.getTime()).sort((a,b)=>a.start-b.start),L=[`Greggy · week of ${mon.toLocaleDateString(undefined,{day:'numeric',month:'short'})}`];
  L.push(`Workouts: ${ws.length}/${Object.keys(R).length}${ws.length?` (${ws.map(w=>w.name).join(', ')})`:''}`);
  const pr=[];for(const w of ws)for(const e of w.ex)for(const x of e.sets)if(x.pr)pr.push(`${e.n} ${setTxt(e,{kg:x.kg===''||x.kg==null?null:+x.kg,reps:x.reps===''||x.reps==null?null:+x.reps})}`);
  L.push(`New records: ${pr.length?pr.join('; '):'none'}`);
  const all=ws.flatMap(w=>w.ex),st=[...new Set(all.map(e=>e.n))].filter(n=>stalled(n,all.find(x=>x.n===n).t));
  if(st.length)L.push(`Stuck for 3 sessions: ${st.join(', ')}`);
  const ad=new Set(ws.filter(w=>w.ex.some(e=>isAbs(e.n))).map(w=>new Date(w.start).toDateString())).size;L.push(`Abs days: ${ad}/${absDayTxt().length}`);
  const bw=S.bw.slice().sort((a,b)=>a.d<b.d?-1:1);if(bw.length){const l=bw.at(-1),cut=new Date(Date.now()-7*864e5).toISOString().slice(0,10),wk=bw.filter(x=>x.d<=cut).at(-1);L.push(`Body weight: ${l.kg} kg${wk?` (${l.kg-wk.kg>=0?'+':''}${r1(l.kg-wk.kg)} this week)`:''}`)}
  return L.join('\n')}
async function sendWeek(){const t=weekText();try{if(navigator.share){await navigator.share({text:t});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(t);toast('Copied. Paste it in WhatsApp.')}catch(e){open('https://wa.me/?text='+encodeURIComponent(t),'_blank')}}
function streakPanel(){
  const ws=weekStart(Date.now()),by={};for(const w of workouts){const k=weekStart(w.start);by[k]=(by[k]||0)+1}
  const GOAL=wkGoal(),now=by[ws]||0;let streak=now>=GOAL?1:0;for(let k=weekStart(ws-1),n=0;n<520&&(by[k]||0)>=GOAL;k=weekStart(k-1),n++)streak++;
  const plan=Object.keys(R).length,dn=new Date(),mo=workouts.filter(w=>{const x=new Date(w.start);return x.getMonth()===dn.getMonth()&&x.getFullYear()===dn.getFullYear()}).length;
  const dots=[1,2,3,4,5,6,0].map(i=>{const w=workouts.find(w=>w.start>=ws&&new Date(w.start).getDay()===i),t=dn.getDay()===i;return `<span class="wd ${w?'on':''} ${t?'td':''}" style="${w?`background:${C[w.col]||'var(--acc)'};color:${isLt(w.col)?'#15171a':'#fff'}`:''}">${w?'✓':DAYS[i][0]}</span>`}).join('');
  const left=GOAL-now,msg=now>=GOAL?(now>=plan?'Every planned day done this week. Great week.':'This week counts toward your streak.'):`${left} more workout${left>1?'s':''} this week ${streak?'keeps':'starts'} your streak (${GOAL} a week).`;
  return `<section class="panel streak"><div class="sk"><div><span>Streak</span><b><span data-count="${streak}">${streak}</span><i> wk</i></b></div><div class="skring"><span>This week</span>${ring(Math.min(now,GOAL),GOAL,now>GOAL?`${now}`:`${now}<i>/${GOAL}</i>`)}</div><div><span>${dn.toLocaleString('en',{month:'long'})}</span><b><span data-count="${mo}">${mo}</span></b></div></div><div class="wkdots" aria-label="Days trained this week">${dots}</div><p class="small muted" style="margin:10px 0 0" title="A week counts when you train ${GOAL}+ days">${msg}</p>${(()=>{const AG=absN();if(!AG)return '';const ab=new Set(workouts.filter(w=>w.start>=ws&&w.ex.some(e=>isAbs(e.n))).map(w=>new Date(w.start).toDateString())).size;return `<div class="absrow ${ab>=AG?'ok':''}"><b>Abs</b><span>${Array.from({length:AG},(_,i)=>`<i class="${i<ab?'on':''}"></i>`).join('')}</span><span class="small">${Math.min(ab,AG)}/${AG}${ab>=AG?' · done':' · '+absDayTxt().join(', ')}</span></div>`})()}<button class="chip sm sendwk" id="sendwk">Share this week</button></section>`;
}
const MZ={f:{chest:['chest'],deltoids:['shoulders'],biceps:['biceps'],triceps:['triceps'],abs:['abdominals'],obliques:['abdominals'],quadriceps:['quadriceps'],calves:['calves'],trapezius:['upper back']},
  b:{trapezius:['upper back'],deltoids:['shoulders'],'upper-back':['lats','upper back'],triceps:['triceps'],'lower-back':['lower back'],gluteal:['glutes'],hamstring:['hamstrings'],calves:['calves']}};
const MZN={chest:'Chest',deltoids:'Shoulders',biceps:'Biceps',triceps:'Triceps',abs:'Abs',obliques:'Abs',quadriceps:'Quads',calves:'Calves',trapezius:'Traps and upper back','upper-back':'Lats and upper back','lower-back':'Lower back',gluteal:'Glutes',hamstring:'Hamstrings'};
function muscleMap(mus){
  if(!window.BODY)return '';
  const heat=n=>n?`color-mix(in srgb,var(--acc) ${Math.round(22+78*Math.min(1,n/20))}%,var(--mz0))`:'var(--mz0)';
  const side=k=>Object.entries(BODY[k]).map(([slug,ps])=>{const m=MZ[k][slug],d=ps.map(x=>`<path d="${x}"/>`).join('');
    if(!m)return `<g class="mzx">${d}</g>`;const n=m.reduce((a,x)=>a+(mus[x]||0),0);
    return `<g class="mz" data-mz="${MZN[slug]}" data-n="${n}" style="fill:${heat(n)}"><title>${MZN[slug]}: ${n} sets</title>${d}</g>`}).join('');
  const low=['chest','shoulders','lats','upper back','biceps','triceps','quadriceps','hamstrings','glutes','abdominals'].filter(m=>(mus[m]||0)<6);
  const nice={abdominals:'abs',quadriceps:'quads'};
  return `<div class="mmap"><svg viewBox="30 110 1390 1290" role="img" aria-label="Muscles trained this week"><g>${side('f')}</g><g>${side('b')}</g><text x="364" y="1392" text-anchor="middle" class="ml">FRONT</text><text x="1084" y="1392" text-anchor="middle" class="ml">BACK</text></svg>
  <p class="mzcap" id="mzcap">Tap a muscle to see its sets this week.</p>
  <div class="mleg"><span>0</span><i class="mgrad"></i><span>10</span><i class="mgrad b"></i><span>20+ sets</span></div>
  ${low.length&&low.length<10?`<p class="small muted" style="margin:8px 0 0">Under 6 sets this week: ${low.map(m=>nice[m]||m).join(', ')}.</p>`:''}</div>`;
}
function weekMuscles(){const ws=weekStart(Date.now()),mus={};for(const w of workouts)if(w.start>=ws)for(const e of w.ex){const m=F[e.n]?F[e.n].m:null;if(m&&m!=='cardio')mus[m]=(mus[m]||0)+e.sets.length}return mus}
function planRows(noHead){const o=LS.get('gymlog.onb',null),pr=LS.get('gymlog.program',null);return `${noHead?'':'<h3 class="gl">Plan</h3>'}<ul class="group lrows"><li><button class="lrow" data-ob="open"><span class="li">${ic('spark')}</span><span class="rt"><b>${o&&o.done?'Redo plan setup':'Build my plan'}</b><small>${o&&o.done&&o.plan?esc(o.plan):'Answer a few questions, get a program'}</small></span>${ic('chev',18)}</button></li>${pr&&LS.get('gymlog.trainerplan',null)?`<li><button class="lrow" data-coach="restore"><span class="li">${ic('list')}</span><span class="rt"><b>Restore previous plan</b><small>Go back to the routines you had before</small></span>${ic('chev',18)}</button></li>`:''}</ul>`+aiRows()}
function meGoals(){
  const o=LS.get('gymlog.onb',null),a=(o&&o.done&&o.a)||null,ts=tgtSrc();
  const opt=(k,v)=>{const x=(OBO[k]||[]).find(r=>String(r[0])===String(v));return x?x[1]:null};
  if(!a)return `<div class="panel mestart"><b>Set your goals</b><p class="small muted">Answer a few questions about your goal, experience, time and equipment. Greggy builds your plan and weekly set goals from them.</p><button class="btn full" data-ob="open">Start setup</button></div>`;
  const rows=[['goal','Goal',opt('goal',a.goal),'goal'],['level','Experience',opt('level',a.level),'leaf'],['days','Days a week',a.days?a.days+' days':null,'cal'],['mins','Session length',a.mins?a.mins+' min':null,'clock'],['equip','Equipment',opt('equip',a.equip),'gym'],['focus','Focus muscles',(a.focus||[]).length?a.focus.join(', '):'Balanced','target'],['style','Training style',opt('style',a.style),'list']];
  const tg=Object.entries(TGT).map(([g,[lo,hi]])=>`<li><span>${g}</span><b>${lo}–${hi}</b></li>`).join('');
  return `<ul class="group lrows megoals">${rows.map(([k,l,v,i])=>`<li><button class="lrow" data-ob="open|${k}" aria-label="Change ${l}: ${esc(v||'not set')}"><span class="li">${ic(i)}</span><span class="rt"><b>${l}</b></span><span class="mev">${esc(v||'Not set')}</span>${ic('chev',18)}</button></li>`).join('')}</ul>
  <p class="small muted mehint">Changing an answer rebuilds your plan at the end of setup. Your history is kept.</p>
  <h3 class="gl">Weekly set goals</h3><div class="panel metg"><p class="small muted">${ts?ts.by==='ai'?'Set by Coach Greg AI for your plan.':'Set from your answers and your plan.':'Standard goals for your plan.'} Hard sets per muscle each week.</p><ul>${tg}</ul><button class="btn ghost full" data-go="progress">See this week's sets</button></div>`}
function renderMe(){
  const o=LS.get('gymlog.onb',null),oa=(o&&o.a)||{},GL={muscle:'Build muscle',strength:'Get stronger',fat:'Lose fat'},nm=(oa.name||'').trim(),pr=LS.get('gymlog.program',null);
  const sub=o&&o.done?[GL[oa.goal],o.plan||null].filter(Boolean).join(' · '):'Set up your goals';
  const lab=t=>`<h3 class="gl">${t}</h3>`;
  return `<h1 class="pt">Me</h1><div class="mehead"><span class="meav">${esc((nm||'G')[0].toUpperCase())}</span><span class="rt"><b>${esc(nm||'You')}</b><small>${esc(sub)}</small></span><button class="lnk" data-ob="open|body">Edit</button></div>
  ${lab('Your goals')}${meGoals()}
  ${lab('Body')}${bodyPanel()}<ul class="group lrows"><li><button class="lrow" data-go="body"><span class="li">${ic('body')}</span><span class="rt"><b>Photos and measurements</b><small>${MEAS.length?`Last measured ${dstr(new Date(MEAS.at(-1).d+'T12:00').getTime())}`:'Monthly check-ins'}</small></span>${ic('chev',18)}</button></li></ul>
  ${lab('Coach Greg AI')}${aiRows()}
  ${lab('Settings')}<div class="group setg">${[['ready','Quick check-in before workouts'],['sound','Beep when rest ends'],['vibe','Vibrate'],['awake','Keep screen on during workouts'],['voice','Voice coach: speaks rest and next set'],['notify','Alert when rest ends in another app']].map(([k,l])=>`<label class="tog"><span>${l}</span><input type="checkbox" data-set="${k}" ${SET[k]?'checked':''}><i></i></label>`).join('')}</div>
  ${lab('Data')}${backupHTML()}${lab('About')}<ul class="group lrows"><li class="lrow"><span class="li">${ic('info')}</span><span class="rt"><b>Greggy version ${APPV}</b><small>Everything stays on this phone</small></span></li></ul>`;
}
function renderEdit(id){
  const r=R[id];if(!r)return renderMe();
  let h=`<button class="back" data-back="preview" data-bpv="${id}">← Back</button><h1 style="margin:2px 0 4px">Edit ${esc(r.name)}</h1><p class="muted small" style="margin:0 0 14px">Changes save as you go. A workout already running keeps its old list.</p><label for="rname">Name</label><input id="rname" type="text" value="${esc(r.name)}" maxlength="24"><label for="rday" style="margin-top:12px">Day</label><select id="rday" class="rday">${DAYS.map((d,i)=>`<option value="${i}" ${r.day===i?'selected':''}>${d}</option>`).join('')}</select><ol class="edlist">`;
  r.ex.forEach((e,i)=>{
    h+=`<li><div class="edtop"><b>${esc(e.n)}</b><button class="iconbtn" data-em="${i}|-1" aria-label="Move up" ${i===0?'disabled':''}>↑</button><button class="iconbtn" data-em="${i}|1" aria-label="Move down" ${i===r.ex.length-1?'disabled':''}>↓</button><button class="iconbtn ${armEd===i?'armedx':''}" data-ed="${i}" aria-label="Remove ${esc(e.n)}">${armEd===i?'<span class="small">Remove?</span>':'×'}</button></div>${e.t==='steps'?'':`<div class="edrow"><span class="small muted">Sets</span><button class="step" data-es="${i}|-1" aria-label="Fewer sets">−</button><b class="num">${e.sets.length}</b><button class="step" data-es="${i}|1" aria-label="More sets">+</button><span class="small muted" style="margin-left:12px">Rest</span><select data-er="${i}" aria-label="Rest time">${[30,45,60,90,120,150,180].map(x=>`<option value="${x}" ${e.rest===x?'selected':''}>${x<60?x+' s':(x/60)+' min'}</option>`).join('')}</select></div>`}</li>`;
  });
  h+=`</ol><div class="addex">${xpHTML('edname','Add an exercise')}<button class="btn ghost" id="edadd">Add</button></div><button class="btn ghost full" data-lxt="${id}" style="margin-bottom:12px">Add from the exercise library</button><div class="row2"><button class="btn full" data-pv="${id}">Done</button></div>${DEF[id]?`<button class="btn warn full" id="edreset" style="margin-top:10px">${armReset?'Tap again to reset to the original plan':'Reset to original plan'}</button>`:''}`;
  return h;
}
function renderPreview(id){
  const r=R[id];if(!r)return renderWeek();
  const mins=Math.round(5+r.ex.reduce((x,e)=>x+e.sets.length*((e.rest||60)+45),0)/60);
  const mus=[...new Set(r.ex.map(e=>F[e.n]&&F[e.n].m).filter(m=>m&&m!=='cardio'))];
  const last=workouts.find(w=>w.rid===id);
  let h=`<button class="back" data-back="${S.pvSrc==='workout'?'workout':'week'}">← Back</button><div class="phd"><div><span class="small muted">${DAYS[r.day]}${mus.length?' · '+esc(mus.slice(0,3).join(', ')):''}</span><h1 class="pt">${esc(r.name)}</h1></div><button class="chip" data-edit="${id}">Edit</button></div><p class="meta">${r.ex.length} exercises · ~${mins} min · ${last?'Last done '+dstr(last.start):'Not done yet'}</p>${recWarn(r)}${r.note?`<p class="small muted" style="margin:-6px 0 12px">${esc(r.note)}</p>`:''}<ul class="group rows pvl">`;
  r.ex.forEach(e=>{
    const p=prevFor(e.n),g=goalCalc(e.n,e.t,p||e.sets.map(s=>({kg:s[0],reps:s[1]}))),lt=p?topSet(e.t,p):null;
    h+=`<li class="row">${thumb(e.n)}<span class="rt"><b>${esc(e.n)}</b><small>${e.t==='steps'?`${((e.sets[0]&&e.sets[0][1])||10000).toLocaleString()}+ steps`:e.t==='time'?`${e.sets.length} × ${(e.sets[0]&&e.sets[0][1])||45}s · ${e.rest||45}s rest`:`${e.sets.length} × ${RR(e.n).join('–')} reps · ${e.rest||60}s rest`}${g?` · goal ${esc(goalTxt(e.t,g))}`:''}${lt?` · last ${esc(setTxt(e,lt))}`:''}${e.note?` · ${esc(e.note)}`:''}</small></span>${V[e.n]||F[e.n]?`<button class="iconbtn fbtn" data-form="${esc(e.n)}" aria-label="Form demo for ${esc(e.n)}">${ic('play',20)}</button>`:''}</li>`;
  });
  return h+`</ul><div class="stickybar"><button class="btn full" data-start="${id}">${S.active&&S.active.rid===id?'Resume workout':'Start '+esc(r.name)}</button></div>`;
}
function renderHub(){
  const t=S.wtab==='lib'?'lib':'plan';
  return `<div class="hubhd"><h1 class="pt">Workout</h1><button class="qs" data-start="quick" aria-label="Quick start: empty workout">${ic('bolt',18)}<span>Quick start</span></button></div><div class="seg" role="group" aria-label="Workout sections"><button data-wtab="plan" aria-pressed="${t==='plan'}">Plan</button><button data-wtab="lib" aria-pressed="${t==='lib'}">Library</button></div>`+(t==='lib'?libBody():planBody());
}
function planBody(){
  const ents=Object.entries(R).sort((x,y)=>((x[1].day+6)%7)-((y[1].day+6)%7)),tid=(byDay(new Date().getDay())||[])[0],pr=LS.get('gymlog.program',null),ai=AI.on();
  const row=(a,i,t,sm)=>`<li><button class="lrow" ${a}><span class="li">${ic(i)}</span><span class="rt"><b>${t}</b><small>${sm}</small></span>${ic('chev',18)}</button></li>`;
  return `<ul class="group lrows">${ents.map(([id,r])=>`<li><button class="lrow" data-pv="${id}" data-src="workout" aria-label="${esc(r.name)}, ${DAYS[r.day]}, ${r.ex.length} exercises"><span class="li" style="--c:${C[r.col]}"><i></i></span><span class="rt"><b>${esc(r.name)}${id===tid?' <span class="tag acc">Today</span>':''}</b><small>${DAYS[r.day]} · ${r.ex.length} exercises</small></span>${ic('chev',18)}</button></li>`).join('')}</ul>
  <h3 class="gl">Change plan</h3><ul class="group lrows">${row('data-ob="open"','spark','Build a new plan','Answer a few questions, get a program')}${ai?row('data-wgo="ask"','spark','Ask Coach Greg','Injury, less time, new gear'):''}<li><button class="lrow" data-wgo="progs" aria-expanded="${!!S.wprog}"><span class="li">${ic('list')}</span><span class="rt"><b>Switch program</b><small>${Object.values(PROG).map(P=>esc(P.name)).join(' or ')}</small></span><span class="chevr ${S.wprog?'open':''}">${ic('chev',18)}</span></button></li>${S.wprog?Object.entries(PROG).map(([k,P])=>`<li class="sub"><button class="lrow" data-wgo="prog|${k}"><span class="rt"><b>${esc(P.name)}</b><small>${esc(P.days)}</small></span>${ic('chev',18)}</button></li>`).join(''):''}${pr&&LS.get('gymlog.trainerplan',null)?row('data-coach="restore"','list','Restore previous plan','Go back to the routines you had before'):''}</ul>`;
}
/* ---------- exercise form library (free-exercise-db, public domain) ---------- */
const CDN='https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/';
const XL=LS.get('gymlog.xlib',{});for(const n of Object.keys(XL)){if(!F[n])F[n]={id:XL[n].id,m:XL[n].m};if(!TYPE[n])TYPE[n]={n,t:XL[n].t,rest:XL[n].t==='time'?45:90,sets:[[null,null],[null,null]],note:''}}
let LIBD=null,LIBP=null;
const BODYG={Chest:['chest'],Back:['lats','middle back','lower back','traps'],Shoulders:['shoulders','neck'],Arms:['biceps','triceps','forearms'],Legs:['quadriceps','hamstrings','calves','adductors','abductors'],Glutes:['glutes'],Core:['abdominals'],Cardio:[]};
const LEQ=[['Bodyweight','body only'],['Dumbbell','dumbbell'],['Barbell','barbell'],['Cable','cable'],['Machine','machine'],['Kettlebell','kettlebells'],['Bands','bands'],['E-Z bar','e-z curl bar'],['Medicine ball','medicine ball'],['Exercise ball','exercise ball'],['Foam roll','foam roll'],['Other','other']];
const BICON={Chest:'m-chest',Back:'m-back',Shoulders:'m-shoulders',Arms:'m-arms',Legs:'m-legs',Glutes:'m-glutes',Core:'m-core',Cardio:'m-cardio'};
const LLV=[['','Any level'],['beginner','Beginner'],['intermediate','Intermediate'],['expert','Expert']];
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const localIds=new Map(Object.entries(F).map(([n,f])=>[f.id,n]));
const isXl=id=>{const n=localIds.get(id);return !!(n&&XL[n]&&XL[n].id===id)};
const limg=(id,i)=>localIds.has(id)&&!isXl(id)?`form/${id}/${i}.jpg`:`${CDN}${id}/${i}.jpg`;
function loadLib(){if(LIBD)return Promise.resolve(LIBD);return LIBP||(LIBP=fetch('library.json').then(r=>r.json()).then(j=>{LIBD=j.x.map(r=>({id:r[0],n:r[1],m:j.m[r[2]],s:r[3].map(i=>j.m[i]),e:j.e[r[4]],l:j.l[r[5]],c:j.c[r[6]],st:r[7],k:(r[1]+' '+j.m[r[2]]+' '+j.e[r[4]]).toLowerCase()})).sort((a,b)=>a.n.localeCompare(b.n));return LIBD}).catch(e=>{LIBP=null;throw e}))}
const LX=()=>S.lx=S.lx||{q:'',b:'',e:[],l:'',n:40,id:null};
function lxFilter(){const X=LX(),q=X.q.trim().toLowerCase(),bm=X.b&&BODYG[X.b];return LIBD.filter(r=>(!q||r.k.includes(q))&&(!X.b||(X.b==='Cardio'?r.c==='cardio':bm.includes(r.m)))&&(!X.e.length||X.e.includes(r.e))&&(!X.l||r.l===X.l))}
const lxRow=r=>`<li><button class="lrow" data-lx="${esc(r.id)}"><span class="li"><span class="th"><img src="${limg(r.id,0)}" alt="" loading="lazy" decoding="async" width="40" height="40" onerror="this.remove()"><b>${esc(r.n[0])}</b></span></span><span class="rt"><b>${esc(r.n)}</b><small>${esc(cap(r.m))} · ${esc(cap(r.e))}</small></span>${ic('chev',18)}</button></li>`;
function lxFill(from,to){const body=$('lxbody'),list=LX()._list;if(!body)return;const L=n=>/[a-z]/i.test(n[0])?n[0].toUpperCase():'#';let cur=from?L(list[from-1].n):'',ul=body.lastElementChild;for(let i=from;i<to&&i<list.length;i++){const c=L(list[i].n);if(c!==cur||!ul){cur=c;body.insertAdjacentHTML('beforeend',`<h3 class="gl lxh">${esc(c)}</h3><ul class="group lrows"></ul>`);ul=body.lastElementChild}ul.insertAdjacentHTML('beforeend',lxRow(list[i]))}}
const lxNF=()=>{const X=LX();return X.e.length+(X.l?1:0)};
function lxActive(){const X=LX(),c=[...X.e.map(v=>[`e|${v}`,(LEQ.find(x=>x[1]===v)||[cap(v)])[0]]),...(X.l?[[`l|${X.l}`,cap(X.l)]]:[])];
  return c.length?`<div class="lxact">${c.map(([k,t])=>`<button class="achip" data-lxrm="${esc(k)}" aria-label="Remove filter ${esc(t)}">${esc(t)}<span aria-hidden="true">×</span></button>`).join('')}<button class="alink" data-lxrm="all">Clear all</button></div>`:''}
function fsRender(){const X=LX(),el=$('fsheet');if(!el)return;const n=lxFilter().length;
  el.innerHTML=`<div class="fscrim" data-fs="close"></div><div class="fspanel" role="dialog" aria-modal="true" aria-label="Filters"><div class="fshd"><h2>Filters</h2><button class="alink" data-fs="clear" ${lxNF()?'':'disabled'}>Clear all</button><button class="iconbtn" data-fs="close" aria-label="Close filters">×</button></div><div class="fsbody"><h3 class="gl">Equipment</h3><div class="pills" role="group" aria-label="Equipment">${LEQ.map(([t,v])=>`<button class="pill ${X.e.includes(v)?'on':''}" data-lxe="${esc(v)}" aria-pressed="${X.e.includes(v)}">${t}</button>`).join('')}</div><h3 class="gl">Level</h3><div class="pills" role="group" aria-label="Level">${LLV.map(([v,t])=>`<button class="pill ${X.l===v?'on':''}" data-lxl="${v}" aria-pressed="${X.l===v}">${t}</button>`).join('')}</div></div><div class="fsft"><button class="btn full" data-fs="close">${n?`Show ${n} exercise${n===1?'':'s'}`:'No matches. Clear filters'}</button></div></div>`;}
function fsOpen(){let el=$('fsheet');if(!el){el=document.createElement('div');el.id='fsheet';el.className='fsheet';document.body.appendChild(el)}if(S.fsOpen)return;history.pushState({...hs(),fsheet:1},'');S.fsOpen=true;fsRender();el.hidden=false;document.body.classList.add('locked');requestAnimationFrame(()=>el.classList.add('show'));setTimeout(()=>{const b=el.querySelector('.pill');b&&b.focus({preventScroll:true})},50)}
function fsClose(fromPop){if(!S.fsOpen)return;if(!fromPop&&hs().fsheet){history.back();return}S.fsOpen=false;const el=$('fsheet');if(el){el.classList.remove('show');el.hidden=true;el.innerHTML=''}document.body.classList.remove('locked');const X=LX();X.n=40;if(libShown())render()}
function lxRefresh(){const X=LX();X.n=40;const l=$('lxlist');if(l){l.innerHTML=lxList();lxShow()}const a=$('lxact');if(a)a.innerHTML=lxActive();const f=document.querySelector('.fbtn2');if(f){f.querySelector('em')?.remove();if(lxNF())f.insertAdjacentHTML('beforeend',`<em>${lxNF()}</em>`)}if(S.fsOpen)fsRender()}
function lxList(){const X=LX(),list=lxFilter();X._list=list;
  return list.length?`<div class="lxcount small muted" aria-live="polite">${list.length} exercise${list.length===1?'':'s'}</div><div id="lxbody"></div>${X.n<list.length?'<div id="lxmore" class="lxmore" aria-hidden="true"></div>':''}`:`<div class="empty lxempty">No exercises match.<br><button class="chip" data-lxf="clear" style="margin-top:12px">Clear filters</button></div>`}
function lxShow(){lxFill(0,Math.min(LX().n,LX()._list.length));lxObserve()}
function lxObserve(){if(lxObserve.io)lxObserve.io.disconnect();const m=$('lxmore');if(!m)return;lxObserve.io=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;const X=LX(),from=Math.min(X.n,X._list.length);X.n=from+40;lxFill(from,X.n);if(X.n>=X._list.length){m.remove();lxObserve.io.disconnect()}else{lxObserve.io.unobserve(m);lxObserve.io.observe(m)}},{rootMargin:'800px'});lxObserve.io.observe(m)}
const libShown=()=>S.view==='library'||(S.view==='workout'&&!S.active&&S.wtab==='lib');
function libBody(){
  const X=LX();
  if(!LIBD){
    if(S.libErr)return `<p class="muted" style="margin:12px 4px">Could not load the exercise library. ${navigator.onLine?'':'You are offline: open it once while online and it works offline after that. '}<button class="chip" data-lxretry style="margin-top:10px">Try again</button></p>`;
    loadLib().then(()=>{if(libShown())render()}).catch(()=>{S.libErr=true;if(libShown())render()});
    return `<p class="muted" style="margin:12px 4px">${navigator.onLine?'Loading exercises…':'Open the library once while online and it will work offline after that.'}</p>`}
  return `<p class="small muted" style="margin:2px 4px 12px">${LIBD.length} exercises with photos and step-by-step form.</p>
  <div class="lxbar"><input id="lxq" type="search" class="libq" placeholder="Search name or muscle" aria-label="Search exercises" value="${esc(X.q)}" autocomplete="off"><button class="fbtn2" data-fs="open" aria-label="Filters${lxNF()?`, ${lxNF()} active`:''}">${ic('sliders',20)}<span>Filters</span>${lxNF()?`<em>${lxNF()}</em>`:''}</button></div>
  <div class="bfade"><div class="brow" role="group" aria-label="Body part"><button class="bchip ${X.b?'':'on'}" data-lxf="b|" aria-pressed="${!X.b}">All</button>${Object.keys(BODYG).map(b=>`<button class="bchip ${X.b===b?'on':''}" data-lxf="b|${b}" aria-pressed="${X.b===b}">${ic(BICON[b],18)}${b}</button>`).join('')}</div></div>
  <div id="lxact">${lxActive()}</div>
  <div id="lxlist">${lxList()}</div><p class="small muted lxcred">Exercise data and photos: free-exercise-db (public domain).</p>`}
function renderLib(){const t=LX().target&&R[LX().target];return `<button class="back" data-back="workout">← Back</button><h1 class="pt">Exercise library</h1>${t?`<p class="lxtarget">Adding to <b>${esc(t.name)}</b>. Pick an exercise, then tap Add.</p>`:''}`+libBody()}
function lxAppName(r){return localIds.get(r.id)||r.n}
function lxType(r){return r.c==='cardio'||r.c==='stretching'?'time':(r.e==='body only'&&r.c!=='strongman'&&r.c!=='powerlifting'&&r.c!=='olympic weightlifting')?'bw':'w'}
function lxRegister(r){const n=lxAppName(r);if(!TYPE[n]){const t=lxType(r),m=r.m==='middle back'?'upper back':r.m;F[n]=F[n]||{id:r.id,m};TYPE[n]={n,t,rest:t==='time'?45:90,sets:[[null,t==='time'?45:null],[null,t==='time'?45:null]],note:''};XL[n]={id:r.id,m:F[n].m,t};LS.set('gymlog.xlib',XL);localIds.set(r.id,n)}return n}
function renderLx(){
  if(!LIBD)return renderLib();const X=LX(),r=LIBD.find(x=>x.id===X.id);if(!r)return renderLib();const an=localIds.get(r.id),hasV=an&&(V[an]||F[an]),a=S.active;
  return `<button class="back" data-back="workout">← Library</button><div class="lxhero" aria-hidden="true"><img src="${limg(r.id,0)}" alt=""><img class="b" src="${limg(r.id,1)}" alt=""></div>
  <h1 class="pt" style="margin-top:12px">${esc(r.n)}</h1><div class="chips lxchips"><span class="tag acc">${esc(cap(r.m))}</span>${r.s.map(m=>`<span class="tag">${esc(cap(m))}</span>`).join('')}<span class="tag">${esc(cap(r.e))}</span><span class="tag">${esc(cap(r.l))}</span><span class="tag">${esc(cap(r.c))}</span></div>
  <div class="lxacts">${X.target&&R[X.target]?`<button class="btn full" data-lxr="${esc(X.target)}">Add to ${esc(R[X.target].name)}</button>`:''}${a?`<button class="btn ${X.target?'ghost ':''}full" data-lxa="cur">Add to current workout</button>`:''}<button class="btn ${a||X.target?'ghost ':''}full" data-lxa="pick" aria-expanded="${!!X.pick}">Add to a routine</button>${hasV?`<button class="btn ghost full" data-form="${esc(an)}">Watch video demo</button>`:''}</div>
  ${X.pick?`<ul class="group lrows">${Object.entries(R).map(([id,x])=>`<li><button class="lrow" data-lxr="${id}"><span class="li" style="--c:${C[x.col]}"><i></i></span><span class="rt"><b>${esc(x.name)}</b><small>${DAYS[x.day]} · ${x.ex.length} exercises</small></span>${ic('chev',18)}</button></li>`).join('')}</ul>`:''}
  <h3 class="gl">How to do it</h3>${r.st.length?`<ol class="lxsteps">${r.st.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:'<p class="muted small">No steps listed.</p>'}<p class="small muted lxcred">Photos and text: free-exercise-db (public domain).</p>`}
document.addEventListener('input',ev=>{if(ev.target.id!=='lxq')return;const X=LX();X.q=ev.target.value;X.n=40;clearTimeout(lxQ.t);lxQ.t=setTimeout(lxQ,120)});
function lxQ(){const l=$('lxlist');if(l){l.innerHTML=lxList();lxShow()}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-lx],[data-lxf],[data-lxa],[data-lxr],[data-libopen],[data-lxretry],[data-fs],[data-lxe],[data-lxl],[data-lxrm]');if(!b)return;const d=b.dataset,X=LX();
  if(d.libopen!=null){X.target=null;go('library');return}
  if(d.lxretry!=null){S.libErr=false;render();return}
  if(d.lx){X.id=d.lx;X.pick=false;go('libx');return}
  if(d.fs){if(d.fs==='open')fsOpen();else if(d.fs==='close')fsClose();else if(d.fs==='clear'){X.e=[];X.l='';lxRefresh()}return}
  if(d.lxe){X.e=X.e.includes(d.lxe)?X.e.filter(v=>v!==d.lxe):[...X.e,d.lxe];lxRefresh();return}
  if(d.lxl!=null){X.l=X.l===d.lxl?'':d.lxl;lxRefresh();return}
  if(d.lxrm){if(d.lxrm==='all'){X.e=[];X.l=''}else{const [k,v]=d.lxrm.split('|');if(k==='e')X.e=X.e.filter(x=>x!==v);else X.l=''}lxRefresh();return}
  if(d.lxf==='clear'){Object.assign(X,{q:'',b:'',e:[],l:'',n:40});render();return}
  if(d.lxf){const [k,v]=d.lxf.split('|');X[k]=X[k]===v?'':v;X.n=40;render();return}
  const r=LIBD&&LIBD.find(x=>x.id===X.id);if(!r)return;
  if(d.lxa==='pick'){X.pick=!X.pick;render();return}
  if(d.lxa==='cur'&&S.active){const n=lxRegister(r),tp=TYPE[n];S.active.ex.push(exState(n,tp.t,tp.rest,tp.note||'',tp.sets));S.fi=S.active.ex.length-1;persistDraft();toast(`Added ${n} to your workout`);return}
  if(d.lxr&&R[d.lxr]){const n=lxRegister(r),rt=R[d.lxr];if(rt.ex.some(e=>e.n===n)){toast('Already in '+rt.name);return}const ne=mkE(n),ai=rt.ex.findIndex(e=>isAbs(e.n));if(grpOf(n)!=='Abs'&&ai>=0)rt.ex.splice(ai,0,ne);else rt.ex.push(ne);saveR();toast(`Added to ${rt.name}`);X.pick=false;render()}
});
/* ---------- add-exercise search dropdown (workout + routine editor) ---------- */
const libById=id=>{if(!LIBD)return null;if(!libById.m||libById.n!==LIBD.length){libById.m=new Map(LIBD.map(r=>[r.id,r]));libById.n=LIBD.length}return libById.m.get(id)||null};
const xpHTML=(id,ph)=>`<div class="xpick"><input id="${id}" class="xpin" type="text" role="combobox" aria-expanded="false" aria-controls="${id}-lb" aria-autocomplete="list" aria-haspopup="listbox" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${ph}" aria-label="${ph}"><div class="xpp" id="${id}-lb" role="listbox" aria-label="Exercise suggestions" hidden></div></div>`;
function xpHL(name,words){const nl=name.toLowerCase(),rg=[];for(const w of words){let i=nl.indexOf(' '+w);i=i>=0?i+1:nl.startsWith(w)?0:nl.indexOf(w);if(i>=0)rg.push([i,i+w.length])}rg.sort((a,b)=>a[0]-b[0]);let o='',p=0;for(const [a,b] of rg){if(a<p)continue;o+=esc(name.slice(p,a))+'<mark>'+esc(name.slice(a,b))+'</mark>';p=b}return o+esc(name.slice(p))}
function xpScore(name,extra,words){if(!words.length)return 0;const nl=name.toLowerCase(),tk=nl.split(/[^a-z0-9]+/).filter(Boolean);let sc=0;for(const w of words){if(tk[0]&&tk[0].startsWith(w))sc+=0;else if(tk.some(t=>t.startsWith(w)))sc+=1;else if(nl.includes(w))sc+=2;else if(extra.includes(w))sc+=3;else return -1}return sc}
function xpSearch(q){
  const words=q.trim().toLowerCase().split(/\s+/).filter(Boolean),plan=new Set(Object.values(R).flatMap(r=>r.ex.map(e=>e.n))),done=new Set(workouts.flatMap(w=>w.ex.map(e=>e.n)));
  const known=new Set([...Object.keys(TYPE),...Object.keys(F),...plan,...done]);known.delete('Steps');
  const meta=n=>{const f=F[n],lb=f&&libById(f.id);return {m:(f&&f.m)||'',e:lb?lb.e:''}};
  const mk=n=>{const x=meta(n),sc=xpScore(n,(x.m+' '+x.e).toLowerCase(),words);return sc<0?null:{k:'ex',n,sc,m:x.m,e:x.e}};
  const srt=(a,b)=>a.sc-b.sc||a.n.localeCompare(b.n);
  const G=[];
  const a=[...known].filter(n=>plan.has(n)).map(mk).filter(Boolean).sort(srt);if(a.length)G.push(['In your plan',a.slice(0,8),a.length]);
  const b=[...known].filter(n=>!plan.has(n)&&done.has(n)).map(mk).filter(Boolean).sort(srt);if(b.length)G.push(['Done before',b.slice(0,8),b.length]);
  if(words.length){
    if(!LIBD)G.push(['Library',[{k:'wait'}],0]);
    else{const c=LIBD.filter(r=>!localIds.has(r.id)&&!known.has(r.n)).map(r=>({k:'lib',r,n:r.n,sc:xpScore(r.n,(r.m+' '+r.e).toLowerCase(),words),m:r.m,e:r.e})).filter(x=>x.sc>=0).sort(srt);if(c.length)G.push(['Library',c.slice(0,8),c.length])}}
  return {G,words}
}
function xpFlat(res,q){const items=[];for(const [,rows] of res.G)for(const r of rows)if(r.k!=='wait')items.push(r);items.push({k:'more',q});if(q.trim())items.push({k:'custom',n:q.trim()});return items}
function xpRow(it,i,id,words){
  const sel=i===S.xp.idx,attrs=`role="option" id="${id}-o${i}" class="xpo ${sel?'on':''}" data-xpi="${i}" aria-selected="${sel}"`;
  if(it.k==='more')return `<div ${attrs}><span class="xpi">${ic('list',20)}</span><span class="rt"><b>Show all in library</b><small>Search with filters and photos</small></span></div>`;
  if(it.k==='custom')return `<div ${attrs}><span class="xpi">${ic('plus',20)}</span><span class="rt"><b>Add “${esc(it.n)}” as a custom exercise</b><small>Logged as weight and reps</small></span></div>`;
  const th=it.k==='lib'?`<span class="th"><img src="${limg(it.r.id,0)}" alt="" loading="lazy" decoding="async" onerror="this.remove()"><b>${esc(it.n[0])}</b></span>`:thumb(it.n);
  return `<div ${attrs}>${th}<span class="rt"><b>${xpHL(it.n,words)}</b><small>${esc([cap(it.m),cap(it.e)].filter(Boolean).join(' · '))}</small></span></div>`}
function xpDraw(id){
  const inp=$(id),pan=$(id+'-lb');if(!inp||!pan||!S.xp||S.xp.id!==id)return;
  if(!LIBD&&!xpDraw.l){xpDraw.l=1;loadLib().then(()=>{xpDraw.l=0;xpDraw(id)}).catch(()=>{xpDraw.l=0})}
  const q=inp.value,res=xpSearch(q),items=xpFlat(res,q);S.xp.items=items;S.xp.idx=Math.min(Math.max(S.xp.idx,0),items.length-1);if(S.xp.idx===0&&items[0].k==='more'&&items.some(x=>x.k==='custom'))S.xp.idx=items.length-1;
  let i=0,h='';for(const [t,rows,tot] of res.G){h+=`<div class="xph" role="presentation">${t}${tot>rows.length&&rows[0].k!=='wait'?` · top ${rows.length} of ${tot}`:''}</div>`;for(const r of rows){h+=r.k==='wait'?`<div class="xpwait" role="presentation">Loading the library…</div>`:xpRow(r,i++,id,res.words)}}
  if(!res.G.length)h+=`<div class="xph" role="presentation">No matches</div>`;
  const rest=items.slice(i);h+=rest.map((it,k)=>xpRow(it,i+k,id,res.words)).join('');
  pan.innerHTML=h;const vv=window.visualViewport,vh=vv?vv.height:innerHeight;pan.style.maxHeight=Math.max(180,Math.min(innerHeight*.5,vh-130))+'px';pan.hidden=false;inp.setAttribute('aria-expanded','true');xpActive(id);
}
function xpActive(id){const inp=$(id);if(!inp||!S.xp)return;const o=$(id+'-o'+S.xp.idx);inp.setAttribute('aria-activedescendant',o?o.id:'');document.querySelectorAll(`#${id}-lb .xpo`).forEach(e=>{const on=e===o;e.classList.toggle('on',on);e.setAttribute('aria-selected',on)});if(o)o.scrollIntoView({block:'nearest'})}
function xpOpen(id){S.xp={id,idx:0,items:[]};if(!LIBD)loadLib().then(()=>{if(S.xp&&S.xp.id===id)xpDraw(id)}).catch(()=>{});xpDraw(id);const w=$(id).closest('.xpick');setTimeout(()=>w&&w.scrollIntoView({block:'start',behavior:'smooth'}),60)}
function xpClose(){if(!S.xp)return;const id=S.xp.id,i=$(id),p=$(id+'-lb');if(p){p.hidden=true;p.innerHTML=''}if(i){i.setAttribute('aria-expanded','false');i.removeAttribute('aria-activedescendant')}S.xp=null}
function xpPick(it){
  if(!it)return;const id=S.xp&&S.xp.id,q=id&&$(id)?$(id).value:'';
  if(it.k==='more'){const X=LX();X.q=q.trim();X.n=40;X.target=id==='edname'?S.ed:null;xpClose();go('library');return}
  let n;if(it.k==='lib')n=lxRegister(it.r);else n=it.n;
  const tp=TYPE[n]||{n,t:'w',rest:90,sets:[[null,null],[null,null]],note:''};
  if(id==='edname'){const r=R[S.ed];if(!r)return;if(r.ex.some(e=>e.n===n)){toast('Already in '+r.name);xpClose();return}r.ex.push(JSON.parse(JSON.stringify({...tp,n,sets:tp.sets.map(x=>[null,x[1]&&tp.t!=='w'&&tp.t!=='bw'?x[1]:null])})));saveR();xpClose();render();toast('Added '+n);return}
  const a=S.active;if(!a)return;a.ex.push(exState(n,tp.t,tp.rest,tp.note||'',tp.sets));S.fi=a.ex.length-1;S._carT=Date.now();persistDraft();xpClose();render();window.scrollTo({top:0,behavior:'smooth'});toast('Added '+n);
}
document.addEventListener('focusin',ev=>{const t=ev.target;if(t.classList&&t.classList.contains('xpin')&&!(S.xp&&S.xp.id===t.id))xpOpen(t.id)});
document.addEventListener('input',ev=>{const t=ev.target;if(!(t.classList&&t.classList.contains('xpin')))return;if(!S.xp||S.xp.id!==t.id)S.xp={id:t.id,idx:0,items:[]};S.xp.idx=0;clearTimeout(xpDraw.t);xpDraw.t=setTimeout(()=>xpDraw(t.id),100)});
document.addEventListener('keydown',ev=>{const t=ev.target;if(!(t.classList&&t.classList.contains('xpin')))return;const X=S.xp;
  if(ev.key==='Escape'){if(X){ev.preventDefault();xpClose()}return}
  if(!X||!X.items.length){if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){xpOpen(t.id);ev.preventDefault()}return}
  if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();clearTimeout(xpDraw.t);X.idx=(X.idx+(ev.key==='ArrowDown'?1:-1)+X.items.length)%X.items.length;xpActive(t.id)}
  else if(ev.key==='Enter'){ev.preventDefault();clearTimeout(xpDraw.t);xpDraw(t.id);const q=t.value.trim();xpPick(X.items[X.idx])}});
document.addEventListener('mousedown',ev=>{if(ev.target.closest&&ev.target.closest('.xpp'))ev.preventDefault()});
document.addEventListener('click',ev=>{const o=ev.target.closest&&ev.target.closest('.xpo');if(o&&S.xp){xpPick(S.xp.items[+o.dataset.xpi]);return}const xi=ev.target.closest&&ev.target.closest('.xpin');if(xi&&!(S.xp&&$(xi.id+'-lb')&&!$(xi.id+'-lb').hidden)){xpOpen(xi.id);return}if(S.xp&&!(ev.target.closest&&ev.target.closest('.xpick')))xpClose()});
function renderWorkout(){
  const a=S.active;
  if(!a)return renderHub();
  let tot=0,dn=0;for(const e of a.ex)for(const s of e.sets){tot++;if(s.done)dn++}
  let h=`<div class="wkhead"><div class="row"><h2>${esc(a.name)}${deloadOn()?' <span class="tag">deload</span>':''}${rdLevel()==='low'?' <span class="tag">easy day</span>':rdLevel()==='high'?' <span class="tag">strong day</span>':''}</h2><span class="clock" id="clock">${fmtT((Date.now()-a.start)/1000)}</span><button class="btn" id="finish" >Finish</button></div><div class="pbar" aria-label="${dn} of ${tot} sets done"><i style="width:${tot?dn/tot*100:0}%"></i></div><div class="wkmeta">${(()=>{let v=0,ml=0;for(const e of a.ex)for(const x of e.sets){if(x.done){if(e.t==='w'&&e.u!=='pin'&&x.ty!=='w')v+=(+x.kg||0)*(+x.reps||0)}else if(e.t!=='steps')ml+=(x.ty==='d'?25:x.ty==='w'?60:(e.rest||60)+40)}const m=Math.round(ml/60);return `<span class="wks"><b>${dn}</b>/${tot} sets</span><span class="wks"><b>${Math.round(v).toLocaleString('en')}</b> kg</span><span class="wks">${dn>=tot?'<b>Done</b>':`<b>~${Math.max(1,m)}</b> min left`}</span>`})()}</div>${msg?`<p class="msg">${esc(msg)}</p>`:''}</div>`;
  return h+renderFocus(a)+`<div class="addex">${xpHTML('newex','Add an exercise')}<button class="btn ghost" id="addex">Add</button></div><button class="btn ghost full" data-libopen>Browse exercise library</button><button class="btn warn full" id="discard">${armDiscard?'Tap again to discard this workout':'Discard workout'}</button>`;
}
function exerciseNames(){const s=new Set(Object.keys(TYPE));for(const w of workouts)for(const e of w.ex)s.add(e.n);return [...s]}
function bestOf(n){const t=(TYPE[n]||sessions(n)[0]?.e||{}).t||'w',ss=sessions(n).filter(x=>topSet(t,x.e.sets));if(!ss.length)return null;const tops=ss.map(x=>topSet(t,x.e.sets));const b=tops.reduce((a,x)=>score(t,x)>score(t,a)?x:a,tops[0]);return {t,ss,b,vals:tops.slice().reverse().map(x=>score(t,x))}}
const normT=t=>t==='history'||t==='hist'?'hist':t==='ex'?'ex':'over';
const ago=ts=>{const d=Math.floor((Date.now()-ts)/864e5);return d<=0?'today':d===1?'yesterday':d<14?d+'d ago':d<60?Math.round(d/7)+'w ago':Math.round(d/30)+'mo ago'};
const f1=x=>String(Math.round(x*10)/10);
function progHead(){const t=normT(S.ptab);return `<h1 class="pt" style="margin:6px 0 10px">Progress</h1><div class="seg" role="group" aria-label="Progress sections">${[['over','Overview'],['ex','Exercises'],['hist','History']].map(([k,l])=>`<button data-ptab="${k}" aria-pressed="${t===k}">${l}</button>`).join('')}</div>`}
function renderProgress(){const t=normT(S.ptab);return progHead()+(t==='ex'?renderExTab():t==='hist'?renderHist():renderOver())}
function renderHistory(){return progHead()+renderHist()}
/* per-exercise numbers for the Exercises tab */
function exRows(){
  return exerciseNames().map(n=>{const b=bestOf(n);if(!b||b.t==='steps')return null;
    const pts=b.ss.slice().reverse().map(x=>({t:x.w.start,v:score(b.t,topSet(b.t,x.e.sets))})),cutT=Date.now()-28*864e5,win=pts.filter(q=>q.t>=cutT),before=pts.filter(q=>q.t<cutT);
    const base=before.length?before.at(-1).v:win.length>1?win[0].v:null,cur=win.length?win.at(-1).v:null;
    const pct=base&&cur!=null?(cur-base)/base*100:null,pin=curU(n)==='pin';
    return {n,b,g:grpOf(n)||(F[n]&&F[n].m&&cap(F[n].m))||'Other',last:pts.at(-1).t,pct,vals:b.vals.slice(-8),e1:b.t==='w'&&!pin&&b.b.reps>1?Math.round(score('w',b.b)):null}}).filter(Boolean)}
function renderExTab(){
  const P=S.pex=S.pex||{g:'',sort:'recent'},all=exRows();
  if(!all.length)return `<div class="empty">Finish a workout and your lifts show up here with trends.</div>`;
  const ord=[...Object.keys(TGT),'Other'],gs=[...new Set(all.map(r=>r.g))].sort((a,b)=>{const x=ord.indexOf(a),y=ord.indexOf(b);return (x<0?98:x)-(y<0?98:y)});
  if(P.g&&!gs.includes(P.g))P.g='';
  const so={recent:(a,b)=>b.last-a.last,improved:(a,b)=>(b.pct??-1e9)-(a.pct??-1e9),az:(a,b)=>a.n.localeCompare(b.n)},list=all.filter(r=>!P.g||r.g===P.g).sort(so[P.sort]||so.recent);
  let h=`<div class="chips xchips" role="group" aria-label="Muscle group"><button class="chip ${P.g?'':'on'}" data-xg="" aria-pressed="${!P.g}">All</button>${gs.map(g=>`<button class="chip ${P.g===g?'on':''}" data-xg="${esc(g)}" aria-pressed="${P.g===g}">${esc(g)}</button>`).join('')}</div>
  <div class="xbar"><p class="small muted xcnt" aria-live="polite">${list.length} lift${list.length===1?'':'s'}${P.g?' · '+esc(P.g):''}</p><label class="xsortl">Sort<select data-xsort aria-label="Sort lifts">${[['recent','Recent'],['improved','Most improved'],['az','A to Z']].map(([k,l])=>`<option value="${k}" ${P.sort===k?'selected':''}>${l}</option>`).join('')}</select></label></div>`;
  for(const g of gs){const rs=list.filter(r=>r.g===g);if(!rs.length)continue;
    h+=`<h3 class="gl">${esc(g)}</h3><ul class="group lrows xl">${rs.map(r=>{const c=r.pct==null?'eq':r.pct>=1?'up':r.pct<=-1?'dn':'eq',bs=setTxt({t:r.b.t,n:r.n},r.b.b);
      return `<li><button class="lrow xrow" data-prog="${esc(r.n)}" aria-label="${esc(r.n)}, best ${esc(bs)}, last done ${ago(r.last)}"><span class="rt"><b>${esc(r.n)}</b><small><span class="nw">Best ${esc(bs)}</span><span class="nw">${ago(r.last)}</span></small></span><span class="xr"><span class="xs ${c}">${spark(r.vals,56,22)}</span><span class="xt ${c}">${r.pct==null?'<i>new</i>':(r.pct>=1?'▲ ':r.pct<=-1?'▼ ':'')+Math.abs(Math.round(r.pct))+'%'}</span></span></button></li>`}).join('')}</ul>`}
  return h+`<p class="small muted" style="margin:14px 4px">Trend compares your best set now with 4 weeks ago. Tap a lift for its chart, records and form.</p>`}
function recentPRs(){const out=[],cutT=Date.now()-30*864e5;for(const n of exerciseNames()){const b=bestOf(n);if(!b||b.t==='steps')continue;let best=0;for(const x of b.ss.slice().reverse()){const t=topSet(b.t,x.e.sets),sc=score(b.t,t);if(sc>best+0.001){if(best>0&&x.w.start>=cutT)out.push({n,t:setTxt({t:b.t,n},t),ts:x.w.start});best=sc}}}return out.sort((a,b)=>b.ts-a.ts).slice(0,5)}
function renderOver(){
  let h='';
  if(workouts.length){const w28=workouts.filter(w=>w.start>=Date.now()-28*864e5).length,wk=workouts.filter(w=>w.start>=weekStart(Date.now())).length,nl=exRows().length;
    h+=`<div class="bento"><div class="bt big">${ring(Math.min(w28,16),16,`<span data-count="${w28}">${w28}</span>`,96)}<span>Workouts, last 4 weeks</span></div><div class="bt"><b><span data-count="${wk}">${wk}</span></b><span>This week</span></div><div class="bt"><b><span data-count="${nl}">${nl}</span></b><span>Lifts tracked</span></div></div>`}
  else h+=`<div class="empty" style="margin-top:12px">Finish a workout and your stats show up here.</div>`;
  h+=muscleBars()+strengthPanel();
  const bw=S.bw.slice().sort((a,b)=>a.d<b.d?-1:1);
  if(bw.length>=2){const l=bw.at(-1),f=bw.find(x=>Date.now()-new Date(x.d).getTime()<=28*864e5)||bw[0],ch=r1(l.kg-f.kg);
    h+=`<section class="panel"><h2>Body weight</h2><div class="bwr"><div><b class="big">${l.kg} kg</b><div class="small muted">${ch===0||f===l?'No change':(ch>0?'+':'')+ch+' kg'} · ${f===l?'latest':'last 4 weeks'}</div></div><span class="bws">${spark(bw.slice(-20).map(x=>x.kg),120,40)}</span></div></section>`}
  const pr=recentPRs();
  if(workouts.length)h+=`<h3 class="gl">Recent records</h3>`+(pr.length?`<ul class="group lrows">${pr.map(r=>`<li><button class="lrow" data-prog="${esc(r.n)}"><span class="li"><b class="star">★</b></span><span class="rt"><b>${esc(r.n)}</b><small>${esc(r.t)} · ${ago(r.ts)}</small></span>${ic('chev',18)}</button></li>`).join('')}</ul>`:`<p class="small muted" style="margin:0 4px 12px">No new bests in the last 30 days. Beat last time to earn one.</p>`);
  if(workouts.length)h+=`<section class="panel" style="margin-top:16px">${weekInsights()}${heatmap()}</section>`;
  return h;
}
function renderHist(){
  if(!workouts.length)return `<div class="empty">No workouts yet. Finish one and it shows up here.</div>`+backupHTML();
  const cal=S.hv==='cal';
  let h=`<div class="xbar"><p class="small muted xcnt">${workouts.length} workout${workouts.length===1?'':'s'}</p><button class="hvt" data-hv="${cal?'list':'cal'}">${ic(cal?'list':'cal',16)} ${cal?'List view':'Calendar view'}</button></div>`;
  if(cal)h+=calendar();
  else{const by=new Map();for(const w of workouts){const k=weekStart(w.start);if(!by.has(k))by.set(k,[]);by.get(k).push(w)}
    const dd=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'});
    for(const [k,ws] of by){const vol=ws.reduce((x,w)=>x+stats(w).vol,0);
      h+=`<h3 class="gl hwk"><span>${dd(k)} – ${dd(k+6*864e5)}</span><span>${ws.length} workout${ws.length===1?'':'s'}${vol?' · '+vol.toLocaleString()+' kg':''}</span></h3><ul class="group lrows hl">${ws.map(w=>{const st=stats(w);return `<li><button class="lrow" data-wd="${esc(w.id)}"><span class="li" style="--c:${C[w.col]||'var(--soft)'}"><i></i></span><span class="rt"><b>${esc(w.name)}</b><small><span class="nw">${dstr(w.start)}</span><span class="nw">${Math.max(1,Math.round((w.end-w.start)/60000))} min</span></small></span><span class="hvol"><b>${st.vol?st.vol.toLocaleString()+' kg':st.sets+' set'+(st.sets===1?'':'s')}</b>${st.vol?`<small>${st.sets} set${st.sets===1?'':'s'}</small>`:''}</span>${ic('chev',18)}</button></li>`}).join('')}</ul>`}}
  h+=`<h3 class="gl">Monthly reports</h3><div class="chips">${monthsList().map(k=>`<button class="chip" data-rpt="${k}">${mName(k)}</button>`).join('')}</div>`;
  return h+backupHTML();
}
function renderWdet(){
  const w=workouts.find(x=>x.id===S.wd);if(!w)return progHead()+renderHist();const st=stats(w);
  return `<button class="back" data-back="progress">← History</button><div class="phd"><div><span class="small muted">${dstr(w.start)}${w.deload?' · deload':''}</span><h1 class="pt">${esc(w.name)}</h1></div></div>
  <div class="figs wdfigs"><div><div class="muted small">Time</div><div class="big">${fmtT((w.end-w.start)/1000)}</div></div><div><div class="muted small">Sets</div><div class="big">${st.sets}</div></div>${st.vol?`<div><div class="muted small">Volume</div><div class="big">${st.vol.toLocaleString()} kg</div></div>`:''}</div>
  <ul class="group rows pvl">${w.ex.map(e=>`<li class="row">${thumb(e.n)}<span class="rt"><b>${esc(e.n)}</b><small>${e.sets.map(x=>esc(setTxt(e,x))).join(' · ')}</small></span></li>`).join('')}</ul>
  <button class="btn warn full" data-del="${esc(w.id)}" style="margin-top:16px">${armDel===w.id?'Tap again to delete this workout':'Delete workout'}</button>`;
}
/* ---------- muscle bars: one component for Progress and Coach ---------- */
function mbData(mode){
  const V2=volume(),plan=mode==='avg'&&!V2.useAct,by={},val={};
  const add=(g,n,k)=>{if(!g)return;val[g]=(val[g]||0)+k;const o=by[g]=by[g]||{};o[n]=(o[n]||0)+k};
  if(plan){for(const r of Object.values(R))for(const e of r.ex)if(e.t!=='steps')add(grpOf(e.n),e.n,e.sets.length)}
  else{const from=mode==='wk'?weekStart(Date.now()):Date.now()-V2.days*864e5,k=mode==='wk'?1:7/V2.days;
    for(const w of workouts)if(w.start>=from&&(mode==='wk'||!w.deload))for(const e of w.ex)if(e.t!=='steps')add(grpOf(e.n),e.n,hardSets(e)*k)}
  return {val,by,plan,days:V2.days}
}
const MBZ={f:{chest:'Chest',abs:'Abs',obliques:'Abs',biceps:'Biceps',triceps:'Triceps',deltoids:'Shoulders',quadriceps:'Quads',calves:'Calves',trapezius:'Back'},b:{trapezius:'Back','upper-back':'Back','lower-back':'Back',deltoids:'Shoulders',triceps:'Triceps',gluteal:'Glutes',hamstring:'Hamstrings',calves:'Calves'}};
function mbBody(stOf,sel){
  if(!window.BODY)return '';
  const side=k=>Object.entries(BODY[k]).map(([slug,ps])=>{const g=MBZ[k][slug],d=ps.map(x=>`<path d="${x}"/>`).join('');
    return g?`<g class="mbz ${stOf(g)}${sel&&sel!==g?' dim':''}${sel===g?' on':''}">${d}</g>`:`<g class="mbzx">${d}</g>`}).join('');
  return `<svg class="mbfig" viewBox="30 110 1390 1290" role="img" aria-label="Body map coloured by weekly sets"><g>${side('f')}</g><g>${side('b')}</g><text x="364" y="1392" text-anchor="middle">FRONT</text><text x="1084" y="1392" text-anchor="middle">BACK</text></svg>`;
}
function mbGauge(v,lo,hi,sc){const p=x=>Math.max(0,Math.min(100,x/sc*100));
  return `<svg class="mbg" viewBox="0 0 100 56" aria-hidden="true"><path d="M10 50A40 40 0 0 1 90 50" pathLength="100" class="gt"/><path d="M10 50A40 40 0 0 1 90 50" pathLength="100" class="gb" stroke-dasharray="${p(hi)-p(lo)} 200" stroke-dashoffset="${-p(lo)}"/>${v>0?`<path d="M10 50A40 40 0 0 1 90 50" pathLength="100" class="gv" style="--v:${p(v)}"/>`:''}</svg>`}
function muscleBars(){
  const M=S.mb=S.mb||{mode:'wk',open:null},span=histSpan(),lock=span<28;if(lock)M.mode='wk';
  const D=mbData(M.mode),sc=24,G=Object.keys(TGT),PV=volume().plan,ts=tgtSrc(),ak=S.view+'|'+M.mode,an=S._mbk!==ak;S._mbk=ak;
  const stOf=g=>{const v=D.val[g]||0,[lo,hi]=TGT[g];return v<=0?'none':v<lo?'low':v>hi+2?'high':'ok'};
  const cnt={low:0,ok:0,high:0,none:0};G.forEach(g=>cnt[stOf(g)]++);
  const lab={none:'Not trained',low:'Under',ok:'In range',high:'Over'};
  const cap=M.mode==='wk'?'Sets logged since Monday.':`Weekly average over the last ${Math.round(D.days)} days.`;
  const src=ts?ts.by==='ai'?'Goals set by Coach Greg AI for your plan.':'Goals set from your setup answers.':(LS.get('gymlog.onb',null)||{}).done?'Standard goals for your plan.':'Standard goals. Answer the setup questions in Me to set your own.';
  const og=M.open&&TGT[M.open]?M.open:null;
  let det='';if(og){const v=D.val[og]||0,[lo,hi]=TGT[og],items=Object.entries(D.by[og]||{}).sort((a,b)=>b[1]-a[1]),st=stOf(og);
    const tip=st==='ok'?'Right in the growth range. Keep it here.':st==='high'?'More than you need. Extra sets here mostly add fatigue.':`Add ${Math.ceil(lo-v)} more set${Math.ceil(lo-v)===1?'':'s'} to reach the growth range.`;
    det=`<div class="mbx ${st}"><div class="mbxh"><b>${og}</b><span class="mbpill ${st}">${lab[st]}</span></div><p class="small muted">${f1(v)} of ${lo}–${hi} sets a week. ${tip}${PV[og]!=null?` Your plan schedules ${PV[og]} a week.`:` Your plan has no ${og.toLowerCase()} work yet.`}</p>${items.length?`<ul>${items.map(([n,k])=>`<li><span>${esc(n)}</span><i style="--w:${Math.min(100,k/Math.max(...items.map(x=>x[1]))*100)}%"></i><b>${f1(k)}</b></li>`).join('')}</ul>`:'<p class="small muted">No sets counted yet.</p>'}</div>`}
  return `<section class="panel mb${an?' an':''}"><h2>Sets per muscle</h2><div class="seg" role="group" aria-label="Period"><button data-mbm="wk" aria-pressed="${M.mode==='wk'}">This week</button><button data-mbm="avg" aria-pressed="${M.mode==='avg'}"${lock?` class="mblock" aria-disabled="true" data-left="${Math.max(1,Math.ceil(28-span))}"`:''}>${lock?ic('lock',13)+' ':''}4-week avg</button></div>
  <div class="mbhero">${mbBody(stOf,og)}<div class="mbsum">${an?ring(cnt.ok,G.length,`${cnt.ok}<i>/${G.length}</i>`,78):ring(cnt.ok,G.length,`${cnt.ok}<i>/${G.length}</i>`,78).replace(/stroke-dashoffset="[^"]*" data-off="([^"]*)"/,'stroke-dashoffset="$1"')}<b>in growth range</b><ul class="mbleg">${['ok','low','high','none'].map(k=>`<li class="${k}"><i></i>${lab[k]}<b>${cnt[k]}</b></li>`).join('')}</ul></div></div>
  <div class="mbgrid">${G.map(g=>{const v=D.val[g]||0,[lo,hi]=TGT[g],st=stOf(g);
    return `<button class="mbt ${st}${og===g?' sel':''}" data-mbo="${g}" aria-expanded="${og===g}" aria-label="${g}: ${f1(v)} sets, ${lab[st]}"><span class="mbn">${g}</span>${mbGauge(v,lo,hi,sc)}<span class="mbv">${f1(v)}</span><span class="mbr2"><em>${lab[st]}</em><small>Goal ${lo}–${hi}</small></span></button>`}).join('')}</div>
  ${det}<p class="small muted mbcap">${cap} ${src} The green arc is your goal range. Tap a muscle for details.</p></section>`;
}
function heatmap(){
  const ws=weekStart(Date.now()),start=ws-15*7*864e5,map={};
  for(const w of workouts)if(w.start>=start){const k=new Date(w.start).toDateString();map[k]=w}
  let cells='';for(let wk=0;wk<16;wk++){let col='';for(let d=0;d<7;d++){const t=start+(wk*7+d)*864e5,w=map[new Date(t).toDateString()],fut=t>Date.now();col+=`<i class="${fut?'fut':''}" style="${w?'background:'+HEX[w.col||'char']:''}" title="${w?esc(w.name)+' · '+dstr(w.start):''}"></i>`}cells+=`<span>${col}</span>`}
  let streak=0;for(let k=0;;k++){const s=ws-k*7*864e5,n=workouts.filter(w=>w.start>=s&&w.start<s+7*864e5).length;if(k===0&&n===0)continue;if(n>=wkGoal())streak++;else break}
  return `<div class="heat"><div class="hm">${cells}</div><p class="small muted" style="margin:8px 0 0">Last 16 weeks${streak?` · <b class="acc">${streak} week streak</b> of ${wkGoal()}+ workouts`:''}</p></div>`;
}
function backupHTML(){const l=LS.get('gymlog.lastbk',0);return `<section class="panel"><div class="whd"><span class="li">${ic('shield')}</span><span class="rt"><b>Backup</b><small>${l?'Last backup '+dstr(l):'No backup yet'}. Photos not included.</small></span></div><div class="row2" style="margin-top:12px"><button class="btn" id="savebk">Save backup</button><button class="btn ghost" id="copybk">Copy text</button></div><details class="how"><summary>Restore from a backup</summary><label class="btn ghost filebtn">Choose backup file<input type="file" id="rsfile" accept="application/json,.json" hidden></label><textarea id="restore" aria-label="Backup text"></textarea><button class="btn ghost" id="dorestore" style="margin-top:8px">Restore</button> <span class="small" id="rmsg"></span></details></section>`}
function fullBackup(){return {app:'gymlog',v:3,at:Date.now(),data:{workouts,eq:EQ,routines:R,notes:NOTES,bw:S.bw,profile:S.profile,settings:SET,meas:MEAS,swaps:LS.get('gymlog.swaps',null),plan:{onb:LS.get('gymlog.onb',null),tgt:LS.get('gymlog.tgt',null),program:LS.get('gymlog.program',null),trainerplan:LS.get('gymlog.trainerplan',null)}}}}
const bkName=()=>'greggy-backup-'+today()+'.json';
const markBk=()=>{LS.set('gymlog.lastbk',Date.now());LS.set('gymlog.bksnooze',0)};
async function saveBackup(){
  const txt=JSON.stringify(fullBackup()),file=new File([txt],bkName(),{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Greggy backup'});markBk();toast('Backup saved');render();return}}catch(e){if(e&&e.name==='AbortError')return}
  const url=URL.createObjectURL(file),l=document.createElement('a');l.href=url;l.download=bkName();l.click();setTimeout(()=>URL.revokeObjectURL(url),2000);markBk();toast('Backup downloaded');render();
}
function backupNag(){
  if(!workouts.length)return '';const last=LS.get('gymlog.lastbk',0),sn=LS.get('gymlog.bksnooze',0),now=Date.now();
  if(now-last<7*864e5||now<sn)return '';const days=last?Math.floor((now-last)/864e5):null;
  return `<section class="panel nag"><div><b>Back up your workouts</b><p class="small muted" style="margin:2px 0 0">${days==null?'You haven\'t made a backup yet.':`Last backup ${days} days ago.`} Your logs only live on this phone. Save a copy to Google Drive or Files.</p></div><div class="row2"><button class="btn" id="savebk">Save backup</button><button class="btn ghost" id="bklater">Later</button></div></section>`;
}
function restore(txt){
  const say=m=>{const el=$('rmsg');if(el)el.textContent=m;else toast(m)};
  let arr;try{arr=JSON.parse(txt!=null?txt:$('restore').value)}catch(e){say('That is not a valid backup.');return false}
  if(arr&&arr.app==='gymlog'&&arr.data){const D=arr.data;
    /* v28: the backup's plan replaces the current one (a new phone may already have a starter plan) */
    const rt=D.routines&&Object.fromEntries(Object.entries(D.routines).filter(([,r])=>r&&Array.isArray(r.ex)));
    if(rt&&Object.keys(rt).length){for(const k of Object.keys(R))delete R[k];Object.assign(R,rt);for(const r of Object.values(R))for(const e of r.ex)if(!TYPE[e.n])TYPE[e.n]=e;saveR()}
    const PL=D.plan||{};for(const k of ['onb','tgt','program','trainerplan'])if(PL[k]!=null)LS.set('gymlog.'+k,PL[k]);else if(rt&&k!=='onb')localStorage.removeItem('gymlog.'+k);
    if(D.swaps&&!LS.get('gymlog.swaps',null))LS.set('gymlog.swaps',D.swaps);
    if(D.profile&&!S.profile.weight&&D.profile.weight){S.profile=Object.assign({},D.profile,S.profile,{weight:D.profile.weight});LS.set('gymlog.profile',S.profile)}
    syncTgt();
    if(D.notes){NOTES=Object.assign({},D.notes,NOTES);LS.set('gymlog.notes',NOTES)}
    if(D.eq){EQ=Object.assign({},D.eq,EQ);LS.set('gymlog.eq',EQ)}
    if(Array.isArray(D.bw)){const m=new Map([...D.bw,...S.bw].map(x=>[x.d,x]));S.bw=[...m.values()].sort((x,y)=>x.d<y.d?-1:1);LS.set('gymlog.bw',S.bw)}
    if(Array.isArray(D.meas)){const m=new Map([...D.meas,...MEAS].map(x=>[x.d,x]));MEAS=[...m.values()].sort((x,y)=>x.d<y.d?-1:1);LS.set('gymlog.meas',MEAS)}
    arr=D.workouts||[]}
  if(!Array.isArray(arr)){say('That is not a valid backup.');return false}
  const have=new Set(workouts.map(w=>w.id)),add=arr.filter(w=>w&&typeof w.id==='string'&&typeof w.start==='number'&&Array.isArray(w.ex)&&!have.has(w.id));
  workouts=[...workouts,...add].sort((a,b)=>b.start-a.start);LS.set('gymlog.workouts',workouts);normU();
  say(`Restored ${add.length} workout${add.length===1?'':'s'}.`);setTimeout(render,900);return true
}
const weekStart=ts=>{const d=new Date(ts);return new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7)).getTime()};
function weekInsights(){
  const ws=weekStart(Date.now()),tw=workouts.filter(w=>w.start>=ws),lw=workouts.filter(w=>w.start>=ws-7*864e5&&w.start<ws);
  const vol=a=>a.reduce((x,w)=>x+stats(w).vol,0),tv=vol(tw),lv=vol(lw);
  const days=['Mo','Tu','We','Th','Fr','Sa','Su'].map((d,i)=>{const w=tw.find(w=>(new Date(w.start).getDay()+6)%7===i);return `<span class="${w?'y':''}" style="${w?'background:'+HEX[w.col||'char']+';'+(isLt(w.col)?'color:#15171a':''):''}">${d}</span>`}).join('');
  const absDays=new Set(tw.filter(w=>w.ex.some(e=>isAbs(e.n))).map(w=>new Date(w.start).toDateString())).size;
  const steps=tw.reduce((x,w)=>x+w.ex.filter(e=>e.t==='steps').reduce((y,e)=>y+e.sets.reduce((z,s)=>z+(s.reps||0),0),0),0);
  let h=`<h2>This week</h2><div class="wkdays">${days}</div><div class="figs"><div><div class="muted small">Workouts</div><div class="big"><span data-count="${tw.length}">${tw.length}</span> <span class="small ${tw.length>=planN()?'up':'muted'}">${tw.length>=planN()?'all done':'of '+planN()}</span></div></div>${absN()?`<div><div class="muted small">Abs days</div><div class="big">${Math.min(absDays,absN())} <span class="small ${absDays>=absN()?'up':'muted'}">${absDays>=absN()?'done':'of '+absN()}</span></div></div>`:''}<div><div class="muted small">Volume</div><div class="big"><span data-count="${tv}">${tv.toLocaleString()}</span> kg</div><div class="small muted">${lv?`Last week ${lv.toLocaleString()} kg`:'No data for last week'}</div></div>${steps?`<div><div class="muted small">Steps</div><div class="big">${steps.toLocaleString()}</div></div>`:''}</div>`;
  {const AG=absN(),dl=absDayTxt(true);if(AG&&absDays<AG)h+=`<p class="coach">Abs are planned on ${dl.length>1?dl.slice(0,-1).join(', ')+' and '+dl.at(-1):dl[0]}. ${AG-absDays} abs day${AG-absDays===1?'':'s'} still to do this week.</p>`}
  return h;
}
function trend(t,n,cur,last,a,b){
  if(!cur||!last)return 'eq';
  if(t==='w'){const ck=cur.kg||0,lk=last.kg||0;if(ck>lk&&cur.reps>=RR(n)[0])return 'up';if(ck===lk)return cur.reps>last.reps?'up':cur.reps<last.reps?'dn':'eq'}
  return a>b+0.001?'up':a<b-0.001?'dn':'eq';
}
function diffTxt(t,cur,last){if(!cur||!last)return '';const dk=r1((cur.kg||0)-(last.kg||0)),dr=(cur.reps||0)-(last.reps||0),u=t==='time'?'sec':'rep';if(dk)return (dk>0?'+':'')+dk+' kg';if(dr)return (dr>0?'+':'')+dr+' '+u+(Math.abs(dr)===1||u==='sec'?'':'s');return 'same'}
function renderSummary(w){
  const st=stats(w),prevR=workouts.filter(x=>x.rid===w.rid&&x.id!==w.id&&x.start<w.start)[0],pv=prevR?stats(prevR).vol:0;
  let up=0,cmp=0,prs=0;const miss=[];
  const items=w.ex.map(e=>{
    const ss=sessions(e.n,w.id).filter(x=>x.w.start<w.start),cur=topSet(e.t,e.sets);
    if(e.t==='steps')return `<li><span class="eq">${ic('check',14)}</span><span>${esc(e.n)}</span><span class="v">${(cur?.reps||0).toLocaleString()} steps</span></li>`;
    if(!ss.length)return `<li><span class="eq">★</span><span>${esc(e.n)} <span class="muted small">first time logged</span></span><span class="v">${cur?esc(setTxt(e,cur)):''}</span></li>`;
    const last=topSet(e.t,ss[0].e.sets),a=score(e.t,cur),b=score(e.t,last),best=Math.max(...ss.map(x=>score(e.t,topSet(e.t,x.e.sets))));
    cmp++;const cls=trend(e.t,e.n,cur,last,a,b);if(cls==='up')up++;else miss.push(e.n);const pr=a>best+0.001;if(pr)prs++;
    return `<li><span class="${cls}">${cls==='up'?'▲':cls==='dn'?'▼':'='}</span><span>${esc(e.n)}${pr?'<span class="pr">New best</span>':''}<br><span class="muted small">${last?esc(setTxt(e,last)):'–'} → ${cur?esc(setTxt(e,cur)):'–'}</span></span><span class="v ${cls}">${esc(diffTxt(e.t,cur,last))}</span></li>`;
  }).join('');
  let coach;
  const fresh=w.ex.some(e=>e.t!=='steps'&&!sessions(e.n,w.id).some(x=>x.w.start<w.start));
  if(!cmp)coach=fresh?'First time logging these. Next time every exercise gets a goal so you can beat this.':'Logged. Lift sets next time to see how you compare with last time.';
  else if(up===cmp)coach=`You beat last time on all ${cmp} exercises. That is progressive overload done right.`;
  else coach=`You progressed on ${up} of ${cmp} exercises. Next time, beat ${miss.slice(0,3).join(', ')}${miss.length>3?' and the rest':''} by 1 rep or 2.5 kg.`;
  S._celebrate=prs>0||(cmp&&up===cmp);
  return `<div class="sumhead" style="background:${C[w.col]};color:${isLt(w.col)?'#15171a':'#fff'}"><h1>${esc(w.name)} done</h1><p>${dstr(w.start)} · ${fmtT((w.end-w.start)/1000)}${prs?` · ${prs} new best${prs>1?'s':''}`:''}</p></div>
  ${(()=>{const tl=[['Sets',`<span data-count="${st.sets}">${st.sets}</span>`,'']];
    if(st.vol)tl.push(['Volume',`<span data-count="${st.vol}">${st.vol.toLocaleString()}</span><small> kg</small>`,pv&&st.sets>=stats(prevR).sets*0.6?`<em class="${st.vol>=pv?'up':'dn'}">${st.vol>=pv?'+':''}${Math.round((st.vol-pv)/pv*100)}% vs last time</em>`:'']);
    if(cmp)tl.push(['Progressed',`${up}<small> of ${cmp}</small>`,'']);else{const stp=w.ex.filter(e=>e.t==='steps').reduce((x,e)=>x+(topSet('steps',e.sets)?.reps||0),0);if(stp)tl.push(['Steps',stp.toLocaleString(),''])}
    return `<div class="xtiles sumt" style="--n:${tl.length}">${tl.map(([k,v,x])=>`<div><span>${k}</span><b>${v}</b>${x}</div>`).join('')}</div>`})()}
  <p class="coach">${esc(coach)}</p>${(()=>{const sh=w.ex.filter(e=>e.sets.some(x=>x.f==='r')).map(e=>e.n);return sh.length?`<p class="coach warn">You stopped short of failure on ${esc(sh.join(', '))}. Next time the goal asks you to push those to real failure.</p>`:''})()}${w.deload?'<p class="coach">Deload workout. These sets don\'t count toward your records or next goals.</p>':''}<h2>Today vs last time</h2><ul class="prog">${items}</ul>
  <section class="panel" style="margin-top:20px">${weekInsights()}</section>${prs&&Date.now()-LS.get('gymlog.lastbk',0)>3*864e5?`<section class="panel nag" style="margin-top:16px"><b>New record. Back it up?</b><p class="small muted" style="margin:4px 0 10px">Your logs only live on this phone. Save a copy so a lost or reset phone never costs you this.</p><button class="btn" id="savebk">Save backup</button></section>`:''}<div class="row2 sumbtns"><button class="btn ghost" id="sharecard">Share card</button><button class="btn" id="sumdone">Done</button></div>`;
}

/* ---------- render ---------- */
function render(){
  S.xp=null;
  if(!Object.keys(R).length&&!S.active&&S.view!=='onboard'){S.ob=S.ob||newOb();S.view='onboard'}
  const app=$('app');
  {const c=$('fcar');if(c&&S.active&&S.view==='workout'&&Date.now()-(S._carT||0)>800){const i=Math.round(c.scrollLeft/carW(c));if(i>=0&&i<S.active.ex.length)S.fi=i}}
  app.innerHTML=S.view==='week'?renderWeek():S.view==='workout'?renderWorkout():S.view==='summary'&&S.sumW?renderSummary(S.sumW):S.view==='progress'?renderProgress():S.view==='wdet'?renderWdet():S.view==='preview'?renderPreview(S.pv):S.view==='me'?renderMe():S.view==='edit'?renderEdit(S.ed):S.view==='body'?renderBody():S.view==='ready'?renderReady():S.view==='report'?renderReport(S.rm):S.view==='coach'?renderCoach():S.view==='onboard'?renderOnb():S.view==='library'?renderLib():S.view==='libx'?renderLx():renderHistory();
  const tabOf={week:'week',preview:S.pvSrc==='workout'?'workout':'week',summary:'week',workout:'workout',progress:'progress',history:'progress',me:'me',edit:S.edSrc==='workout'?'workout':'me',body:'me',ready:'workout',report:'progress',wdet:'progress',coach:'coach',onboard:'me',library:'workout',libx:'workout'}[S.view];for(const b of document.querySelectorAll('nav.bnav button'))b.setAttribute('aria-current',b.dataset.v===tabOf?'page':'false');document.body.dataset.tab=tabOf;document.body.dataset.view=S.view;renderMini();
  const ac=S.view==='preview'&&R[S.pv]?R[S.pv].col:S.active?S.active.col:S.view==='summary'&&S.sumW?S.sumW.col:'red';
  countUp();renderRest();fxAfter();
  if(S.view==='workout')carSync();
  if(S.view==='body')fillPhotos();
  if(libShown()&&LIBD)lxShow();
  if(S.lx&&S.view!=='library'&&S.view!=='libx')S.lx.target=null;
  if(S.view==='summary'&&S._celebrate){S._celebrate=false;confetti()}
}
function renderMini(){const el=$('mini'),a=S.active;if(!a||S.view==='workout'){el.innerHTML='';el.className='';return}let t=0,d=0;for(const e of a.ex)for(const s of e.sets){t++;if(s.done)d++}el.className='mini';el.innerHTML=`<button data-v="workout" style="--c:${HEX[a.col]}"><span class="mdot"></span><b>${esc(a.name)}</b><span id="miniclock">${fmtT((Date.now()-a.start)/1000)}</span><span class="muted">${d}/${t} sets</span><span class="mgo">Resume ›</span></button>`}
const TABS={week:1,workout:1,progress:1,coach:1,me:1};
const hs=()=>history.state||{v:'week',d:0};
try{history.scrollRestoration='manual'}catch(e){}
addEventListener('resize',()=>{clearTimeout(S._rz);S._rz=setTimeout(()=>{fxAfter.seg={};fxAfter()},150)});
const skey=()=>S.view+'|'+(S.view==='workout'?S.wtab:S.view==='progress'?normT(S.ptab):S.view==='preview'?S.pv:S.view==='wdet'?S.wd:'');
function go(v,fn,pop){
  const d0=hs().d||0;
  if(!pop&&v==='week'&&d0>0){if(fn)fn();S._toWeek=true;history.go(-d0);return}
  const f=()=>{if(!pop)S.scr[skey()]=window.scrollY;if(fn)fn();S.view=v;if(S.view==='summary'&&!S.sumW)S.view='week';render();window.scrollTo(0,pop?(S.scr[skey()]||0):0);
    if(!pop){const d0=hs().d||0,st={v:S.view,pv:S.pv,ed:S.ed,ptab:S.ptab,wtab:S.wtab,src:S.pvSrc,es:S.edSrc,wd:S.wd};
      if(TABS[S.view]||S.view==='summary'){st.d=S.view==='week'?0:1;if(d0===0&&st.d===1)history.pushState(st,'');else if(d0>1){history.go(-(d0-1));S._rep=st}else history.replaceState(st,'')}
      else{st.d=d0+1;history.pushState(st,'')}}};
  if(document.startViewTransition&&!reduced&&!pop){const t=document.startViewTransition(f);for(const p of [t.ready,t.finished,t.updateCallbackDone])p&&p.catch(()=>{})}else f()}
function back(v,fn){if((hs().d||0)>0)history.back();else go(v,fn)}
addEventListener('popstate',e=>{
  const st=e.state||{v:'week',d:0};
  if(S._rep){const r=S._rep;S._rep=null;history.replaceState(r,'');return}
  if(S.fsOpen){fsClose(true);return}
  if(S.sheet){closeSheet(true);if(!st.sheet&&st.v===S.view)return}
  if(st.sheet){history.back();return}
  S._toWeek=false;armDel=null;armDiscard=false;armReset=false;armEd=null;S.swap=null;
  if(st.pv)S.pv=st.pv;if(st.ed)S.ed=st.ed;if(st.ptab)S.ptab=st.ptab;if(st.wtab)S.wtab=st.wtab;if(st.src)S.pvSrc=st.src;if(st.es)S.edSrc=st.es;if(st.wd)S.wd=st.wd;
  go(st.v||'week',null,true);
});
function ring(v,max,label,size=64){const r=size/2-6,c=2*Math.PI*r,p=Math.max(0,Math.min(1,max?v/max:0));return `<span class="ring" style="--sz:${size}px" role="img" aria-label="${v} of ${max}"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size/2}" cy="${size/2}" r="${r}" class="rtrack"/><circle cx="${size/2}" cy="${size/2}" r="${r}" class="rval" stroke-dasharray="${c}" stroke-dashoffset="${c}" data-off="${c*(1-p)}" transform="rotate(-90 ${size/2} ${size/2})"/></svg><b>${label}</b></span>`}
function fxAfter(){
  for(const c of document.querySelectorAll('.rval[data-off]')){const o=c.dataset.off;c.removeAttribute('data-off');if(reduced){c.style.strokeDashoffset=o;continue}requestAnimationFrame(()=>requestAnimationFrame(()=>{c.style.strokeDashoffset=o}))}
  const nav=document.querySelector('nav.bnav');if(nav){let pill=nav.querySelector('.navpill');if(!pill){pill=document.createElement('i');pill.className='navpill';pill.setAttribute('aria-hidden','true');nav.prepend(pill)}const cur=nav.querySelector('button[aria-current=page]');if(cur){pill.style.opacity=1;pill.style.transform=`translateX(${cur.offsetLeft+cur.offsetWidth/2-29}px)`}else pill.style.opacity=0}
  for(const sg of document.querySelectorAll('.seg')){const on=sg.querySelector('[aria-pressed=true]');if(!on)continue;let pl=sg.querySelector('.segpill');if(!pl){pl=document.createElement('i');pl.className='segpill';pl.setAttribute('aria-hidden','true');sg.prepend(pl)}const key=[...sg.querySelectorAll('button')].map(b=>b.textContent).join('|'),to=[on.offsetLeft,on.offsetWidth],from=(fxAfter.seg||{})[key];
    const put=([l,w])=>{pl.style.transform=`translateX(${l}px)`;pl.style.width=w+'px'};if(from&&!reduced){pl.style.transition='none';put(from);pl.offsetWidth;pl.style.transition='';put(to)}else put(to);(fxAfter.seg=fxAfter.seg||{})[key]=to}
  if(fxAfter.view!==S.view){fxAfter.view=S.view;const app=$('app');if(!reduced){[...app.children].slice(0,14).forEach((el,i)=>el.style.setProperty('--i',i));app.classList.remove('enter');app.offsetWidth;app.classList.add('enter');clearTimeout(fxAfter.t);fxAfter.t=setTimeout(()=>app.classList.remove('enter'),1100)}}
}
{const SPOT='.panel,.cf,.plist button,.today,.figs>div,.bt,.cprog';
 document.addEventListener('pointermove',ev=>{const el=ev.target.closest&&ev.target.closest(SPOT);if(!el)return;const r=el.getBoundingClientRect();el.style.setProperty('--mx',ev.clientX-r.left+'px');el.style.setProperty('--my',ev.clientY-r.top+'px')},{passive:true});
 document.addEventListener('pointerdown',ev=>{const t=ev.target.closest&&ev.target.closest(SPOT);if(t){const r=t.getBoundingClientRect();t.style.setProperty('--mx',ev.clientX-r.left+'px');t.style.setProperty('--my',ev.clientY-r.top+'px')}
   if(reduced)return;const b=ev.target.closest&&ev.target.closest('.btn,.chip,.stp,.cday.has,.fdot');if(!b||b.disabled)return;const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height)*2,sp=document.createElement('span');sp.className='rip';sp.style.cssText=`width:${d}px;height:${d}px;left:${ev.clientX-r.left-d/2}px;top:${ev.clientY-r.top-d/2}px`;b.appendChild(sp);setTimeout(()=>sp.remove(),650)},{passive:true})}
function countUp(){if(reduced)return;for(const el of document.querySelectorAll('[data-count]')){const to=+el.dataset.count;if(!to)continue;const t0=performance.now();const step=t=>{const p=Math.min(1,(t-t0)/700),e=1-(1-p)**3;el.textContent=Math.round(to*e).toLocaleString();if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)}}

/* ---------- rest timer, sound, wake lock ---------- */
let actx=null;
function beep(){if(!SET.sound)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();[0,.18,.36].forEach((d,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=i===2?1320:880;o.connect(g);g.connect(actx.destination);const t=actx.currentTime+d;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.15);o.start(t);o.stop(t+.16)})}catch(e){}}
function restAlert(){try{if(!SET.notify||document.visibilityState==='visible'||!('Notification' in window)||Notification.permission!=='granted'||!navigator.serviceWorker)return;
  const a=S.active,e=a&&a.ex[S.fi],si=e?e.sets.findIndex(x=>!x.done):-1;
  navigator.serviceWorker.ready.then(r=>r.showNotification('Rest over',{body:e&&si>=0?`${e.n}: set ${si+1} of ${e.sets.length}`:'Time for your next set',tag:'rest',renotify:true,vibrate:[200,100,200],icon:'icon-192.png',badge:'icon-192.png'}))}catch(x){}}
let restT=null;function armRest(){clearTimeout(restT);if(S.rest)restT=setTimeout(renderRest,Math.max(0,S.rest.end-Date.now())+60)}
function renderRest(){
  const r=S.rest,el=$('restbar');
  if(!r){el.innerHTML='';el.className='';return}
  const left=(r.end-Date.now())/1000;
  if(left<=10.5&&left>1&&!r.v10&&r.total>15){r.v10=1;say('10 seconds')}
  if(left<=0){S.rest=null;LS.set('gymlog.rest',null);say(nextSay());beep();vib([200,100,200]);el.innerHTML='';el.className='';toast('Rest over. Next set!');restAlert();return}
  const nl=nextLine();el.className='rest'+(nl?' nx':'');
  el.innerHTML=`${nl?`<div class="rnx">${esc(nl)}</div>`:''}<div class="in"><svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="4"/><circle cx="22" cy="22" r="19" fill="none" stroke="var(--acc)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${2*Math.PI*19}" stroke-dashoffset="${2*Math.PI*19*(1-Math.max(0,Math.min(1,left/r.total)))}" transform="rotate(-90 22 22)"/></svg><span class="small">Rest</span><span class="t">${fmtT(left)}</span><button data-r="-15">−15</button><button data-r="15">+15</button><button data-r="skip">Skip</button></div>`;
}
let wake=null;
async function keepAwake(on){try{if(on&&SET.awake&&!wake&&navigator.wakeLock&&document.visibilityState==='visible'){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}else if(!on&&wake){await wake.release();wake=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(S.active)keepAwake(true)});
function toast(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),2600)}
function confetti(){
  if(reduced)return;const cv=$('fx'),ctx=cv.getContext('2d'),W=cv.width=innerWidth,H=cv.height=innerHeight;
  const cols=Object.values(HEX),ps=Array.from({length:140},()=>({x:W/2+(Math.random()-.5)*W*.3,y:H*.35,vx:(Math.random()-.5)*14,vy:-Math.random()*14-4,r:Math.random()*6+4,c:cols[Math.random()*cols.length|0],a:Math.random()*6,va:(Math.random()-.5)*.3}));
  let f=0;const tick=()=>{ctx.clearRect(0,0,W,H);for(const p of ps){p.vy+=.35;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle=p.c;ctx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);ctx.restore()}if(++f<150)requestAnimationFrame(tick);else ctx.clearRect(0,0,W,H)};tick();
}

/* ---------- form + progress sheet ---------- */
let player=null,ytP=null,chart=null;
function loadYT(){if(ytP)return ytP;ytP=new Promise(res=>{if(window.YT&&YT.Player)return res(true);const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();res(true)};const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>res(false);document.head.appendChild(s);setTimeout(()=>res(!!(window.YT&&YT.Player)),8000)});return ytP}
function openSheet(name,tab){if(!S.sheet)history.pushState({...hs(),sheet:1},'');S.sheet={name,tab:tab||'form'};renderSheet();document.body.classList.add('locked')}
function closeSheet(fromPop){if(!fromPop&&S.sheet&&hs().sheet){history.back();return}destroyMedia();S.sheet=null;$('sheet').innerHTML='';$('sheet').className='';document.body.classList.remove('locked')}
function destroyMedia(){if(player){try{player.destroy()}catch(e){}player=null}if(chart){chart.destroy();chart=null}}
function renderSheet(){
  const sh=S.sheet;if(!sh)return;destroyMedia();
  const n=sh.name,v=V[n],f=F[n],b=bestOf(n);
  const fx=[],ae=S.active&&S.active.ex.find(e=>e.n===n);if(ae&&ae.goal)fx.push(['Goal today',goalTxt(ae.t,ae.goal)]);
  const lp=sessions(n)[0];if(lp){const t0=topSet(lp.e.t||'w',lp.e.sets);if(t0)fx.push(['Last time',setTxt(lp.e,t0)])}if(b&&fx.length<3)fx.push(['Best ever',setTxt({t:b.t,n},b.b)]);
  const facts=fx.length?`<div class="facts">${fx.map(([k,x])=>`<div><span>${k}</span><b>${esc(x)}</b></div>`).join('')}</div>`:'';
  const MUSN={abdominals:'Abs',quadriceps:'Quads',lats:'Lats','upper back':'Upper back','lower back':'Lower back'};
  let body='';
  if(sh.tab==='form'){
    if(v){
      body=`<div class="gif" id="gif"><div id="yt"></div><img class="poster" src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt=""><div class="vload"><i class="spin"></i>Loading demo</div></div>${facts}<p class="credit">Demo by Andrew Kwong (DeltaBolic) · <a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">With sound ↗</a></p>`;
    }else if(f){
      body=`<div class="gif photo"><img src="${limg(f.id,0)}" alt="${esc(n)}: start position"><img src="${limg(f.id,1)}" alt="${esc(n)}: end position"></div>${facts}<p class="credit">Start and end positions. No video demo for this one yet.</p>`;
    }else body=`<div class="empty">No demo for this exercise yet. <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(n+' proper form')}" target="_blank" rel="noopener">Search YouTube ↗</a></div>`;
  }else{
    if(!b)body=`<div class="empty">No sessions logged for ${esc(n)} yet.</div>`;
    else{
      const t=b.t,heavy=b.ss.reduce((a,x)=>Math.max(a,...x.e.sets.map(s=>s.kg||0)),0),reps=b.ss.reduce((a,x)=>Math.max(a,...x.e.sets.map(s=>s.reps||0)),0);
      const pin=curU(n)==='pin',ses=b.ss.length,bestW=b.ss.find(x=>{const tt=topSet(t,x.e.sets);return tt&&score(t,tt)>=score(t,b.b)-1e-6}),
        bt=setTxt({t,n},b.b),m=bt.match(/^(.*?)(\s*×\s*)(\d+)\s*(\w+)?$/),last=b.ss[0];
      const tiles=(t==='w'&&!pin?[['Est. max',Math.round(score(t,b.b))+' kg'],['Heaviest',heavy+' kg']]:t==='time'?[['Longest',bt]]:[['Most reps',String(reps)]]).concat([['Sessions',String(ses)]]);
      body=`<div class="xh"><span class="xhl">Best set</span><b class="xhv">${m?`${esc(m[1])}<small> × ${m[3]}${m[4]?' '+esc(m[4]):''}</small>`:esc(bt)}</b><span class="xhs">${bestW?'on '+dstr(bestW.w.start):''}${last?` · last done ${ago(last.w.start)}`:''}</span></div>
        <div class="xtiles" style="--n:${tiles.length}">${tiles.map(([k,v])=>`<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>${t==='w'&&pin?ladder(b):''}${t==='w'&&!pin?repTargets(n,score(t,b.b)):''}
        <h3 class="xsh">${t==='w'&&!pin?'Estimated max over time':t==='time'?'Longest hold over time':t==='w'||b.ss.some(x=>x.e.sets.some(s2=>(s2.kg||0)>0))?'Weight over time':'Reps over time'}</h3><div class="chartbox"><canvas id="pchart" aria-label="${esc(n)} progress chart"></canvas></div>
        <h3 class="xsh">Recent sessions</h3><ul class="xsess">${b.ss.slice(0,S.sheet.all?40:5).map(x=>`<li><div><b>${dstr(x.w.start)}</b>${x===bestW?'<em>Best</em>':''}</div><span>${setLine(x.e)}</span></li>`).join('')}</ul>${b.ss.length>5&&!S.sheet.all?`<button class="btn ghost full xmore" data-xall="1">Show all ${b.ss.length} sessions</button>`:''}`;
    }
  }
  const el=$('sheet');el.className='on';
  el.innerHTML=`<div class="scrim" data-close="1"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(n)}"><div class="grab" data-close="1"></div><div class="shhead"><div><h2>${esc(n)}</h2>${f?`<span class="shsub">${esc(MUSN[f.m]||f.m[0].toUpperCase()+f.m.slice(1))}</span>`:''}</div><button class="shclose" data-close="1" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div><div class="seg"><button data-tab="form" aria-pressed="${sh.tab==='form'}">How to do it</button><button data-tab="progress" aria-pressed="${sh.tab==='progress'}">My history</button></div><div class="shbody">${body}</div></div>`;
  if(sh.tab==='form'&&v)mountVideo(v);
  if(sh.tab==='progress'&&b)drawChart(b,n);
}
async function mountVideo(v){
  const ok=await loadYT();const box=$('yt');if(!box||!S.sheet)return;
  let rev=false;const shown=()=>{if(rev)return;rev=true;setTimeout(()=>{const g=$('gif');if(g)g.classList.add('playing')},2600)};
  if(!ok){box.outerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${esc(v.id)}?autoplay=1&mute=1&loop=1&playlist=${esc(v.id)}&controls=0&disablekb=1&fs=0&playsinline=1&rel=0&iv_load_policy=3" allow="autoplay; encrypted-media" title="${esc(v.t)}" tabindex="-1"></iframe>`;setTimeout(shown,1500);return}
  player=new YT.Player('yt',{videoId:v.id,host:'https://www.youtube-nocookie.com',playerVars:{autoplay:1,mute:1,playsinline:1,loop:1,playlist:v.id,controls:0,disablekb:1,fs:0,rel:0,modestbranding:1,iv_load_policy:3,cc_load_policy:0},
    events:{onReady:e=>{e.target.mute();e.target.playVideo()},onStateChange:e=>{if(e.data===1)shown();if(e.data===0){e.target.seekTo(0);e.target.playVideo()}}}});
  const fr=player.getIframe&&player.getIframe();if(fr){fr.setAttribute('tabindex','-1');fr.setAttribute('aria-hidden','true')}
}
function setLine(e){const out=[];for(const st of e.sets){const tx=setTxt(e,st);if(!tx)continue;const m=tx.match(/^(.*?) × (\d+)(?: (\w+))?$/);
    if(m&&out.length&&out.at(-1).p===m[1]&&out.at(-1).u===(m[3]||'')){out.at(-1).r.push(m[2]);continue}out.push(m?{p:m[1],r:[m[2]],u:m[3]||''}:{t:tx})}
  return out.map(g=>g.t?esc(g.t):`<b>${esc(g.p)}</b> × ${g.r.join(' · ')}${g.u?' '+esc(g.u):''}`).join('<br>')}
function ladder(b){const ss=b.ss.filter(x=>x.e.u==='pin').slice(0,10).reverse();if(!ss.length)return '';const tops=ss.map(x=>topSet('w',x.e.sets)),mx=Math.max(1,...tops.map(t=>t?.kg||0));
  return `<h3 style="margin:14px 0 6px">Plate ladder</h3><p class="small muted" style="margin:0 0 8px">Plates on your top set, last ${ss.length} session${ss.length>1?'s':''}.</p><div class="ladder">${ss.map((x,i)=>{const k=tops[i]?.kg||0;return `<div><b>${k}</b><i style="--k:${k};--h:${k/mx*100}%"></i><span>${new Date(x.w.start).toLocaleDateString(undefined,{day:'numeric',month:'short'})}</span></div>`}).join('')}</div>`}
function drawChart(b,n){
  const cv=$('pchart');if(!cv)return;
  const css=getComputedStyle(document.documentElement),rc=c=>{const e=document.createElement('i');e.style.color=c;document.body.appendChild(e);const r=getComputedStyle(e).color;e.remove();return r},ink=rc('var(--soft)')||'#888',line=rc('var(--line)')||'#ddd',acc=rc('var(--acc)')||'#d7262e',al=(c,a)=>{const m=(c.match(/[\d.]+/g)||[215,38,46]).slice(0,3);return `rgba(${m.join(',')},${a})`};
  const pin=curU(n)==='pin',addKg=b.t==='bw'&&b.ss.some(x=>x.e.sets.some(s=>(s.kg||0)>0)),yv=s=>!s?0:b.t==='w'?(pin?(s.kg||0):score('w',s)):b.t==='time'?(s.sec||s.reps||0):addKg?(s.kg||0):(s.reps||0),
    pts=b.ss.slice().reverse().map(x=>{const tt=topSet(b.t,x.e.sets);return {d:new Date(x.w.start),v:Math.round(yv(tt)*10)/10,s:setTxt(x.e,tt)}});
  if(!window.Chart){cv.parentNode.innerHTML=`<div class="acc" style="padding:10px">${spark(pts.map(p=>p.v),600,160)}</div>`;return}
  const g=cv.getContext('2d').createLinearGradient(0,0,0,240);g.addColorStop(0,al(acc,.33));g.addColorStop(1,al(acc,0));
  chart=new Chart(cv,{type:'line',data:{labels:pts.map(p=>p.d.toLocaleDateString(undefined,{day:'numeric',month:'short'})),datasets:[{data:pts.map(p=>p.v),borderColor:acc,backgroundColor:g,fill:true,tension:.3,pointRadius:3,pointHoverRadius:6,pointBackgroundColor:acc,borderWidth:3}]},
    options:{responsive:true,maintainAspectRatio:false,animation:{duration:reduced?0:900,easing:'easeOutQuart'},plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+pts[c.dataIndex].s+(b.t==='w'&&!pin?` · est. max ${Math.round(c.parsed.y)} kg`:'')}}},scales:{x:{ticks:{color:ink,maxRotation:0,autoSkipPadding:14},grid:{display:false}},y:{suggestedMin:Math.max(0,Math.min(...pts.map(p=>p.v))-Math.max(2,Math.max(...pts.map(p=>p.v))*.15)),suggestedMax:Math.max(...pts.map(p=>p.v))+Math.max(1,Math.max(...pts.map(p=>p.v))*.08),ticks:{color:ink,precision:0,maxTicksLimit:5,callback:v=>Math.round(v)+(b.t==='w'||addKg?' kg':b.t==='time'?' s':'')},grid:{color:line},title:{display:false}}}}});
}

/* ---------- body progress: measurements + photos ---------- */
const MK=[['waist','Waist'],['chest','Chest'],['arm','Arm'],['thigh','Thigh']];
S.pose='front';S.phSel=[];let armPh=null;
const PH={db:null,urls:[]};
function idb(){return PH.db||(PH.db=new Promise((res,rej)=>{const r=indexedDB.open('gymlog',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))}
async function phAll(){const db=await idb();return new Promise((res,rej)=>{const q=db.transaction('photos').objectStore('photos').getAll();q.onsuccess=()=>res(q.result.sort((a,b)=>a.at-b.at));q.onerror=()=>rej(q.error)})}
async function phTx(fn){const db=await idb();return new Promise((res,rej)=>{const t=db.transaction('photos','readwrite');fn(t.objectStore('photos'));t.oncomplete=res;t.onerror=()=>rej(t.error)})}
async function shrink(file){let bm;try{bm=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){bm=await createImageBitmap(file)}
  const k=Math.min(1,1280/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.85))}
function renderBody(){
  const last=MEAS.at(-1),first=MEAS[0],dd=x=>dstr(new Date(x+'T12:00').getTime());
  const rows=MK.map(([k,l])=>{const hist=MEAS.filter(m=>m[k]!=null),a=hist[0],z=hist.at(-1);if(!z)return '';const ch=a&&a!==z?r1(z[k]-a[k]):null;
    return `<li><span>${l}</span><b>${z[k]} cm</b><span class="small ${ch==null?'muted':k==='waist'?(ch<=0?'up':'dn'):(ch>=0?'up':'dn')}">${ch==null?'first entry':`${ch>0?'+':''}${ch} since ${dd(a.d)}`}</span></li>`}).join('');
  return `<button class="back" data-back="me">← Back</button><h1 style="margin:2px 0 14px">Body progress</h1>
  <section class="panel"><h2>Measurements</h2><p class="muted small" style="margin:4px 0 10px">Measure in the morning before eating, same spot each time. Centimetres.</p>
  <div class="mgrid">${MK.map(([k,l])=>`<label>${l}<input type="number" inputmode="decimal" step="0.1" min="10" max="250" id="m-${k}" placeholder="${last&&last[k]!=null?last[k]:'cm'}"></label>`).join('')}</div>
  <button class="btn full" id="savemeas" style="margin-top:10px">Save today's measurements</button>${rows?`<ul class="mlist">${rows}</ul>`:''}</section>
  <section class="panel"><h2>Photos</h2><p class="muted small" style="margin:4px 0 6px">Same light, same pose, about once a month. Photos stay on this phone only and are not in backups.</p>
  <div class="seg">${['front','side','back'].map(x=>`<button data-pose="${x}" aria-pressed="${S.pose===x}">${x[0].toUpperCase()+x.slice(1)}</button>`).join('')}</div>
  <label class="btn full filebtn">+ Add ${S.pose} photo<input type="file" id="phfile" accept="image/*" hidden></label>
  <div id="phgrid" class="phgrid"></div><div id="phcmp"></div></section>`;
}
async function fillPhotos(){
  const g=$('phgrid');if(!g)return;let all=[];try{all=await phAll()}catch(e){g.innerHTML='<p class="muted small">Photos are not available in this browser.</p>';return}
  for(const u of PH.urls)URL.revokeObjectURL(u);PH.urls=[];
  const list=all.filter(x=>x.pose===S.pose),url=o=>{const u=URL.createObjectURL(o.blob);PH.urls.push(u);return u},by={};for(const o of list)by[o.id]=o;
  S.phSel=S.phSel.filter(id=>by[id]);
  if(!list.length){g.innerHTML=`<p class="muted small" style="margin:12px 0 0">No ${S.pose} photos yet.</p>`;$('phcmp').innerHTML='';return}
  g.innerHTML=list.slice().reverse().map(o=>`<button class="phit ${S.phSel.includes(o.id)?'sel':''}" data-ph="${o.id}"><img src="${url(o)}" alt="${S.pose} photo ${dstr(o.at)}"><span>${dstr(o.at)}</span></button>`).join('')+`<p class="small muted phhint">${list.length>1?'Tap two photos to compare them.':'Add another photo next month to compare.'}</p>`;
  const sel=S.phSel.map(id=>by[id]).sort((a,b)=>a.at-b.at),c=$('phcmp');
  if(sel.length===2){c.innerHTML=`<div class="cmp"><img src="${url(sel[0])}" alt=""><div class="cmptop" id="cmptop"><img src="${url(sel[1])}" alt=""></div><i class="cmpline" id="cmpline"></i><span class="cl l">${dstr(sel[0].at)}</span><span class="cl r">${dstr(sel[1].at)}</span></div><input type="range" id="cmpr" min="0" max="100" value="50" aria-label="Slide to compare"><p class="small muted" style="text-align:center;margin:0">Slide to compare. ${Math.round((sel[1].at-sel[0].at)/864e5)} days apart.</p>`}
  else if(sel.length===1)c.innerHTML=`<div class="row2" style="margin-top:10px"><button class="chip danger" data-phdel="${sel[0].id}">${armPh===sel[0].id?'Tap again to delete':'Delete this photo'}</button></div>`;
  else c.innerHTML='';
}

/* ---------- share card ---------- */
async function shareCard(w){
  try{await Promise.all([document.fonts.load('700 200px "Barlow Condensed"'),document.fonts.load('600 40px Inter'),document.fonts.load('700 40px Inter')])}catch(e){}
  const W=1080,H=1920,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),col=HEX[w.col]||'#d7262e',ink=isLt(w.col)?'#15171a':'#ffffff';
  const rr=(X,Y,w2,h2,r)=>{x.beginPath();if(x.roundRect)x.roundRect(X,Y,w2,h2,r);else x.rect(X,Y,w2,h2)};
  x.fillStyle='#101215';x.fillRect(0,0,W,H);
  x.fillStyle=col;rr(40,40,W-80,700,56);x.fill();
  x.globalAlpha=.12;x.fillStyle=ink;for(let i=0;i<6;i++){x.beginPath();x.arc(W-120,180,80+i*70,0,Math.PI*2);x.lineWidth=14;x.strokeStyle=ink;x.stroke()}x.globalAlpha=1;
  x.fillStyle=ink;x.font='600 40px Inter';x.fillText(new Date(w.start).toLocaleDateString('en',{weekday:'long',day:'numeric',month:'long'}).toUpperCase(),100,150);
  let fs=230;const nm=w.name.toUpperCase();do{x.font=`700 ${fs}px "Barlow Condensed"`;fs-=10}while(x.measureText(nm).width>880&&fs>80);
  x.fillText(nm,96,420);x.font='700 96px "Barlow Condensed"';x.globalAlpha=.85;x.fillText('WORKOUT DONE',100,540);x.globalAlpha=1;
  if(w.deload){x.font='600 36px Inter';x.fillText('Deload week',100,640)}
  const st=stats(w),prs=w.ex.reduce((a,e)=>a+e.sets.filter(s=>s.pr).length,0);
  const tiles=[['TIME',fmtT((w.end-w.start)/1000)],['SETS',String(st.sets)],['VOLUME',st.vol?st.vol.toLocaleString()+' kg':'–'],['RECORDS',String(prs)]];
  tiles.forEach(([k,v],i)=>{const X=40+(i%2)*510,Y=780+Math.floor(i/2)*250;x.fillStyle='#1c1f24';rr(X,Y,490,230,36);x.fill();x.fillStyle='#8b919a';x.font='600 34px Inter';x.fillText(k,X+44,Y+76);x.fillStyle=k==='RECORDS'&&prs?'#f5c542':'#ffffff';x.font='700 110px "Barlow Condensed"';x.fillText(v,X+40,Y+190)});
  x.fillStyle='#8b919a';x.font='600 34px Inter';x.fillText('BEST SETS',80,1350);
  w.ex.slice(0,6).forEach((e,i)=>{const Y=1420+i*68,t=topSet(e.t,e.sets);x.fillStyle='#ffffff';x.font='600 40px Inter';let n=e.n;while(x.measureText(n).width>560&&n.length>4)n=n.slice(0,-2);if(n!==e.n)n+='…';x.fillText(n,80,Y);x.textAlign='right';x.font='700 44px Inter';x.fillStyle=e.sets.some(s=>s.pr)?'#f5c542':'#ffffff';x.fillText((e.sets.some(s=>s.pr)?'★ ':'')+(t?setTxt(e,t):''),W-80,Y);x.textAlign='left'});
  const by={};for(const q of workouts){const k=weekStart(q.start);by[k]=(by[k]||0)+1}const ws=weekStart(Date.now());let sk=(by[ws]||0)>=4?1:0;for(let k=weekStart(ws-1),n=0;n<520&&(by[k]||0)>=4;k=weekStart(k-1),n++)sk++;
  x.fillStyle=col;rr(40,H-170,W-80,120,60);x.fill();x.fillStyle=ink;x.font='700 46px Inter';x.textAlign='center';x.fillText(sk?`${sk}-week streak  ·  GREGGY`:'GREGGY',W/2,H-94);x.textAlign='left';
  const blob=await new Promise(r=>cv.toBlob(r,'image/png')),file=new File([blob],`greggy-${w.name.toLowerCase().replace(/\W+/g,'-')}-${today()}.png`,{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:w.name+' workout'});return}}catch(e){if(e&&e.name==='AbortError')return}
  const u=URL.createObjectURL(file),l=document.createElement('a');l.href=u;l.download=file.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),3000);toast('Card saved');
}

/* ---------- readiness check-in ---------- */
function renderReady(){
  const id=S.rdFor,r=R[id];if(!r)return '';const Q=[['sleep','How did you sleep?','Terrible','Great'],['sore','How sore are you?','Very sore','Fresh'],['energy','Energy right now?','Drained','Great']];
  const done=Q.every(([k])=>S.rq[k]),v=done?(S.rq.sleep+S.rq.sore+S.rq.energy)/3:0,lv=!done?'':v<=2.3?'low':v>=4.3?'high':'ok';
  const tip={low:'Rough day. Goals will match last time instead of asking for more. Showing up is the win.',ok:'Normal day. Goals stay as planned: beat last time by a rep or 2.5 kg.',high:'You feel great. Goals stay as planned, and today is a good day for a record.'}[lv]||'';
  return `<button class="back" data-back="week">← Back</button><h1 style="margin:2px 0 4px">Quick check-in</h1><p class="muted small" style="margin:0 0 14px">Three taps. It adjusts today's ${esc(r.name)} goals.</p>
  ${Q.map(([k,q,lo,hi])=>`<section class="panel rq"><b>${q}</b><div class="rq5">${[1,2,3,4,5].map(n=>`<button data-rq="${k}|${n}" aria-pressed="${S.rq[k]===n}">${n}</button>`).join('')}</div><div class="rqlab"><span>${lo}</span><span>${hi}</span></div></section>`).join('')}
  ${tip?`<p class="coach rd-${lv}">${tip}</p>`:''}<button class="btn full" id="rqgo" ${done?'':'disabled'}>Start ${esc(r.name)}</button><button class="btn ghost full" id="rqskip" style="margin-top:8px">Skip check-in</button>`;
}

/* ---------- v29: readiness score + muscle recovery ---------- */
const RECT={Biceps:24,Triceps:24,Calves:24,Abs:24,Shoulders:24,Chest:36,Back:36,Quads:48,Hamstrings:48,Glutes:48};
const hardSets=e=>e.t==='steps'?0:e.sets.filter(x=>x&&x.ty!=='w').length;
function recovery(at=Date.now()){
  const f={},last={};for(const g in RECT)f[g]=0;
  for(const w of workouts){const hrs=(at-(w.end||w.start))/36e5;if(hrs<0||hrs>48)continue;
    for(const e of w.ex){const g=grpOf(e.n);if(!g||!(g in RECT))continue;const n=hardSets(e);if(!n)continue;
      f[g]+=n*13*(w.deload?.5:1)*Math.pow(Math.max(0,1-hrs/RECT[g]),1.5);if(last[g]==null||hrs<last[g])last[g]=hrs}}
  const out={};for(const g in RECT)out[g]={r:Math.round(100-Math.min(100,f[g])),h:last[g]};return out;
}
function readiness(){
  if(!workouts.length)return null;
  const now=Date.now(),D=864e5,hs=w=>w.deload?0:w.ex.reduce((a,e)=>a+(e.t==='w'||e.t==='bw'?hardSets(e):0),0);
  let ac=0,ch=0;for(const w of workouts){const age=now-w.start;if(age<7*D)ac+=hs(w);if(age<28*D)ch+=hs(w)}
  const span=histSpan(),chW=ch/Math.min(4,Math.max(1,span/7)),acwr=span>=14&&chW>0?ac/chW:null;
  const load=acwr==null?80:Math.max(25,Math.min(100,100-Math.max(0,acwr-.8)*80));
  const rec=recovery(),t=byDay(new Date().getDay()),gs=t?[...new Set(t[1].ex.map(e=>grpOf(e.n)).filter(g=>g&&rec[g]))]:[];
  const rv=avg((gs.length?gs:Object.keys(rec)).map(g=>rec[g].r));
  const ck=RD[today()],ci=ck&&!ck.skip?((ck.sleep+ck.sore+ck.energy)/3-1)/4*100:null;
  const days=(now-workouts.reduce((m,w)=>Math.max(m,w.start),0))/D;
  let sc=ci!=null?.45*load+.25*rv+.3*ci:.6*load+.4*rv;if(days>=4)sc+=5;sc=Math.round(Math.max(0,Math.min(100,sc)));
  const lv=sc>=75?'push':sc>=55?'plan':'easy',why=[];
  if(acwr!=null)why.push(acwr>=1.3?`Load is ${acwr.toFixed(1)}x your usual`:acwr<=.8?`Light week, ${acwr.toFixed(1)}x your usual load`:`Normal load, ${acwr.toFixed(1)}x your usual`);
  const sore=gs.filter(g=>rec[g].r<60).sort((a,b)=>rec[a].r-rec[b].r)[0];if(sore)why.push(`${sore} only ${rec[sore].r}% recovered`);
  why.push(ci!=null?(ci>=75?'Check-in: feeling great':ci<=35?'Check-in: rough day':'Check-in: normal day'):days<1?'You trained today':days<2?'Last workout yesterday':`Last workout ${Math.floor(days)} days ago`);
  return {sc,lv,acwr,rec,gs,why:why.slice(0,2),tName:t?t[1].name:null};
}
let _rdyC=null;const readinessC=()=>{const k=workouts.length+'|'+today()+'|'+Math.floor(Date.now()/6e5)+'|'+JSON.stringify(RD[today()]||0);if(!_rdyC||_rdyC.k!==k)_rdyC={k,v:readiness()};return _rdyC.v};

function readyCard(){
  const X=readinessC();if(!X)return '';
  const V={push:'Push today',plan:'Train as planned',easy:'Take it easier'}[X.lv],c=2*Math.PI*21,off=c*(1-X.sc/100);
  const pool=Object.entries(X.rec).filter(([g])=>!X.gs.length||X.gs.includes(g)).sort((a,b)=>a[1].r-b[1].r);
  const tired=pool.filter(([,o])=>o.r<80).slice(0,2),sub=tired.length?tired.map(([g,o])=>`${g} ${o.r}%`).join(' · ')+' ready':X.why[0]||'All muscles fresh';
  return `<section class="rdy rdy-${X.lv}" aria-label="Readiness ${X.sc} out of 100. ${V}. ${esc(sub)}"><div class="rdyring" aria-hidden="true"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="21" class="rt"/><circle cx="25" cy="25" r="21" class="rv" stroke-dasharray="${c.toFixed(1)}" style="--c0:${c.toFixed(1)};stroke-dashoffset:${off.toFixed(1)}"/></svg><b>${X.sc}</b></div><div class="rdyv"><span class="rdyk">Readiness</span><b>${V}</b><span>${esc(sub)}</span></div></section>`;
}
function recWarn(r){const rec=recovery(),low=[...new Set(r.ex.map(e=>grpOf(e.n)).filter(g=>g&&rec[g]&&rec[g].r<50))].sort((a,b)=>rec[a].r-rec[b].r);
  return low.length?`<p class="coach warn">${low.slice(0,2).map(g=>`${g} is only ${rec[g].r}% recovered`).join(' and ')}. Go lighter on ${low.length>1?'those':'it'} today or swap the day.</p>`:''}

/* ---------- v29: voice coach + strength levels ---------- */
function say(t){if(!SET.voice||!t||!('speechSynthesis' in window))return;try{const u=new SpeechSynthesisUtterance(t);u.rate=1.02;u.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(u)}catch(x){}}
function voiceUnlock(){if(window._vU||!('speechSynthesis' in window))return;window._vU=1;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(x){}}
const sayTxt=(e,x)=>e.t==='w'&&x.kg!=null&&x.kg!==''?`${+x.kg} ${e.u==='pin'?'plates':'kilos'} for ${x.reps}`:e.t==='time'?`${x.reps} seconds`:`${x.reps} reps`;
function nextSet(){const a=S.active;if(!a)return null;const order=[S.fi||0,...a.ex.map((_,i)=>i)];for(const i of order){const e=a.ex[i];if(!e||e.t==='steps')continue;const si=e.sets.findIndex(x=>!x.done);if(si<0)continue;const x=e.sets[si];return {e,si,kg:x.kg!==''?x.kg:phVal(e,si,'kg'),rp:x.reps!==''?x.reps:phVal(e,si,'reps')}}return null}
function nextSay(){const N=nextSet();if(!N)return S.active?'Rest done. Last sets finished, great work.':'Rest done.';return `Rest done. ${N.e.n}, set ${N.si+1}${N.rp!==''&&N.rp!=null?': '+sayTxt(N.e,{kg:N.kg,reps:N.rp}):''}.`}
function nextLine(){const N=nextSet();if(!N)return '';const has=N.rp!==''&&N.rp!=null;return `Next: ${N.e.n} · set ${N.si+1}${has?' · '+setTxt(N.e,{kg:N.kg===''||N.kg==null?null:+N.kg,reps:+N.rp}):''}`}
const LIFTS=[['Bench press',/^(barbell )?bench press|flat (barbell )?bench/i,[.5,.75,1.25,1.75,2],[.25,.5,.75,1,1.5]],['Squat',/^(barbell |back )?squat\b|^back squat/i,[.75,1.25,1.5,2.25,2.75],[.5,.75,1.25,1.5,1.75]],['Deadlift',/^(barbell |conventional )?deadlift\b|romanian deadlift/i,[1,1.5,2,2.5,3],[.5,1,1.25,1.75,2.25]],['Overhead press',/overhead press|military press|barbell shoulder press|standing shoulder press/i,[.35,.55,.8,1.05,1.35],[.2,.35,.5,.75,1]],['Row',/^(barbell |bent.?over |pendlay )?row\b|barbell row|bent.?over row/i,[.5,.75,1,1.5,1.75],[.25,.4,.65,.9,1.2]]];
const LVL=['Beginner','Novice','Intermediate','Advanced','Elite'];
function strengthLevels(){
  const bw=S.bw.length?S.bw[S.bw.length-1].kg:S.profile.weight;if(!bw)return null;
  const sex=((LS.get('gymlog.onb',null)||{}).a||{}).sex,since=Date.now()-120*864e5,out=[];
  for(const [lab,re,m,f] of LIFTS){let best=null;
    for(const w of workouts){if(w.start<since||w.deload)continue;for(const e of w.ex){if(e.t!=='w'||e.u==='pin'||!re.test(e.n))continue;if(lab==='Deadlift'&&/romanian/i.test(e.n)&&best&&!/romanian/i.test(best.n))continue;
      for(const x of e.sets){if(x.ty==='w'||!x.kg||!x.reps||x.reps>12)continue;const e1=x.kg*(1+x.reps/30);if(!best||e1>best.e1)best={e1,n:e.n,x}}}}
    if(!best)continue;const T=(sex==='f'?f:sex==='m'?m:m.map((v,i)=>(v+f[i])/2)).map(r=>r*(lab==='Deadlift'&&/romanian/i.test(best.n)?.85:1)),ratio=best.e1/bw;
    let li=-1;T.forEach((t,i)=>{if(ratio>=t)li=i});const cur=Math.max(0,li),nx=li+1<T.length?li+1:null,lo=li>=0?T[li]:0,hi=nx!=null?T[nx]:T[T.length-1];
    out.push({lab,n:best.n,e1:Math.round(best.e1),ratio,lvl:LVL[cur],li,next:nx!=null?{l:LVL[nx],kg:Math.ceil(hi*bw/2.5)*2.5}:null,p:nx==null?100:Math.max(4,Math.min(100,(ratio-lo)/(hi-lo)*100))})}
  return out.length?{bw,sex,rows:out}:null;
}
function strengthPanel(){const D=strengthLevels();if(!D)return '';
  return `<section class="panel slv"><h2>Strength levels</h2><p class="small muted" style="margin:2px 0 10px">Estimated 1-rep max against your ${D.bw} kg body weight${D.sex==='m'||D.sex==='f'?'':', using averaged standards'}. An estimate, not a test.</p><ul>${D.rows.map(r=>`<li><button class="slrow" data-prog="${esc(r.n)}"><span class="slt"><b>${esc(r.n)}</b><span class="slp l${r.li<0?0:r.li}">${r.li<0?'Starting out':r.lvl}</span><span class="sle"><b>${r.e1}</b> kg</span></span><i class="slbar"><i style="width:${r.p.toFixed(0)}%"></i></i><small>${r.next?`${r.next.l} at ${r.next.kg} kg · ${r.ratio.toFixed(2)}x body weight`:`Top level · ${r.ratio.toFixed(2)}x body weight`}</small></button></li>`).join('')}</ul></section>`}

function repTargets(n,e1){if(!(e1>0))return '';const R=[3,5,8,10,12],st=stepOf(n),rd=x=>Math.max(st,Math.floor(x/st+1e-6)*st);
  return `<h3 class="xsh">Weight for a hard set of</h3><div class="rtg">${R.map(r=>`<div><span>${r} reps</span><b>${f1(rd(e1/(1+r/30)))}</b></div>`).join('')}</div><p class="small muted" style="margin:6px 0 0">kg, from your estimated max of ${Math.round(e1)} kg. Hard means 0 to 2 reps left.</p>`}

/* ---------- focus mode ---------- */
function stepper(f,label,v,ei,si,st){return `<div class="stepper"><span class="small muted">${label}</span><div><button class="stp" data-step="${ei}|${si}|${f}|${-st}" aria-label="Less ${label}">−</button><input type="number" inputmode="decimal" value="${esc(v)}" data-f="${f}" data-e="${ei}" data-s="${si}" aria-label="${label}"><button class="stp" data-step="${ei}|${si}|${f}|${st}" aria-label="More ${label}">+</button></div></div>`}
const phVal=(e,si,f)=>{const g=e.goal;if(f==='kg')return g&&g.kg!=null?g.kg:(e.prev[si]?.kg??'');return g&&si===0?g.reps:(e.prev[si]?.reps??'')};
function renderFocus(a){
  const n=a.ex.length;if(!n)return '<div class="empty">No exercises left. Add one below.</div>';
  if(S.fi==null||S.fi>=n){S.fi=a.ex.findIndex(e=>e.sets.some(s=>!s.done));if(S.fi<0)S.fi=n-1}
  for(const e of a.ex)if(e.goal===undefined)e.goal=goalCalc(e.n,e.t,e.prev);
  return `<div class="fdots" role="tablist">${a.ex.map((x,i)=>`<button class="fdot ${i===S.fi?'on':''} ${x.sets.length&&x.sets.every(q=>q.done)?'done':''}" data-fi="${i}" aria-label="Go to ${esc(x.n)}"></button>`).join('')}</div>
  <div class="fcar" id="fcar">${a.ex.map((e,ei)=>fslide(a,ei)).join('')}</div>`;
}
function fslide(a,ei){
  const n=a.ex.length,e=a.ex[ei],g=e.goal,si=e.sets.findIndex(s=>!s.done);
  const wu=warmup(e.n,g),pl=BAR.includes(e.n)&&e.u!=='pin'&&g&&g.kg?plates(g.kg):'';
  let h=`<section class="fslide focus" data-slide="${ei}" aria-label="Exercise ${ei+1} of ${n}"><div class="fnav"><button class="iconbtn" data-fi="${ei-1}" ${ei?'':'disabled'} aria-label="Previous exercise">‹</button><span class="small muted">Exercise ${ei+1} of ${n}</span><button class="iconbtn" data-fi="${ei+1}" ${ei<n-1?'':'disabled'} aria-label="Next exercise">›</button></div>
  <div class="fhd">${V[e.n]||F[e.n]?`<button class="fthumb" data-form="${esc(e.n)}" aria-label="Watch form demo for ${esc(e.n)}">${thumb(e.n)}<i class="play" aria-hidden="true"></i></button>`:thumb(e.n)}<button class="exname" data-prog="${esc(e.n)}"><h2>${esc(e.n)}</h2><span class="small muted">${esc((F[e.n]&&F[e.n].m)||'')}</span></button><button class="iconbtn" data-swap="${ei}" aria-label="More options for ${esc(e.n)}" aria-expanded="${S.swap===ei}">⋯</button></div>`;
  if(S.swap===ei&&e.t==='w'&&e.u!=='pin')h+=`<div class="eqbox"><div class="eqset"><span class="eql">Jump</span>${[1,2,2.5,5].map(x=>`<button class="chip ${stepOf(e.n)===x?'on':''}" data-eqs="${ei}|${x}">+${x}</button>`).join('')}<span class="small muted">kg</span></div></div>`;
  if(S.swap===ei)h+=`<div class="swaps">${ALT[e.n]?`<span class="small muted">Machine busy? Swap for</span>${swapList(e.n).map(({x,usual})=>`<button class="chip ${usual?'on':''}" data-swapto="${ei}|${esc(x)}">${esc(x)}${usual?' · usual':''}</button>`).join('')}`:''}${ei<n-1&&!(ei>0&&a.ex[ei-1].ss)?`<button class="chip ${e.ss?'on':''}" data-ssx="${ei}">${e.ss?'Undo superset':'Superset with '+esc(a.ex[ei+1].n)}</button>`:''}<button class="chip" data-noteed="${ei}">${NOTES[e.n]?'Edit note':'Add a note'}</button><button class="chip danger" data-rmex="${ei}">Remove exercise</button></div>`;
  if(S.noteEd===ei)h+=`<div class="mynote ed"><input id="noteinp" type="text" maxlength="140" value="${esc(NOTES[e.n]||'')}" placeholder="e.g. seat on hole 4, close grip" aria-label="Note for ${esc(e.n)}"><button class="btn ghost" data-notesave="${ei}">Save</button></div>`;
  else if(NOTES[e.n])h+=`<button class="mynote" data-noteed="${ei}" aria-label="Edit note"><b>Your note</b><span>${esc(NOTES[e.n])}</span></button>`;
  if(e.ss&&a.ex[ei+1])h+=`<p class="ssb"><b>Superset 1 of 2</b> with ${esc(a.ex[ei+1].n)}. Do a set here, then one there, then rest.</p>`;
  else if(ei>0&&a.ex[ei-1].ss)h+=`<p class="ssb"><b>Superset 2 of 2</b> with ${esc(a.ex[ei-1].n)}. Rest after this set.</p>`;
  if(e.note)h+=`<p class="note">${esc(e.note)}</p>`;
  if(e.t==='w'){const pin=e.u==='pin';h+=`<div class="funit" role="group" aria-label="Weight unit"><span class="small muted">Log in</span><button class="chip sm ${pin?'':'on'}" ${pin?`data-eqm="${ei}|kg"`:''} aria-pressed="${!pin}">kg</button><button class="chip sm ${pin?'on':''}" ${pin?'':`data-eqm="${ei}|pin"`} aria-pressed="${pin}">Plates 1, 2, 3…</button></div>`}
  if(g)h+=`<div class="goal"><span>Goal today</span><b>${esc(goalTxt(e.t,g))}</b><span class="muted">${esc(g.why)}</span></div>`;
  if(wu)h+=`<div class="wu"><span class="wul">Warm-up</span>${wu.split(' · ').map(x=>`<span class="wuc">${x}</span>`).join('<span class="wua">›</span>')}</div>`;
  if(pl)h+=`<div class="wu"><span class="wul">Plates each side</span><span class="wuc">${pl}</span></div>`;
  if(stalled(e.n,e.t))h+=`<p class="stall">Stuck for 3 sessions. ${e.t==='time'?'Add 5 seconds, or move to a harder version.':e.t==='bw'&&!(e.sets||[]).some(x=>x&&x.kg)?'Lower slowly over 3 seconds and take the last set to true failure.':'Lower the weight slowly and make the last rep true failure.'}</p>`;
  if(!g&&e.t==='w'&&!sessions(e.n).length)h+=`<p class="note">First time on ${esc(e.n)}. Pick a ${e.u==='pin'?'plate count':'weight'} you can lift for 8–12 reps, then go to failure.</p>`;
  {const rs=restSug(e);if(rs)h+=`<div class="rsug"><span>Rest timer ${mmss(e.rest)}. You usually rest about <b>${mmss(rs)}</b>.</span><button class="chip sm" data-restuse="${ei}|${rs}">Use ${mmss(rs)}</button></div>`}
  h+=`<div class="sth ${e.t==='w'||e.t==='bw'?'':'nokg'}" aria-hidden="true"><span>SET</span><span>PREVIOUS</span>${e.t==='w'||e.t==='bw'?`<span>${e.t==='w'?(e.u==='pin'?'PLATE':'KG'):'+KG'}</span>`:''}<span>${e.t==='time'?'SEC':e.t==='steps'?'STEPS':'REPS'}</span><span></span></div><ol class="fsets ${e.t==='w'||e.t==='bw'?'':'nokg'}">${e.sets.map((x,i)=>{const dn=x.done,wt=e.t==='w'||e.t==='bw',tm=e.t==='time',raw=(dn&&(wt||tm))?1:0;return `<li class="${dn?'done':''} ${i===si?'cur':''}">${e.t==='w'||e.t==='bw'?`<button class="snum ${x.f==='r'?'left':''} ${x.ty?'ty-'+x.ty:''}" data-sm="${ei}-${i}" aria-expanded="${S.askF===ei+'-'+i}" aria-label="Set ${i+1}${x.ty==='w'?', warm-up':x.ty==='d'?', drop set':''}. Tap for set type and effort">${x.ty==='w'?'W':x.ty==='d'?'D':i+1}</button>`:`<span class="snum">${i+1}</span>`}<span class="pv">${prevTxt(e.prev[i],e.t)!=='–'?esc(prevTxt(e.prev[i],e.t)):'–'}</span>${wt?`<span class="cv">${raw?(x.kg===''?'–':esc(x.kg)):'–'}</span>`:''}<span class="cv">${dn?(wt||tm?(x.reps===''?'–':esc(x.reps)):esc(setTxt(e,{kg:x.kg===''?null:+x.kg,reps:x.reps===''?null:+x.reps}))):i===si?'<i class="now">now</i>':'–'}${x.pr?'<span class="prb">PR</span>':''}${x.rir?`<span class="fb r" aria-label="${x.rir>=3?'3 or more':x.rir} reps left">+${x.rir}</span>`:x.rir==null&&x.f==='r'?'<span class="fb r">+2</span>':''}</span>${dn?`<button class="tick on" data-chk="${ei}-${i}" aria-label="Undo set ${i+1}">${ic('check',16)}</button>`:'<span class="tick"></span>'}</li>`}).join('')}</ol>`;
  if(S.askF&&S.askF.split('-')[0]==String(ei)){const ai=+S.askF.split('-')[1],x=e.sets[ai];if(x){const ty=x.ty||'n';
    h+=`<div class="smenu"><div class="smhd"><b>Set ${ai+1}</b><button class="iconbtn" data-sm="${ei}-${ai}" aria-label="Close set menu">✕</button></div><span class="smk">Type</span><div class="seg" role="group" aria-label="Set type">${[['n','Normal'],['w','Warm-up'],['d','Drop set']].map(([k,l])=>`<button data-sty="${ei}-${ai}-${k}" aria-pressed="${ty===k}">${l}</button>`).join('')}</div>${x.done&&x.ty!=='w'?`<span class="smk">How hard was it?</span><div class="seg" role="group" aria-label="Reps left in the tank">${[[0,'Failure'],[1,'1 left'],[2,'2 left'],[3,'3+ left']].map(([k,l])=>`<button data-rir="${ei}-${ai}-${k}" aria-pressed="${x.rir===k||(x.rir==null&&k===0&&x.f!=='r')}">${l}</button>`).join('')}</div>`:''}<p class="small muted">${ty==='w'?'Warm-ups are not counted in volume, records or goals.':ty==='d'?'Drop sets start right after the set before, with no rest timer.':x.done?'Reps left in the tank tunes next time\'s goal. 3+ left means more weight.':'Mark it as a warm-up or drop set before you do it.'}</p></div>`}}
  if(si>=0){const x=e.sets[si],lp=si>0?e.sets[si-1]:null;
    if(lp&&lp.done&&x.kg===''&&x.reps==='')h+=`<button class="chip sm same" data-same="${ei}|${si}">Same as set ${si}: ${esc(setTxt(e,{kg:lp.kg===''?null:+lp.kg,reps:lp.reps===''?null:+lp.reps}))}</button>`;
    if(e.t==='w'||e.t==='bw')h+=stepper('kg',e.t==='bw'?'Added weight (kg)':e.u==='pin'?'Plates':'Weight (kg)',x.kg!==''?x.kg:phVal(e,si,'kg'),ei,si,e.t==='w'?stepOf(e.n):2.5);
    h+=stepper('reps',e.t==='time'?'Seconds':e.t==='steps'?'Steps':'Reps',x.reps!==''?x.reps:phVal(e,si,'reps'),ei,si,e.t==='time'?5:e.t==='steps'?500:1);
    h+=`<button class="btn full fdone shim" data-chk="${ei}-${si}">✓ Done · set ${si+1} of ${e.sets.length}</button>`}
  else h+=`<p class="fall">All sets done on ${esc(e.n)}.</p>${ei<n-1?`<button class="btn full fdone shim" data-fi="${ei+1}">Next: ${esc(a.ex[ei+1].n)} ›</button>`:'<button class="btn full fdone shim" id="finish2">Finish workout</button>'}`;
  const ld=e.sets[e.sets.length-1];h+=`<div class="exfoot"><button class="addset" data-add="${ei}">+ Add set</button>${e.t==='w'&&ld&&ld.done&&ld.ty!=='w'&&+ld.kg>0?`<button class="addset" data-drop="${ei}">+ Drop set</button>`:''}${e.sets.length>1?`<button class="addset narrow" data-rmset="${ei}">Remove last</button>`:''}</div></section>`;
  return h;
}
function restSug(e){const L=(LS.get('gymlog.restlog',{})[e.n])||[];if(L.length<3||!e.rest)return null;const m=L.slice().sort((a,b)=>a-b)[L.length>>1],r=Math.max(30,Math.round(m/15)*15);return Math.abs(r-e.rest)>=20?r:null}
const mmss=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
function swapList(n){const c=(LS.get('gymlog.swaps',{})[n])||{},top=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];return (ALT[n]||[]).slice().sort((a,b)=>(c[b]||0)-(c[a]||0)).map(x=>({x,usual:(c[x]||0)>=2&&x===top}))}
let stepHeld=false;{let lt=null;
 document.addEventListener('pointerdown',ev=>{const b=ev.target.closest&&ev.target.closest('.stp');if(!b||!S.active)return;stepHeld=false;clearTimeout(lt);lt=setTimeout(()=>{const [ei,si,f,st]=b.dataset.step.split('|'),e=S.active.ex[+ei],x=e.sets[+si],sg=Math.sign(+st);
   const big=f==='reps'?(e.t==='time'?15:e.t==='steps'?2000:5):(e.t==='w'&&e.u==='pin'?3:10);const cur=x[f]!==''?+x[f]:(+phVal(e,+si,f)||0);x[f]=String(Math.max(0,Math.round((cur+sg*big)*100)/100));stepHeld=true;vib(25);persistDraft();render();toast(`${sg>0?'+':'−'}${big}${f==='kg'?(e.u==='pin'?' plates':' kg'):''}`)},450)});
 for(const t of ['pointerup','pointercancel','pointerleave'])document.addEventListener(t,()=>clearTimeout(lt),true)}
/* carousel: native scroll-snap, finger-driven; keep S.fi in sync without re-rendering */
function carW(c){return c.clientWidth||1}
function carSync(){const c=$('fcar');if(!c)return;c.scrollLeft=S.fi*carW(c);carDots()}
function carDots(){document.querySelectorAll('.fdots .fdot').forEach((d,i)=>d.classList.toggle('on',i===S.fi));const c=$('fcar');if(c)c.style.height=(c.children[S.fi]?.offsetHeight||0)+'px'}
function carGo(i,smooth){const c=$('fcar');if(!c||!S.active)return;i=Math.max(0,Math.min(S.active.ex.length-1,i));S.fi=i;S.askF=null;S._carT=Date.now();c.scrollTo({left:i*carW(c),behavior:smooth&&!reduced?'smooth':'auto'});carDots();if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}
document.addEventListener('scroll',ev=>{const c=ev.target;if(!c||c.id!=='fcar'||!S.active||Date.now()-(S._carT||0)<900)return;const i=Math.round(c.scrollLeft/carW(c));if(i!==S.fi&&i>=0&&i<S.active.ex.length){S.fi=i;S.askF=null;S.swap=null;vib(6);carDots()}},{capture:true,passive:true});
addEventListener('resize',()=>{if($('fcar'))carSync()});

/* ---------- weight goal ---------- */
function wTrend(){const now=Date.now(),pts=S.bw.map(x=>({t:new Date(x.d+'T12:00').getTime(),kg:x.kg})).filter(p=>now-p.t<=28*864e5);
  if(pts.length<3||pts.at(-1).t-pts[0].t<7*864e5)return null;const n=pts.length,mx=pts.reduce((a,p)=>a+p.t,0)/n,my=pts.reduce((a,p)=>a+p.kg,0)/n;let nu=0,de=0;for(const p of pts){nu+=(p.t-mx)*(p.kg-my);de+=(p.t-mx)**2}return de?nu/de*7*864e5:null}
function weightAdvice(){
  const g=S.profile.goal||'maintain',G=WG[g],last=S.bw.at(-1),w=last?last.kg:S.profile.weight;if(!w)return null;
  const kcal=Math.round((w*33+G.kc)/50)*50,tr=wTrend(),rng=g==='maintain'?'within ±0.25 kg a week':g==='bulk'?'+0.15 to +0.5 kg a week':'−0.25 to −0.75 kg a week';
  if(tr==null)return {g,G,kcal,state:'wait',line:`Aim for ${rng}. Log your weight 3+ times across a week to see your trend.`};
  const r=Math.round(tr*100)/100,tt=`Trend: ${r>0?'+':''}${r} kg a week (aim ${rng}).`;
  if(tr<G.lo)return {g,G,kcal:kcal+200,state:'off',line:tt+' '+(g==='bulk'?'Not gaining yet.':g==='cut'?'Losing too fast, which costs muscle.':'Losing weight.')+' Eat about 200 kcal more a day.'};
  if(tr>G.hi)return {g,G,kcal:kcal-200,state:'off',line:tt+' '+(g==='bulk'?'Gaining too fast, mostly fat.':g==='cut'?'Not losing yet.':'Gaining weight.')+' Eat about 200 kcal less a day.'};
  return {g,G,kcal,state:'ok',line:tt+' On track. Keep eating the same.'};
}
function weightNudge(){if(!S.profile.goal)return '';const a=weightAdvice();if(!a||a.state!=='off')return '';return `<section class="panel wnudge"><b>Weight check · ${a.G.l}</b><p class="small" style="margin:4px 0 0">${esc(a.line)} New target about <b>${a.kcal.toLocaleString()} kcal</b>.</p></section>`}


/* ---------- coach ---------- */
const GRP={chest:'Chest',lats:'Back','upper back':'Back',shoulders:'Shoulders',biceps:'Biceps',triceps:'Triceps',quadriceps:'Quads',hamstrings:'Hamstrings',glutes:'Glutes',calves:'Calves',abdominals:'Abs'};
const TGT={Chest:[10,20],Back:[12,22],Shoulders:[8,20],Biceps:[6,16],Triceps:[6,16],Quads:[10,20],Hamstrings:[8,16],Glutes:[4,16],Calves:[6,16],Abs:[6,16]};
const TGT0={...TGT},TBIG=['Chest','Back','Shoulders','Quads','Hamstrings','Glutes'];
/* Weekly hard-set goals from the setup answers (same rules Coach Greg AI follows) */
function profTgt(a){if(!a||!a.level)return null;const lv={new:0,mid:1,adv:2}[a.level]??0,foc=new Set((a.focus||[]).flatMap(f=>FOCG[f]||[])),o={};
  for(const g of Object.keys(TGT0)){const big=TBIG.includes(g);let[lo,hi]=big?[[6,10],[10,16],[12,20]][lv]:[[4,8],[6,12],[8,16]][lv];
    if(lv===2&&foc.size&&!foc.has(g))[lo,hi]=big?[8,12]:[6,10];
    if(g==='Back'){lo+=2;hi+=2}if(g==='Glutes'){lo=Math.max(3,lo-4);hi-=2}
    if(foc.has(g)){lo+=2;hi+=lv===2?2:4}if(a.goal==='fat')lo=Math.max(3,lo-2);if(a.style==='fail'){lo=Math.max(3,lo-2);hi-=2}
    o[g]=[lo,Math.max(lo+2,hi)]}return o}
const REG={Chest:'u',Back:'u',Shoulders:'u',Biceps:'u',Triceps:'u',Quads:'l',Hamstrings:'l',Glutes:'l',Calves:'l',Abs:'c'};
/* the goal always contains what the plan schedules, so plan and goal never disagree */
function fitTgt(tg,rts){const v={};for(const r of Object.values(rts))for(const e of r.ex){const g=grpOf(e.n);if(g&&e.t!=='steps')v[g]=(v[g]||0)+e.sets.length}
  for(const g of Object.keys(tg)){const n=v[g]||0;tg[g]=[Math.min(tg[g][0],n),Math.max(tg[g][1],n)]}return tg}
function tgtSrc(){const t=LS.get('gymlog.tgt',null);return t&&t.v?t:null}
function syncTgt(){const t=tgtSrc();Object.assign(TGT,TGT0,t?t.v:{})}
const GHOME={Chest:['push','upper','ua','fa'],Back:['pull','upper','ub','fb'],Shoulders:['push','upper','ua','fc'],Biceps:['pull','upper','ub','fb'],Triceps:['push','upper','ua','fa'],Quads:['leg','lower','la','fa'],Hamstrings:['leg','lower','lb','fb'],Glutes:['lower','leg','lb','fc'],Calves:['leg','lower','la','fc'],Abs:['leg','upper','lower','la','fa']};
const grpOf=n=>{const m=F[n]&&F[n].m;return m?GRP[m]||null:null};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const histSpan=()=>workouts.length?(Date.now()-Math.min(...workouts.map(w=>w.start)))/864e5:0;
const inPlan=n=>Object.values(R).some(r=>r.ex.some(e=>e.n===n));
const ridOf=n=>Object.keys(R).find(k=>R[k].ex.some(e=>e.n===n));
const mkE=(n,sets=2)=>{const tp=TYPE[n]||{};const t=tp.t||'w';return {n,t,rest:tp.rest||(RR(n)[0]===6?120:60),sets:Array.from({length:sets},()=>t==='time'?[null,45]:[null,null]),note:''}};
const PROG={
  ul4:{name:'4-day Upper / Lower',days:'Mon, Tue, Fri, Sat',why:'Every muscle twice a week in 4 sessions. Best when you average about 4 days.',
    R:()=>({ua:{name:'Upper A',day:1,col:'red',ex:['Bench Press','Lat Pulldown (wide grip)','Shoulder Press','Chest Supported Row','Lateral Raise','Triceps Pushdown','Bicep Curl'].map(n=>mkE(n))},
            la:{name:'Lower A',day:2,col:'blue',abs:true,ex:['Squat','Romanian Deadlift','Leg Extension','Seated Leg Curl','Calf Raise','Crunch (Machine)','Hanging Leg Raise'].map(n=>mkE(n))},
            ub:{name:'Upper B',day:5,col:'yellow',abs:true,ex:['Incline Dumbbell Press','Pull Up','Seated Cable Row (close grip)','Pec Fly','Rear Delt Fly','Overhead Triceps Extension','Incline Dumbbell Curl','Plank'].map(n=>mkE(n))},
            lb:{name:'Lower B',day:6,col:'orange',abs:true,ex:['Leg Press','Bulgarian Split Squat','Hip Thrust','Seated Leg Curl','Calf Raise','Crunch (Machine)'].map(n=>mkE(n))}})},
  fb3:{name:'3-day Full Body',days:'Mon, Wed, Fri',why:'Each session trains everything, so a missed day never leaves a muscle untrained for two weeks. Best when you average about 3 days.',
    R:()=>({fa:{name:'Full Body A',day:1,col:'red',abs:true,ex:['Squat','Bench Press','Lat Pulldown (wide grip)','Seated Leg Curl','Lateral Raise','Triceps Pushdown','Crunch (Machine)'].map(n=>mkE(n))},
            fb:{name:'Full Body B',day:3,col:'blue',abs:true,ex:['Romanian Deadlift','Incline Dumbbell Press','Chest Supported Row','Leg Extension','Bicep Curl','Rear Delt Fly','Hanging Leg Raise'].map(n=>mkE(n))},
            fc:{name:'Full Body C',day:5,col:'yellow',abs:true,ex:['Leg Press','Shoulder Press','Pull Up','Hip Thrust','Pec Fly','Calf Raise','Plank'].map(n=>mkE(n))}})}
};
/* ---------- onboarding + offline plan builder (v21) ---------- */
const IC={lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 'm-chest':'<path d="M3 8c3-2 6-2 9 0 3-2 6-2 9 0v4c0 3-3 5-9 5s-9-2-9-5z"/><path d="M12 8v9"/>',
 'm-back':'<path d="M5 4h14l-3 8v8H8v-8z"/><path d="M12 4v16"/>',
 'm-shoulders':'<path d="M3 13v-2a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2"/><path d="M3 13h18M12 6V3"/>',
 'm-arms':'<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>',
 'm-legs':'<path d="M8 3h8l-1 7 1 11h-3l-1-8-1 8H8l1-11z"/>',
 'm-glutes':'<path d="M12 6C8 3 3 6 3 11s4 8 9 8 9-3 9-8-5-8-9-5z"/><path d="M12 7v10"/>',
 'm-core':'<rect x="7" y="3" width="10" height="18" rx="4"/><path d="M12 3v18M7 9h10M7 15h10"/>',
 'm-cardio':'<path d="M3 12h4l2-5 4 10 2-5h6"/>',
 sliders:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
 goal:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/>',
 muscle:'<path d="M3 9.5v5M6 7v10M18 7v10M21 9.5v5M6 12h12"/>',
 bolt:'<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
 flame:'<path d="M12 21c-3.5 0-6-2.4-6-5.6 0-3 2.2-4.6 3.3-7.1.5 1.4 1.4 2.2 2.2 2.6C11.5 8 12.2 5.4 12 3c3.8 2.3 6 6.2 6 9.6 0 5-2.6 8.4-6 8.4z"/>',
 leaf:'<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14z"/><path d="M5 19c3-4 6-6.500 9-8"/>',
 cal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
 clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
 gym:'<path d="M3 9.500v5M6 7v10M18 7v10M21 9.500v5M6 12h12"/>',
 home:'<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z"/>',
 db:'<path d="M7 9v6M17 9v6M4.500 10.500v3M19.500 10.500v3M7 12h10"/>',
 bar:'<path d="M4 4h16M7 4v4M17 4v4M12 8v12M8 20h8"/>',
 body:'<circle cx="12" cy="5.500" r="2.500"/><path d="M6 21l2-8-2-3h12l-2 3 2 8M9 13h6"/>',
 user:'<circle cx="12" cy="8" r="3.500"/><path d="M5 20c0-3.500 3.100-6 7-6s7 2.500 7 6"/>',
 check:'<path d="m5 12.500 4.500 4.500L19 7.500"/>',
 chev:'<path d="m9 5 7 7-7 7"/>',
 heart:'<path d="M12 20s-7.500-4.500-7.500-10A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 19.500 10c0 5.500-7.500 10-7.500 10z"/>',
 shield:'<path d="M12 3 5 6v6c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
 info:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.01"/>',
 target:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/>',
 spark:'<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800z"/>',
 pause:'<path d="M9 5v14M15 5v14"/>',play:'<path d="M8 5.500v13l10-6.500z"/>',
 list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'
};
const ic=(k,s=22)=>`<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]||''}</svg>`;
const thumb=n=>{const f=F[n];const g=grpOf(n)||'';return `<span class="th" data-g="${esc(g)}">${f?`<img src="${XL[n]&&XL[n].id===f.id?CDN:'form/'}${esc(f.id)}/0.jpg" alt="" loading="lazy" onerror="this.remove()">`:''}<b>${esc((n||'?')[0])}</b></span>`};
/* equipment tags per library exercise (what you need to do it) */
const EQT={'Pull Up':'pb','Lat Pulldown (wide grip)':'gym','Lat Pulldown (close grip)':'gym','Seated Cable Row (close grip)':'gym','Chest Supported Row':'db','Cable Lat Pullover (bar)':'gym','Incline Dumbbell Curl':'db','Preacher Curl':'gym','Hammer Curl':'db','Hyperextension':'gym','Crunch (Machine)':'gym','Squat':'bar','Leg Extension':'gym','Seated Leg Curl':'gym','Romanian Deadlift':'bar','Calf Raise':'none','Hip Thrust':'bar','Incline Dumbbell Press':'db','Pec Fly':'gym','Lateral Raise':'db','Triceps Pushdown':'gym','Overhead Triceps Extension':'db','Rear Delt Fly':'gym','Dip':'pb','Push Up':'none','Hanging Leg Raise':'pb','Plank':'none','Bench Press':'bar','Shoulder Press':'db','Bicep Curl':'db','Bulgarian Split Squat':'none','Leg Press':'gym'};
const EQHAVE={gym:null,home:['none','db','bar','pb'],db:['none','db'],bwpb:['none','pb'],bw:['none']};
const SLOTS={hpress:['Bench Press','Incline Dumbbell Press','Push Up'],iupress:['Incline Dumbbell Press','Bench Press','Push Up'],vpress:['Shoulder Press'],chestiso:['Pec Fly'],side:['Lateral Raise'],rear:['Rear Delt Fly'],
 tri:['Triceps Pushdown','Overhead Triceps Extension','Dip'],tri2:['Overhead Triceps Extension','Triceps Pushdown','Dip'],lat:['Lat Pulldown (wide grip)','Pull Up','Lat Pulldown (close grip)'],lat2:['Pull Up','Lat Pulldown (close grip)','Cable Lat Pullover (bar)'],
 row:['Seated Cable Row (close grip)','Chest Supported Row'],bi:['Bicep Curl','Incline Dumbbell Curl','Hammer Curl','Preacher Curl'],bi2:['Hammer Curl','Preacher Curl','Incline Dumbbell Curl'],
 quad:['Squat','Leg Press','Bulgarian Split Squat'],quad2:['Leg Press','Bulgarian Split Squat','Leg Extension'],hinge:['Romanian Deadlift','Hyperextension'],ham:['Seated Leg Curl'],glute:['Hip Thrust','Bulgarian Split Squat'],calf:['Calf Raise'],abs:['Crunch (Machine)','Hanging Leg Raise','Plank']};
const DAYT={full:['quad','hpress','lat','hinge','vpress','row','tri','bi','side','calf','abs'],upper:['hpress','lat','vpress','row','side','tri','bi','rear','abs'],lower:['quad','hinge','quad2','ham','glute','calf','abs'],
 push:['hpress','iupress','vpress','chestiso','side','tri','tri2'],pull:['lat','row','lat2','rear','bi','bi2'],leg:['quad','hinge','quad2','ham','glute','calf','abs']};
const DNAME={full:'Full Body',upper:'Upper',lower:'Lower',push:'Push',pull:'Pull',leg:'Legs'};
const DKEY={full:['fa','fb','fc'],upper:['ua','ub'],lower:['la','lb'],push:['push','push2'],pull:['pull','pull2'],leg:['leg','leg2']};
const SPLITS={1:[['full',0]],2:[['full',0],['full',1]],3:[['full',0],['full',1],['full',2]],4:[['upper',0],['lower',0],['upper',1],['lower',1]],5:[['push',0],['pull',0],['leg',0],['upper',1],['lower',1]],6:[['push',0],['pull',0],['leg',0],['push',1],['pull',1],['leg',1]]};
const SPLITN={1:'Full Body',2:'Full Body',3:'Full Body',4:'Upper / Lower',5:'Push / Pull / Legs / Upper / Lower',6:'Push / Pull / Legs'};
const DOW={1:[1],2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,5,6],6:[1,2,3,4,5,6]};
const DCOL=['red','blue','yellow','green','orange','char'];
const FOCG={Chest:['Chest'],Back:['Back'],Shoulders:['Shoulders'],Arms:['Biceps','Triceps'],Legs:['Quads','Hamstrings','Calves'],Glutes:['Glutes'],Abs:['Abs']};
const RRG={muscle:{c:[6,10],i:[10,15]},strength:{c:[3,6],i:[6,10]},fat:{c:[10,15],i:[12,20]}};
/* genPlan(profile) -> {name,days,why,routines,sets,mins,notes}. Pure and offline; an AI backend can replace it as long as it returns the same shape. */
function genPlan(p){
  const goal=RRG[p.goal]?p.goal:'muscle',lv=['new','mid','adv'].includes(p.level)?p.level:'new',nd=Math.max(1,Math.min(6,+p.days||3)),mins=+p.mins||60,fail=p.style==='fail',have=EQHAVE[p.equip]===undefined?null:EQHAVE[p.equip];
  const ok=n=>(!have||have.includes(EQT[n]||'gym'))&&(F[n]||TYPE[n]);
  const foc=new Set((p.focus||[]).flatMap(f=>FOCG[f]||[]));
  const lite=['bw','bwpb','db'].includes(p.equip)&&nd>3,split=lite?Array.from({length:nd},(_,i)=>['full',i%3,i]):SPLITS[nd],cnt={};for(const [t] of split)cnt[t]=(cnt[t]||0)+1;
  const routines={},notes=[];let tot=0,tmin=0;
  split.forEach(([type,rot],i)=>{
    const used=new Set(),ex=[],budget=Math.max(20,mins-5);let t=0;
    const slots=DAYT[type].map((s,ix)=>{const n0=(SLOTS[s].find(ok));return {s,k:ix-((n0&&foc.has(grpOf(n0)))?4:0)+(s==='abs'?50:0)}}).sort((a,b)=>a.k-b.k).map(x=>x.s);
    for(const s of slots){if(ex.length>=10)break;
      const av=SLOTS[s].filter(n=>ok(n)&&!used.has(n));if(!av.length)continue;const n=av[rot%av.length];
      const abs=grpOf(n)==='Abs',comp=!abs&&RR0(n)[0]===6,fo=foc.has(grpOf(n)),R0=RRG[goal];
      let sets=abs?2:fail?2:comp?(goal==='fat'?3:goal==='strength'?(lv==='new'?3:4):(lv==='adv'?4:3)):(lv==='new'?2:3);
      if(fo&&!fail&&!abs)sets=Math.min(5,sets+1);
      let rr=comp?R0.c:R0.i;if(lv==='new'&&comp&&goal==='muscle')rr=[8,12];if(lv==='new'&&comp&&goal==='strength')rr=[5,8];if(abs)rr=[10,15];
      const rest=abs?45:(comp?{muscle:120,strength:180,fat:75}[goal]:{muscle:60,strength:90,fat:45}[goal])+(fail&&!abs?30:0);
      const c=sets*(40+rest)/60+1;if(t+c>budget&&ex.length>=3)continue;
      const e=mkE(n,sets);e.rest=rest;if(e.t==='w'||e.t==='bw')e.rr=rr;if(fail)e.note='Both sets to failure';
      ex.push(e);used.add(n);t+=c;tot+=sets}
    tmin+=t+5;
    if(ex.length<3)notes.push(`${DNAME[type]} is short on this equipment.`);
    const id=lite?'f'+'abcdef'[i]:DKEY[type][rot],nm=DNAME[type]+(cnt[type]>1?' '+(lite?'ABCDEF':'ABC')[lite?i:rot]:'');
    routines[id]={name:nm,day:DOW[nd][i],col:DCOL[i%6],abs:ex.some(e=>grpOf(e.n)==='Abs'),ex}});
  if(lite)notes.push('Pushing and pulling need more gear, so every day is a full body session.');if(p.equip==='bw'||p.equip==='bwpb')notes.push('Few library exercises need no gear, so sessions repeat moves. A gym or dumbbells gives a fuller plan.');
  // fit each muscle's weekly sets into the goal range built from the answers, within the session time
  const tg=profTgt(p);if(tg){const rs=Object.values(routines),cap=mins+5,dm=r=>r.ex.reduce((a,e)=>a+e.sets.length*(40+(e.rest||60))/60+1,5);
    const items=()=>rs.flatMap(r=>r.ex.filter(e=>e.t!=='steps').map(e=>({e,r})));
    const vol=g=>items().filter(x=>grpOf(x.e.n)===g).reduce((a,x)=>a+x.e.sets.length,0);
    const order=Object.keys(tg).sort((a,b)=>(foc.has(b)-foc.has(a))||(TBIG.includes(b)-TBIG.includes(a)));
    for(const g of order){const [lo,hi]=tg[g];let guard=0;
      while(!fail&&vol(g)<lo&&guard++<24){const mine=items().filter(x=>grpOf(x.e.n)===g);
        const c=mine.filter(x=>x.e.sets.length<4&&dm(x.r)+(40+(x.e.rest||60))/60<=cap).sort((a,b)=>a.e.sets.length-b.e.sets.length)[0];
        if(c){c.e.sets.push(c.e.sets.at(-1).slice());tot++;continue}
        const have=new Set(items().map(x=>x.e.n)),fits=r=>r.ex.length<9&&dm(r)+3*(100/60)+1<=cap,
          n=[...new Set([...Object.values(SLOTS).flat(),...Object.keys(F)])].find(x=>grpOf(x)===g&&ok(x)&&!have.has(x)&&TYPE[x]?.t!=='time'),
          src=mine[0]&&mine[0].e,pick=xs=>xs.filter(fits).sort((a,b)=>(b.ex.some(x=>REG[grpOf(x.n)]===REG[g])-a.ex.some(x=>REG[grpOf(x.n)]===REG[g]))||dm(a)-dm(b))[0];
        const nm=n||(src&&src.n),host=nm&&pick(rs.filter(r=>!r.ex.some(x=>x.n===nm)));if(!host)break;
        const e2=mkE(nm,3);e2.rest=src&&!n?src.rest:g==='Abs'?45:60;if(e2.t==='w'||e2.t==='bw')e2.rr=src&&!n&&src.rr?src.rr.slice():g==='Abs'?[10,15]:RRG[goal].i;
        host.ex.push(e2);tot+=3}
      while(vol(g)>hi){const c=items().filter(x=>grpOf(x.e.n)===g&&x.e.sets.length>2).sort((a,b)=>b.e.sets.length-a.e.sets.length)[0];if(!c)break;c.e.sets.pop();tot--}}
    tmin=rs.reduce((a,r)=>a+dm(r),0)}
  if(tg)fitTgt(tg,routines);
  const dn=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const why={full:'Whole body each session, so a missed day costs little.',upper:'Every muscle twice a week, with room to recover.',push:'Each muscle gets hit twice a week with focused sessions.'}[nd<4?'full':nd===4?'upper':'push'];
  return {name:`${nd}-day ${lite?'Full Body':SPLITN[nd]}`,days:DOW[nd].map(d=>dn[d]).join(', '),why,routines,sets:tot,mins:Math.round(tmin/nd/5)*5,notes,tgt:tg}}
const HQ=['Chest pain or pressure when you exert yourself','Dizziness, fainting or unusual breathlessness during exercise','A heart condition or high blood pressure','Surgery or a serious injury in the last 3 months','Pregnant or gave birth in the last 6 months','A bone, joint or back problem that exercise makes worse','A doctor has told you to avoid exercise'];
const OBS=['welcome','body','health','goal','level','days','mins','equip','focus','style','plan'];
const newOb=()=>{const o=LS.get('gymlog.onb',null),a=Object.assign({goal:null,level:null,days:4,mins:60,equip:null,focus:[],style:'std',name:'',sex:null,age:'',ht:'',wt:S.profile.weight||'',h:HQ.map(()=>null)},(o&&o.a)||{});return {i:0,a,plan:null,ack:false}};
const OBO={
 goal:[['muscle','Build muscle','Size and shape','muscle'],['strength','Get stronger','Heavier lifts, fewer reps','bolt'],['fat','Lose fat','Higher reps, short rests','flame']],
 level:[['new','Beginner','Under a year of lifting','leaf'],['mid','Intermediate','1 to 3 years, steady','muscle'],['adv','Advanced','3+ years, you know your lifts','bolt']],
 equip:[['gym','Full gym','Machines, cables, barbells','gym'],['home','Home gym','Barbell, dumbbells and a bar','home'],['db','Dumbbells only','Plus a bench if you have one','db'],['bwpb','Pull-up bar','Bodyweight and a bar','bar'],['bw','No equipment','Bodyweight only','body']],
 style:[['std','Standard sets','3 to 4 sets per move, goal based reps','list'],['fail','2 sets to failure','Two hard sets per move, both to failure','target']],
 mins:[[30,'30 min'],[45,'45 min'],[60,'60 min'],[90,'90 min']],
 sex:[['f','Female'],['m','Male'],['o','Other']]};
const obTitle={welcome:['Welcome to Greggy','Let\'s set up your plan. It takes about a minute and stays on this phone.'],body:['About you','Optional. Helps with calorie and weight tracking.'],health:['Quick health check','Answer honestly. This is general guidance only.'],goal:['What is your main goal?','We shape sets, reps and rest around it.'],level:['How experienced are you?','Pick the closest match.'],days:['How many days a week?','Be realistic. Consistency beats volume.'],mins:['How long per session?','We fit the number of exercises to your time.'],equip:['What can you train with?','We only pick exercises you can do.'],focus:['Any muscles to prioritise?','Optional. Pick up to two for extra volume.'],style:['How do you like to train?','You can change the plan any time.'],plan:['Your plan','Built from your answers. Nothing is applied until you tap Use plan.']};
const optCard=(k,v,t,s,i,on)=>`<button class="opt" data-ob="pick|${k}|${v}" aria-pressed="${on}"><span class="oi">${ic(i)}</span><span class="ot"><b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:''}</span><span class="ock">${on?ic('check',18):''}</span></button>`;
function obOk(s,a){return s==='goal'?!!a.goal:s==='level'?!!a.level:s==='equip'?!!a.equip:s==='health'?a.h.every(x=>x):true}
function obBody(s,a){
  if(s==='welcome')return `<div class="obhero">${ic('muscle',34)}</div><label class="obl" for="ob-name">What should we call you?</label><input type="text" id="ob-name" data-obf="name" value="${esc(a.name)}" placeholder="Name (optional)" autocomplete="given-name" maxlength="30"><label class="obrs">Already use Greggy? <b>Restore a backup</b><input type="file" id="obrsfile" accept="application/json,.json" hidden></label>`;
  if(s==='body')return `<div class="obl">Sex</div><div class="chips">${OBO.sex.map(([v,t])=>`<button class="ochip" data-ob="pick|sex|${v}" aria-pressed="${a.sex===v}">${t}</button>`).join('')}</div><div class="obgrid"><label>Age<input type="number" inputmode="numeric" data-obf="age" value="${esc(a.age)}" placeholder="years" min="10" max="99"></label><label>Height<input type="number" inputmode="numeric" data-obf="ht" value="${esc(a.ht)}" placeholder="cm" min="100" max="250"></label><label>Weight<input type="number" inputmode="decimal" data-obf="wt" value="${esc(a.wt)}" placeholder="kg" min="25" max="300"></label></div><p class="small muted">Units are kg and cm.</p>`;
  if(s==='health'){const any=a.h.some(x=>x==='y');return `<ul class="group hq">${HQ.map((q,i)=>`<li><span>${esc(q)}</span><span class="yn"><button data-ob="hq|${i}|y" aria-pressed="${a.h[i]==='y'}" aria-label="Yes: ${esc(q)}">Yes</button><button data-ob="hq|${i}|n" aria-pressed="${a.h[i]==='n'}" aria-label="No: ${esc(q)}">No</button></span></li>`).join('')}</ul>${any?`<div class="note warn" role="alert">${ic('shield')}<p>Please check with a doctor or physio before you start a new training plan. This is general guidance, not medical advice. You can still build a plan to review with them.</p></div>`:''}`}
  if(s==='goal'||s==='level'||s==='equip'||s==='style')return `<div class="opts">${OBO[s].map(([v,t,sub,i])=>optCard(s,v,t,sub,i,a[s]===v)).join('')}</div>`;
  if(s==='days')return `<div class="daybig"><b>${a.days}</b><span>days a week</span></div><div class="chips dchips">${[1,2,3,4,5,6].map(n=>`<button class="ochip" data-ob="pick|days|${n}" aria-pressed="${a.days===n}">${n}</button>`).join('')}</div><p class="small muted center">${esc({1:'Full body, once a week',2:'Two full body sessions',3:'Three full body sessions',4:'Upper and lower, twice each',5:'Push, pull, legs, then upper and lower',6:'Push, pull, legs, twice'}[a.days])}</p>`;
  if(s==='mins')return `<div class="opts">${OBO.mins.map(([v,t])=>optCard('mins',v,t,{30:'About 4 exercises',45:'About 5 or 6 exercises',60:'About 7 exercises',90:'Up to 10 exercises'}[v],'clock',a.mins===v)).join('')}</div>`;
  if(s==='focus')return `<div class="chips">${Object.keys(FOCG).map(f=>`<button class="ochip" data-ob="tog|focus|${f}" aria-pressed="${a.focus.includes(f)}">${f}</button>`).join('')}</div>`;
  if(s==='plan'){const P=S.ob.plan;return aiPlanBar(P)+obPlan(P)}
  return ''}
function setTxt2(e){return e.t==='time'?`${e.sets.length} × ${e.sets[0][1]||45}s`:e.t==='steps'?'Daily goal':`${e.sets.length} × ${(e.rr||RR(e.n)).join('–')}`}
function obPlan(P){
  const rs=Object.entries(P.routines),DS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  return `<div class="tiles"><div class="tile"><span>Days</span><b>${rs.length}</b></div><div class="tile"><span>Minutes</span><b>~${P.mins}</b></div><div class="tile"><span>Sets / week</span><b>${P.sets}</b></div></div>
  <p class="obwhy"><b>${esc(P.name)}</b> · ${esc(P.days)}. ${esc(P.why)}</p>${P.notes.map(x=>`<div class="note">${ic('info')}<p>${esc(x)}</p></div>`).join('')}
  ${rs.map(([id,r])=>`<h3 class="gl"><i style="background:${C[r.col]}"></i>${esc(r.name)} · ${DS[r.day]}</h3><ul class="group rows">${r.ex.map(e=>`<li class="row">${thumb(e.n)}<span class="rt"><b>${esc(e.n)}</b><small>${setTxt2(e)} · ${e.rest}s rest</small></span></li>`).join('')}</ul>`).join('')}
  <p class="small muted">Your current plan is saved first. Restore it any time from Coach.</p>`}
function renderOnb(){
  if(!S.ob)S.ob=newOb();const o=S.ob,s=OBS[o.i],a=o.a,[t,sub]=obTitle[s],last=s==='plan',first=o.i===0;
  if(last&&!o.plan)o.plan=genPlan(a);
  const pct=Math.round((o.i+1)/OBS.length*100);
  const cont=last?`<button class="btn full" data-ob="apply">Use this plan</button>`:`<button class="btn full" data-ob="next" ${obOk(s,a)?'':'disabled'}>${s==='welcome'?'Get started':s==='health'&&a.h.some(x=>x==='y')?'I understand, continue':s==='focus'||s==='body'?'Continue':'Continue'}</button>`;
  return `<div class="ob"><div class="obtop"><button class="obback" data-ob="${first?'close':'prev'}" aria-label="${first?'Close':'Back'}">${ic('chev',22)}</button><div class="obbar" role="progressbar" aria-valuemin="0" aria-valuemax="${OBS.length}" aria-valuenow="${o.i+1}" aria-label="Step ${o.i+1} of ${OBS.length}"><i style="width:${pct}%"></i></div><button class="obskip" data-ob="skip">${(LS.get('gymlog.onb',null)||{}).done?'Cancel':'Skip'}</button></div>
  <h1 class="obh">${esc(s==='welcome'&&a.name?'Hi '+a.name:t)}</h1><p class="obs">${esc(sub)}</p><div class="obbody">${obBody(s,a)}</div>
  <div class="obfoot">${cont}${s==='plan'?'<button class="btn ghost full" data-ob="redo">Change my answers</button>':s==='body'||s==='focus'?'<button class="obtxt" data-ob="next">Skip this question</button>':''}</div></div>`}
function applyPlan(key,rts,tgt){
  if(S.active){toast('Finish or discard your current workout first');return false}
  if(!LS.get('gymlog.trainerplan',null)&&Object.keys(R).length)LS.set('gymlog.trainerplan',JSON.parse(JSON.stringify(R)));
  for(const k of Object.keys(R))delete R[k];Object.assign(R,rts);for(const r of Object.values(R))for(const e of r.ex)if(!TYPE[e.n])TYPE[e.n]=e;
  const pa=(S.ob&&S.ob.a)||(LS.get('gymlog.onb',null)||{}).a,tv0=tgt||profTgt(pa),tv=tv0&&fitTgt({...tv0},rts);
  if(tv)LS.set('gymlog.tgt',{v:tv,by:tgt&&key==='ai'?'ai':'answers',at:Date.now()});else localStorage.removeItem('gymlog.tgt');
  LS.set('gymlog.program',key);saveR();syncTgt();S.cprog=null;return true}
function obFinish(skip){
  const o=S.ob||newOb(),a=o.a,prev=LS.get('gymlog.onb',{});
  if(!skip){const w=parseFloat(a.wt);if(w>25&&w<300&&!S.profile.weight){S.profile.weight=w;LS.set('gymlog.profile',S.profile)}}
  LS.set('gymlog.onb',skip?Object.assign({},prev,{skipped:true,at:Date.now()}):{done:true,at:Date.now(),a,plan:o.plan&&o.plan.name,warn:a.h.some(x=>x==='y')});S.ob=null}
/* ---------- Coach Greg AI (v21): talks to the greggy-ai Cloudflare Worker ---------- */
const AI={cfg:()=>LS.get('gymlog.ai',null),on(){const c=this.cfg();return !!(c&&c.url&&c.code)}};
const EQW={none:'no equipment',db:'dumbbells',bar:'barbell',pb:'pull-up bar',gym:'gym machine or cable'};
const EQP={gym:'full gym (machines, cables, barbells, dumbbells)',home:'home gym: barbell, dumbbells, pull-up bar',db:'dumbbells only, maybe a bench',bwpb:'bodyweight and a pull-up bar',bw:'bodyweight only'};
const GOALW={muscle:'build muscle',strength:'get stronger',fat:'lose fat'},LVW={new:'beginner (under 1 year)',mid:'intermediate (1-3 years)',adv:'advanced (3+ years)'};
function aiLib(){return [...new Set([...Object.keys(F),...Object.keys(TYPE)])].map(n=>({n,m:F[n]?F[n].m:'',eq:EQW[EQT[n]||'gym'],t:(TYPE[n]&&TYPE[n].t)||'w'}))}
function aiProfile(){
  const a=(S.ob&&S.ob.a)||((LS.get('gymlog.onb',null)||{}).a)||{},num=v=>{const n=parseFloat(v);return Number.isFinite(n)?n:null};
  const flags=(a.h||[]).map((x,i)=>x==='y'?HQ[i]:null).filter(Boolean);
  return {name:a.name||null,goal:GOALW[a.goal]||'build muscle',experience:LVW[a.level]||'unknown',days_per_week:+a.days||null,minutes_per_session:+a.mins||null,
    equipment:EQP[a.equip]||'full gym',focus_muscles:a.focus||[],style:a.style==='fail'?'fail (2 working sets per exercise, both to failure)':'standard',
    sex:a.sex||null,age:num(a.age),height_cm:num(a.ht),weight_kg:num(a.wt)||S.profile.weight||null,health_warning_signs:flags}}
function aiPlanNow(){return Object.values(R).sort((x,y)=>((x.day+6)%7)-((y.day+6)%7)).map(r=>({name:r.name,weekday:r.day,exercises:r.ex.map(e=>({n:e.n,sets:e.sets.length,reps:RR(e.n),rest:e.rest,note:e.note||''}))}))}
function aiToPlan(P){
  const routines={},DS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];let sets=0,tm=0;
  P.days.forEach((d,i)=>{const ex=d.exercises.map(x=>{const e=mkE(x.n,x.sets);e.rest=x.rest;
      if(e.t==='time')e.sets=e.sets.map(()=>[null,x.reps_high]);else e.rr=[x.reps_low,x.reps_high];
      e.note=x.note||'';sets+=x.sets;tm+=x.sets*(40+x.rest)/60+1;return e});
    routines['ai'+'abcdefg'[i]]={name:d.name,day:d.weekday,col:DCOL[i%6],abs:ex.some(e=>grpOf(e.n)==='Abs'),ex}});
  const n=P.days.length||1;
  const tg={};for(const t of P.targets||[])if(TGT0[t.group])tg[t.group]=[t.low,Math.max(t.low,t.high)];
  return {name:P.name,days:P.days.map(d=>DS[d.weekday]).join(', '),why:P.why,routines,sets,mins:Math.round((tm/n+5)/5)*5,notes:[],ai:true,tgt:Object.keys(tg).length?fitTgt({...TGT0,...(profTgt((S.ob&&S.ob.a)||(LS.get('gymlog.onb',null)||{}).a)||{}),...tg},routines):null}}
async function aiCall(path,body){
  const c=AI.cfg();if(!c)throw new Error('Set up Coach Greg AI in Me first');
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),150000);
  try{const r=await fetch(c.url.replace(/\/+$/,'')+path,{method:'POST',headers:{'content-type':'application/json','x-greggy-code':c.code},body:JSON.stringify(body),signal:ctl.signal});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||`Server error ${r.status}`);return j}
  catch(e){throw new Error(e.name==='AbortError'?'Greg took too long. Try again.':e.message==='Failed to fetch'?'Can\'t reach the AI server. Check the address and your connection.':e.message)}
  finally{clearTimeout(tm)}}
const aiBadge=P=>`<div class="aibadge ${P.ai?'on':''}">${ic(P.ai?'spark':'list',16)}<span>${P.ai?'Designed by Coach Greg AI':'Built on your phone with Greggy\'s rules'}</span></div>`;
function aiPlanBar(P){
  if(!AI.on())return aiBadge(P);
  return aiBadge(P)+`<button class="btn ghost full aibtn" data-ai="plan" ${S.aiBusy?'disabled':''}>${S.aiBusy?'<i class="spin"></i> Greg is designing your plan…':ic('spark',18)+(P.ai?' Ask Greg for another version':' Let Coach Greg AI design it')}</button>`}
function aiRows(){
  const c=AI.cfg()||{},open=S.aiCfg;
  return `<ul class="group lrows"><li><button class="lrow" data-ai="cfg"><span class="li">${ic('spark')}</span><span class="rt"><b>Coach Greg AI</b><small>${AI.on()?'Connected':'Not set up'}</small></span>${ic('chev',18)}</button></li>${open?`<li class="aicfg">
    <label class="obl" for="aiurl">Server address</label><input id="aiurl" type="url" inputmode="url" autocomplete="off" placeholder="https://greggy-ai.you.workers.dev" value="${esc(c.url||'')}">
    <label class="obl" for="aicode">Access code</label><input id="aicode" type="password" autocomplete="off" placeholder="The code you set on the server" value="${esc(c.code||'')}">
    <div class="aiacts"><button class="btn" data-ai="save">Save and test</button>${AI.on()?'<button class="obtxt" data-ai="off">Disconnect</button>':''}</div>
    <p class="small muted">Plans are made by Claude on your own server. Your answers and a summary of your training are sent; nothing else leaves this phone.</p></li>`:''}</ul>`}
function askGreg(){
  if(!AI.on())return '';
  const A=S.ask||{};
  return `<section class="panel askg"><div class="askh"><img src="icon.svg" alt="" width="36" height="36"><div><b>Ask Greg</b><small>Injury, less time, new gear: he'll rework your plan.</small></div></div>
  <textarea id="askq" rows="2" maxlength="600" placeholder="e.g. My left knee hurts, change leg day">${esc(A.q||'')}</textarea>
  <button class="btn full" data-ai="ask" ${A.busy?'disabled':''}>${A.busy?'<i class="spin"></i> Greg is thinking…':'Ask'}</button>
  ${A.reply?`<div class="greply"><img src="icon.svg" alt="" width="28" height="28"><p>${esc(A.reply)}</p></div>`:''}
  ${A.plan?`<div class="askplan">${aiBadge(A.plan)}${obPlan(A.plan)}<button class="btn full" data-ai="use">Use this plan</button><button class="obtxt" data-ai="drop">Keep my current plan</button></div>`:''}</section>`}
document.addEventListener('input',ev=>{if(ev.target.id==='askq')(S.ask=S.ask||{}).q=ev.target.value});
document.addEventListener('click',async ev=>{
  const b=ev.target.closest&&ev.target.closest('[data-ai]');if(!b)return;const ty=b.dataset.ai;
  if(ty==='cfg'){S.aiCfg=!S.aiCfg;render();return}
  if(ty==='setup'){S.aiCfg=true;go('me');return}
  if(ty==='off'){localStorage.removeItem('gymlog.ai');S.aiCfg=false;toast('Coach Greg AI disconnected');render();return}
  if(ty==='save'){
    let url=($('aiurl').value||'').trim(),code=($('aicode').value||'').trim();
    if(url&&!/^https?:\/\//.test(url))url='https://'+url;
    if(!url||!code){toast('Add the server address and access code');return}
    LS.set('gymlog.ai',{url,code});b.disabled=true;b.textContent='Testing…';
    try{await aiCall('/v1/ping',{});S.aiCfg=false;toast('Connected to Coach Greg AI')}
    catch(e){toast(e.message)}
    render();return}
  if(ty==='plan'&&S.ob){
    S.aiBusy=true;render();
    try{const j=await aiCall('/v1/plan',{profile:aiProfile(),library:aiLib()});
      if(!j.plan||!j.plan.days||!j.plan.days.length)throw new Error('Greg came back with an empty plan. Try again.');
      if(S.ob)S.ob.plan=aiToPlan(j.plan);toast('Coach Greg designed your plan')}
    catch(e){toast(e.message)}
    S.aiBusy=false;render();return}
  if(ty==='ask'){
    const A=S.ask=S.ask||{},q=(A.q||'').trim();if(!q){toast('Type a question for Greg');return}
    A.busy=true;A.reply='';A.plan=null;render();
    try{const ins=coachFindings().slice(0,8).map(f=>`${f.t}: ${f.b}`).join('\n');
      const j=await aiCall('/v1/adjust',{profile:aiProfile(),library:aiLib(),plan:aiPlanNow(),insights:ins,message:q});
      A.reply=j.reply||'';A.plan=j.plan&&j.plan.days&&j.plan.days.length?aiToPlan(j.plan):null}
    catch(e){A.reply='';toast(e.message)}
    A.busy=false;render();return}
  if(ty==='use'&&S.ask&&S.ask.plan){const P=S.ask.plan;if(!applyPlan('ai',P.routines,P.tgt))return;S.ask=null;toast(`Switched to ${P.name}`);go('week');return}
  if(ty==='drop'){if(S.ask)S.ask.plan=null;render();return}
});
document.addEventListener('input',ev=>{const t=ev.target;if(t.dataset&&t.dataset.obf&&S.ob){S.ob.a[t.dataset.obf]=t.value}});
document.addEventListener('click',ev=>{
  const b=ev.target.closest&&ev.target.closest('[data-ob]');if(!b)return;const [ty,k,v]=b.dataset.ob.split('|');
  if(ty==='open'){S.ob=newOb();if(k&&OBS.includes(k))S.ob.i=OBS.indexOf(k);go('onboard');return}
  if(!S.ob)S.ob=newOb();const o=S.ob,a=o.a;
  if(ty==='pick'){a[k]=(k==='days'||k==='mins')?+v:v;if(k==='days'||k==='mins'||k==='goal'||k==='level'||k==='equip'||k==='style')o.plan=null;
    if(['goal','level','equip','style'].includes(k)){render();setTimeout(()=>{const n=document.querySelector('[data-ob=next]');if(n&&!n.disabled&&!reduced)n.classList.add('pulse')},0)}else render();return}
  if(ty==='tog'){const i=a.focus.indexOf(v);if(i>=0)a.focus.splice(i,1);else if(a.focus.length<2)a.focus.push(v);else toast('Pick up to two');o.plan=null;render();return}
  if(ty==='hq'){a.h[+k]=v;render();return}
  if(ty==='next'){o.i=Math.min(OBS.length-1,o.i+1);if(OBS[o.i]==='plan')o.plan=genPlan(a);render();window.scrollTo(0,0);return}
  if(ty==='prev'){o.i=Math.max(0,o.i-1);render();window.scrollTo(0,0);return}
  if(ty==='redo'){o.i=3;render();window.scrollTo(0,0);return}
  if(ty==='close'||ty==='skip'){const first=!LS.get('gymlog.onb',null),none=!Object.keys(R).length;if((ty==='skip'&&first)||none)obFinish(true);if(none){const P=genPlan({goal:'muscle',level:'new',days:3,mins:60,equip:'gym',focus:[],style:'std'});applyPlan('gen',P.routines,P.tgt);toast('Started you on a 3-day starter plan. Change it any time in Me.')}S.ob=null;if(first||none)go('week');else back('week');return}
  if(ty==='apply'){const P=o.plan||genPlan(a);if(!applyPlan(P.ai?'ai':'gen',P.routines,P.tgt))return;obFinish(false);toast(`Switched to ${P.name}`);go('week')}
});

function volume(){
  const days=Math.min(28,Math.max(7,histSpan())),ws=workouts.filter(w=>!w.deload&&w.start>=Date.now()-days*864e5),act={},plan={};
  for(const w of ws)for(const e of w.ex){const g=grpOf(e.n);if(g)act[g]=(act[g]||0)+hardSets(e)/(days/7)}
  for(const r of Object.values(R))for(const e of r.ex){const g=grpOf(e.n);if(g&&e.t!=='steps')plan[g]=(plan[g]||0)+e.sets.length}
  return {act,plan,days,n:ws.length,useAct:histSpan()>=14&&ws.length>=6}
}
function planEx(g){const o=[];for(const [rid,r] of Object.entries(R))for(const e of r.ex)if(grpOf(e.n)===g&&e.t!=='steps')o.push({rid,r,e});return o}
function rdRecent(){return Object.keys(RD).sort().slice(-7).map(k=>RD[k]).filter(r=>r&&!r.skip&&r.sleep).map(r=>({v:(r.sleep+r.sore+r.energy)/3,sleep:r.sleep}))}
function forecast(n){const ss=sessions(n).filter(x=>!x.w.deload&&x.e.t==='w').slice(0,8).reverse();if(ss.length<4)return null;const u=ss.at(-1).e.u||'kg',sm=ss.filter(x=>(x.e.u||'kg')===u);if(sm.length<4)return null;
  const xs=sm.map(x=>x.w.start/864e5),ys=sm.map(x=>score('w',topSet('w',x.e.sets))),mx=avg(xs),my=avg(ys);let nu=0,de=0;xs.forEach((x,i)=>{nu+=(x-mx)*(ys[i]-my);de+=(x-mx)**2});const sl=de?nu/de:0;
  return {n,u,now:ys.at(-1),pm:my?sl*30/my*100:0,in8:ys.at(-1)+sl*56,k:sm.length}}
function coachFindings(){
  const out=[],now=Date.now(),dis=LS.get('gymlog.coachdis',{}),V2=volume(),src=V2.useAct?V2.act:V2.plan,srcTxt=V2.useAct?'you did':'your plan has';
  const add=f=>{if(!(dis[f.k]>now))out.push(f)};
  const lifts=[...new Set(Object.values(R).flatMap(r=>r.ex.filter(e=>e.t==='w').map(e=>e.n)))],st=lifts.filter(n=>stalled(n,'w')),rd=rdRecent(),rdAvg=avg(rd.map(x=>x.v)),lowRd=rd.length>=4&&rdAvg<=2.6;
  // deload
  if(!deloadOn()){const by={};for(const w of workouts){if(w.deload)continue;const k=weekStart(w.start);by[k]=(by[k]||0)+1}
    let hard=0;for(let k=weekStart(weekStart(now)-1),c=0;c<52&&(by[k]||0)>=3&&k>DL.last;k=weekStart(k-1),c++)hard++;
    if(hard>=7||st.length>=3||(st.length>=2&&lowRd))add({k:'deload',pri:0,lvl:'warn',t:'Take a deload week',b:(hard>=7?`You've trained hard ${hard} weeks in a row. `:'')+(st.length>=2?`${st.length} lifts are stuck (${st.slice(0,3).join(', ')}). `:'')+(lowRd?`Your check-ins average ${rdAvg.toFixed(1)}/5. `:'')+'One week at about 60% weight lets joints and nerves recover. Strength usually jumps the week after.',a:{l:'Start deload week',d:'deload'}})}
  else add({k:'dlon',pri:0,lvl:'info',t:'Deload week is on',b:`Light weights until ${dstr(DL.until)}. Leave 3–4 reps in the tank. Your records and goals are paused.`});
  // attendance → program
  const prog=LS.get('gymlog.program',null),planDays=Object.keys(R).length,liftDays=Object.values(R).filter(r=>r.ex.some(e=>e.t==='w')).length;
  if(histSpan()>=21){const wk=Math.min(4,histSpan()/7),per=workouts.filter(w=>w.start>=now-wk*7*864e5).length/wk;
    if(per<liftDays-1.2){const k=per<3.5?'fb3':'ul4';if(prog!==k)add({k:'prog-'+k,pri:1,lvl:'warn',t:`You train ${f1(per)} days a week, not ${planDays}`,b:`When days get skipped, some muscles go two weeks untrained. The ${PROG[k].name} plan fits your real week (${PROG[k].days}) and still hits every muscle twice. Your current plan is saved so you can switch back anytime.`,a:{l:'Preview this plan',d:'prog|'+k}})}}
  // volume per muscle
  for(const [g,[lo,hi]] of Object.entries(TGT)){const v=src[g]||0;
    if(v<lo){const c=planEx(g).filter(x=>x.e.t==='w'||x.e.t==='bw').sort((a,b)=>a.e.sets.length-b.e.sets.length)[0];
      if(c)add({k:'lo-'+g,pri:4,lvl:'warn',t:`${g}: only ${Math.round(v)} sets a week`,b:`Aim for ${lo}–${hi} hard sets a week on ${g.toLowerCase()} to grow them. ${srcTxt[0].toUpperCase()+srcTxt.slice(1)} ${Math.round(v)}. Add one set to ${c.e.n} on ${DAYS[c.r.day]}.`,a:{l:`Add a set to ${c.e.n}`,d:`addset|${c.rid}|${c.e.n}`}});
      else{const rid=(GHOME[g]||[]).find(x=>R[x]),cand=Object.keys(F).find(n=>grpOf(n)===g&&!inPlan(n));if(rid&&cand)add({k:'lo-'+g,pri:4,lvl:'warn',t:`${g}: only ${Math.round(v)} sets a week`,b:`Nothing in your plan trains ${g.toLowerCase()} directly. Add ${cand} to ${R[rid].name} (${DAYS[R[rid].day]}).`,a:{l:`Add ${cand}`,d:`addex|${rid}|${cand}`}})}}
    else if(v>hi+2){const c=planEx(g).filter(x=>x.e.sets.length>1).sort((a,b)=>b.e.sets.length-a.e.sets.length)[0];if(c)add({k:'hi-'+g,pri:7,lvl:'info',t:`${g}: ${Math.round(v)} sets a week`,b:`That's above ${hi}. Sets past that mostly add fatigue, not muscle. Drop one set from ${c.e.n}.`,a:{l:`Remove a set from ${c.e.n}`,d:`rmset|${c.rid}|${c.e.n}`}})}}
  // balance
  for(const [A,B] of [['Chest','Back'],['Quads','Hamstrings'],['Biceps','Triceps']]){const va=src[A]||0,vb=src[B]||0,mx=Math.max(va,vb),mn=Math.min(va,vb),lag=va<vb?A:B,big=lag===A?B:A;
    if(mx>=6&&mn/mx<0.7&&!out.some(f=>f.k==='lo-'+lag)){const c=planEx(lag).filter(x=>x.e.t==='w'||x.e.t==='bw').sort((a,b)=>a.e.sets.length-b.e.sets.length)[0];
      add({k:'bal-'+A,pri:2,lvl:'warn',t:`${lag} is behind ${big}`,b:`${lag} gets ${Math.round(mn/mx*100)}% of the sets ${big.toLowerCase()} gets (${f1(mn)} vs ${f1(mx)} a week). Uneven pairs stall lifts and pull posture out of line.${c?` Add a set to ${c.e.n}.`:''}`,a:c?{l:`Add a set to ${c.e.n}`,d:`addset|${c.rid}|${c.e.n}`}:null})}}
  // stuck lifts
  {const sw=st.map(n=>{const rid=ridOf(n),alt=(ALT[n]||[]).find(x=>!R[rid].ex.some(e=>e.n===x));return {n,rid,alt}});
    if(sw.length&&sw.length<=2)for(const x of sw)add({k:'st-'+x.n,pri:3,lvl:'warn',t:`${x.n} is stuck`,b:`No progress in 3 sessions. Either drop the weight about 10% and climb back with slower, stricter reps, or rotate${x.alt?` to ${x.alt}`:''} for 4–6 weeks.`,a:x.alt?{l:`Swap to ${x.alt}`,d:`swap|${x.rid}|${x.n}|${x.alt}`}:null});
    else if(sw.length)add({k:'st-many-'+sw.length,pri:3,lvl:'warn',t:`${sw.length} lifts are stuck`,b:`No progress in 3 sessions on ${sw.slice(0,4).map(x=>x.n).join(', ')}${sw.length>4?` and ${sw.length-4} more`:''}. When this many stall together it's usually fatigue, not effort${out.some(f=>f.k==='deload')?', so take the deload first':''}. For any that stay stuck after, rotate to a similar exercise for 4–6 weeks.`,acts:sw.filter(x=>x.alt).slice(0,3).map(x=>({l:`${x.n} → ${x.alt}`,d:`swap|${x.rid}|${x.n}|${x.alt}`}))})}
  // failure honesty
  {const ws=workouts.filter(w=>w.start>=now-28*864e5),all=ws.flatMap(w=>w.ex.filter(e=>e.t==='w'||e.t==='bw').flatMap(e=>e.sets)),sh=all.filter(x=>x.f==='r').length;
    if(all.length>=20&&sh/all.length>0.3)add({k:'fail',pri:5,lvl:'info',t:`You stop early on ${Math.round(sh/all.length*100)}% of sets`,b:'Your plan is 2 sets to failure. Sets that end with reps left grow less. Pick a weight you can finish safely, then keep going until the bar or stack stops moving.'})}
  // recovery
  if(lowRd&&!out.some(f=>f.k==='deload'))add({k:'rd',pri:2,lvl:'warn',t:'Recovery is running low',b:`Your last ${rd.length} check-ins average ${rdAvg.toFixed(1)}/5${avg(rd.map(x=>x.sleep))<=2.5?', and sleep is the weakest part':''}. Aim for 7–9 hours and enough food. Greggy lowers your goals on low days so you still finish strong.`});
  // session length
  {const ws=workouts.slice(0,8).filter(w=>w.end&&w.start),m=avg(ws.map(w=>(w.end-w.start)/6e4));if(ws.length>=4&&m>85)add({k:'long',pri:6,lvl:'info',t:`Sessions take ${Math.round(m)} minutes`,b:'Pair two moves for different muscles as a superset (⋯ menu on an exercise), like Lateral Raise with Triceps Pushdown. It cuts 10–15 minutes without cutting work.'})}
  // wins
  {const fs=lifts.map(forecast).filter(x=>x&&x.pm>=3).sort((a,b)=>b.pm-a.pm);if(fs.length)add({k:'wins',pri:8,lvl:'good',t:`${fs.length} lift${fs.length>1?'s are':' is'} climbing`,b:fs.slice(0,3).map(x=>`${x.n} +${Math.round(x.pm)}% a month`).join(' · ')+'. Keep the same exercises and rep ranges while they move.'})}
  return out.sort((a,b)=>(a.pri??9)-(b.pri??9));
}
function nextRoutine(){const now=new Date();for(let i=0;i<7;i++){const d=(now.getDay()+i)%7,t=byDay(d);if(!t)continue;if(i===0&&workouts.some(w=>w.rid===t[0]&&new Date(w.start).toDateString()===now.toDateString()))continue;return {rid:t[0],r:t[1],i}}return null}
function coachTeaser(){if(!workouts.length)return '';const f=coachFindings().find(x=>x.lvl==='warn');if(!f||LS.get('gymlog.cteas',0)>Date.now())return '';
  return `<section class="panel cteaser beam"><img src="icon.svg" alt="" width="44" height="44"><div><b class="shiny">Coach Greg: ${esc(f.t)}</b><p class="small muted" style="margin:2px 0 0">${esc(f.b.split('. ')[0])}.</p></div><button class="btn" data-v="coach">Open</button></section>`}
function renderCoach(){
  const prog=LS.get('gymlog.program',null);
  if(S.cprog&&PROG[S.cprog]){const P=PROG[S.cprog],r=P.R();
    return `<button class="back" data-coach="progx">← Back</button><h1 style="margin:2px 0 4px">${esc(P.name)}</h1><p class="muted" style="margin:0 0 12px">${esc(P.days)}. ${esc(P.why)}</p>${Object.values(r).map(x=>`<section class="panel"><h2 style="margin:0 0 6px">${DAYS[x.day]}: ${esc(x.name)}</h2><ul class="cplan">${x.ex.map(e=>`<li><span>${esc(e.n)}</span><span class="small muted">${e.sets.length} sets${isAbs(e.n)?' · abs':''}</span></li>`).join('')}</ul></section>`).join('')}
    <p class="small muted">Your current plan and all your history are kept. Goals carry over because exercises keep their names. You can restore your previous plan from this screen anytime.</p><button class="btn full" data-coach="apply|${S.cprog}">Switch to this plan</button>`}
  const fs=coachFindings(),warn=fs.filter(f=>f.lvl==='warn'),nx=nextRoutine(),V2=volume(),src=V2.useAct?V2.act:V2.plan;
  const head=!workouts.length?'Log a few workouts and I\'ll start reading your numbers. For now I\'m checking your plan itself.':warn.length?`Top priority: ${warn[0].t.charAt(0).toLowerCase()+warn[0].t.slice(1)}.`:'You\'re on track. Keep beating last time on every lift.';
  let h=`<div class="chead"><img src="icon.svg" alt="" width="64" height="64"><div><h1 style="margin:0">Coach Greg</h1><p class="${warn.length?'shiny':''}" style="margin:2px 0 0">${esc(head)}</p></div></div>`;
  {const w28=workouts.filter(w=>w.start>=Date.now()-28*864e5).length,lifts=[...new Set(Object.values(R).flatMap(r=>r.ex.filter(e=>e.t==='w').map(e=>e.n)))],fc=lifts.map(forecast).filter(Boolean),up=fc.filter(x=>x.pm>=1).length,ws=weekStart(Date.now()),wk=workouts.filter(w=>w.start>=ws).length;
   h+=`<div class="bento"><div class="bt big">${ring(Math.min(w28,16),16,`<span data-count="${w28}">${w28}</span>`,96)}<span>Workouts, last 4 weeks</span></div><div class="bt"><b><span data-count="${up}">${up}</span><i>/${fc.length||lifts.length}</i></b><span>Lifts climbing</span></div><div class="bt"><b><span data-count="${wk}">${wk}</span><i>/${Object.keys(R).length}</i></b><span>Days this week</span></div></div>`}
  if(!LS.get('gymlog.onb',null)||LS.get('gymlog.onb').skipped)h+=`<ul class="group lrows"><li><button class="lrow" data-ob="open"><span class="li">${ic('spark')}</span><span class="rt"><b>Build a plan for me</b><small>Goal, days, equipment</small></span>${ic('chev',18)}</button></li></ul>`;
  h+=askGreg();
  if(prog&&LS.get('gymlog.trainerplan',null))h+=`<section class="panel"><b>You're on ${esc(PROG[prog]?PROG[prog].name:prog==='ai'?'a Coach Greg AI plan':'a Greggy plan')}</b><p class="small muted" style="margin:4px 0 10px">Your previous plan is saved.</p><button class="btn ghost" data-coach="restore">Restore previous plan</button></section>`;
  if(nx){const ex=nx.r.ex.filter(e=>e.t==='w'||e.t==='bw');
    h+=`<section class="panel"><h2 style="margin:0 0 2px">${nx.i===0?'Today':nx.i===1?'Tomorrow':DAYS[nx.r.day]}: ${esc(nx.r.name)}</h2><p class="small muted" style="margin:0 0 8px">Weights to aim for, from your last sessions.</p><ul class="cnext">${ex.map(e=>{const p=prevFor(e.n),g=goalCalc(e.n,e.t,p||e.sets.map(s=>({kg:s[0],reps:s[1]}))),fc=e.t==='w'?forecast(e.n):null,stk=stalled(e.n,e.t);
      return `<li><div><b>${esc(e.n)}</b><span class="small muted">${g?esc(g.why):'First time: pick a weight you can do 8–12 reps with.'}</span></div><div class="cgoal"><b>${g?esc(goalTxt(e.t,g)):'–'}</b>${stk?'<span class="tag warn">stuck</span>':fc&&fc.pm>=1?`<span class="tag up">+${Math.round(fc.pm)}%/mo</span>`:''}</div></li>`}).join('')}</ul><button class="btn full shim" data-start="${nx.rid}">Start ${esc(nx.r.name)}</button></section>`}
  h+=`<h2 style="margin:20px 0 8px">What to change</h2>`;
  const card=f=>{const ico=f.lvl==='warn'?'bolt':f.lvl==='good'?'check':'info',first=f.b.split('. ')[0].replace(/\.$/,'');return `<details class="panel cfr ${f.lvl}"><summary><span class="ci">${ic(ico,18)}</span><span class="rt"><b>${esc(f.t)}</b><small>${esc(first)}</small></span>${ic('chev',16)}</summary><div class="cdet"><p>${esc(f.b)}</p>${f.acts&&f.acts.length?`<div class="cacts">${f.acts.map(x=>`<button class="chip" data-coach="${esc(x.d)}">${esc(x.l)}</button>`).join('')}</div>`:''}${f.a?`<button class="btn full" data-coach="${esc(f.a.d)}" data-coachk="${esc(f.k)}">${esc(f.a.l)}</button>`:''}${f.lvl!=='good'?`<button class="lnk" data-coachx="${esc(f.k)}">Hide 2 weeks</button>`:''}</div></details>`};
  const top=S.callAll?fs:fs.slice(0,4);
  h+=fs.length?top.map(card).join('')+(fs.length>top.length?`<button class="btn ghost full" id="callall">Show ${fs.length-top.length} more</button>`:''):'<div class="empty">Nothing to change right now. Your volume, balance and progress all look good.</div>';
  {const D=mbData('wk'),G=Object.keys(TGT),ok=G.filter(g=>{const v=D.val[g]||0;return v>=TGT[g][0]&&v<=TGT[g][1]+2}).length;h+=`<ul class="group lrows"><li><button class="lrow" data-gop="over"><span class="li">${ic('muscle')}</span><span class="rt"><b>Sets per muscle</b><small>${ok} of ${G.length} muscles in range this week</small></span>${ic('chev',18)}</button></li></ul>`}
  const fcs=[...new Set(Object.values(R).flatMap(r=>r.ex.filter(e=>e.t==='w').map(e=>e.n)))].map(forecast).filter(x=>x&&Math.abs(x.pm)>=1).sort((a,b)=>b.pm-a.pm);
  if(fcs.length)h+=`<section class="panel"><h2 style="margin:0 0 2px">Strength forecast</h2><p class="small muted" style="margin:0 0 8px">Estimated max from your trend over the last sessions. If this pace holds:</p><ul class="cfc">${fcs.slice(0,8).map(x=>`<li><span>${esc(x.n)}</span>${x.u==='pin'?`<span class="small muted">plate mode</span>`:`<span class="small muted">${Math.round(x.now)} → <b class="ink">${Math.round(x.in8)} kg</b> in 8 wk</span>`}<b class="${x.pm>=1?'up':x.pm<=-1?'dn':''}">${x.pm>0?'+':''}${Math.round(x.pm)}%/mo</b></li>`).join('')}</ul></section>`;
  if(!prog)h+=`<section class="panel"><h2 style="margin:0 0 6px">Other plans</h2>${Object.entries(PROG).map(([k,P])=>`<button class="cprog" data-coach="prog|${k}"><b>${esc(P.name)}</b><span class="small muted">${esc(P.days)}. ${esc(P.why)}</span></button>`).join('')}</section>`;
  return h;
}
/* ---------- calendar ---------- */
function calendar(){
  const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+(S.calOff||0));const y=base.getFullYear(),m=base.getMonth(),nd=new Date(y,m+1,0).getDate(),lead=(base.getDay()+6)%7;
  const key=d=>`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,dk=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const by={};for(const w of workouts){const k=dk(w.start);(by[k]=by[k]||[]).push(w)}
  let cells='';for(let i=0;i<lead;i++)cells+='<span></span>';
  for(let d=1;d<=nd;d++){const k=key(d),ws=by[k]||[],t=k===today(),sel=S.calSel===k;
    cells+=`<button class="cday ${t?'td':''} ${sel?'sel':''} ${ws.length?'has':''}" ${ws.length?`data-calday="${k}"`:'disabled'} aria-label="${d}${ws.length?': '+ws.map(w=>w.name).join(', '):''}" style="${ws.length?`--c:${C[ws[0].col]||'var(--acc)'};--ci:${isLt(ws[0].col)?'#15171a':'#fff'}`:''}">${d}</button>`}
  const n=Object.keys(by).filter(k=>k.startsWith(key(1).slice(0,7))).length;
  let h=`<section class="panel cal"><div class="calhd"><button class="iconbtn" data-calm="-1" aria-label="Previous month">‹</button><b>${base.toLocaleDateString('en',{month:'long',year:'numeric'})}</b><span class="small muted">${n} day${n===1?'':'s'}</span><button class="iconbtn" data-calm="1" ${(S.calOff||0)>=0?'disabled':''} aria-label="Next month">›</button></div><div class="cgrid">${['M','T','W','T','F','S','S'].map(x=>`<span class="cw">${x}</span>`).join('')}${cells}</div>`;
  if(S.calSel&&by[S.calSel])h+=by[S.calSel].map(w=>`<div class="cdet"><b>${esc(w.name)}</b> <span class="small muted">${dstr(w.start)} · ${fmtT((w.end-w.start)/1000)}</span><button class="chip" data-wd="${esc(w.id)}" style="margin-left:8px">Open</button><ul>${w.ex.map(e=>`<li><span>${esc(e.n)}</span><span class="small">${e.sets.map(x=>esc(setTxt(e,x))).join(', ')}</span></li>`).join('')}</ul></div>`).join('');
  return h+'</section>';
}
/* ---------- monthly report ---------- */
const mKey=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const mName=k=>new Date(k+'-15T12:00').toLocaleDateString('en',{month:'long',year:'numeric'});
const prevMonth=()=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return mKey(d)};
function monthsList(){return [...new Set(workouts.map(w=>mKey(w.start)))].sort().reverse()}
function reportCard(){
  const pm=prevMonth();if(new Date().getDate()>7||LS.get('gymlog.rptseen','')===pm||!workouts.some(w=>mKey(w.start)===pm))return '';
  return `<section class="panel rptcard"><div><b>Your ${mName(pm).split(' ')[0]} report is ready</b><p class="small muted" style="margin:2px 0 0">Workouts, records, strength changes and body stats for last month.</p></div><button class="btn" data-rpt="${pm}">Open</button></section>`;
}
function renderReport(k){
  const ws=workouts.filter(w=>mKey(w.start)===k).sort((a,b)=>a.start-b.start);
  let h=`<button class="back" data-back="progress">← Back</button><h1 style="margin:2px 0 4px">${mName(k)}</h1><p class="muted small" style="margin:0 0 14px">Monthly report</p>`;
  if(!ws.length)return h+'<div class="empty">No workouts this month.</div>';
  const st=ws.reduce((a,w)=>{const x=stats(w);a.sets+=x.sets;a.vol+=x.vol;return a},{sets:0,vol:0});
  const nowD=new Date(),cur=nowD.getFullYear()===+k.slice(0,4)&&nowD.getMonth()+1===+k.slice(5),days=cur?nowD.getDate():new Date(+k.slice(0,4),+k.slice(5),0).getDate(),wks=Math.max(1,days/7);
  const absD=new Set(ws.filter(w=>w.ex.some(e=>isAbs(e.n))).map(w=>new Date(w.start).toDateString())).size,absGoal=Math.round(absDayTxt().length*wks);
  // records + strength change
  const recs=[],chg=[];const names=[...new Set(ws.flatMap(w=>w.ex.filter(e=>e.t==='w'||e.t==='bw').map(e=>e.n)))];
  for(const n of names){const all=workouts.filter(w=>!w.deload).map(w=>({w,e:w.ex.find(e=>e.n===n)})).filter(x=>x.e&&x.e.sets.length).sort((a,b)=>a.w.start-b.w.start);
    const t=all[0].e.t,u=x=>x.e.u||'kg',inM=all.filter(x=>mKey(x.w.start)===k);if(!inM.length)continue;
    const before=all.filter(x=>x.w.start<inM[0].w.start&&u(x)===u(inM.at(-1)));const best0=Math.max(0,...before.map(x=>score(t,topSet(t,x.e.sets))));
    const last=inM.filter(x=>u(x)===u(inM.at(-1))),bestM=last.reduce((a,x)=>{const ts=topSet(t,x.e.sets);return !a||score(t,ts)>score(t,a.ts)?{ts,e:x.e}:a},null);
    if(bestM&&before.length&&score(t,bestM.ts)>best0+0.001)recs.push(`<li><span>${esc(n)}</span><b>${esc(setTxt(bestM.e,bestM.ts))}</b></li>`);
    const ref=before.length?before.at(-1):last[0],a0=score(t,topSet(t,ref.e.sets)),a1=score(t,topSet(t,last.at(-1).e.sets));
    if(ref!==last.at(-1)&&a0>0)chg.push({n,p:Math.round((a1-a0)/a0*100),from:setTxt(ref.e,topSet(t,ref.e.sets)),to:setTxt(last.at(-1).e,topSet(t,last.at(-1).e.sets))})}
  chg.sort((a,b)=>b.p-a.p);
  const bw=S.bw.filter(x=>x.d.startsWith(k)),ms=MEAS.filter(x=>x.d.startsWith(k));
  const mus={};for(const w of ws)for(const e of w.ex){const m=F[e.n]?F[e.n].m:null;if(m&&m!=='cardio')mus[m]=(mus[m]||0)+e.sets.length}
  const mr=Object.entries(mus).sort((a,b)=>b[1]-a[1]),mx=Math.max(1,...mr.map(x=>x[1]));
  const up=chg.filter(x=>x.p>0).length,pace=ws.length/wks,verdict=cur?(pace>=4?`Strong start: ${ws.length} workouts so far.`:pace>=2.5?`Steady so far: ${ws.length} workouts this month.`:`Slow start: ${ws.length} workouts so far. Aim for 4 a week.`):pace>=4?`Strong month: ${ws.length} workouts.`:pace>=2.5?`Decent month: ${ws.length} workouts.`:`Light month: ${ws.length} workouts. Aim for 4+ a week.`;
  h+=`<div class="figs"><div><div class="muted small">Workouts</div><div class="big">${ws.length}</div><div class="small muted">${(ws.length/wks).toFixed(1)} a week</div></div><div><div class="muted small">Records</div><div class="big" style="color:#f5c542">${recs.length}</div></div><div><div class="muted small">Sets</div><div class="big">${st.sets}</div></div>${absGoal?`<div><div class="muted small">Abs days</div><div class="big">${absD}<span class="small muted"> / ${absGoal}</span></div></div>`:''}</div>
  <p class="coach">${esc(verdict)} ${chg.length?`You got stronger on ${up} of ${chg.length} lifts.`:''}</p>`;
  if(chg.length)h+=`<section class="panel"><h2>Strength change</h2><ul class="rchg">${chg.slice(0,10).map(x=>`<li><span>${esc(x.n)}</span><span class="small muted">${esc(x.from)} → ${esc(x.to)}</span><b class="${x.p>0?'up':x.p<0?'dn':''}">${x.p>0?'+':''}${x.p}%</b></li>`).join('')}</ul></section>`;
  if(recs.length)h+=`<section class="panel"><h2>New records</h2><ul class="rrec">${recs.join('')}</ul></section>`;
  if(mr.length)h+=`<section class="panel"><h2>Sets per muscle</h2><div class="rmus">${mr.map(([m,n])=>`<div><span>${esc(m[0].toUpperCase()+m.slice(1))}</span><i style="--w:${n/mx*100}%"></i><b>${n}</b></div>`).join('')}</div></section>`;
  if(bw.length>1||ms.length){h+=`<section class="panel"><h2>Body</h2><ul class="rrec">`;
    if(bw.length>1){const dlt=r1(bw.at(-1).kg-bw[0].kg);h+=`<li><span>Weight</span><b>${bw[0].kg} → ${bw.at(-1).kg} kg <span class="small ${dlt>0?'up':dlt<0?'dn':''}">(${dlt>0?'+':''}${dlt})</span></b></li>`}
    for(const [mk,l] of MK){const v=ms.filter(x=>x[mk]!=null);if(v.length)h+=`<li><span>${l}</span><b>${v[0][mk]}${v.length>1?` → ${v.at(-1)[mk]}`:''} cm</b></li>`}
    h+='</ul></section>'}
  return h;
}

/* ---------- actions ---------- */
let saveT=null;
function persistDraft(){clearTimeout(saveT);saveT=setTimeout(()=>LS.set('gymlog.active',S.active),250)}
function start(id){armAbs=false;armFin=false;
  if(!S.active&&id!=='quick'&&SET.ready&&!RD[today()]&&R[id]&&R[id].ex.some(e=>e.t==='w'||e.t==='bw')){S.rdFor=id;S.rq={};go('ready');return}
  if(S.active&&S.active.rid!==id){msg='Finish or discard the current workout first.';go('workout');return}
  if(!S.active)S.active=newSession(id);
  msg='';persistDraft();keepAwake(true);go('workout');
}
function finish(){
  const a=S.active;
  const ex=a.ex.map(e=>({n:e.n,t:e.t,...(e.t==='w'?{u:e.u||curU(e.n)}:{}),sets:e.sets.filter(s=>s.done).map(s=>({kg:s.kg===''?null:+s.kg,reps:s.reps===''?null:+s.reps,...(s.f?{f:s.f}:{}),...(s.rir!=null?{rir:s.rir}:{}),...(s.ty?{ty:s.ty}:{}),...(s.pr?{pr:1}:{})}))})).filter(e=>e.sets.length);
  if(!ex.length){msg='Tick at least one set as done before finishing.';render();return}
  if(R[a.rid]&&R[a.rid].abs&&!ex.some(e=>isAbs(e.n))&&!armAbs){armAbs=true;msg='Abs are in the plan today and none are ticked yet. Do them now, or tap Finish again to finish anyway.';render();window.scrollTo({top:0,behavior:'smooth'});vib([30,60,30]);return}
  {const tot=a.ex.reduce((x,e)=>x+e.sets.length,0),dn=a.ex.reduce((x,e)=>x+e.sets.filter(s=>s.done).length,0);
   if(dn<tot&&dn/tot<0.6&&!armFin){armFin=true;msg=`You logged ${dn} of ${tot} sets. Keep going, or tap Finish again to save what you did.`;render();window.scrollTo({top:0,behavior:'smooth'});vib([30,60,30]);return}}
  armAbs=false;armFin=false;
  const w={id:a.id,rid:a.rid,name:a.name,col:a.col,start:a.start,end:Date.now(),ex};if(deloadOn())w.deload=true;
  S.sumW=w;S._celebrate=false;
  S.active=null;S.rest=null;msg='';LS.set('gymlog.active',null);LS.set('gymlog.rest',null);keepAwake(false);
  go('summary',()=>{workouts=[w,...workouts.filter(x=>x.id!==w.id)].sort((a,b)=>b.start-a.start);LS.set('gymlog.workouts',workouts)});
}

document.addEventListener('click',ev=>{
  const b=ev.target.closest('button,[data-close]');if(!b)return;
  const a=S.active,d=b.dataset;
  if(d.close){closeSheet();return}
  if(d.tab&&S.sheet){S.sheet.tab=d.tab;renderSheet();return}
  if(d.xall&&S.sheet){const sc=document.querySelector('.sheet')?.scrollTop||0;S.sheet.all=1;renderSheet();const sh=document.querySelector('.sheet');if(sh)sh.scrollTop=sc;return}
      if(d.form){openSheet(d.form,'form');return}
  if(d.prog){openSheet(d.prog,bestOf(d.prog)?'progress':'form');return}
  if(d.back){const id=d.bpv;back(d.back,id?()=>{S.pv=id}:null);return}
  if(d.v){armDel=null;armDiscard=false;go(d.v);return}
  if(d.pv){armReset=false;armEd=null;go('preview',()=>{S.pv=d.pv;S.pvSrc=d.src||(S.view==='edit'?S.pvSrc:'week')});return}
  if(d.ptab){if(normT(S.ptab)===d.ptab)return;S.ptab=d.ptab;render();scrollTo(0,0);history.replaceState({...hs(),ptab:S.ptab},'');return}
  if(d.wtab){if(S.wtab===d.wtab)return;S.wtab=d.wtab;render();scrollTo(0,0);history.replaceState({...hs(),wtab:S.wtab},'');return}
  if(d.hv){if((S.hv||'list')===d.hv)return;S.hv=d.hv;render();scrollTo(0,0);return}
  if(d.xg!=null){(S.pex=S.pex||{g:'',sort:'recent'}).g=d.xg;render();return}
  if(d.xs){(S.pex=S.pex||{g:'',sort:'recent'}).sort=d.xs;render();return}
  if(d.mbm){if(d.mbm==='avg'&&histSpan()<28){const l=Math.max(1,Math.ceil(28-histSpan()));toast(workouts.length?`4-week average unlocks after 4 weeks of logging. ${l} day${l>1?'s':''} to go.`:'4-week average unlocks after 4 weeks of logging.');return}(S.mb=S.mb||{}).mode=d.mbm;S.mb.open=null;render();return}
  if(d.mbo){const M=S.mb=S.mb||{mode:'wk'};M.open=M.open===d.mbo?null:d.mbo;render();return}
  if(d.wd){go('wdet',()=>{S.wd=d.wd});return}
  if(d.lxt){LX().target=d.lxt;go('library');return}
  if(d.wgo){const [k,v]=d.wgo.split('|');
    if(k==='progs'){S.wprog=!S.wprog;render();return}
    if(k==='prog'&&PROG[v]){S.cprogFrom='workout';go('coach',()=>{S.cprog=v});return}
    if(k==='ask'){go('coach');setTimeout(()=>{const q=$('askq');if(q){q.scrollIntoView({block:'center'});q.focus({preventScroll:true})}},120);return}}
  if(d.edit){armReset=false;armEd=null;go('edit',()=>{S.ed=d.edit;S.edSrc=S.view==='preview'?S.pvSrc:'me'});return}
  if(S.view==='edit'&&R[S.ed]){const r=R[S.ed];
    if(d.em){const [i,dd]=d.em.split('|').map(Number),j=i+dd;if(j<0||j>=r.ex.length)return;[r.ex[i],r.ex[j]]=[r.ex[j],r.ex[i]];armEd=null;saveR();render();return}
    if(d.es){const [i,dd]=d.es.split('|').map(Number),e=r.ex[i];if(dd>0&&e.sets.length<6)e.sets.push(e.t==='time'?[null,45]:[null,null]);if(dd<0&&e.sets.length>1)e.sets.pop();saveR();render();return}
    if(d.ed){const i=+d.ed;if(armEd!==i){armEd=i;render();return}armEd=null;r.ex.splice(i,1);saveR();render();toast('Removed');return}
    if(b.id==='edadd'){const v=$('edname').value.trim();if(!v)return;const tp=TYPE[v]||{n:v,t:'w',rest:90,sets:[[null,null],[null,null]],note:''};r.ex.push(JSON.parse(JSON.stringify({...tp,n:v,sets:tp.sets.map(x=>[null,x[1]&&tp.t!=='w'&&tp.t!=='bw'?x[1]:null])})));saveR();render();toast('Added '+v);return}
    if(b.id==='edreset'){if(!armReset){armReset=true;render();return}armReset=false;if(!DEF[S.ed])return;R[S.ed]=JSON.parse(JSON.stringify(DEF[S.ed]));saveR();render();toast('Reset to the original plan');return}
  }
  if(d.start){start(d.start);return}
  if(d.chk&&a){const [ei,si]=d.chk.split('-').map(Number),e=a.ex[ei],s=e.sets[si];
    if(!s.done){const g=e.goal,pk=g&&g.kg!=null?g.kg:e.prev[si]?.kg,pr=g&&si===0?g.reps:e.prev[si]?.reps;if(s.kg===''&&pk!=null&&(e.t==='w'||e.t==='bw'))s.kg=String(pk);if(s.reps===''&&pr!=null)s.reps=String(pr)}
    s.done=!s.done;vib(12);s.pr=false;s.f=undefined;delete s.rir;S.askF=null;if(s.done&&SET.voice)voiceUnlock();if(s.done){const pv=e.sets.filter((x,i)=>i!==si&&x.done&&x.at).map(x=>x.at).sort().pop();s.at=Date.now();if(pv&&e.t!=='steps'){const r=Math.round((s.at-pv)/1000)-30;if(r>=20&&r<=600){const L=LS.get('gymlog.restlog',{});L[e.n]=[...(L[e.n]||[]),r].slice(-8);LS.set('gymlog.restlog',L)}}}else delete s.at;if(s.done&&(e.t==='w'||e.t==='bw')&&!deloadOn()&&!LS.get('gymlog.ftip',false)){LS.set('gymlog.ftip',true);setTimeout(()=>toast('Sets count as to failure. Stopped early? Tap the set number.'),700)}
    if(s.done&&s.ty!=='w'&&(e.t==='w'||e.t==='bw')&&s.reps!==''){const num=x=>({kg:x.kg===''?null:+x.kg,reps:x.reps===''?null:+x.reps}),cur=num(s),hist=sessions(e.n);
      if(hist.length){const best=Math.max(...hist.map(x=>score(e.t,topSet(e.t,x.e.sets)))),today=Math.max(0,...e.sets.filter((x,i)=>i!==si&&x.pr).map(x=>score(e.t,num(x)))),sc=score(e.t,cur);
        if(sc>best+0.001&&sc>today+0.001){s.pr=true;setTimeout(()=>{toast('New record: '+setTxt(e,cur)+' on '+e.n);confetti();say('New record! '+e.n+', '+sayTxt(e,cur))},60)}}}
    const ssA=s.done&&e.ss&&a.ex[ei+1]&&a.ex[ei+1].sets.some(x=>!x.done);
    const nxs=e.sets[si+1],rs=s.ty==='w'?Math.min(60,e.rest||60):e.rest;
    if(s.done&&rs&&!ssA&&!(nxs&&!nxs.done&&nxs.ty==='d')){S.rest={end:Date.now()+rs*1000,total:rs};LS.set('gymlog.rest',S.rest);armRest();try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(x){}}
    persistDraft();render();
    if(s.done){const nx=a.ex[ei+1],pv=a.ex[ei-1];if(ssA)setTimeout(()=>carGo(ei+1,true),350);else if(pv&&pv.ss&&pv.sets.some(x=>!x.done))setTimeout(()=>carGo(ei-1,true),350)}
    return}
  if(d.add&&a){const e=a.ex[+d.add],l=e.sets[e.sets.length-1];e.sets.push({kg:l?l.kg:'',reps:l?l.reps:'',done:false});persistDraft();render();return}
  if(d.rmset&&a){a.ex[+d.rmset].sets.pop();persistDraft();render();return}
  if(d.rmex&&a){if(!b.classList.contains('armed')){b.classList.add('armed');b.textContent='Tap again to remove';return}a.ex.splice(+d.rmex,1);S.swap=null;persistDraft();render();return}
  if(d.swap&&a){S.swap=S.swap===+d.swap?null:+d.swap;render();return}
  if(d.eqm&&a){const [i,m]=d.eqm.split('|'),e=a.ex[+i];EQ[e.n]=Object.assign({},EQ[e.n],{mode:m});LS.set('gymlog.eq',EQ);e.u=m;const ns=exState(e.n,e.t,e.rest,e.note,null);e.prev=ns.prev;e.goal=ns.goal;for(const x of e.sets)if(!x.done)x.kg='';persistDraft();render();toast(m==='pin'?e.n+': counting plates now':e.n+': back to kg');return}
  if(d.eqs&&a){const [i,v]=d.eqs.split('|'),e=a.ex[+i];EQ[e.n]=Object.assign({},EQ[e.n],{step:+v});LS.set('gymlog.eq',EQ);e.goal=goalCalc(e.n,e.t,e.prev);persistDraft();render();return}
  if(d.sm&&a){S.askF=S.askF===d.sm?null:d.sm;vib(6);render();return}
  if(d.sty&&a){const [ei,si,k]=d.sty.split('-'),x=a.ex[+ei].sets[+si];if(k==='n')delete x.ty;else x.ty=k;if(k==='w'){x.pr=false;delete x.rir}persistDraft();vib(8);render();return}
  if(d.rir&&a){const [ei,si,k]=d.rir.split('-').map(Number),x=a.ex[ei].sets[si];x.rir=k;x.f=k===0?'f':k<=2?'r':undefined;if(x.f===undefined)delete x.f;S.askF=null;persistDraft();vib(8);render();toast(`Set ${si+1}: ${k===0?'to failure':(k>=3?'3+':k)+' reps left'}`);return}
  if(d.drop&&a){const e=a.ex[+d.drop],l=e.sets[e.sets.length-1];e.sets.push({kg:String(Math.max(0,roundTo(e.n,(+l.kg||0)*0.8))),reps:'',done:false,ty:'d'});if(S.rest){S.rest=null;LS.set('gymlog.rest',null);renderRest()}persistDraft();vib(8);render();toast('Drop set added at about 80% weight');return}
  if(d.rl&&a){const [ei,si]=d.rl.split('-').map(Number),x=a.ex[ei].sets[si];x.f=x.f==='r'?undefined:'r';vib(8);persistDraft();render();toast(x.f?'Set '+(si+1)+': stopped with reps left':'Set '+(si+1)+': to failure');return}
  if(d.ef&&a){const [ei,si,f]=d.ef.split('-');const st=a.ex[+ei].sets[+si];st.f=f;S.askF=null;persistDraft();vib(8);render();return}
  if(d.noteed!=null&&a){S.noteEd=+d.noteed;S.swap=null;render();const n=$('noteinp');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}return}
  if(d.notesave!=null&&a){const n=a.ex[+d.notesave].n,v=$('noteinp').value.trim();if(v)NOTES[n]=v;else delete NOTES[n];LS.set('gymlog.notes',NOTES);S.noteEd=null;render();toast(v?'Note saved for next time':'Note removed');return}
  if(d.swapto&&a){{const [i0,n0]=d.swapto.split('|'),o=a.ex[+i0].n,SW=LS.get('gymlog.swaps',{});SW[o]=SW[o]||{};SW[o][n0]=(SW[o][n0]||0)+1;LS.set('gymlog.swaps',SW)}const [i,n]=d.swapto.split('|'),tp=TYPE[n]||{t:'w',rest:90,sets:[[null,null],[null,null]]};a.ex[+i]=exState(n,tp.t,tp.rest,tp.note||'',tp.sets);S.swap=null;persistDraft();render();toast('Swapped to '+n);return}
  if(b.id==='addex'&&a){const v=$('newex').value.trim();if(!v)return;const tp=TYPE[v]||{t:'w',rest:90,sets:[[null,null],[null,null]]};a.ex.push(exState(v,tp.t,tp.rest,tp.note||'',tp.sets));S.fi=a.ex.length-1;S._carT=Date.now();persistDraft();render();window.scrollTo({top:0,behavior:'smooth'});return}
  if(b.id==='finish'&&a){finish();return}
  if(b.id==='discard'&&a){if(!armDiscard){armDiscard=true;render();return}armDiscard=false;S.active=null;S.rest=null;msg='';LS.set('gymlog.active',null);LS.set('gymlog.rest',null);keepAwake(false);go('week');return}
  if(d.del){if(armDel!==d.del){armDel=d.del;render();return}armDel=null;workouts=workouts.filter(w=>w.id!==d.del);LS.set('gymlog.workouts',workouts);if(S.view==='wdet'){back('progress');return}render();return}
  if(d.r&&S.rest){if(d.r==='skip')S.rest=null;else{S.rest.end+=+d.r*1000;S.rest.total=Math.max(S.rest.total,(S.rest.end-Date.now())/1000)}LS.set('gymlog.rest',S.rest);renderRest();return}
  if(b.id==='sumdone'){go('week',()=>{S.sumW=null});return}
  if(b.id==='savebw'){const v=parseFloat($('bw').value);if(!(v>25&&v<300)){toast('Enter your weight in kg');return}S.bw=[...S.bw.filter(x=>x.d!==today()),{d:today(),kg:v}].sort((x,y)=>x.d<y.d?-1:1);S.profile.weight=v;LS.set('gymlog.bw',S.bw);LS.set('gymlog.profile',S.profile);render();toast('Weight logged');return}
  if(b.id==='savebk'){saveBackup();return}
  if(b.id==='sendwk'){sendWeek();return}
  if(b.id==='callall'){S.callAll=true;render();return}
  if(d.coach){const [ty,...p]=d.coach.split('|');
    if(ty==='addset'){const e=R[p[0]]&&R[p[0]].ex.find(x=>x.n===p[1]);if(e){e.sets.push(e.t==='time'?[null,45]:[null,null]);saveR();toast(`${p[1]}: ${e.sets.length} sets on ${R[p[0]].name} from now on`)}}
    else if(ty==='rmset'){const e=R[p[0]]&&R[p[0]].ex.find(x=>x.n===p[1]);if(e&&e.sets.length>1){e.sets.pop();saveR();toast(`${p[1]}: ${e.sets.length} sets from now on`)}}
    else if(ty==='swap'){const r=R[p[0]],i=r?r.ex.findIndex(x=>x.n===p[1]):-1;if(i>=0){const tp=TYPE[p[2]];r.ex[i]=Object.assign({},r.ex[i],{n:p[2],t:tp?tp.t:r.ex[i].t,note:''});saveR();toast(`${r.name}: ${p[1]} → ${p[2]}`)}}
    else if(ty==='addex'){const r=R[p[0]];if(r&&!r.ex.some(x=>x.n===p[1])){const ne=mkE(p[1]),ai=r.ex.findIndex(x=>isAbs(x.n));if(ai>=0)r.ex.splice(ai,0,ne);else r.ex.push(ne);TYPE[p[1]]=TYPE[p[1]]||ne;saveR();toast(`Added ${p[1]} to ${r.name}`)}}
    else if(ty==='deload'){DL.until=Date.now()+7*864e5;LS.set('gymlog.deload',DL);toast('Deload week started')}
    else if(ty==='prog'){S.cprog=p[0];render();window.scrollTo(0,0);return}
    else if(ty==='progx'){S.cprog=null;if(S.cprogFrom){S.cprogFrom=null;go('workout');return}render();return}
    else if(ty==='apply'){const P=PROG[p[0]];if(!P)return;if(!applyPlan(p[0],P.R()))return;toast(`Switched to ${P.name}`);if(S.cprogFrom){S.cprogFrom=null;S.cprog=null;go('workout');return}window.scrollTo(0,0)}
    else if(ty==='restore'){if(S.active){toast('Finish or discard your current workout first');return}const tp=LS.get('gymlog.trainerplan',null);if(tp){for(const k of Object.keys(R))delete R[k];Object.assign(R,tp);localStorage.removeItem('gymlog.program');localStorage.removeItem('gymlog.trainerplan');localStorage.removeItem('gymlog.tgt');syncTgt();saveR();toast('Previous plan restored')}}
    if(d.coachk&&ty!=='prog'){const D=LS.get('gymlog.coachdis',{});D[d.coachk]=Date.now()+21*864e5;LS.set('gymlog.coachdis',D)}
    render();return}
  if(d.coachx){const D=LS.get('gymlog.coachdis',{});D[d.coachx]=Date.now()+14*864e5;LS.set('gymlog.coachdis',D);render();toast('Hidden for 2 weeks');return}
  if(d.calm){S.calOff=Math.min(0,(S.calOff||0)+ +d.calm);S.calSel=null;render();return}
  if(d.calday){S.calSel=S.calSel===d.calday?null:d.calday;render();return}
  if(d.rpt){S.rm=d.rpt;if(d.rpt===prevMonth())LS.set('gymlog.rptseen',d.rpt);go('report');return}
  if(d.rq){const [k,v]=d.rq.split('|');S.rq[k]=+v;vib(8);render();return}
  if(b.id==='rqgo'||b.id==='rqskip'){RD[today()]=b.id==='rqskip'?{skip:1}:{...S.rq};const ks=Object.keys(RD).sort();if(ks.length>60)for(const k of ks.slice(0,ks.length-60))delete RD[k];LS.set('gymlog.ready',RD);start(S.rdFor);return}
  if(b.id==='finish2'&&S.active){finish();return}
  if(d.fi!=null&&S.active){carGo(+d.fi,true);const c=$('fcar');if(c&&c.getBoundingClientRect().top<0)window.scrollTo({top:0,behavior:reduced?'auto':'smooth'});return}
  if(d.ssx!=null&&a){const i=+d.ssx,e=a.ex[i];e.ss=!e.ss;if(e.ss&&a.ex[i+1])a.ex[i+1].ss=false;const rr=R[a.rid];if(rr){const re=rr.ex.find(x=>x.n===e.n);if(re){if(e.ss)re.ss=true;else delete re.ss;saveR()}}S.swap=null;persistDraft();render();toast(e.ss?`Superset: ${e.n} + ${a.ex[i+1].n}`:'Superset removed');return}
  if(d.restuse&&a){const [i,v]=d.restuse.split('|'),e=a.ex[+i];EQ[e.n]=Object.assign({},EQ[e.n],{rest:+v});LS.set('gymlog.eq',EQ);e.rest=+v;persistDraft();render();toast(`${e.n}: rest set to ${mmss(+v)}`);return}
  if(d.same&&a){const [i,j]=d.same.split('|').map(Number),e=a.ex[i],p=e.sets[j-1],x=e.sets[j];x.kg=p.kg;x.reps=p.reps;vib(8);persistDraft();render();return}
  if(d.step&&S.active){if(stepHeld){stepHeld=false;return}const [ei,si,f,st]=d.step.split('|'),e=S.active.ex[+ei],x=e.sets[+si];const cur=x[f]!==''?+x[f]:(+phVal(e,+si,f)||0);x[f]=String(Math.max(0,Math.round((cur+ +st)*100)/100));vib(6);persistDraft();render();return}
  if(d.wg){S.profile.goal=d.wg;LS.set('gymlog.profile',S.profile);render();return}
  if(b.id==='sharecard'&&S.sumW){b.disabled=true;shareCard(S.sumW).finally(()=>{b.disabled=false});return}
  if(d.go){go(d.go);return}
  if(d.gop){S.ptab=d.gop;go('progress');return}
  if(d.pose){S.pose=d.pose;S.phSel=[];armPh=null;render();return}
  if(d.ph){const i=S.phSel.indexOf(d.ph);if(i>=0)S.phSel.splice(i,1);else{S.phSel.push(d.ph);if(S.phSel.length>2)S.phSel.shift()}armPh=null;fillPhotos();return}
  if(d.phdel){if(armPh!==d.phdel){armPh=d.phdel;fillPhotos();return}armPh=null;phTx(st=>st.delete(d.phdel)).then(()=>{S.phSel=[];toast('Photo deleted');fillPhotos()});return}
  if(b.id==='savemeas'){const o={d:today()};let any=false;for(const [k] of MK){const v=parseFloat($('m-'+k).value);if(v>10&&v<250){o[k]=v;any=true}}if(!any){toast('Enter at least one measurement');return}
    const old=MEAS.find(m=>m.d===o.d);MEAS=[...MEAS.filter(m=>m.d!==o.d),Object.assign({},old,o)].sort((a,b)=>a.d<b.d?-1:1);LS.set('gymlog.meas',MEAS);render();toast('Measurements saved');return}
  if(b.id==='dlstart'){DL.until=Date.now()+7*864e5;LS.set('gymlog.deload',DL);toast('Deload week started');render();return}
  if(b.id==='dlsnooze'){DL.snooze=Date.now()+7*864e5;LS.set('gymlog.deload',DL);render();return}
  if(b.id==='dlend'){DL.until=0;DL.last=Date.now();LS.set('gymlog.deload',DL);toast('Back to normal training');render();return}
  if(b.id==='bklater'){LS.set('gymlog.bksnooze',Date.now()+3*864e5);render();return}
  if(b.id==='copybk'){const t=JSON.stringify(fullBackup());navigator.clipboard.writeText(t).then(()=>{b.textContent='Copied';markBk()},()=>{$('restore').value=t;$('restore').closest('details').open=true;b.textContent='Copy the text below'});return}
  if(b.id==='dlbk'){markBk();const url=URL.createObjectURL(new Blob([JSON.stringify(fullBackup())],{type:'application/json'})),l=document.createElement('a');l.href=url;l.download='greggy-backup-'+today()+'.json';l.click();setTimeout(()=>URL.revokeObjectURL(url),2000);return}
  if(b.id==='dorestore'){restore();return}
});
document.addEventListener('click',ev=>{const g=ev.target.closest&&ev.target.closest('.mz');if(!g)return;
  for(const x of document.querySelectorAll('.mz.sel'))x.classList.remove('sel');const same=g.dataset.mz,n=+g.dataset.n;
  for(const x of document.querySelectorAll('.mz'))if(x.dataset.mz===same)x.classList.add('sel');
  const c=$('mzcap');if(c)c.innerHTML=`<b>${esc(same)}</b> · ${n} set${n===1?'':'s'} this week${n<6?' · aim for 10 to 20':n>20?' · plenty':''}`});
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.id==='cmpr'){const v=t.value;$('cmptop').style.clipPath=`inset(0 0 0 ${v}%)`;$('cmpline').style.left=v+'%';return}
  if(t.dataset.f&&S.active){S.active.ex[+t.dataset.e].sets[+t.dataset.s][t.dataset.f]=t.value;persistDraft();return}
  if(t.id==='bw'){const v=parseFloat(t.value);$('kcal').textContent=v>25?Math.round(v*33).toLocaleString()+' kcal':'–'}
});
document.addEventListener('change',ev=>{
  const t=ev.target;
  if(t.id==='phfile'&&t.files[0]){const f=t.files[0];toast('Saving photo…');shrink(f).then(blob=>phTx(st=>st.put({id:'p'+Date.now(),at:Date.now(),pose:S.pose,blob}))).then(()=>{toast('Photo saved');fillPhotos()}).catch(()=>toast('Could not save that photo'));return}
  if(t.dataset.xsort!=null){(S.pex=S.pex||{g:'',sort:'recent'}).sort=t.value;render();return}
  if(t.id==='rsfile'&&t.files[0]){t.files[0].text().then(x=>{$('restore').value=x;restore()});return}
  if(t.id==='obrsfile'&&t.files[0]){t.files[0].text().then(x=>{if(restore(x)&&Object.keys(R).length){S.ob=null;go('week')}});return}
  if(t.dataset.er!=null&&R[S.ed]){R[S.ed].ex[+t.dataset.er].rest=+t.value;saveR();return}
  if(t.dataset.set){SET[t.dataset.set]=t.checked;LS.set('gymlog.settings',SET);if(t.dataset.set==='notify'&&t.checked){if(!('Notification' in window)){toast('This phone does not support alerts');t.checked=SET.notify=false;LS.set('gymlog.settings',SET)}else Notification.requestPermission().then(p=>{if(p!=='granted'){toast('Alerts are blocked. Allow notifications for this app in phone settings.');SET.notify=false;LS.set('gymlog.settings',SET);render()}else toast('You will get an alert when rest ends')})}return}
  if(t.id==='rday'&&R[S.ed]){const d=+t.value,o=Object.entries(R).find(([k,x])=>k!==S.ed&&x.day===d);R[S.ed].day=d;saveR();toast(o?`Moved to ${DAYS[d]} (${o[1].name} is also on that day)`:'Moved to '+DAYS[d]);return}
  if(t.id==='rname'&&R[S.ed]){const v=t.value.trim();if(v){R[S.ed].name=v;saveR();toast('Renamed')}return}
});
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.id==='noteinp')document.querySelector('[data-notesave]').click();if(ev.key==='Escape'&&S.fsOpen)fsClose();else if(ev.key==='Escape'&&S.sheet)closeSheet()});
setInterval(()=>{const c=$('clock')||$('miniclock');if(c&&S.active)c.textContent=fmtT((Date.now()-S.active.start)/1000);if(S.rest)renderRest()},1000);

{const pr=LS.get('gymlog.program',null),oa=(LS.get('gymlog.onb',null)||{}).a;if(pr&&!LS.get('gymlog.tgt',null)){const t=profTgt(oa);if(t)LS.set('gymlog.tgt',{v:t,by:'answers',at:Date.now()})}syncTgt()}
if(!LS.get('gymlog.onb',null)&&!workouts.length&&!localStorage.getItem('gymlog.routines')&&!S.active){S.ob=newOb();S.view='onboard'}
history.replaceState({v:'week',d:0},'');if(S.view!=='week')history.pushState({v:S.view,d:1},'');
render();
if(S.active)keepAwake(true);
{const qa=new URLSearchParams(location.search).get('a');if(qa){history.replaceState(history.state,'',location.pathname);
  if(qa==='start'){if(S.active)go('workout');else{const t=byDay(new Date().getDay());if(t)start(t[0]);else go('week')}}
  else if(qa==='coach')go('coach');
  else if(qa==='bw'){go('me');setTimeout(()=>{const b=$('bw');if(b){b.scrollIntoView({block:'center'});b.focus()}},500)}}}
if('serviceWorker' in navigator&&location.protocol==='https:'){
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{const up=()=>reg.update().catch(()=>{});up();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')up()})}).catch(()=>{});
  let had=!!navigator.serviceWorker.controller,reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had){had=true;return}if(reloaded)return;reloaded=true;persistDraft&&LS.set('gymlog.active',S.active);location.reload()});
}
let deferred=null;
addEventListener('beforeinstallprompt',e=>e.preventDefault());
})();
