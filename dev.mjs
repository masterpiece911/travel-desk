import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
if(process.argv.length>2)throw Error('Local server only accepts fictional demo data.');
execFileSync(process.execPath,['build.mjs'],{stdio:'inherit'});
const {default:worker}=await import('./dist/server/index.mjs');
const port=Number(process.env.PORT||4173);
createServer(async(req,res)=>{
 try{
  // No production credentials, private data or write APIs on the demo server.
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
  const url=new URL(req.url,'http://localhost:'+port);
  const result=await worker.fetch(new Request(url,{method:req.method}),{});
  res.writeHead(result.status,Object.fromEntries(result.headers));
  res.end(Buffer.from(await result.arrayBuffer()));
 }catch{res.writeHead(500);res.end('Demo server error');}
}).listen(port,'127.0.0.1',()=>console.log('Demo: http://127.0.0.1:'+port));
