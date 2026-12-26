import {readFile} from 'node:fs/promises';
const mapGeometry=JSON.parse(await readFile(new URL('./demo-map.json',import.meta.url),'utf8'));
export function demo(now=new Date()){
 const day=offset=>new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()+offset)).toISOString().slice(0,10);
 const d1=day(4),d2=day(5),d3=day(6),d4=day(7);
 const offset=date=>Number(new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Berlin',timeZoneName:'shortOffset'}).formatToParts(new Date(date+'T12:00:00Z')).find(p=>p.type==='timeZoneName').value.replace('GMT',''));
 const time=(date,hhmm)=>date+'T'+hhmm+':00+'+String(offset(date)).padStart(2,'0')+':00';
 const tz=date=>offset(date)===2?'CEST':'CET';
 const trip=(id,type,date,from,to,title,depart,arrive,source,extra={})=>({id,type,date,tripStart:d1,from,to,location:to,title,start:time(date,depart),end:time(date,arrive),depart:depart+' '+tz(date),arrive:arrive+' '+tz(date),serviceNumber:title.split(' · ').at(-1),source,...extra});
 const stay=(id,date,endDate,location,title)=>({id,type:'stay',date,tripStart:d1,location,title,start:time(date,'15:00'),end:time(endDate,'11:00'),depart:'Check-in 15:00',arrive:'Check-out 11:00',source:'Example booking'});
 return {checked:now.toISOString(),demo:true,items:[
  trip('demo-flight','flight',d1,'Berlin','Cologne','Demo Airlines · DM 123','10:20','11:35','Example airline',{seat:'12A'}),
  stay('demo-hotel',d1,d2,'Cologne','Example Riverside Hotel'),
  trip('demo-rail','rail',d2,'Cologne','Frankfurt','Demo Rail · DR 456','12:00','13:20','Example rail app',{coach:'3',seat:'21'}),
  stay('demo-hotel2',d2,d3,'Frankfurt','Example City Hotel'),
  {id:'demo-transfer',type:'transfer',date:d3,tripStart:d1,from:'Frankfurt',to:'Stuttgart',location:'Stuttgart',title:'Example transfer',source:'Inferred',inferred:true},
  stay('demo-hotel3',d3,d4,'Stuttgart','Example Park Hotel'),
  trip('demo-return','rail',d4,'Stuttgart','Berlin','Demo Rail · DR 789','12:00','16:50','Example rail app')
 ],mapGeometry,mapLegs:[['demo-flight','Berlin','Cologne',.8],['demo-rail','Cologne','Frankfurt',0],['demo-transfer','Frankfurt','Stuttgart',0],['demo-return','Stuttgart','Berlin',.1]]};
}
