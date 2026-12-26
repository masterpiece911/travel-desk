import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {demo} from './demo.mjs';
import {validateItinerary} from './validate.mjs';
if(process.argv.length>2)throw Error('Artifact export only accepts the fictional demo. Keep personal data private.');
const data={...validateItinerary(demo()),artifact:true};
const html=(await readFile('index.html','utf8')).replace('__TRAVEL_DESK_DATA__',()=>JSON.stringify(data).replace(/</g,'\\u003c'));
await mkdir('dist',{recursive:true});await writeFile('dist/demo.html',html);
console.log('dist/demo.html — standalone, fictional demo; no account, backend or network required.');
