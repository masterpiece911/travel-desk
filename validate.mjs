import {readFile} from 'node:fs/promises';
const schema=JSON.parse(await readFile(new URL('./itinerary.schema.json',import.meta.url),'utf8'));

// Small validator for the JSON Schema vocabulary used in itinerary.schema.json.
// No dependencies; any full Draft 2020-12 validator may also consume the schema.
const typeOf=v=>v===null?'null':Array.isArray(v)?'array':typeof v;
const own=(o,k)=>Object.hasOwn(o,k);
function validDate(v){
 const d=new Date(v+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v;
}
function check(v,s,path='$'){
 const fail=message=>{throw Error(path+': '+message);};
 if(s.$ref){const ref=s.$ref.split('/').slice(1).reduce((n,k)=>n?.[k],schema);if(!ref)fail('invalid schema reference');return check(v,ref,path);}
 if(s.anyOf){if(!s.anyOf.some(rule=>{try{check(v,rule,path);return true;}catch{return false;}}))fail('does not match permitted types');return;}
 if(s.type&&!([s.type].flat().includes(typeOf(v))))fail('expected '+[s.type].flat().join(' or '));
 if(s.enum&&!s.enum.includes(v))fail('unrecognized value');
 if(typeof v==='string'){
  if(s.minLength!==undefined&&v.length<s.minLength)fail('string too short');
  if(s.pattern&&!new RegExp(s.pattern).test(v))fail('invalid string format');
  if(s.format==='date'&&!validDate(v))fail('invalid calendar day');
  if(s.format==='date-time'&&(!validDate(v.slice(0,10))||!Number.isFinite(Date.parse(v))||Number(v.slice(11,13))>23))fail('invalid timestamp');
 }
 if(typeof v==='number'&&!Number.isFinite(v))fail('nonfinite number');
 if(Array.isArray(v)){
  if(s.minItems!==undefined&&v.length<s.minItems)fail('too few items');
  if(s.maxItems!==undefined&&v.length>s.maxItems)fail('too many items');
  v.forEach((item,index)=>{const rule=s.prefixItems?.[index]||s.items;if(rule)check(item,rule,path+'['+index+']');});
 }
 if(typeOf(v)==='object'){
  for(const key of s.required||[])if(!own(v,key))fail('missing '+key);
  for(const [key,value] of Object.entries(v)){
   if(s.properties&&own(s.properties,key))check(value,s.properties[key],path+'.'+key);
   else if(s.additionalProperties===false)fail('unexpected field');
   else if(typeof s.additionalProperties==='object')check(value,s.additionalProperties,path+'.'+key);
  }
 }
}
export function validateItinerary(data){
 check(data,schema);
 const ids=new Set();
 for(const [index,i] of data.items.entries()){
  if(ids.has(i.id))throw Error('items['+index+']: duplicate id');
  ids.add(i.id);
  if(i.start&&i.end&&Date.parse(i.end)<Date.parse(i.start))throw Error('items['+index+']: end precedes start');
  if(i.tripStart&&i.tripStart>i.date)throw Error('items['+index+']: tripStart is after event');
  if(['rail','flight','car','ferry','bus','transfer'].includes(i.type)&&(!i.from||!i.to))throw Error('items['+index+']: journey requires origin and destination');
 }
 for(const [index,leg] of (data.mapLegs||[]).entries())if(!ids.has(leg[0]))throw Error('mapLegs['+index+']: unknown event id');
 return data;
}
