// Hotspot serveri: node server.js
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const seed=Math.floor(Math.random()*10000),start=Date.now(),edits=new Map(),clients=new Map();let next=1;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const cast=m=>{for(const [id,res] of clients)if(id!==m.from)res.write('data: '+JSON.stringify(m)+'\n\n');};
http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x');
  if(u.pathname==='/api/world'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({id:next++,seed,time:(Date.now()-start)/1000,edits:[...edits.values()]}));}
  if(u.pathname==='/api/events'){const id=+u.searchParams.get('id');res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});res.write(':\n\n');clients.set(id,res);req.on('close',()=>{clients.delete(id);cast({t:'left',from:id});});return;}
  if(u.pathname==='/api/send'){let b='';req.on('data',d=>{b+=d;if(b.length>8000)req.destroy();});req.on('end',()=>{
    try{const m=JSON.parse(b);if(!clients.has(m.from))return res.end();
      if(m.t==='b'){if(![m.d,m.x,m.y,m.z,m.id].every(Number.isInteger)||m.d<0||m.d>2||m.id<0||m.id>95)return res.end();edits.set([m.d,m.x,m.y,m.z].join(),[m.d,m.x,m.y,m.z,m.id]);}
      cast(m);
    }catch{}res.end();});return;}
  const f=path.join(__dirname,u.pathname==='/'?'index.html':path.normalize(u.pathname));
  if(!f.startsWith(__dirname+path.sep))return res.writeHead(403).end();
  fs.readFile(f,(e,d)=>{if(e)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':types[path.extname(f)]||'text/plain'});res.end(d);});
}).listen(8080,'0.0.0.0',()=>{console.log('Shu telefonda: http://localhost:8080');for(const n of Object.values(os.networkInterfaces()).flat())if(n.family==='IPv4'&&!n.internal)console.log('Do‘stlar uchun: http://'+n.address+':8080');});
