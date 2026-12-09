'use strict';
(() => {
const {R,F,V,ALT,BAR}=window.GYM;
const C={red:'var(--red)',blue:'var(--blue)',yellow:'var(--yellow)',green:'var(--green)',orange:'var(--orange)',char:'var(--char)'};
const HEX={red:'#d7262e',blue:'#1f5fbf',yellow:'#f2b705',green:'#1f9a54',orange:'#e8651a',char:'#3a3f46'};
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const TYPE={};for(const r of Object.values(R))for(const e of r.ex)if(!TYPE[e.n])TYPE[e.n]=e;
const byDay=d=>Object.entries(R).find(([,r])=>r.day===d);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const DEF=JSON.parse(JSON.stringify(R));
{const sv=LS.get('gymlog.routines',null);if(sv&&LS.get('gymlog.program',null)){for(const k of Object.keys(R))delete R[k];Object.assign(R,sv)}else if(sv)for(const k of Object.keys(R))if(sv[k]&&Array.isArray(sv[k].ex))R[k]=sv[k]}
for(const r of Object.values(R))for(const e of r.ex)if(!TYPE[e.n])TYPE[e.n]=e;
const saveR=()=>LS.set('gymlog.routines',R);
if(!LS.get('gymlog.nohevy',false)&&!LS.get('gymlog.program',null)){for(const k of Object.keys(R))for(const e of R[k].ex)if(e.t==='w'||e.t==='bw')e.sets=e.sets.map(()=>[null,null]);if(LS.get('gymlog.routines',null))saveR();LS.set('gymlog.nohevy',true)}
if(!LS.get('gymlog.absmig2',false)&&!LS.get('gymlog.program',null)){const ab=n=>(F[n]&&F[n].m==='abdominals')||/crunch|leg raise|plank/i.test(n);
  for(const k of Object.keys(R)){const want=!!DEF[k]&&!!DEF[k].abs;if(!!R[k].abs===want)continue;R[k].abs=want;
    if(!want)R[k].ex=R[k].ex.filter(e=>!ab(e.n));else if(!R[k].ex.some(e=>ab(e.n)))R[k].ex.push(...JSON.parse(JSON.stringify(DEF[k].ex.filter(e=>ab(e.n)))))}
  if(LS.get('gymlog.routines',null))saveR();LS.set('gymlog.absmig2',true)}
const absDayTxt=(long)=>Object.values(R).filter(r=>r.abs).sort((a,b)=>((a.day+6)%7)-((b.day+6)%7)).map(r=>long?DAYS[r.day]:DAYS[r.day].slice(0,3));
const SET=Object.assign({sound:true,vibe:true,awake:true,ready:true,focus:false},LS.get('gymlog.settings',{}));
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
const APPV=20;
let RD=LS.get('gymlog.ready',{});S.rq={};S.fi=null;
const rdLevel=()=>{const r=RD[today()];if(!r||r.skip)return null;const v=(r.sleep+r.sore+r.energy)/3;return v<=2.3?'low':v>=4.3?'high':'ok'};
const WG={maintain:{lo:-0.25,hi:0.25,kc:0,l:'Maintain'},bulk:{lo:0.15,hi:0.5,kc:250,l:'Lean bulk'},cut:{lo:-0.75,hi:-0.25,kc:-400,l:'Cut'}};
let MEAS=LS.get('gymlog.meas',[]),DL=Object.assign({until:0,snooze:0,last:0},LS.get('gymlog.deload',{}));
const isAbs=n=>(F[n]&&F[n].m==='abdominals')||/crunch|leg raise|plank|sit.?up|ab wheel/i.test(n);
const deloadOn=()=>Date.now()<DL.until;
let armAbs=false;
let NOTES=LS.get('gymlog.notes',{});S.ptab='charts';S.noteEd=null;
if(S.active)S.view='workout';

/* ---------- progression ---------- */
const RR=n=>/^(Squat|Romanian Deadlift|Bench Press|Incline Dumbbell Press|Leg Press|Lat Pulldown|Seated Cable Row|Chest Supported Row|Shoulder Press|Bulgarian Split Squat|Hip Thrust)/.test(n)?[6,10]:/^(Lateral Raise|Calf Raise|Crunch|Rear Delt Fly|Leg Extension|Hyperextension|Pec Fly)/.test(n)?[10,15]:[8,12];
const score=(t,s)=>!s?0:t==='w'?((s.kg||0)*(1+(s.reps||0)/30)):(s.reps||0)+(s.kg||0)*0.4;
const topSet=(t,sets)=>(sets||[]).filter(x=>x&&x.reps!=null).reduce((a,x)=>!a||score(t,x)>score(t,a)?x:a,null);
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
function stalled(name,t){const ss=sessions(name).slice(0,3);if(ss.length<3)return false;const sc=ss.map(x=>score(t,topSet(t,x.e.sets)));return sc[0]<=sc[2]}
function warmup(n,g){if(curU(n)==='pin')return '';if(!g||g.kg==null||RR(n)[0]!==6||g.kg<20)return '';return [[.5,10],[.7,5],[.85,2]].map(([p,r])=>`${Math.max(r25(g.kg*p),BAR.includes(n)?20:2.5)}×${r}`).join(' · ')}
function plates(kg){let side=(kg-20)/2;if(side<0)return '';const out=[];for(const p of [25,20,15,10,5,2.5,1.25]){while(side>=p-1e-9){out.push(p);side-=p}}return out.length?out.join(' + '):'empty bar'}
function exState(n,t,rest,note,template){
  rest=(EQ[n]&&EQ[n].rest)||rest;
  const p=prevFor(n)||(template||[]).map(s=>({kg:s[0],reps:s[1]}));
  const n0=Math.max((template||[]).length,2);
  const pv=p.slice(0,n0+2).map(s=>({kg:s.kg??null,reps:s.reps??null,...(s.f?{f:s.f}:{})}));
  return {n,t,u:t==='w'?curU(n):undefined,rest,note,prev:pv,goal:goalCalc(n,t,pv),sets:Array.from({length:t==='steps'?1:n0},(_,i)=>({kg:'',reps:t==='steps'||t==='time'?String(template?.[i]?.[1]??''):'',done:false}))};
}
function newSession(id){const r=R[id];return {id:'w'+Date.now(),rid:id,name:r.name,col:r.col,start:Date.now(),ex:r.ex.map(e=>Object.assign(exState(e.n,e.t,e.rest,e.note,e.sets),e.ss?{ss:true}:{}))}}
function prevTxt(p,t){if(!p)return '–';if(t==='w')return p.kg!=null&&p.reps!=null?`${p.kg}×${p.reps}`:'–';if(t==='bw')return p.reps!=null?(p.kg?`+${p.kg}×${p.reps}`:`${p.reps}`):'–';return p.reps!=null?`${p.reps}`:'–'}
function stats(w){let sets=0,vol=0;for(const e of w.ex)for(const s of e.sets){sets++;if(e.t==='w'&&e.u!=='pin'&&s.kg&&s.reps)vol+=s.kg*s.reps}return {sets,vol:Math.round(vol)}}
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
function renderWeek(){
  const d=new Date().getDay(),t=byDay(d);
  let h='';
  if(t){const [id,r]=t;
    h+=`<section class="today beam ${isLt(r.col)?'lt':''}" style="--plate:${C[r.col]}"><div><div class="k">Today, ${DAYS[d]}</div><h2>${esc(r.name)}</h2>${r.note?`<div>${esc(r.note)}</div>`:''}<ul>${r.ex.map(e=>`<li>${esc(e.n)}</li>`).join('')}</ul><div class="row2"><button class="btn shim" data-start="${id}">${S.active?'Resume workout':'Start workout'}</button><button class="btn onacc" data-pv="${id}">Preview</button></div></div>${plateSVG(r.col,r.name)}</section>`;
  }else h+=`<section class="today" style="--plate:var(--char)"><div><div class="k">Today, Sunday</div><h2>Rest day</h2><p>Recover, eat well, and walk a little. Pick any day below to train anyway.</p></div>${plateSVG('char','Rest')}</section>`;
  const ws=weekStart(Date.now());
  h+=([deloadPanel(),reportCard(),coachTeaser(),weightNudge(),backupNag()].find(x=>x)||'')+streakPanel();
  h+=`<h2 style="margin:22px 0 4px">This week</h2><p class="muted small" style="margin:0 0 8px">Tap a day to see its exercises. Every exercise: warm up, then 2 sets to failure.</p><ul class="days">`;
  for(const i of [1,2,3,4,5,6,0]){const e=byDay(i);
    if(!e){h+=`<li class="day ${i===d?'on':''}"><span class="dot" style="background:var(--line);color:var(--soft)">Su</span><div><b>Sunday</b><span class="muted small">Rest</span></div><span></span></li>`;continue}
    const [id,r]=e,done=workouts.find(w=>w.rid===id&&w.start>=ws);
    h+=`<li class="day ${i===d?'on':''} ${done?'did':''}"><span class="dot ${isLt(r.col)?'lt':''}" style="background:${C[r.col]}">${done?'✓':DAYS[i].slice(0,2)}</span><button class="dayinfo" data-pv="${id}" aria-label="Preview ${esc(r.name)}"><b>${DAYS[i]}: ${esc(r.name)}${r.abs?'<span class="tag">+ abs</span>':''}</b><span class="muted small">${done?'Done this week · ':''}${r.ex.length} exercises</span></button><button class="btn ghost" data-start="${id}" aria-label="Start ${esc(r.name)}">Start</button></li>`;
  }
  h+='</ul>';
  return h;
}
function bodyPanel(){
  const log=S.bw.slice(-60),last=log.at(-1),w=last?last.kg:S.profile.weight;
  const first=log.find(x=>Date.now()-new Date(x.d).getTime()<=31*864e5);
  const ch=last&&first&&first!==last?r1(last.kg-first.kg):null;
  return `<section class="panel"><h2>Body weight and calories</h2><div class="seg wgseg">${Object.entries(WG).map(([k,v])=>`<button data-wg="${k}" aria-pressed="${(S.profile.goal||'maintain')===k}">${v.l}</button>`).join('')}</div><div class="calc"><div><label for="bw">Today's weight (kg)</label><div class="row2"><input id="bw" type="number" inputmode="decimal" min="30" max="250" step="0.1" value="${last&&last.d===today()?last.kg:''}" placeholder="${w??'e.g. 70'}"><button class="btn ghost" id="savebw">Log</button></div></div><div><div class="muted small">Maintenance (kg × 33)</div><div class="big" id="kcal">${w?Math.round(w*33).toLocaleString()+' kcal':'–'}</div></div></div>${(()=>{const a=weightAdvice();return a?`<div class="wadv ${a.state}"><b>${a.G.l}: about ${a.kcal.toLocaleString()} kcal a day</b><span class="small">${esc(a.line)}</span></div>`:''})()}${log.length>1?`<div class="bwtrend"><span class="acc">${spark(log.map(x=>x.kg),220,48)}</span><span class="small">${log.length} weigh-ins${ch!=null?` · ${ch>0?'+':''}${ch} kg in 30 days`:''}</span></div>`:'<p class="muted small" style="margin:10px 0 0">Log your weight a few times a week to see the trend.</p>'}</section>`;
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
  const GOAL=4,now=by[ws]||0;let streak=now>=GOAL?1:0;for(let k=weekStart(ws-1),n=0;n<520&&(by[k]||0)>=GOAL;k=weekStart(k-1),n++)streak++;
  const plan=Object.keys(R).length,dn=new Date(),mo=workouts.filter(w=>{const x=new Date(w.start);return x.getMonth()===dn.getMonth()&&x.getFullYear()===dn.getFullYear()}).length;
  const dots=[1,2,3,4,5,6,0].map(i=>{const w=workouts.find(w=>w.start>=ws&&new Date(w.start).getDay()===i),t=dn.getDay()===i;return `<span class="wd ${w?'on':''} ${t?'td':''}" style="${w?`background:${C[w.col]||'var(--acc)'};color:${isLt(w.col)?'#15171a':'#fff'}`:''}">${w?'✓':DAYS[i][0]}</span>`}).join('');
  const left=GOAL-now,msg=now>=GOAL?(now>=plan?'Every planned day done this week. Great week.':'This week counts toward your streak.'):`${left} more workout${left>1?'s':''} this week ${streak?'keeps':'starts'} your streak (4 a week).`;
  return `<section class="panel streak"><div class="sk"><div><span>Streak</span><b><span data-count="${streak}">${streak}</span><i> wk</i></b></div><div class="skring"><span>This week</span>${ring(now,GOAL,`${now}<i>/${GOAL}</i>`)}</div><div><span>${dn.toLocaleString('en',{month:'long'})}</span><b><span data-count="${mo}">${mo}</span></b></div></div><div class="wkdots" aria-label="Days trained this week">${dots}</div><p class="small muted" style="margin:10px 0 0" title="A week counts when you train ${GOAL}+ days">${msg}</p>${(()=>{const ab=new Set(workouts.filter(w=>w.start>=ws&&w.ex.some(e=>isAbs(e.n))).map(w=>new Date(w.start).toDateString())).size;return `<div class="absrow ${ab>=3?'ok':''}"><b>Abs</b><span>${[0,1,2].map(i=>`<i class="${i<ab?'on':''}"></i>`).join('')}</span><span class="small">${ab}/3${ab>=3?' · done':' · '+absDayTxt().join(', ')}</span></div>`})()}<button class="chip sm sendwk" id="sendwk">Send this week to trainer</button></section>`;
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
function renderMe(){
  return `<h1 style="margin:6px 0 14px">Me</h1>${bodyPanel()}<section class="panel"><h2>Body progress</h2><p class="muted small" style="margin:4px 0 10px">Monthly photos and tape measurements, compared side by side. ${MEAS.length?`Last measured ${dstr(new Date(MEAS.at(-1).d+'T12:00').getTime())}.`:''}</p><button class="btn ghost" data-go="body">Open photos and measurements</button></section><section class="panel"><h2>Routines</h2><p class="muted small" style="margin:4px 0 10px">Change exercises, order, sets and rest for any day.</p><ul class="rlist">${Object.entries(R).map(([id,r])=>`<li><span class="dot ${isLt(r.col)?'lt':''}" style="background:${C[r.col]}">${DAYS[r.day].slice(0,2)}</span><span><b>${esc(r.name)}</b><span class="small muted">${r.ex.length} exercises</span></span><button class="btn ghost" data-edit="${id}">Edit</button></li>`).join('')}</ul></section>${watchPanel()}<section class="panel"><h2>Settings</h2>${[['ready','Quick check-in before workouts'],['sound','Beep when rest ends'],['vibe','Vibrate'],['awake','Keep screen on during workouts'],['notify','Alert me when rest ends, even in another app']].map(([k,l])=>`<label class="tog"><span>${l}</span><input type="checkbox" data-set="${k}" ${SET[k]?'checked':''}><i></i></label>`).join('')}</section>${backupHTML()}`;
}
function renderEdit(id){
  const r=R[id];if(!r)return renderMe();
  let h=`<button class="back" data-back="preview" data-bpv="${id}">← Back</button><h1 style="margin:2px 0 4px">Edit ${esc(r.name)}</h1><p class="muted small" style="margin:0 0 14px">Changes save as you go. A workout already running keeps its old list.</p><label for="rname">Name</label><input id="rname" type="text" value="${esc(r.name)}" maxlength="24"><ol class="edlist">`;
  r.ex.forEach((e,i)=>{
    h+=`<li><div class="edtop"><b>${esc(e.n)}</b><button class="iconbtn" data-em="${i}|-1" aria-label="Move up" ${i===0?'disabled':''}>↑</button><button class="iconbtn" data-em="${i}|1" aria-label="Move down" ${i===r.ex.length-1?'disabled':''}>↓</button><button class="iconbtn ${armEd===i?'armedx':''}" data-ed="${i}" aria-label="Remove ${esc(e.n)}">${armEd===i?'<span class="small">Remove?</span>':'×'}</button></div>${e.t==='steps'?'':`<div class="edrow"><span class="small muted">Sets</span><button class="step" data-es="${i}|-1" aria-label="Fewer sets">−</button><b class="num">${e.sets.length}</b><button class="step" data-es="${i}|1" aria-label="More sets">+</button><span class="small muted" style="margin-left:12px">Rest</span><select data-er="${i}" aria-label="Rest time">${[30,45,60,90,120,150,180].map(x=>`<option value="${x}" ${e.rest===x?'selected':''}>${x<60?x+' s':(x/60)+' min'}</option>`).join('')}</select></div>`}</li>`;
  });
  h+=`</ol><div class="addex"><input id="edname" type="text" list="exlist2" placeholder="Add an exercise" aria-label="Exercise to add"><datalist id="exlist2">${Object.keys(TYPE).map(n=>`<option value="${esc(n)}">`).join('')}</datalist><button class="btn ghost" id="edadd">Add</button></div><div class="row2"><button class="btn full" data-pv="${id}">Done</button></div><button class="btn warn full" id="edreset" style="margin-top:10px">${armReset?'Tap again to reset to the original plan':'Reset to original plan'}</button>`;
  return h;
}
function renderPreview(id){
  const r=R[id];if(!r)return renderWeek();
  const mins=Math.round(5+r.ex.reduce((x,e)=>x+e.sets.length*((e.rest||60)+45),0)/60);
  const mus=[...new Set(r.ex.map(e=>F[e.n]&&F[e.n].m).filter(m=>m&&m!=='cardio'))];
  const last=workouts.find(w=>w.rid===id);
  let h=`<button class="back" data-back="week">← Week</button><section class="pvhead ${isLt(r.col)?'lt':''}" style="background:${C[r.col]}"><div class="k">${DAYS[r.day]}</div><h2>${esc(r.name)}</h2><div class="pvfacts"><span><b>${r.ex.length}</b> exercises</span><span><b>~${mins}</b> min</span><span>${last?'Last done <b>'+dstr(last.start)+'</b>':'Not done yet'}</span></div>${r.note?`<p>${esc(r.note)}</p>`:''}</section><div class="pvbar"><div class="chips">${mus.map(m=>`<span class="tag">${esc(m)}</span>`).join('')}</div><button class="chip" data-edit="${id}">✎ Edit</button></div><ol class="pvlist">`;
  r.ex.forEach(e=>{
    const p=prevFor(e.n),g=goalCalc(e.n,e.t,p||e.sets.map(s=>({kg:s[0],reps:s[1]}))),lt=p?topSet(e.t,p):null;
    h+=`<li><div><b>${esc(e.n)}</b>${NOTES[e.n]?`<span class="small pvnote">${esc(NOTES[e.n])}</span>`:""}<span class="small muted">${e.t==='steps'?'12,000+ steps':`${e.sets.length} sets`}${g?` · goal <b class="ink">${esc(goalTxt(e.t,g))}</b>`:''}${lt?` · last ${esc(setTxt(e,lt))}`:''}</span>${e.note?`<span class="small muted">${esc(e.note)}</span>`:''}</div>${V[e.n]||F[e.n]?`<button class="formbtn" data-form="${esc(e.n)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>Form</button>`:''}</li>`;
  });
  return h+`</ol><div class="stickybar"><button class="btn full" data-start="${id}">${S.active&&S.active.rid===id?'Resume workout':'Start '+esc(r.name)}</button></div>`;
}
function watchPanel(){
  const bt=!!navigator.bluetooth;
  return `<section class="panel"><h2>Huawei watch</h2>${hr.dev?`<p class="hrline"><span class="heart">♥</span> Connected to <b>${esc(hr.name||'your watch')}</b> · <span class="hrv">${hr.bpm??'--'}</span> bpm</p><button class="btn ghost" id="hrdisc">Disconnect</button>`:`<p class="muted" style="margin:6px 0 10px">See your live heart rate during workouts, and average and max heart rate after each one.</p><ol class="steps"><li>On the watch, turn on <b>Heart rate data broadcasts</b> (in Settings, or in the workout settings on some models).</li><li>Start a workout on the watch so it measures continuously.</li><li>Tap Connect and pick your watch.</li></ol>${bt?'<button class="btn" id="hrconn">♥ Connect watch</button>':'<p class="msg" style="color:var(--soft)">This browser cannot use Bluetooth. Use Chrome on Android or on a computer. iPhone browsers do not support it.</p>'}`}</section>`;
}
function renderWorkout(){
  const a=S.active;
  if(!a)return `<div class="empty"><p>No workout running.</p><button class="btn" data-start="${(nextRoutine()||{rid:Object.keys(R)[0]}).rid}">Start today's workout</button></div>`;
  let tot=0,dn=0;for(const e of a.ex)for(const s of e.sets){tot++;if(s.done)dn++}
  let h=`<div class="wkhead"><div class="row"><h2>${esc(a.name)}${deloadOn()?' <span class="tag">deload</span>':''}${rdLevel()==='low'?' <span class="tag">easy day</span>':rdLevel()==='high'?' <span class="tag">strong day</span>':''}</h2>${navigator.bluetooth?`<button class="hrbtn ${hr.dev?'on':''}" id="${hr.dev?'hrnoop':'hrconn'}">${hr.dev?'<span class="heart">♥</span> <span class="hrv">'+(hr.bpm??'--')+'</span>':'♥ Watch'}</button>`:''}<span class="clock" id="clock">${fmtT((Date.now()-a.start)/1000)}</span><button class="btn" id="finish" style="background:${C[a.col]};color:${isLt(a.col)?'#15171a':'#fff'}">Finish</button></div><div class="pbar" aria-label="${dn} of ${tot} sets done"><i style="width:${tot?dn/tot*100:0}%"></i></div><div class="wkmeta"><span class="small muted">${dn} of ${tot} sets done</span><span class="small muted">${tot?Math.round(dn/tot*100):0}%</span></div>${msg?`<p class="msg">${esc(msg)}</p>`:''}</div>`;
  return h+renderFocus(a)+`<div class="addex"><input id="newex" type="text" list="exlist" placeholder="Add an exercise" aria-label="New exercise name"><datalist id="exlist">${Object.keys(TYPE).map(n=>`<option value="${esc(n)}">`).join('')}</datalist><button class="btn ghost" id="addex">Add</button></div><button class="btn warn full" id="discard">${armDiscard?'Tap again to discard this workout':'Discard workout'}</button>`;
}
function exerciseNames(){const s=new Set(Object.keys(TYPE));for(const w of workouts)for(const e of w.ex)s.add(e.n);return [...s]}
function bestOf(n){const t=(TYPE[n]||sessions(n)[0]?.e||{}).t||'w',ss=sessions(n).filter(x=>topSet(t,x.e.sets));if(!ss.length)return null;const tops=ss.map(x=>topSet(t,x.e.sets));const b=tops.reduce((a,x)=>score(t,x)>score(t,a)?x:a,tops[0]);return {t,ss,b,vals:tops.slice().reverse().map(x=>score(t,x))}}
function renderProgress(){
  const rows=exerciseNames().map(n=>({n,b:bestOf(n)})).filter(x=>x.b&&x.b.t!=='steps').sort((a,b)=>b.b.ss[0].w.start-a.b.ss[0].w.start);
  let h=`<h1 style="margin:6px 0 10px">Progress</h1><div class="seg"><button data-ptab="charts" aria-pressed="true">Charts</button><button data-ptab="history" aria-pressed="false">History</button></div><section class="panel"><h2>Muscles this week</h2>${muscleMap(weekMuscles())}</section><h2 style="margin:18px 0 4px">Exercises</h2><p class="muted" style="margin:0 0 12px">Your best set on each one. Tap for its chart, records and form demo.</p>`;
  if(!rows.length)h+=`<div class="empty">Finish a workout and your exercises show up here with a trend line.</div>`;
  else h+=`<ul class="plist">${rows.map(({n,b})=>{const up=b.vals.length>1&&b.vals.at(-1)>b.vals[0];return `<li><button data-prog="${esc(n)}"><span><b>${esc(n)}</b><span class="small muted">${b.ss.length} session${b.ss.length===1?'':'s'} · best ${esc(setTxt({t:b.t,n},b.b))}</span></span><span class="${up?'up':'eq'}">${spark(b.vals)}</span></button></li>`}).join('')}</ul>`;
  const rest=exerciseNames().filter(n=>!rows.some(r=>r.n===n)&&(V[n]||F[n]));
  if(rest.length)h+=`<h3 style="margin:22px 0 8px">Form library</h3><div class="chips">${rest.map(n=>`<button class="chip" data-form="${esc(n)}">${esc(n)}</button>`).join('')}</div>`;
  return h;
}
function heatmap(){
  const ws=weekStart(Date.now()),start=ws-15*7*864e5,map={};
  for(const w of workouts)if(w.start>=start){const k=new Date(w.start).toDateString();map[k]=w}
  let cells='';for(let wk=0;wk<16;wk++){let col='';for(let d=0;d<7;d++){const t=start+(wk*7+d)*864e5,w=map[new Date(t).toDateString()],fut=t>Date.now();col+=`<i class="${fut?'fut':''}" style="${w?'background:'+HEX[w.col||'char']:''}" title="${w?esc(w.name)+' · '+dstr(w.start):''}"></i>`}cells+=`<span>${col}</span>`}
  let streak=0;for(let k=0;;k++){const s=ws-k*7*864e5,n=workouts.filter(w=>w.start>=s&&w.start<s+7*864e5).length;if(k===0&&n===0)continue;if(n>=3)streak++;else break}
  return `<div class="heat"><div class="hm">${cells}</div><p class="small muted" style="margin:8px 0 0">Last 16 weeks${streak?` · <b class="acc">${streak} week streak</b> of 3+ workouts`:''}</p></div>`;
}
function renderHistory(){
  let h=`<h1 style="margin:6px 0 10px">Progress</h1><div class="seg"><button data-ptab="charts" aria-pressed="false">Charts</button><button data-ptab="history" aria-pressed="true">History</button></div><section class="panel">${weekInsights()}${heatmap()}</section>`;
  if(!workouts.length)return h+`<div class="empty">No workouts yet. Finish one and it shows up here.</div>`+backupHTML();
  h+=calendar();
  h+=`<h2 style="margin:18px 0 8px">Monthly reports</h2><div class="chips">${monthsList().map(k=>`<button class="chip" data-rpt="${k}">${mName(k)}</button>`).join('')}</div><h2 style="margin:18px 0 8px">Workouts</h2>`;
  h+=`<ul class="hist">`;
  for(const w of workouts){const s=stats(w);
    h+=`<li><div class="top2"><span class="dot ${isLt(w.col)?'lt':''}" style="background:${C[w.col]||'var(--char)'}">${esc((w.name||'?').slice(0,2))}</span><div><b>${esc(w.name)}</b><div class="stats"><span>${dstr(w.start)}</span><span>${fmtT((w.end-w.start)/1000)}</span><span>${s.sets} set${s.sets===1?'':'s'}</span>${s.vol?`<span>${s.vol.toLocaleString()} kg</span>`:''}${w.hr?`<span>♥ ${w.hr.avg} avg</span>`:''}</div></div><button class="iconbtn" data-del="${esc(w.id)}" aria-label="Delete workout">${armDel===w.id?'<span class="small" style="color:var(--red)">Sure?</span>':'<span class="small">Delete</span>'}</button></div><details><summary>Show sets</summary><div class="dl">${w.ex.map(e=>`<div><b>${esc(e.n)}</b><span>${e.sets.map(s=>esc(setTxt(e,s))).join('<br>')}</span></div>`).join('')}</div></details></li>`;
  }
  return h+'</ul>'+backupHTML();
}
function backupHTML(){return `<section class="panel" style="margin-top:20px"><h3>Backup</h3><p class="muted small" style="margin:4px 0 10px">Your workouts, routines, notes and measurements live on this phone. ${(()=>{const l=LS.get('gymlog.lastbk',0);return l?'Last backup: '+dstr(l)+'.':'No backup yet.'})()} Photos are not included.</p><div class="row2"><button class="btn" id="savebk">Save to Drive or Files</button><button class="btn ghost" id="copybk">Copy text</button></div><details><summary>Restore from a backup</summary><label class="btn ghost filebtn">Choose backup file<input type="file" id="rsfile" accept="application/json,.json" hidden></label><textarea id="restore" aria-label="Backup text"></textarea><button class="btn ghost" id="dorestore" style="margin-top:8px">Restore</button> <span class="small" id="rmsg"></span></details></section><p class="small muted" style="text-align:center;margin:4px 0 0">Gym Log version ${APPV}</p>`}
function fullBackup(){return {app:'gymlog',v:2,at:Date.now(),data:{workouts,eq:EQ,routines:R,notes:NOTES,bw:S.bw,profile:S.profile,settings:SET,meas:MEAS}}}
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
function restore(){
  let arr;try{arr=JSON.parse($('restore').value)}catch(e){$('rmsg').textContent='That is not a valid backup.';return}
  if(arr&&arr.app==='gymlog'&&arr.data){const D=arr.data;
    if(D.routines)for(const k of Object.keys(D.routines))if(D.routines[k]&&Array.isArray(D.routines[k].ex))R[k]=D.routines[k];saveR();
    if(D.notes){NOTES=Object.assign({},D.notes,NOTES);LS.set('gymlog.notes',NOTES)}
    if(D.eq){EQ=Object.assign({},D.eq,EQ);LS.set('gymlog.eq',EQ)}
    if(Array.isArray(D.bw)){const m=new Map([...D.bw,...S.bw].map(x=>[x.d,x]));S.bw=[...m.values()].sort((x,y)=>x.d<y.d?-1:1);LS.set('gymlog.bw',S.bw)}
    if(Array.isArray(D.meas)){const m=new Map([...D.meas,...MEAS].map(x=>[x.d,x]));MEAS=[...m.values()].sort((x,y)=>x.d<y.d?-1:1);LS.set('gymlog.meas',MEAS)}
    arr=D.workouts||[]}
  if(!Array.isArray(arr)){$('rmsg').textContent='That is not a valid backup.';return}
  const have=new Set(workouts.map(w=>w.id)),add=arr.filter(w=>w&&typeof w.id==='string'&&typeof w.start==='number'&&Array.isArray(w.ex)&&!have.has(w.id));
  workouts=[...workouts,...add].sort((a,b)=>b.start-a.start);LS.set('gymlog.workouts',workouts);normU();
  $('rmsg').textContent=`Restored ${add.length} workout${add.length===1?'':'s'}.`;setTimeout(render,900);
}
const weekStart=ts=>{const d=new Date(ts);return new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7)).getTime()};
function weekInsights(){
  const ws=weekStart(Date.now()),tw=workouts.filter(w=>w.start>=ws),lw=workouts.filter(w=>w.start>=ws-7*864e5&&w.start<ws);
  const vol=a=>a.reduce((x,w)=>x+stats(w).vol,0),tv=vol(tw),lv=vol(lw);
  const days=['Mo','Tu','We','Th','Fr','Sa','Su'].map((d,i)=>{const w=tw.find(w=>(new Date(w.start).getDay()+6)%7===i);return `<span class="${w?'y':''}" style="${w?'background:'+HEX[w.col||'char']+';'+(isLt(w.col)?'color:#15171a':''):''}">${d}</span>`}).join('');
  const absDays=new Set(tw.filter(w=>w.ex.some(e=>isAbs(e.n))).map(w=>new Date(w.start).toDateString())).size;
  const mus={};for(const w of tw)for(const e of w.ex){const m=F[e.n]?F[e.n].m:'other';if(m==='cardio')continue;mus[m]=(mus[m]||0)+e.sets.length}
  const rows=Object.entries(mus).sort((a,b)=>b[1]-a[1]),mx=Math.max(20,...rows.map(r=>r[1]));
  const steps=tw.reduce((x,w)=>x+w.ex.filter(e=>e.t==='steps').reduce((y,e)=>y+e.sets.reduce((z,s)=>z+(s.reps||0),0),0),0);
  let h=`<h2>This week</h2><div class="wkdays">${days}</div><div class="figs"><div><div class="muted small">Workouts</div><div class="big"><span data-count="${tw.length}">${tw.length}</span> <span class="small muted">of 6</span></div></div><div><div class="muted small">Abs days</div><div class="big">${absDays} <span class="small muted">of 3</span></div></div><div><div class="muted small">Volume</div><div class="big"><span data-count="${tv}">${tv.toLocaleString()}</span> kg</div><div class="small muted">${lv?`Last week ${lv.toLocaleString()} kg`:'No data for last week'}</div></div>${steps?`<div><div class="muted small">Steps</div><div class="big">${steps.toLocaleString()}</div></div>`:''}</div>`;
  if(rows.length)h+=`<h3>Hard sets per muscle</h3><p class="muted small" style="margin:2px 0 0">About 10 to 20 hard sets per muscle each week is a good range for growth.</p><div class="mus">${rows.map(([m,n])=>`<div><span>${esc(m[0].toUpperCase()+m.slice(1))}</span><span class="tr"><i style="--w:${n/mx*100}%"></i><b style="left:${10/mx*100}%"></b><b style="left:${20/mx*100}%"></b></span><span>${n} set${n===1?'':'s'}</span></div>`).join('')}</div>`;
  if(absDays<3)h+=`<p class="coach">Abs are mandatory on ${(x=>x.slice(0,-1).join(', ')+' and '+x.at(-1))(absDayTxt(true))}. ${3-absDays} abs day${3-absDays===1?'':'s'} still to do this week.</p>`;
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
    if(e.t==='steps')return `<li><span class="eq">·</span><span>${esc(e.n)}</span><span class="v">${(cur?.reps||0).toLocaleString()} steps</span></li>`;
    if(!ss.length)return `<li><span class="eq">★</span><span>${esc(e.n)} <span class="muted small">first time logged</span></span><span class="v">${cur?esc(setTxt(e,cur)):''}</span></li>`;
    const last=topSet(e.t,ss[0].e.sets),a=score(e.t,cur),b=score(e.t,last),best=Math.max(...ss.map(x=>score(e.t,topSet(e.t,x.e.sets))));
    cmp++;const cls=trend(e.t,e.n,cur,last,a,b);if(cls==='up')up++;else miss.push(e.n);const pr=a>best+0.001;if(pr)prs++;
    return `<li><span class="${cls}">${cls==='up'?'▲':cls==='dn'?'▼':'='}</span><span>${esc(e.n)}${pr?'<span class="pr">New best</span>':''}<br><span class="muted small">${last?esc(setTxt(e,last)):'–'} → ${cur?esc(setTxt(e,cur)):'–'}</span></span><span class="v ${cls}">${esc(diffTxt(e.t,cur,last))}</span></li>`;
  }).join('');
  let coach;
  if(!cmp)coach='First session for these exercises. Next time every exercise gets a goal so you always beat this.';
  else if(up===cmp)coach=`You beat last time on all ${cmp} exercises. That is progressive overload done right.`;
  else coach=`You progressed on ${up} of ${cmp} exercises. Next time, beat ${miss.slice(0,3).join(', ')}${miss.length>3?' and the rest':''} by 1 rep or 2.5 kg.`;
  S._celebrate=prs>0||(cmp&&up===cmp);
  return `<div class="sumhead" style="background:${C[w.col]};color:${isLt(w.col)?'#15171a':'#fff'}"><h1>${esc(w.name)} done</h1><p>${dstr(w.start)} · ${fmtT((w.end-w.start)/1000)}${prs?` · ${prs} new best${prs>1?'s':''}`:''}</p></div>
  <div class="figs"><div><div class="muted small">Sets</div><div class="big" data-count="${st.sets}">${st.sets}</div></div><div><div class="muted small">Volume</div><div class="big"><span data-count="${st.vol}">${st.vol.toLocaleString()}</span> kg</div>${pv?`<div class="small ${st.vol>=pv?'up':'dn'}">${st.vol>=pv?'+':''}${Math.round((st.vol-pv)/pv*100)}% vs last ${esc(w.name)}</div>`:''}</div><div><div class="muted small">Progressed</div><div class="big">${up} <span class="small muted">of ${cmp}</span></div></div>${w.hr?`<div><div class="muted small">Heart rate</div><div class="big"><span class="heart">♥</span> ${w.hr.avg}</div><div class="small muted">avg · max ${w.hr.max} bpm</div></div>`:''}</div>
  <p class="coach">${esc(coach)}</p>${(()=>{const sh=w.ex.filter(e=>e.sets.some(x=>x.f==='r')).map(e=>e.n);return sh.length?`<p class="coach warn">You stopped short of failure on ${esc(sh.join(', '))}. Next time the goal asks you to push those to real failure.</p>`:''})()}${w.deload?'<p class="coach">Deload workout. These sets don\'t count toward your records or next goals.</p>':''}<h2>Today vs last time</h2><ul class="prog">${items}</ul>
  <section class="panel" style="margin-top:20px">${weekInsights()}</section>${prs&&Date.now()-LS.get('gymlog.lastbk',0)>3*864e5?`<section class="panel nag" style="margin-top:16px"><b>New record. Back it up?</b><p class="small muted" style="margin:4px 0 10px">Your logs only live on this phone. Save a copy so a lost or reset phone never costs you this.</p><button class="btn" id="savebk">Save backup</button></section>`:''}<div class="row2 sumbtns"><button class="btn ghost" id="sharecard">Share card</button><button class="btn" id="sumdone">Done</button></div>`;
}

