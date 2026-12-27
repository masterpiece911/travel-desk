import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {demo} from './demo.mjs';
import {validateItinerary} from './validate.mjs';

// Export the same UI, not a second implementation. The only differences are
// a local data payload and data-URI icons instead of network asset requests.
const args=process.argv.slice(2),privateMode=args[0]==='--data'&&args.length===2;
if(args.length&&!privateMode&&!(args.length===1&&args[0]==='--portable-demo'))throw Error('Usage: node artifact.mjs [--portable-demo | --data /private/itinerary.json]');
const json=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const template=await readFile(new URL('index.html',import.meta.url),'utf8');
const {icons}=JSON.parse(await readFile(new URL('assets.json',import.meta.url),'utf8'));
let payload;
if(privateMode){
 const data=validateItinerary(JSON.parse(await readFile(resolve(args[1]),'utf8')));
 payload=json({...data,artifact:true});
}else{
 // Evaluate the same fixture on each launch, including its timezone offsets.
 // No dates from the build machine get baked into a downloadable demo.
 const {mapGeometry}=validateItinerary(demo());
 payload='(()=>{const mapGeometry='+json(mapGeometry)+';const demo='+demo.toString()+';return {...demo(),artifact:true};})()';
}
const html=template.replace('__TRAVEL_DESK_DATA__',()=> '/* TRAVEL_DESK_DATA_BEGIN */'+payload+'/* TRAVEL_DESK_DATA_END */')
 .replace('<link rel="manifest" href="/manifest.webmanifest">','')
 .replace(/href="(\/icon-\d+\.png)"/g,(_,p)=>'href="data:image/png;base64,'+icons[p]+'"');
const output=args[0]==='--portable-demo'?'portable-demo.html':privateMode?'dist/private.html':'dist/demo.html';
await mkdir('dist',{recursive:true});
await writeFile(output,html,{mode:privateMode?0o600:0o644});
console.log(output+(privateMode?' — PRIVATE local snapshot, never publish or commit.':' — standalone fictional demo, same renderer; no account or backend required.'));
