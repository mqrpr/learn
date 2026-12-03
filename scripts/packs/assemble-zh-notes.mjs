import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from "node:fs";
const R="/home/user/learn", N="/mnt/project-files/hsk-zh/notes";
const pn = await import(`${R}/public/js/study/pack-notes.js`);
await import(`${R}/public/js/lang/index.js`);
const by = {};
for (let i=1;i<=46;i++){ if(!existsSync(`${N}/out${i}.json`)) continue;
  const inp=JSON.parse(readFileSync(`${N}/in${i}.json`)); const out=JSON.parse(readFileSync(`${N}/out${i}.json`));
  Object.assign((by[inp.pack] ??= {}), out.items ?? out); }
const seedPath=`${R}/library/catalogue-seed.json`; const seed=JSON.parse(readFileSync(seedPath,"utf8"));
seed.notes ??= {};
for (const [id, items] of Object.entries(by)){
  const pack=JSON.parse(readFileSync(`${R}/packs/${id}.json`));
  const notes={format:"lexicommons-notes",version:1,pack:id,language:"zh",source:{by:"Lexicommons",drafted:"claude-sonnet-5-5 (first pass, not yet reviewed)",at:"2026-11-28"},items};
  const r=pn.checkNotes(notes,pack);
  if(r.errors.length){console.log(id,"ERR",r.errors.slice(0,5));continue}
  const version=await pn.notesVersion(r.notes);
  const dir=`${R}/library/notes/${id}`; mkdirSync(dir,{recursive:true});
  for(const f of readdirSync(dir)) rmSync(`${dir}/${f}`);
  writeFileSync(`${dir}/${version}.json`, pn.notesText(r.notes));
  seed.notes[id]={version,url:pn.notesUrl(id,version),sentences:Object.keys(r.notes.items).length};
  console.log(id,Object.keys(items).length,"of",pack.items.length,version,"warn",r.warnings.length);
}
// keep style of file: re-serialise only the notes entries via text replace is risky; write with 1-space indent as original
writeFileSync(seedPath, JSON.stringify(seed,null,1)+"\n");
