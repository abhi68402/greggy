// Builds library.json from free-exercise-db (public domain, github.com/yuhonas/free-exercise-db).
// usage: node tools/build-library.mjs path/to/exercises.json
// Output: {m:[muscles],e:[equipment],l:[levels],c:[categories],x:[[id,name,muscle#,[secondary#],equip#,level#,cat#,[steps]]]}
import {readFileSync,writeFileSync,statSync} from 'node:fs';
const src=process.argv[2];if(!src){console.error('usage: node tools/build-library.mjs exercises.json');process.exit(1)}
const raw=JSON.parse(readFileSync(src,'utf8'));
const E={m:[],e:[],l:[],c:[]},ix=(k,v)=>{let i=E[k].indexOf(v);if(i<0)i=E[k].push(v)-1;return i};
const x=raw.map(e=>[e.id,e.name,ix('m',(e.primaryMuscles||[])[0]||''),(e.secondaryMuscles||[]).map(v=>ix('m',v)),ix('e',e.equipment||'body only'),ix('l',e.level||'beginner'),ix('c',e.category||'strength'),(e.instructions||[]).map(s=>s.trim())]);
const f=new URL('../library.json',import.meta.url);writeFileSync(f,JSON.stringify({...E,x}));
console.log(x.length+' exercises, '+Math.round(statSync(f).size/1024)+' KB');
