import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {demo} from './demo.mjs';
const args=process.argv.slice(2);
if(args.length&&!(args.length===2&&args[0]==='--data'))throw Error('Usage: node build.mjs [--data /secure/itinerary.json]');
const data=args.length?JSON.parse(await readFile(resolve(args[1]),'utf8')):demo();
if(!Array.isArray(data.items)||!Number.isFinite(Date.parse(data.checked)))throw Error('Expected checked ISO timestamp and items array');
const ids=new Set();
for(const i of data.items){
 if(!i.id||ids.has(i.id)||!/^\d{4}-\d{2}-\d{2}$/.test(i.date||'')||!i.type||!i.title)throw Error('Invalid itinerary item or duplicate id');
 ids.add(i.id);
 for(const key of ['start','end','checkinOpens'])if(i[key]!=null&&!Number.isFinite(Date.parse(i[key])))throw Error('Invalid itinerary date/time');
 if(i.start&&i.end&&Date.parse(i.end)<Date.parse(i.start))throw Error('End precedes start');
}
const [html,sw,worker,push,assets]=await Promise.all(['index.html','sw.js','worker.mjs','push.mjs','assets.json'].map(name=>readFile(new URL(name,import.meta.url),'utf8')));
const {manifest,icons}=JSON.parse(assets);
const values={HTML:html,SW:sw,DATA:data,MANIFEST:manifest,ICONS:icons};
const server=push.replace(/^export (async )?function /gm,(_,async='')=>async+'function ')+'\n'+worker.replace(/^import \{pushRoute\} from '\.\/push\.mjs';$/m,'').replace(/__(HTML|SW|DATA|MANIFEST|ICONS)_LITERAL__/g,(_,name)=>JSON.stringify(values[name]));
await mkdir('dist/server',{recursive:true});
await writeFile('dist/server/index.mjs',server);
console.log(args.length?'Built private artifact (dist is ignored; do NOT upload or commit).':'Built fictional demo at dist/server/index.mjs');