/* ---------- render ---------- */
function render(){
  const app=$('app');
  {const c=$('fcar');if(c&&S.active&&S.view==='workout'&&Date.now()-(S._carT||0)>800){const i=Math.round(c.scrollLeft/carW(c));if(i>=0&&i<S.active.ex.length)S.fi=i}}
  app.innerHTML=S.view==='week'?renderWeek():S.view==='workout'?renderWorkout():S.view==='summary'&&S.sumW?renderSummary(S.sumW):S.view==='progress'?(S.ptab==='history'?renderHistory():renderProgress()):S.view==='preview'?renderPreview(S.pv):S.view==='me'?renderMe():S.view==='edit'?renderEdit(S.ed):S.view==='body'?renderBody():S.view==='ready'?renderReady():S.view==='report'?renderReport(S.rm):S.view==='coach'?renderCoach():renderHistory();
  const tabOf={week:'week',preview:'week',summary:'week',workout:'workout',progress:'progress',history:'progress',me:'me',edit:'me',body:'me',ready:'workout',report:'progress',coach:'coach'}[S.view];for(const b of document.querySelectorAll('nav.bnav button'))b.setAttribute('aria-current',b.dataset.v===tabOf?'page':'false');document.body.dataset.tab=tabOf;document.body.dataset.view=S.view;renderMini();
  const ac=S.view==='preview'&&R[S.pv]?R[S.pv].col:S.active?S.active.col:S.view==='summary'&&S.sumW?S.sumW.col:'red';document.documentElement.style.setProperty('--acc',HEX[ac]);document.documentElement.style.setProperty('--acc-ink',isLt(ac)?'#15171a':'#fff');
  countUp();renderRest();fxAfter();
  if(S.view==='workout')carSync();
  if(S.view==='body')fillPhotos();
  if(S.view==='summary'&&S._celebrate){S._celebrate=false;confetti()}
}
function renderMini(){const el=$('mini'),a=S.active;if(!a||S.view==='workout'){el.innerHTML='';el.className='';return}let t=0,d=0;for(const e of a.ex)for(const s of e.sets){t++;if(s.done)d++}el.className='mini';el.innerHTML=`<button data-v="workout" style="--c:${HEX[a.col]}"><span class="mdot"></span><b>${esc(a.name)}</b><span id="miniclock">${fmtT((Date.now()-a.start)/1000)}</span><span class="muted">${d}/${t} sets</span><span class="mgo">Resume ›</span></button>`}
const TABS={week:1,workout:1,progress:1,coach:1,me:1};
const hs=()=>history.state||{v:'week',d:0};
function go(v,fn,pop){
  const d0=hs().d||0;
  if(!pop&&v==='week'&&d0>0){if(fn)fn();S._toWeek=true;history.go(-d0);return}
  const f=()=>{if(fn)fn();S.view=v;if(S.view==='summary'&&!S.sumW)S.view='week';render();window.scrollTo(0,0);
    if(!pop){const d0=hs().d||0,st={v:S.view,pv:S.pv,ed:S.ed,ptab:S.ptab};
      if(TABS[S.view]||S.view==='summary'){st.d=S.view==='week'?0:1;if(d0===0&&st.d===1)history.pushState(st,'');else if(d0>1){history.go(-(d0-1));S._rep=st}else history.replaceState(st,'')}
      else{st.d=d0+1;history.pushState(st,'')}}};
  if(document.startViewTransition&&!reduced&&!pop)document.startViewTransition(f);else f()}
