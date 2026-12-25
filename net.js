/* global Peer */
// Ikki xil ulanish: internet (kod bilan, PeerJS/WebRTC) va eski hotspot serveri (server.js).
// Internetda xona egasi markaz: mehmon xabarlari u orqali boshqalarga tarqaladi.
export const net={mode:null,id:0,code:'',on:()=>{},joined:()=>{},closed:()=>{},welcome:()=>({})};
const PRE='cubix-uz-',ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const options=()=>({...(globalThis.CUBIX_PEER||{})});
const conns=new Map(),seen=new Map();
// sahifa yopilganda WebRTC kech xabar beradi: darhol uzamiz va jim qolganlarni tekshiramiz
globalThis.addEventListener?.('pagehide',()=>peer?.destroy());
setInterval(()=>{
  const old=Date.now()-12000;
  if(net.mode==='host')for(const [id,c] of conns){if(seen.get(id)<old){c.close();drop(id);}}
  else if(net.mode==='guest'&&seen.get(0)<old){net.mode=null;peer.destroy();net.closed();}
},2000);
function drop(id){if(!conns.delete(id))return;const m={t:'left',from:id};relay(m);net.on(m);}let peer,up,next=1;
const relay=(m,skip)=>{for(const [id,c] of conns)if(id!==skip&&c.open)c.send(m);};
export function send(m){
  m.from=net.id;
  if(net.mode==='host')relay(m);
  else if(net.mode==='guest'){if(up?.open)up.send(m);}
  else if(net.mode==='lan')fetch('api/send',{method:'POST',body:JSON.stringify(m)}).catch(()=>{});
}
const why=e=>({'peer-unavailable':'Bunday kodli xona topilmadi.','network':'Internet yo‘q yoki signal serveriga ulanib bo‘lmadi.','server-error':'Signal serveri javob bermayapti.','browser-incompatible':'Brauzeringiz WebRTC’ni qo‘llamaydi.'}[e?.type]||'Ulanib bo‘lmadi.');
export function host(tries=3){
  return new Promise((ok,no)=>{
    if(!globalThis.Peer)return no(new Error('PeerJS yuklanmadi.'));
    const code=Array.from({length:5},()=>ABC[Math.random()*ABC.length|0]).join('');
    peer=new Peer(PRE+code,options());
    peer.on('open',()=>{net.mode='host';net.id=0;net.code=code;ok(code);});
    peer.on('error',e=>{if(net.mode)return;peer.destroy();if(e.type==='unavailable-id'&&tries)host(tries-1).then(ok,no);else no(new Error(why(e)));});
    peer.on('disconnected',()=>{if(!peer.destroyed)peer.reconnect();});
    peer.on('connection',c=>{
      let id;
      c.on('open',()=>{if(conns.size>=7)return c.close();id=next++;conns.set(id,c);seen.set(id,Date.now());c.send({t:'welcome',id,...net.welcome()});net.joined(id);});
      c.on('data',m=>{if(id===undefined||!m||typeof m!=='object')return;m.from=id;seen.set(id,Date.now());relay(m,id);net.on(m);});
      c.on('close',()=>drop(id));
    });
  });
}
export function join(code){
  return new Promise((ok,no)=>{
    if(!globalThis.Peer)return no(new Error('PeerJS yuklanmadi.'));
    peer=new Peer(options());
    const fail=text=>{clearTimeout(t);peer.destroy();no(new Error(text));};
    const t=setTimeout(()=>fail('Javob yo‘q. Kodni va internetni tekshiring.'),20000);
    peer.on('error',e=>{if(!net.mode)fail(why(e));});
    peer.on('open',()=>{
      up=peer.connect(PRE+code.trim().toUpperCase(),{reliable:true});
      up.on('data',m=>{seen.set(0,Date.now());if(m.t==='welcome'){clearTimeout(t);net.mode='guest';net.id=m.id;net.code=code;ok(m);}else net.on(m);});
      up.on('close',()=>{if(net.mode==='guest'){net.mode=null;net.closed();}});
    });
  });
}
export async function lan(){
  try{const r=await fetch('api/world');if(!r.headers.get('content-type')?.includes('json'))return null;const w=await r.json();net.mode='lan';net.id=w.id;return w;}catch{return null;}
}
export function lanListen(){new EventSource('api/events?id='+net.id).onmessage=e=>net.on(JSON.parse(e.data));}