function back(v,fn){if((hs().d||0)>0)history.back();else go(v,fn)}
addEventListener('popstate',e=>{
  const st=e.state||{v:'week',d:0};
  if(S._rep){const r=S._rep;S._rep=null;history.replaceState(r,'');return}
  if(S.sheet){closeSheet(true);if(!st.sheet&&st.v===S.view)return}
  if(st.sheet){history.back();return}
  S._toWeek=false;armDel=null;armDiscard=false;armReset=false;armEd=null;S.swap=null;
  if(st.pv)S.pv=st.pv;if(st.ed)S.ed=st.ed;if(st.ptab)S.ptab=st.ptab;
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
  if(left<=0){S.rest=null;LS.set('gymlog.rest',null);beep();vib([200,100,200]);el.innerHTML='';el.className='';toast('Rest over. Next set!');restAlert();return}
  el.className='rest';
  el.innerHTML=`<div class="in"><svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="4"/><circle cx="22" cy="22" r="19" fill="none" stroke="var(--acc)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${2*Math.PI*19}" stroke-dashoffset="${2*Math.PI*19*(1-Math.max(0,Math.min(1,left/r.total)))}" transform="rotate(-90 22 22)"/></svg><span class="small">Rest</span><span class="t">${fmtT(left)}</span><button data-r="-15">−15</button><button data-r="15">+15</button><button data-r="skip">Skip</button></div>`;
}
const hr={dev:null,bpm:null,name:'',samples:[]};
function updHR(){for(const el of document.querySelectorAll('.hrv'))el.textContent=hr.bpm??'--'}
async function connectHR(){
  if(!navigator.bluetooth){toast('Bluetooth needs Chrome on Android or a computer');return}
  try{
    const dev=await navigator.bluetooth.requestDevice({filters:[{services:['heart_rate']}]});
    const srv=await dev.gatt.connect(),ch=await (await srv.getPrimaryService('heart_rate')).getCharacteristic('heart_rate_measurement');
    await ch.startNotifications();
    ch.addEventListener('characteristicvaluechanged',ev=>{const dv=ev.target.value,fl=dv.getUint8(0),bpm=fl&1?dv.getUint16(1,true):dv.getUint8(1);if(!bpm)return;hr.bpm=bpm;if(S.active){hr.samples.push(bpm);if(hr.samples.length>20000)hr.samples.shift()}updHR()});
    dev.addEventListener('gattserverdisconnected',()=>{hr.dev=null;hr.bpm=null;render();toast('Watch disconnected')});
    hr.dev=dev;hr.name=dev.name||'';render();toast('Watch connected');
  }catch(e){if(e&&e.name!=='NotFoundError')toast('Could not connect. Is heart rate broadcast on?')}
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
      body=`<div class="gif photo"><img src="form/${f.id}/0.jpg" alt="${esc(n)}: start position"><img src="form/${f.id}/1.jpg" alt="${esc(n)}: end position"></div>${facts}<p class="credit">Start and end positions. No video demo for this one yet.</p>`;
    }else body=`<div class="empty">No demo for this exercise yet. <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(n+' proper form')}" target="_blank" rel="noopener">Search YouTube ↗</a></div>`;
  }else{
    if(!b)body=`<div class="empty">No sessions logged for ${esc(n)} yet.</div>`;
    else{
      const t=b.t,heavy=b.ss.reduce((a,x)=>Math.max(a,...x.e.sets.map(s=>s.kg||0)),0),reps=b.ss.reduce((a,x)=>Math.max(a,...x.e.sets.map(s=>s.reps||0)),0);
      body=`<div class="figs"><div><div class="muted small">Best ever</div><div class="big">${esc(setTxt({t,n},b.b))}</div></div>${t==='w'&&curU(n)!=='pin'?`<div><div class="muted small">Est. 1-rep max</div><div class="big">${Math.round(score(t,b.b))} kg</div></div><div><div class="muted small">Heaviest</div><div class="big">${heavy} kg</div></div>`:`<div><div class="muted small">Most ${unit(t)}</div><div class="big">${reps}</div></div>`}<div><div class="muted small">Sessions</div><div class="big">${b.ss.length}</div></div></div>${t==='w'&&curU(n)==='pin'?ladder(b):''}<div class="chartbox"><canvas id="pchart" aria-label="${esc(n)} progress chart"></canvas></div><h3 style="margin:16px 0 6px">Recent sessions</h3><div class="hlist">${b.ss.slice(0,8).map(x=>`<div><b>${dstr(x.w.start)}</b><span>${x.e.sets.map(s=>esc(setTxt(x.e,s))).join('<br>')}</span></div>`).join('')}</div>`;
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
function ladder(b){const ss=b.ss.filter(x=>x.e.u==='pin').slice(0,10).reverse();if(!ss.length)return '';const tops=ss.map(x=>topSet('w',x.e.sets)),mx=Math.max(1,...tops.map(t=>t?.kg||0));
  return `<h3 style="margin:14px 0 6px">Plate ladder</h3><p class="small muted" style="margin:0 0 8px">Plates on your top set, last ${ss.length} session${ss.length>1?'s':''}.</p><div class="ladder">${ss.map((x,i)=>{const k=tops[i]?.kg||0;return `<div><b>${k}</b><i style="--k:${k};--h:${k/mx*100}%"></i><span>${new Date(x.w.start).toLocaleDateString(undefined,{day:'numeric',month:'short'})}</span></div>`}).join('')}</div>`}
function drawChart(b,n){
  const cv=$('pchart');if(!cv)return;
  const css=getComputedStyle(document.documentElement),ink=css.getPropertyValue('--soft').trim()||'#888',line=css.getPropertyValue('--line').trim()||'#ddd',acc=css.getPropertyValue('--acc').trim()||'#d7262e';
  const pts=b.ss.slice().reverse().map(x=>({d:new Date(x.w.start),v:Math.round(score(b.t,topSet(b.t,x.e.sets))*10)/10,s:setTxt(x.e,topSet(b.t,x.e.sets))}));
  if(!window.Chart){cv.parentNode.innerHTML=`<div class="acc" style="padding:10px">${spark(pts.map(p=>p.v),600,160)}</div>`;return}
  const g=cv.getContext('2d').createLinearGradient(0,0,0,240);g.addColorStop(0,acc+'55');g.addColorStop(1,acc+'00');
  chart=new Chart(cv,{type:'line',data:{labels:pts.map(p=>p.d.toLocaleDateString(undefined,{day:'numeric',month:'short'})),datasets:[{data:pts.map(p=>p.v),borderColor:acc,backgroundColor:g,fill:true,tension:.35,pointRadius:4,pointHoverRadius:7,pointBackgroundColor:acc,borderWidth:3}]},
    options:{responsive:true,maintainAspectRatio:false,animation:{duration:reduced?0:900,easing:'easeOutQuart'},plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+pts[c.dataIndex].s+(b.t==='w'&&curU(n)!=='pin'?` (est. 1RM ${c.parsed.y} kg)`:'')}}},scales:{x:{ticks:{color:ink,maxRotation:0,autoSkipPadding:14},grid:{display:false}},y:{ticks:{color:ink},grid:{color:line},title:{display:true,text:b.t==='w'&&curU(n)!=='pin'?'Est. 1-rep max (kg)':'Score',color:ink}}}}});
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
  <div class="fhd"><button class="exname" data-prog="${esc(e.n)}"><h2>${esc(e.n)}</h2></button>${V[e.n]||F[e.n]?`<button class="formbtn" data-form="${esc(e.n)}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>Form</button>`:''}<button class="iconbtn" data-swap="${ei}" aria-label="More options for ${esc(e.n)}" aria-expanded="${S.swap===ei}">⋯</button></div>`;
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
  if(stalled(e.n,e.t))h+=`<p class="stall">Stuck for 3 sessions. Lower the weight slowly and make the last rep true failure.</p>`;
  if(!g&&e.t==='w'&&!sessions(e.n).length)h+=`<p class="note">First time on ${esc(e.n)}. Pick a ${e.u==='pin'?'plate count':'weight'} you can lift for 8–12 reps, then go to failure.</p>`;
  {const rs=restSug(e);if(rs)h+=`<div class="rsug"><span>Rest timer ${mmss(e.rest)}. You usually rest about <b>${mmss(rs)}</b>.</span><button class="chip sm" data-restuse="${ei}|${rs}">Use ${mmss(rs)}</button></div>`}
  h+=`<ol class="fsets">${e.sets.map((x,i)=>`<li class="${x.done?'done':''} ${i===si?'cur':''}">${x.done&&(e.t==='w'||e.t==='bw')?`<button class="snum wide ${x.f==='r'?'left':''}" data-rl="${ei}-${i}">Set ${i+1}</button>`:`<span>Set ${i+1}</span>`}<span class="v">${x.done?esc(setTxt(e,{kg:x.kg===''?null:+x.kg,reps:x.reps===''?null:+x.reps})):i===si?'now':(prevTxt(e.prev[i],e.t)!=='–'?`<span class="muted">last ${esc(prevTxt(e.prev[i],e.t))}</span>`:'·')}</span><span>${x.pr?'<span class="prb">PR</span>':''}${x.f==='r'?'<span class="fb r">+2</span>':''}</span>${x.done?`<button class="chip sm" data-chk="${ei}-${i}">Undo</button>`:'<span></span>'}</li>`).join('')}</ol>`;
  if(S.askF&&S.askF.split('-')[0]==String(ei)){const ai=+S.askF.split('-')[1];h+=`<div class="fask"><span>Real failure on set ${ai+1}?</span><div class="row2"><button class="btn ghost" data-ef="${ei}-${ai}-f">Yes, failure</button><button class="btn ghost" data-ef="${ei}-${ai}-r">Had 1–2 left</button></div></div>`}
  if(si>=0){const x=e.sets[si],lp=si>0?e.sets[si-1]:null;
    if(lp&&lp.done&&x.kg===''&&x.reps==='')h+=`<button class="chip sm same" data-same="${ei}|${si}">Same as set ${si}: ${esc(setTxt(e,{kg:lp.kg===''?null:+lp.kg,reps:lp.reps===''?null:+lp.reps}))}</button>`;
    if(e.t==='w'||e.t==='bw')h+=stepper('kg',e.t==='bw'?'Added weight (kg)':e.u==='pin'?'Plates':'Weight (kg)',x.kg!==''?x.kg:phVal(e,si,'kg'),ei,si,e.t==='w'?stepOf(e.n):2.5);
    h+=stepper('reps',e.t==='time'?'Seconds':e.t==='steps'?'Steps':'Reps',x.reps!==''?x.reps:phVal(e,si,'reps'),ei,si,e.t==='time'?5:e.t==='steps'?500:1);
    h+=`<button class="btn full fdone shim" data-chk="${ei}-${si}">✓ Done · set ${si+1} of ${e.sets.length}</button>`}
  else h+=`<p class="fall">All sets done on ${esc(e.n)}.</p>${ei<n-1?`<button class="btn full fdone shim" data-fi="${ei+1}">Next: ${esc(a.ex[ei+1].n)} ›</button>`:'<button class="btn full fdone shim" id="finish2">Finish workout</button>'}`;
  h+=`<div class="exfoot"><button class="addset" data-add="${ei}">+ Add set</button>${e.sets.length>1?`<button class="addset narrow" data-rmset="${ei}">Remove last</button>`:''}</div></section>`;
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
function volume(){
  const days=Math.min(28,Math.max(7,histSpan())),ws=workouts.filter(w=>!w.deload&&w.start>=Date.now()-days*864e5),act={},plan={};
  for(const w of ws)for(const e of w.ex){const g=grpOf(e.n);if(g)act[g]=(act[g]||0)+e.sets.length/(days/7)}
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
    if(per<liftDays-1.2){const k=per<3.5?'fb3':'ul4';if(prog!==k)add({k:'prog-'+k,pri:1,lvl:'warn',t:`You train ${r1(per)} days a week, not ${planDays}`,b:`When days get skipped, some muscles go two weeks untrained. The ${PROG[k].name} plan fits your real week (${PROG[k].days}) and still hits every muscle twice. Your trainer plan is saved so you can switch back anytime.`,a:{l:'Preview this plan',d:'prog|'+k}})}}
  // volume per muscle
  for(const [g,[lo,hi]] of Object.entries(TGT)){const v=src[g]||0;
    if(v<lo){const c=planEx(g).filter(x=>x.e.t==='w'||x.e.t==='bw').sort((a,b)=>a.e.sets.length-b.e.sets.length)[0];
      if(c)add({k:'lo-'+g,pri:4,lvl:'warn',t:`${g}: only ${r1(v)} sets a week`,b:`Aim for ${lo}–${hi} hard sets a week on ${g.toLowerCase()} to grow them. ${srcTxt[0].toUpperCase()+srcTxt.slice(1)} ${r1(v)}. Add one set to ${c.e.n} on ${DAYS[c.r.day]}.`,a:{l:`Add a set to ${c.e.n}`,d:`addset|${c.rid}|${c.e.n}`}});
      else{const rid=(GHOME[g]||[]).find(x=>R[x]),cand=Object.keys(F).find(n=>grpOf(n)===g&&!inPlan(n));if(rid&&cand)add({k:'lo-'+g,pri:4,lvl:'warn',t:`${g}: only ${r1(v)} sets a week`,b:`Nothing in your plan trains ${g.toLowerCase()} directly. Add ${cand} to ${R[rid].name} (${DAYS[R[rid].day]}).`,a:{l:`Add ${cand}`,d:`addex|${rid}|${cand}`}})}}
    else if(v>hi+2){const c=planEx(g).filter(x=>x.e.sets.length>1).sort((a,b)=>b.e.sets.length-a.e.sets.length)[0];if(c)add({k:'hi-'+g,pri:7,lvl:'info',t:`${g}: ${r1(v)} sets a week`,b:`That's above ${hi}. Sets past that mostly add fatigue, not muscle. Drop one set from ${c.e.n}.`,a:{l:`Remove a set from ${c.e.n}`,d:`rmset|${c.rid}|${c.e.n}`}})}}
  // balance
  for(const [A,B] of [['Chest','Back'],['Quads','Hamstrings'],['Biceps','Triceps']]){const va=src[A]||0,vb=src[B]||0,mx=Math.max(va,vb),mn=Math.min(va,vb),lag=va<vb?A:B,big=lag===A?B:A;
    if(mx>=6&&mn/mx<0.7&&!out.some(f=>f.k==='lo-'+lag)){const c=planEx(lag).filter(x=>x.e.t==='w'||x.e.t==='bw').sort((a,b)=>a.e.sets.length-b.e.sets.length)[0];
      add({k:'bal-'+A,pri:2,lvl:'warn',t:`${lag} is behind ${big}`,b:`${lag} gets ${Math.round(mn/mx*100)}% of the sets ${big.toLowerCase()} gets (${r1(mn)} vs ${r1(mx)} a week). Uneven pairs stall lifts and pull posture out of line.${c?` Add a set to ${c.e.n}.`:''}`,a:c?{l:`Add a set to ${c.e.n}`,d:`addset|${c.rid}|${c.e.n}`}:null})}}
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
    <p class="small muted">Your current plan and all your history are kept. Goals carry over because exercises keep their names. You can restore your trainer's plan from this screen anytime.</p><button class="btn full" data-coach="apply|${S.cprog}">Switch to this plan</button>`}
  const fs=coachFindings(),warn=fs.filter(f=>f.lvl==='warn'),nx=nextRoutine(),V2=volume(),src=V2.useAct?V2.act:V2.plan;
  const head=!workouts.length?'Log a few workouts and I\'ll start reading your numbers. For now I\'m checking your plan itself.':warn.length?`Top priority: ${warn[0].t.charAt(0).toLowerCase()+warn[0].t.slice(1)}.`:'You\'re on track. Keep beating last time on every lift.';
  let h=`<div class="chead"><img src="icon.svg" alt="" width="64" height="64"><div><h1 style="margin:0">Coach Greg</h1><p class="${warn.length?'shiny':''}" style="margin:2px 0 0">${esc(head)}</p></div></div>`;
  {const w28=workouts.filter(w=>w.start>=Date.now()-28*864e5).length,lifts=[...new Set(Object.values(R).flatMap(r=>r.ex.filter(e=>e.t==='w').map(e=>e.n)))],fc=lifts.map(forecast).filter(Boolean),up=fc.filter(x=>x.pm>=1).length,ws=weekStart(Date.now()),wk=workouts.filter(w=>w.start>=ws).length;
   h+=`<div class="bento"><div class="bt big">${ring(Math.min(w28,16),16,`<span data-count="${w28}">${w28}</span>`,96)}<span>Workouts, last 4 weeks</span></div><div class="bt"><b><span data-count="${up}">${up}</span><i>/${fc.length||lifts.length}</i></b><span>Lifts climbing</span></div><div class="bt"><b><span data-count="${wk}">${wk}</span><i>/${Object.keys(R).length}</i></b><span>Days this week</span></div></div>`}
  if(prog)h+=`<section class="panel"><b>You're on ${esc(PROG[prog]?PROG[prog].name:'a Greggy plan')}</b><p class="small muted" style="margin:4px 0 10px">Your trainer's plan is saved.</p><button class="btn ghost" data-coach="restore">Restore trainer plan</button></section>`;
  if(nx){const ex=nx.r.ex.filter(e=>e.t==='w'||e.t==='bw');
    h+=`<section class="panel"><h2 style="margin:0 0 2px">${nx.i===0?'Today':nx.i===1?'Tomorrow':DAYS[nx.r.day]}: ${esc(nx.r.name)}</h2><p class="small muted" style="margin:0 0 8px">Weights to aim for, from your last sessions.</p><ul class="cnext">${ex.map(e=>{const p=prevFor(e.n),g=goalCalc(e.n,e.t,p||e.sets.map(s=>({kg:s[0],reps:s[1]}))),fc=e.t==='w'?forecast(e.n):null,stk=stalled(e.n,e.t);
      return `<li><div><b>${esc(e.n)}</b><span class="small muted">${g?esc(g.why):'First time: pick a weight you can do 8–12 reps with.'}</span></div><div class="cgoal"><b>${g?esc(goalTxt(e.t,g)):'–'}</b>${stk?'<span class="tag warn">stuck</span>':fc&&fc.pm>=1?`<span class="tag up">+${Math.round(fc.pm)}%/mo</span>`:''}</div></li>`}).join('')}</ul><button class="btn full shim" data-start="${nx.rid}">Start ${esc(nx.r.name)}</button></section>`}
  h+=`<h2 style="margin:20px 0 8px">What to change</h2>`;
  const card=f=>`<section class="panel cf ${f.lvl}"><b>${esc(f.t)}</b><p class="small" style="margin:4px 0 10px">${esc(f.b)}</p>${f.acts&&f.acts.length?`<div class="cacts">${f.acts.map(x=>`<button class="chip" data-coach="${esc(x.d)}">${esc(x.l)}</button>`).join('')}</div>`:''}${f.lvl!=='good'||f.a?`<div class="row2">${f.a?`<button class="btn" data-coach="${esc(f.a.d)}" data-coachk="${esc(f.k)}">${esc(f.a.l)}</button>`:''}${f.lvl!=='good'?`<button class="btn ghost" data-coachx="${esc(f.k)}">Hide 2 weeks</button>`:''}</div>`:''}</section>`;
  const top=S.callAll?fs:fs.slice(0,4);
  h+=fs.length?top.map(card).join('')+(fs.length>top.length?`<button class="btn ghost full" id="callall">Show ${fs.length-top.length} more</button>`:''):'<div class="empty">Nothing to change right now. Your volume, balance and progress all look good.</div>';
  const gs=Object.keys(TGT);h+=`<section class="panel"><h2 style="margin:0 0 2px">Weekly sets per muscle</h2><p class="small muted" style="margin:0 0 10px">${V2.useAct?`What you actually did, last ${Math.round(V2.days)} days.`:'From your plan. Real numbers appear after 2 weeks of logging.'} Shaded band = growth range.</p><div class="cvol">${gs.map(g=>{const v=src[g]||0,[lo,hi]=TGT[g],sc=24;return `<div><span>${g}</span><i style="--lo:${lo/sc*100}%;--hi:${hi/sc*100}%;--v:${Math.min(100,v/sc*100)}%" class="${v<lo?'low':v>hi+2?'high':'ok'}"></i><b>${r1(v)}</b></div>`}).join('')}</div></section>`;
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
  if(S.calSel&&by[S.calSel])h+=by[S.calSel].map(w=>`<div class="cdet"><b>${esc(w.name)}</b> <span class="small muted">${dstr(w.start)} · ${fmtT((w.end-w.start)/1000)}</span><ul>${w.ex.map(e=>`<li><span>${esc(e.n)}</span><span class="small">${e.sets.map(x=>esc(setTxt(e,x))).join(', ')}</span></li>`).join('')}</ul></div>`).join('');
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
  const days=new Date(+k.slice(0,4),+k.slice(5),0).getDate(),wks=days/7;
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
  const up=chg.filter(x=>x.p>0).length,verdict=ws.length>=wks*4?`Strong month: ${ws.length} workouts.`:ws.length>=wks*2.5?`Decent month: ${ws.length} workouts.`:`Light month: ${ws.length} workouts. Aim for 4+ a week.`;
  h+=`<div class="figs"><div><div class="muted small">Workouts</div><div class="big">${ws.length}</div><div class="small muted">${(ws.length/wks).toFixed(1)} a week</div></div><div><div class="muted small">Records</div><div class="big" style="color:#f5c542">${recs.length}</div></div><div><div class="muted small">Sets</div><div class="big">${st.sets}</div></div><div><div class="muted small">Abs days</div><div class="big">${absD}<span class="small muted"> / ${absGoal}</span></div></div></div>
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
function start(id){armAbs=false;
  if(!S.active&&SET.ready&&!RD[today()]){S.rdFor=id;S.rq={};go('ready');return}
  if(S.active&&S.active.rid!==id){msg='Finish or discard the current workout first.';go('workout');return}
  if(!S.active)S.active=newSession(id);
  msg='';persistDraft();keepAwake(true);go('workout');
}
function finish(){
  const a=S.active;
  const ex=a.ex.map(e=>({n:e.n,t:e.t,...(e.t==='w'?{u:e.u||curU(e.n)}:{}),sets:e.sets.filter(s=>s.done).map(s=>({kg:s.kg===''?null:+s.kg,reps:s.reps===''?null:+s.reps,...(s.f?{f:s.f}:{}),...(s.pr?{pr:1}:{})}))})).filter(e=>e.sets.length);
  if(!ex.length){msg='Tick at least one set as done before finishing.';render();return}
  if(R[a.rid]&&R[a.rid].abs&&!ex.some(e=>isAbs(e.n))&&!armAbs){armAbs=true;msg='Abs are mandatory today and none are ticked yet. Do them now, or tap Finish again to finish anyway.';render();window.scrollTo({top:0,behavior:'smooth'});vib([30,60,30]);return}
  armAbs=false;
  const w={id:a.id,rid:a.rid,name:a.name,col:a.col,start:a.start,end:Date.now(),ex};if(deloadOn())w.deload=true;if(hr.samples.length>5){const x=hr.samples;w.hr={avg:Math.round(x.reduce((p,q)=>p+q,0)/x.length),max:Math.max(...x)}}hr.samples=[];
  S.sumW=w;S._celebrate=false;
  S.active=null;S.rest=null;msg='';LS.set('gymlog.active',null);LS.set('gymlog.rest',null);keepAwake(false);
  go('summary',()=>{workouts=[w,...workouts.filter(x=>x.id!==w.id)].sort((a,b)=>b.start-a.start);LS.set('gymlog.workouts',workouts)});
}

document.addEventListener('click',ev=>{
  const b=ev.target.closest('button,[data-close]');if(!b)return;
  const a=S.active,d=b.dataset;
  if(d.close){closeSheet();return}
  if(d.tab&&S.sheet){S.sheet.tab=d.tab;renderSheet();return}
      if(d.form){openSheet(d.form,'form');return}
  if(d.prog){openSheet(d.prog,bestOf(d.prog)?'progress':'form');return}
  if(d.back){const id=d.bpv;back(d.back,id?()=>{S.pv=id}:null);return}
  if(d.v){armDel=null;armDiscard=false;go(d.v);return}
  if(d.pv){armReset=false;armEd=null;go('preview',()=>{S.pv=d.pv});return}
  if(d.ptab){S.ptab=d.ptab;render();history.replaceState({...hs(),ptab:S.ptab},'');return}
  if(d.edit){armReset=false;armEd=null;go('edit',()=>{S.ed=d.edit});return}
  if(S.view==='edit'&&R[S.ed]){const r=R[S.ed];
    if(d.em){const [i,dd]=d.em.split('|').map(Number),j=i+dd;if(j<0||j>=r.ex.length)return;[r.ex[i],r.ex[j]]=[r.ex[j],r.ex[i]];armEd=null;saveR();render();return}
    if(d.es){const [i,dd]=d.es.split('|').map(Number),e=r.ex[i];if(dd>0&&e.sets.length<6)e.sets.push(e.t==='time'?[null,45]:[null,null]);if(dd<0&&e.sets.length>1)e.sets.pop();saveR();render();return}
    if(d.ed){const i=+d.ed;if(armEd!==i){armEd=i;render();return}armEd=null;r.ex.splice(i,1);saveR();render();toast('Removed');return}
    if(b.id==='edadd'){const v=$('edname').value.trim();if(!v)return;const tp=TYPE[v]||{n:v,t:'w',rest:90,sets:[[null,null],[null,null]],note:''};r.ex.push(JSON.parse(JSON.stringify({...tp,n:v,sets:tp.sets.map(x=>[null,x[1]&&tp.t!=='w'&&tp.t!=='bw'?x[1]:null])})));saveR();render();toast('Added '+v);return}
    if(b.id==='edreset'){if(!armReset){armReset=true;render();return}armReset=false;R[S.ed]=JSON.parse(JSON.stringify(DEF[S.ed]));saveR();render();toast('Reset to the original plan');return}
  }
  if(b.id==='hrconn'){connectHR();return}
  if(b.id==='hrdisc'){try{hr.dev&&hr.dev.gatt.disconnect()}catch(x){}return}
  if(d.start){start(d.start);return}
  if(d.chk&&a){const [ei,si]=d.chk.split('-').map(Number),e=a.ex[ei],s=e.sets[si];
    if(!s.done){const g=e.goal,pk=g&&g.kg!=null?g.kg:e.prev[si]?.kg,pr=g&&si===0?g.reps:e.prev[si]?.reps;if(s.kg===''&&pk!=null&&(e.t==='w'||e.t==='bw'))s.kg=String(pk);if(s.reps===''&&pr!=null)s.reps=String(pr)}
    s.done=!s.done;vib(12);s.pr=false;s.f=undefined;S.askF=null;if(s.done){const pv=e.sets.filter((x,i)=>i!==si&&x.done&&x.at).map(x=>x.at).sort().pop();s.at=Date.now();if(pv&&e.t!=='steps'){const r=Math.round((s.at-pv)/1000)-30;if(r>=20&&r<=600){const L=LS.get('gymlog.restlog',{});L[e.n]=[...(L[e.n]||[]),r].slice(-8);LS.set('gymlog.restlog',L)}}}else delete s.at;if(s.done&&(e.t==='w'||e.t==='bw')&&!deloadOn()&&!LS.get('gymlog.ftip',false)){LS.set('gymlog.ftip',true);setTimeout(()=>toast('Sets count as to failure. Stopped early? Tap the set number.'),700)}
    if(s.done&&(e.t==='w'||e.t==='bw')&&s.reps!==''){const num=x=>({kg:x.kg===''?null:+x.kg,reps:x.reps===''?null:+x.reps}),cur=num(s),hist=sessions(e.n);
      if(hist.length){const best=Math.max(...hist.map(x=>score(e.t,topSet(e.t,x.e.sets)))),today=Math.max(0,...e.sets.filter((x,i)=>i!==si&&x.pr).map(x=>score(e.t,num(x)))),sc=score(e.t,cur);
        if(sc>best+0.001&&sc>today+0.001){s.pr=true;setTimeout(()=>{toast('New record: '+setTxt(e,cur)+' on '+e.n);confetti()},60)}}}
    const ssA=s.done&&e.ss&&a.ex[ei+1]&&a.ex[ei+1].sets.some(x=>!x.done);
    if(s.done&&e.rest&&!ssA){S.rest={end:Date.now()+e.rest*1000,total:e.rest};LS.set('gymlog.rest',S.rest);armRest();try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(x){}}
    persistDraft();render();
    if(s.done){const nx=a.ex[ei+1],pv=a.ex[ei-1];if(ssA)setTimeout(()=>carGo(ei+1,true),350);else if(pv&&pv.ss&&pv.sets.some(x=>!x.done))setTimeout(()=>carGo(ei-1,true),350)}
    return}
  if(d.add&&a){const e=a.ex[+d.add],l=e.sets[e.sets.length-1];e.sets.push({kg:l?l.kg:'',reps:l?l.reps:'',done:false});persistDraft();render();return}
  if(d.rmset&&a){a.ex[+d.rmset].sets.pop();persistDraft();render();return}
  if(d.rmex&&a){if(!b.classList.contains('armed')){b.classList.add('armed');b.textContent='Tap again to remove';return}a.ex.splice(+d.rmex,1);S.swap=null;persistDraft();render();return}
  if(d.swap&&a){S.swap=S.swap===+d.swap?null:+d.swap;render();return}
  if(d.eqm&&a){const [i,m]=d.eqm.split('|'),e=a.ex[+i];EQ[e.n]=Object.assign({},EQ[e.n],{mode:m});LS.set('gymlog.eq',EQ);e.u=m;const ns=exState(e.n,e.t,e.rest,e.note,null);e.prev=ns.prev;e.goal=ns.goal;for(const x of e.sets)if(!x.done)x.kg='';persistDraft();render();toast(m==='pin'?e.n+': counting plates now':e.n+': back to kg');return}
  if(d.eqs&&a){const [i,v]=d.eqs.split('|'),e=a.ex[+i];EQ[e.n]=Object.assign({},EQ[e.n],{step:+v});LS.set('gymlog.eq',EQ);e.goal=goalCalc(e.n,e.t,e.prev);persistDraft();render();return}
  if(d.rl&&a){const [ei,si]=d.rl.split('-').map(Number),x=a.ex[ei].sets[si];x.f=x.f==='r'?undefined:'r';vib(8);persistDraft();render();toast(x.f?'Set '+(si+1)+': stopped with reps left':'Set '+(si+1)+': to failure');return}
  if(d.ef&&a){const [ei,si,f]=d.ef.split('-');const st=a.ex[+ei].sets[+si];st.f=f;S.askF=null;persistDraft();vib(8);render();return}
  if(d.noteed!=null&&a){S.noteEd=+d.noteed;S.swap=null;render();const n=$('noteinp');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}return}
  if(d.notesave!=null&&a){const n=a.ex[+d.notesave].n,v=$('noteinp').value.trim();if(v)NOTES[n]=v;else delete NOTES[n];LS.set('gymlog.notes',NOTES);S.noteEd=null;render();toast(v?'Note saved for next time':'Note removed');return}
  if(d.swapto&&a){{const [i0,n0]=d.swapto.split('|'),o=a.ex[+i0].n,SW=LS.get('gymlog.swaps',{});SW[o]=SW[o]||{};SW[o][n0]=(SW[o][n0]||0)+1;LS.set('gymlog.swaps',SW)}const [i,n]=d.swapto.split('|'),tp=TYPE[n]||{t:'w',rest:90,sets:[[null,null],[null,null]]};a.ex[+i]=exState(n,tp.t,tp.rest,tp.note||'',tp.sets);S.swap=null;persistDraft();render();toast('Swapped to '+n);return}
  if(b.id==='addex'&&a){const v=$('newex').value.trim();if(!v)return;const tp=TYPE[v]||{t:'w',rest:90,sets:[[null,null],[null,null]]};a.ex.push(exState(v,tp.t,tp.rest,tp.note||'',tp.sets));S.fi=a.ex.length-1;persistDraft();render();window.scrollTo({top:0,behavior:'smooth'});return}
  if(b.id==='finish'&&a){finish();return}
  if(b.id==='discard'&&a){if(!armDiscard){armDiscard=true;render();return}armDiscard=false;S.active=null;S.rest=null;msg='';LS.set('gymlog.active',null);LS.set('gymlog.rest',null);keepAwake(false);go('week');return}
  if(d.del){if(armDel!==d.del){armDel=d.del;render();return}armDel=null;workouts=workouts.filter(w=>w.id!==d.del);LS.set('gymlog.workouts',workouts);render();return}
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
    else if(ty==='progx'){S.cprog=null;render();return}
    else if(ty==='apply'){if(S.active){toast('Finish or discard your current workout first');return}const P=PROG[p[0]];if(!P)return;if(!LS.get('gymlog.trainerplan',null))LS.set('gymlog.trainerplan',JSON.parse(JSON.stringify(R)));for(const k of Object.keys(R))delete R[k];Object.assign(R,P.R());for(const r of Object.values(R))for(const e of r.ex)if(!TYPE[e.n])TYPE[e.n]=e;LS.set('gymlog.program',p[0]);saveR();S.cprog=null;toast(`Switched to ${P.name}`);window.scrollTo(0,0)}
    else if(ty==='restore'){if(S.active){toast('Finish or discard your current workout first');return}const tp=LS.get('gymlog.trainerplan',null);if(tp){for(const k of Object.keys(R))delete R[k];Object.assign(R,tp);localStorage.removeItem('gymlog.program');localStorage.removeItem('gymlog.trainerplan');saveR();toast("Trainer's plan restored")}}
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
  if(t.id==='rsfile'&&t.files[0]){t.files[0].text().then(x=>{$('restore').value=x;restore()});return}
  if(t.dataset.er!=null&&R[S.ed]){R[S.ed].ex[+t.dataset.er].rest=+t.value;saveR();return}
  if(t.dataset.set){SET[t.dataset.set]=t.checked;LS.set('gymlog.settings',SET);if(t.dataset.set==='notify'&&t.checked){if(!('Notification' in window)){toast('This phone does not support alerts');t.checked=SET.notify=false;LS.set('gymlog.settings',SET)}else Notification.requestPermission().then(p=>{if(p!=='granted'){toast('Alerts are blocked. Allow notifications for this app in phone settings.');SET.notify=false;LS.set('gymlog.settings',SET);render()}else toast('You will get an alert when rest ends')})}return}
  if(t.id==='rname'&&R[S.ed]){const v=t.value.trim();if(v){R[S.ed].name=v;saveR();toast('Renamed')}return}
});
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.id==='edname')$('edadd').click();if(ev.key==='Enter'&&ev.target.id==='newex')$('addex').click();if(ev.key==='Enter'&&ev.target.id==='noteinp')document.querySelector('[data-notesave]').click();if(ev.key==='Escape'&&S.sheet)closeSheet()});
setInterval(()=>{const c=$('clock')||$('miniclock');if(c&&S.active)c.textContent=fmtT((Date.now()-S.active.start)/1000);if(S.rest)renderRest()},1000);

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
