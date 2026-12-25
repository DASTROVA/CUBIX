import * as THREE from './lib/three.module.js';
import {CFG} from './config.js';
import {BLOCKS,isSolid,isRail,isDoor,boxOf,flow} from './blocks.js';
import * as I from './items.js';
import {Mobs,TYPES} from './mobs.js';
import {Carts,cartModel} from './cart.js';
import {makeFX} from './fx.js';
import {color} from './blocks.js';
import {Drops,shadow} from './drops.js';
import {net,send,host,join,lan,lanListen} from './net.js';
import {makeHuman,makeHand} from './model.js';
import {World} from './world.js';
import {Player} from './player.js';
const $=s=>document.querySelector(s);
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('cubix',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=no;});
const store=async(mode,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>ok(r.result);t.onerror=no;});};
let saved,canSave=true;
try{saved=await store('readonly',s=>s.get('world'));}catch{canSave=false;$('#msg').textContent='Saqlash ishlamayapti, dunyo yo‘qoladi.';}

const renderer=new THREE.WebGLRenderer({canvas:$('#game'),antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1));
const scene=new THREE.Scene();scene.background=new THREE.Color('#8ec5e8');
scene.fog=new THREE.Fog('#8ec5e8',CFG.size*1.8,CFG.size*CFG.radius);
const cam=new THREE.PerspectiveCamera(75,1,.1,200);cam.rotation.order='YXZ';
const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();};
addEventListener('resize',resize);resize();

const room=await lan();
if(room){saved=null;canSave=false;}
const seed=room?.seed??saved?.seed??Math.floor(Math.random()*10000);
const world=new World(scene,seed,{0:saved?.edits??{},...saved?.more});
if(room)for(const e of room.edits)world.put(...e);
if(saved?.dim)world.setDim(saved.dim);
const player=new Player(world,saved?.pos??{x:8.5,y:Math.max(world.heightAt(8,8),CFG.sea)+8,z:8.5});
let bed=saved?.bed??null,back=saved?.back??null,bossDead=saved?.bossDead??false;
if(saved?.items)saved.items.forEach((v,i)=>I.slots[i]=v);
else for(const [id,n] of Object.entries(saved?.inv??{}))if(n)I.give(+id,n);
saved?.armor?.forEach((v,i)=>I.armor[i]=v);
for(const s of I.slots)if(s?.id===24)s.id=111;
const furnaces=saved?.furnaces??{};
let creative=saved?.creative??false,hp=saved?.hp??20,food=saved?.food??20,time=room?.time??saved?.time??60,tick=0,regen=0,openF=null;
let sel=0,yaw=saved?.yaw??0,pitch=0,playing=false;
scene.add(cam);
const human=makeHuman();scene.add(human);
const hand=makeHand(cam);
let third=false,swing=0,phase=0;
const held=()=>I.slots[sel]?.id??0;
function hud(){
  $('#bar').replaceChildren(...I.slots.slice(0,9).map((v,i)=>{const b=document.createElement('button');b.className='cell'+(i===sel?' on':'');if(v)b.innerHTML=`<img src="${I.pic(v.id)}" alt="">${v.n>1?v.n:''}`;b.onclick=()=>{sel=i;hud();};return b;}));
  const row=(ch,v,c)=>`<span class="${c}">${ch.repeat(Math.ceil(v/2))}<s>${ch.repeat(10-Math.ceil(v/2))}</s></span>`;
  $('#stat').innerHTML=creative?'Creative':`${I.defence()?row('⛨',Math.min(20,I.defence()*2),'ar'):''}<div>${row('♥',Math.max(0,hp),'hp')} ${row('●',food,'fd')}</div><div id="xp"><i style="width:${xp%10*10}%"></i><b>${xp/10|0}</b></div>`;
  $('#mode').textContent=creative?'Rejim: creative':'Rejim: survival';
}
function toggleBag(kind){
  if(!$('#inv').hidden){I.close();openF=null;$('#inv').hidden=true;playing=true;hud();if(fine)$('#game').requestPointerLock?.();return;}
  if(!playing)return;
  playing=false;for(const k in keys)keys[k]=false;openF=kind==='furnace'?arguments[1]:null;
  $('#inv').hidden=false;$('#title').textContent=kind==='table'?'Verstak':kind==='furnace'?'Pechka':'Inventar';
  I.open(kind,openF,creative,hud);document.exitPointerLock?.();
}
const overSpawn=()=>({x:8.5,y:Math.max(world.heightAt(8,8),CFG.sea)+8,z:8.5});
let toastT=0;
function toast(text){$('#toast').textContent=text;$('#toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('#toast').hidden=true,3500);}
function setDim(d){
  dismount();world.setDim(d);mobs.clear();
}
function respawn(){
  setDim(0);
  const ok=bed&&world.get(...bed)===52;
  Object.assign(player.pos,ok?{x:bed[0]+.5,y:bed[1]+.6,z:bed[2]+.5}:overSpawn());player.vy=0;
}
// darvoza: oddiy olamdan yangi olamga va qaytib
function travel(portal){
  if(world.dim===0){
    back={...player.pos};const d=portal===53?1:2;setDim(d);
    Object.assign(player.pos,{x:8.5,y:d===1?34:24,z:8.5});toast(d===1?'Yulduz olami. Darvoza yoningizda.':'Cho‘g‘ olami. Lavadan ehtiyot bo‘ling!');
  }else{setDim(0);Object.assign(player.pos,back??overSpawn());toast('Uyga qaytdingiz.');}
  player.vy=0;save();
}
function sleep(x,y,z){
  if(world.dim){toast('Bu olamda uxlab bo‘lmaydi.');return;}
  bed=[x,y,z];
  if(time%600<330){toast('Qayta tug‘ilish joyi saqlandi. Uxlash uchun tunni kuting.');return;}
  time=Math.ceil(time/600)*600+5;send({t:'time',time});mobs.clear();hp=20;toast('Xayrli tong!');reflow($('#flash'),'sleep');hud();
}
function hurt(n){
  if(creative||!playing&&net.mode)return;shake=.4;reflow($('#flash'),'on');hp-=n*(1-Math.min(.8,I.defence()*.045));
  if(hp<=0){respawn();hp=food=20;xp=0;document.body.classList.add('dead');$('#msg').textContent='Halok bo‘ldingiz. Qayta tug‘ilish joyiga qaytdingiz.';pause();}
  hud();
}
const mobs=new Mobs(scene,world);
const carts=new Carts(scene,world);
saved?.carts?.forEach(c=>carts.set(c));
const fx=makeFX(scene);
const drops3=new Drops(scene,world),mine=shadow(human);
const opt={res:1,radius:3,shadows:true,fog:true,fov:75,sens:1,btn:64};
try{Object.assign(opt,JSON.parse(localStorage.getItem('cubix-set')));}catch{}
function apply(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)*Math.min(1,opt.res)*Math.max(1,opt.res)/(devicePixelRatio>1&&opt.res<=1?Math.min(devicePixelRatio,1.5):1));resize();
  CFG.radius=opt.radius;scene.fog.far=opt.fog?CFG.size*opt.radius:999;scene.fog.near=opt.fog?CFG.size*opt.radius*.6:998;
  if(world.ao!==opt.shadows){world.ao=opt.shadows;for(const k of world.meshes.keys())world.dirty.add(k);}
  cam.fov=opt.fov;cam.updateProjectionMatrix();document.body.style.setProperty('--btn',opt.btn+'px');
  for(const k in opt){const el=$('#'+k);if(el)el[el.type==='checkbox'?'checked':'value']=opt[k];}
  try{localStorage.setItem('cubix-set',JSON.stringify(opt));}catch{}
}
for(const k in opt)$('#'+k).oninput=e=>{opt[k]=e.target.type==='checkbox'?e.target.checked:+e.target.value;$('#preset').value='';apply();};
$('#preset').onchange=e=>{if(e.target.value==='')return;Object.assign(opt,[{res:.5,radius:2,shadows:false,fog:true},{res:.75,radius:3,shadows:true,fog:true},{res:1,radius:4,shadows:true,fog:true}][e.target.value]);apply();};
$('#opt').onclick=()=>$('#set').hidden=false;$('#back').onclick=()=>$('#set').hidden=true;
apply();
function toss(){
  const s=I.slots[sel];if(!playing||!s)return;
  drops3.add(s.id,1,player.pos.x,player.pos.y+1,player.pos.z,-Math.sin(yaw)*5,-Math.cos(yaw)*5);I.use(sel);hud();
}
let xp=saved?.xp??0,shake=0;
const reflow=(el,c)=>{el.classList.remove(c);void el.offsetWidth;el.classList.add(c);};
const rain=new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({length:600},()=>new THREE.Vector3(Math.random()*30-15,Math.random()*20,Math.random()*30-15))),new THREE.PointsMaterial({color:'#cfe4ff',size:.08}));
scene.add(rain);
const stars=new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({length:700},()=>new THREE.Vector3().randomDirection().multiplyScalar(90))),new THREE.PointsMaterial({color:'#fff6c0',size:2,sizeAttenuation:false,fog:false}));
scene.add(stars);
const clouds=new THREE.Group();{const m=new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.75,fog:false});
  clouds.material=m;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(const [x,z,w,d] of [[6,9,18,10],[38,42,24,14]]){const c=new THREE.Mesh(new THREE.BoxGeometry(w,2,d),m);c.position.set(i*64+x,72,j*64+z);clouds.add(c);}}
scene.add(clouds);
hud();
const save=()=>{if(canSave)store('readwrite',s=>s.put({seed,edits:world.all[0],more:{1:world.all[1],2:world.all[2]},dim:world.dim,bed,back,bossDead,carts:carts.all(),pos:player.pos,xp,items:I.slots,armor:I.armor,furnaces,creative,hp,food,time,yaw},'world')).catch(()=>{});};
let timer=setInterval(save,5000);
addEventListener('pagehide',save);

function ray(){
  const dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));let prev=null;
  const eye={x:player.pos.x,y:player.pos.y+1.62,z:player.pos.z};
  for(let t=0;t<CFG.reach;t+=.05){
    const c=['x','y','z'].map(a=>Math.floor(eye[a]+dir[a]*t)),id=world.get(...c);
    if(id&&id!==7&&id!==63){
      const [x0,z0,x1,z1,h]=boxOf(id),f=['x','y','z'].map((a,i)=>eye[a]+dir[a]*t-c[i]);
      if(f[1]<h&&f[0]>=x0&&f[0]<=x1&&f[2]>=z0&&f[2]<=z1)return {hit:c,id,prev};
    }
    prev=c;
  }
}
const dig={key:'',n:0};
let holding=0,burn=0,flowT=0,biomeT=3,biomeNow='';
const BIOMES={forest:'O‘rmon',desert:'Cho‘l',snow:'Qorli yer',cherry:'Gilos bog‘i',savanna:'Dasht',jungle:'Changalzor',tulip:'Lolazor'};
const stop=()=>clearInterval(holding),start=()=>{stop();act(false);holding=setInterval(()=>{if(playing)act(false);},250);};
addEventListener('mouseup',stop);
function loot(type){
  const T=TYPES[type];for(const [id,n] of T.drops){const left=I.give(id,n);if(left)drops3.add(id,left,player.pos.x,player.pos.y+1,player.pos.z);}
  xp+=T.boss?100:T.bad?5:3;
  if(T.boss)toast('Yulduz ajdari yengildi! Yadrodan Yulduz qilichi yasang.');
  hud();
}
function kill(m,who){
  if(m.T.boss){bossDead=true;send({t:'boss'});}
  if(who===net.id)loot(m.type);else send({t:'loot',to:who,type:m.type});
}
function mount(c){carts.ride=c;send({t:'cart',cid:c.cid,gone:1});toast('Oldinga: W. Tushish: Qo‘yish tugmasi.');}
function dismount(){
  const c=carts.ride;if(!c)return;
  if(c.n){if(c.t>.5){c.x=c.n.x;c.y=c.n.y;c.z=c.n.z;}c.n=null;c.t=0;}
  c.v=0;carts.ride=null;carts.place(c);player.pos.y=c.y+.1;player.vy=0;send({t:'cart',...carts.data(c)});
}
function act(place){
  swing=1;const id=held();
  const dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));
  const eye=new THREE.Vector3(player.pos.x,player.pos.y+1.62,player.pos.z);
  if(!place){
    const m=mobs.aim(eye,dir);
    if(m){const k=I.kind(id),dmg=id===75?22:k===1?4+I.tier(id)*2:k===3?3+I.tier(id):2;
      if(isAuthority()){if(mobs.damage(m,dmg,dir.x,dir.z))kill(m,net.id);}
      else{m.flash=.2;send({t:'h',d:world.dim,mid:m.mid,dmg,dx:dir.x,dz:dir.z});}
      hud();return;}
    const c=carts.aim(eye,dir);
    if(c){carts.remove(c.cid);send({t:'cart',cid:c.cid,gone:1});if(!creative)I.give(72,1);hud();return;}
  }else{
    if(carts.ride)return dismount();
    const c=carts.aim(eye,dir);if(c)return mount(c);
    if((id===21||id===22)&&food<20){food=Math.min(20,food+(id===22?8:3));I.use(sel);hud();return;}
  }
  const r=ray();if(!r)return;const key=r.hit.join();
  if(!place){
    if(world.dim&&(r.id===53||r.id===54)&&r.hit[0]===12&&r.hit[2]===8&&r.hit[1]===(world.dim===1?33:23))return;
    if(dig.key!==key){dig.key=key;dig.n=0;}
    const k=I.kind(id),t=k<0?0:I.tier(id),pick=[3,12,15,16,17,18,19,53,54,55,56,57,58,61,64,65].includes(r.id);
    const fits=(k===0&&pick)||(k===2&&[1,2,4,9,62,76].includes(r.id))||(k===3&&([5,8,14,52,59].includes(r.id)||isDoor(r.id)));
    const hard=pick?10:r.id===5?5:[6,60,66,67,69].includes(r.id)||isRail(r.id)?1:3;
    const need=Math.ceil(hard/(fits?[2,3,4,6,5,8][t]:1));
    if(!creative&&++dig.n<need){fx.crack(r.hit,dig.n/need);return;}
    const drops=!pick||(k===0&&[0,1,2,0,3,4][t]>=({17:1,18:2,19:2,56:2,57:2,65:2}[r.id]||0));
    const [hx,hy,hz]=r.hit,door=isDoor(r.id),other=door?(r.id-80&8?hy-1:hy+1):0;
    if(world.set(...r.hit,0)){
      if(door&&isDoor(world.get(hx,other,hz)))world.set(hx,other,hz,0);dig.key='';fx.burst(r.hit,color(r.id));if(pick&&drops&&r.id>15)xp+=2;reflow($('#bar'),'pop');
      furnaces[key]?.s.forEach(v=>v&&I.give(v.id,v.n));delete furnaces[key];
      const out=(b,y)=>drops3.add({16:20,19:27,57:70,65:71}[b]??b,1,r.hit[0]+.5,y+.2,r.hit[2]+.5);
      if(!creative&&drops)out(door?80:r.id,r.hit[1]);
      const [x,y,z]=r.hit,above=world.get(x,y+1,z); // ostisiz qolgan rels/yotoq tushadi
      if(isRail(above)||above===52||BLOCKS[above]?.plant||isDoor(above)&&!(above-80&8)){world.set(x,y+1,z,0);if(isDoor(above))world.set(x,y+2,z,0);if(!creative)out(isDoor(above)?80:above,y+1);}
    }
  }else if(isDoor(r.id)){
    const [x,y,z]=r.hit,o=r.id-80&8?y-1:y+1,pair=world.get(x,o,z);
    world.set(x,y,z,80+(r.id-80^4));if(isDoor(pair))world.set(x,o,z,80+(pair-80^4));
  }else if(r.id===14)return toggleBag('table');
  else if(r.id===15)return toggleBag('furnace',furnaces[world.dim?world.dim+':'+key:key]||={s:[null,null,null],t:0,burn:0});
  else if(r.id===52)return sleep(...r.hit);
  else if(r.id===53||r.id===54)return travel(r.id);
  else if(id===72){
    if(!isRail(r.id))return toast('Aravacha faqat rels ustiga qo‘yiladi.');
    const [x,y,z]=r.hit,cid=Math.floor(Math.random()*1e9),c=carts.set({cid,d:world.dim,x,y,z});send({t:'cart',...carts.data(c)});if(!creative)I.use(sel);
  }else if(r.prev&&BLOCKS[id]){
    const old=world.get(...r.prev),[x,y,z]=r.prev;
    if((isRail(id)||id===52||BLOCKS[id].plant||isDoor(id))&&!isSolid(world.get(x,y-1,z)))return;
    if(isDoor(id)){ // ikki blokli: o'yinchi tomondagi chetga o'rnatiladi
      const top=world.get(x,y+1,z);if(top&&!BLOCKS[top]?.plant)return;
      const fx=-Math.sin(yaw),fz=-Math.cos(yaw),side=Math.abs(fx)>Math.abs(fz)?(fx>0?3:1):(fz>0?0:2);
      if(!world.set(x,y,z,80+side))return;world.set(x,y+1,z,88+side);
      if(player.hits(player.pos.x,player.pos.y,player.pos.z)){world.set(x,y,z,old);world.set(x,y+1,z,top);}else if(!creative)I.use(sel);
      return hud();
    }
    if(!world.set(x,y,z,id))return;
    if(player.hits(player.pos.x,player.pos.y,player.pos.z))world.set(x,y,z,old);else if(!creative)I.use(sel);
  }
  hud();
}
// ---------- ko'p o'yinchi ----------
const others={};
const myName=()=>($('#nick').value.trim()||(net.mode==='host'?'Xona egasi':'Do‘st '+net.id)).slice(0,14);
function nameTag(text){
  const c=document.createElement('canvas');c.width=256;c.height=48;const g=c.getContext('2d');g.font='bold 28px system-ui';g.textAlign='center';
  g.fillStyle='#0008';g.fillRect(0,0,256,48);g.fillStyle='#fff';g.fillText(text,128,34);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t}));s.scale.set(1.4,.26,1);s.position.y=2.3;return s;
}
function drop(id){const o=others[id];if(o){scene.remove(o.g);delete others[id];}}
// shu olamdagi eng kichik raqamli o'yinchi moblarni boshqaradi
const isAuthority=()=>!net.mode||!Object.entries(others).some(([id,o])=>o.d===world.dim&&+id<net.id);
function players(){
  return [{id:net.id,pos:player.pos,safe:creative||(!playing&&!!net.mode)},...Object.entries(others).filter(([,o])=>o.d===world.dim).map(([id,o])=>({id:+id,pos:o.g.position,safe:o.safe}))];
}
const int=(...v)=>v.every(Number.isInteger),num=(...v)=>v.every(Number.isFinite),dimOk=d=>d===0||d===1||d===2;
net.on=m=>{
  if(m.t==='b'){if(dimOk(m.d)&&int(m.x,m.y,m.z,m.id)&&(m.id===0||BLOCKS[m.id]))baseSet(m.d,m.x,m.y,m.z,m.id);}
  else if(m.t==='p'){
    if(!dimOk(m.d)||!num(m.x,m.y,m.z,m.yaw))return;
    let o=others[m.from];
    if(!o){
      const g=new THREE.Group(),h=makeHuman(),cart=cartModel();h.userData.wear.forEach(w=>w.list.forEach(a=>a.visible=false));g.add(h,cart);scene.add(g);
      o=others[m.from]={g,h,cart,name:String(m.name).slice(0,14)};g.add(nameTag(o.name));toast(o.name+' o‘yinga qo‘shildi.');
    }
    o.d=m.d;o.safe=!!m.safe;if(m.swing)o.swing=1;o.g.position.set(m.x,m.y,m.z);o.h.rotation.y=o.cart.rotation.y=m.yaw;o.cart.visible=!!m.ride;
  }else if(m.t==='left'){if(others[m.from])toast(others[m.from].name+' chiqib ketdi.');drop(m.from);}
  else if(m.t==='m'){if(m.d===world.dim&&!isAuthority()&&Array.isArray(m.list)){mobs.apply(m.list);}}
  else if(m.t==='h'){
    if(m.d!==world.dim||!isAuthority()||!num(m.dmg,m.dx,m.dz))return;
    const mob=mobs.list.find(o=>o.mid===m.mid);if(mob&&mobs.damage(mob,Math.min(22,m.dmg),m.dx,m.dz))kill(mob,m.from);
  }
  else if(m.t==='hurt'){if(m.to===net.id&&num(m.n))hurt(Math.min(6,m.n));}
  else if(m.t==='loot'){if(m.to===net.id&&Object.hasOwn(TYPES,m.type))loot(m.type);}
  else if(m.t==='time'){if(num(m.time))time=m.time;}
  else if(m.t==='boss')bossDead=true;
  else if(m.t==='cart'){if(m.gone)carts.remove(m.cid);else if(dimOk(m.d)&&int(m.cid,m.x,m.y,m.z))carts.set(m);}
};
// o'z o'zgarishlarimizni boshqalarga yuborish
const rawSet=world.set.bind(world);
const baseSet=(d,x,y,z,id)=>{if(d===world.dim)rawSet(x,y,z,id);else world.put(d,x,y,z,id);};
world.set=(x,y,z,id)=>{const ok=rawSet(x,y,z,id);if(ok&&net.mode)send({t:'b',d:world.dim,x,y,z,id});return ok;};
let netTick=0;
function startSync(){
  $('#reset').hidden=true;
  setInterval(()=>{
    send({t:'p',d:world.dim,x:player.pos.x,y:player.pos.y,z:player.pos.z,yaw,name:myName(),swing:swing>.5?1:0,ride:carts.ride?1:0,safe:creative||!playing});
    netTick++;
    if(isAuthority()&&Object.values(others).some(o=>o.d===world.dim))send({t:'m',d:world.dim,list:mobs.snapshot()});
    if(net.mode==='host'&&netTick%30===0)send({t:'time',time});
  },100);
}
net.welcome=()=>({seed:world.seed,time,edits:world.all,carts:carts.all(),bossDead});
net.joined=()=>toast('Kimdir ulanyapti...');
net.closed=()=>{Object.keys(others).forEach(drop);pause();$('#msg').textContent='Xona yopildi. O‘z dunyongizga qaytish uchun sahifani yangilang.';friendsUI('Xona egasi chiqib ketdi.');};
function friendsUI(status=''){
  $('#fstat').textContent=status;
  const on=!!net.mode;$('#fjoin').hidden=on;$('#froom').hidden=!on||net.mode==='lan';$('#code').textContent=net.code;
}
let busy=false;
const connect=async fn=>{if(busy||net.mode)return;busy=true;friendsUI('Ulanmoqda...');try{await fn();}catch(e){friendsUI(e.message);}busy=false;};
$('#hostbtn').onclick=()=>connect(async()=>{await host();startSync();friendsUI('Xona tayyor. Kodni do‘stingizga ayting, keyin o‘yinga kiring.');});
$('#joinbtn').onclick=()=>connect(async()=>{
  const code=$('#codein').value.trim();if(code.length!==5)throw new Error('Kod 5 ta belgidan iborat.');
  save();const keep=canSave;canSave=false; // o'z dunyongiz ustidan yozilmasin
  let w;try{w=await join(code);}catch(e){canSave=keep;throw e;}
  dismount();carts.clear();mobs.clear();world.reset(w.seed,w.edits);time=w.time;bossDead=w.bossDead;bed=back=null;
  for(const k in furnaces)delete furnaces[k];
  w.carts.forEach(c=>carts.set(c));Object.assign(player.pos,overSpawn());player.vy=0;startSync();friendsUI('Ulandingiz! Yopib, o‘yinni boshlang.');
});
const keys={},touch={x:0,z:0,jump:false};
const pause=()=>{playing=false;$('#menu').hidden=false;document.body.classList.add('menu');for(const k in keys)keys[k]=false;save();};
const fine=matchMedia('(pointer:fine)').matches;
$('#play').onclick=()=>{$('#fr').hidden=true;document.body.classList.remove('dead','menu');playing=true;$('#menu').hidden=true;if(fine)$('#game').requestPointerLock?.();};
$('#pause').onclick=pause;
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&playing)pause();});
$('#bag').onclick=$('#close').onclick=()=>toggleBag('bag');
$('#friends').onclick=()=>{friendsUI(net.mode==='lan'?'Hotspot serveriga ulangansiz.':'');$('#fr').hidden=false;};
$('#fclose').onclick=()=>$('#fr').hidden=true;
$('#bk').onclick=I.toggleBook;
$('#mode').onclick=()=>{creative=!creative;hud();};
$('#view').onclick=()=>third=!third;
$('#reset').onclick=async()=>{
  if($('#reset').dataset.ok){clearInterval(timer);removeEventListener('pagehide',save);canSave=false;await store('readwrite',s=>s.delete('world')).catch(()=>{});location.reload();}
  else{$('#reset').dataset.ok=1;$('#reset').textContent='Dunyo o‘chadi, yana bosing';}
};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'&&e.target.type==='text')return;keys[e.code]=true;const n=+e.key;if(n>=1&&n<=9){sel=n-1;hud();}if(e.code==='KeyE'&&!e.repeat)toggleBag('bag');if(e.code==='KeyQ'&&!e.repeat)toss();if(e.code==='KeyV'&&!e.repeat)third=!third;});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('contextmenu',e=>{if(e.target.tagName!=='INPUT')e.preventDefault();});
const look=(dx,dy,s)=>{s*=opt.sens;yaw-=dx*s;pitch=Math.max(-1.55,Math.min(1.55,pitch-dy*s));};
addEventListener('mousemove',e=>{if(document.pointerLockElement)look(e.movementX,e.movementY,.0025);});
addEventListener('mousedown',e=>{if(playing&&document.pointerLockElement){if(e.button===2)act(true);else start();}});
let lookId=null,lx=0,ly=0;
$('#game').addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){lookId=e.pointerId;lx=e.clientX;ly=e.clientY;}});
$('#game').addEventListener('pointermove',e=>{if(e.pointerId===lookId){look(e.clientX-lx,e.clientY-ly,.006);lx=e.clientX;ly=e.clientY;}});
const stick=$('#stick'),knob=stick.firstChild;
function joy(e){
  const r=stick.getBoundingClientRect(),cl=v=>Math.max(-1,Math.min(1,v/45));
  touch.x=cl(e.clientX-r.x-55);touch.z=cl(e.clientY-r.y-55);
  knob.style.transform=`translate(${touch.x*33}px,${touch.z*33}px)`;
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joy(e);};
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joy(e);};
stick.onpointerup=stick.onpointercancel=()=>{touch.x=touch.z=0;knob.style.transform='';};
for(const b of document.querySelectorAll('#btns button')){
  const a=b.dataset.a;
  b.onpointerdown=()=>{if(a==='jump')touch.jump=true;else if(a==='place')act(true);else if(a==='drop')toss();else start();};
  b.onpointerup=b.onpointercancel=b.onpointerleave=()=>{if(a==='jump')touch.jump=false;if(a==='break')stop();};
}
let last=performance.now();
renderer.setAnimationLoop(now=>{
  const dt=Math.min((now-last)/1000,.05);last=now;
  world.update(player.pos.x,player.pos.z);
  const ox=player.pos.x,oz=player.pos.z;
  if(playing){
    const k=c=>keys[c]?1:0;
    const mx=k('KeyD')-k('KeyA')+touch.x,mz=k('KeyS')-k('KeyW')+touch.z,jump=keys.Space||touch.jump;
    if(carts.ride){
      carts.drive(dt,mz<-.3?1:mz>.3?-1:0,yaw);const p=carts.pos(carts.ride);Object.assign(player.pos,{x:p.x,y:p.y-.35,z:p.z});player.vy=0;
      if(!isRail(world.get(carts.ride.x,carts.ride.y,carts.ride.z)))dismount();
    }else if(creative){player.update(dt,mx,mz,yaw,false,true);player.vy=0;const up=(jump?1:0)-k('ControlLeft');if(up)player.move('y',up*8*dt);else player.move('y',CFG.gravity*dt*dt);}
    else{const fall=player.vy;player.update(dt,mx,mz,yaw,jump,keys.ShiftLeft&&food>6);if(player.ground&&fall<-13)hurt(Math.floor(-fall-12));}
    if(!creative){
      food=Math.max(0,food-dt*(keys.ShiftLeft?.08:.03));regen+=dt;
      if(regen>3){regen=0;if(food>=18&&hp<20)hp++;else if(!food&&hp>1)hp--;hud();}
      burn-=dt;if(burn<0&&world.get(Math.floor(player.pos.x),Math.floor(player.pos.y+.2),Math.floor(player.pos.z))===63){burn=.6;hurt(4);}
    }
    if(player.pos.y<-12){if(creative)player.pos.y=CFG.height;else{respawn();hp=Math.max(1,hp-8);toast('Bo‘shliqqa tushib ketdingiz!');hud();}}
  }
  // do'stlar bilan o'yinda menyu ochiq bo'lsa ham dunyo yashaydi
  if(playing||net.mode){
    time+=dt;tick+=dt;if(tick>1){tick=0;hud();}
    const night=time%600>360;
    if(isAuthority()){
      const list=players();
      mobs.update(dt,list,night,(id,n)=>id===net.id?hurt(n):send({t:'hurt',to:id,n}),!bossDead);
    }else for(const m of [...mobs.list]){mobs.paint(m,dt);}
    for(const f of Object.values(furnaces))if(I.tickFurnace(f,dt)&&f===openF)I.render();
  }
  for(const c of carts.map.values())c.g.visible=c.d===world.dim;
  for(const o of Object.values(others)){
    o.g.visible=o.d===world.dim;
    const q=o.g.position,l=o.last||(o.last={x:q.x,z:q.z,phase:0,amp:0}),m=Math.hypot(q.x-l.x,q.z-l.z);
    l.x=q.x;l.z=q.z;l.phase+=Math.min(m,1)*3;l.amp=m>.001?.7:Math.max(0,l.amp-dt*4);o.swing=Math.max(0,(o.swing||0)-dt*5);
    o.h.userData.limbs.forEach((b,i)=>b.rotation.x=o.cart.visible?(i>1?1.4:0):(i===0||i===3?1:-1)*Math.sin(l.phase)*l.amp+(i===1?Math.sin(o.swing*Math.PI)*1.6:0));
  }
  world.animate(dt);flowT+=dt;if(flowT>.15){flowT=0;flow();}
  clouds.visible=!world.dim;clouds.position.set(player.pos.x-((player.pos.x-now*.0012)%64+64)%64,0,Math.floor(player.pos.z/64)*64);
  if(playing&&!world.dim){biomeT-=dt;if(biomeT<0){biomeT=2;const b=world.biome(Math.floor(player.pos.x),Math.floor(player.pos.z));if(b!==biomeNow){biomeNow=b;toast(BIOMES[b]);}}}
  const boss=mobs.list.find(m=>m.T.boss&&!m.dead);
  $('#boss').hidden=!boss||!playing;if(boss)$('#boss i').style.width=boss.hp/boss.T.hp*100+'%';
  cam.position.set(player.pos.x,player.pos.y+1.62,player.pos.z);cam.rotation.set(pitch,yaw,0);
  const moved=Math.hypot(player.pos.x-ox,player.pos.z-oz);phase+=moved*3;swing=Math.max(0,swing-dt*5);
  const step=moved>.001?Math.sin(phase)*.7:0;
  human.visible=third;human.position.copy(player.pos);human.rotation.y=yaw;
  human.userData.limbs.forEach((l,i)=>l.rotation.x=(i===0||i===3?step:-step)+(i===1?swing*1.5:0));
  if(third){
    const back=new THREE.Vector3(0,0,1).applyQuaternion(cam.quaternion),p=cam.position.clone();
    for(let t=0;t<4;t+=.2){p.addScaledVector(back,.2);const id=world.get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z));if(isSolid(id))break;cam.position.copy(p);}
  }
  const t=time%600,light=t<330?1:t<360?1-(t-330)/50:t<570?.4:.4+(t-570)/50,wet=time%240>190;
  const dl=world.dim?1:light;
  world.solid.color.setScalar(dl);world.water.color.setScalar(dl);
  scene.background.set(world.dim===1?'#130c2b':world.dim===2?'#3a0d08':wet?'#7d8b99':'#8ec5e8').multiplyScalar(dl);scene.fog.color.copy(scene.background);
  stars.visible=world.dim===1;stars.position.copy(player.pos);
  clouds.material.color.setScalar(light);
  rain.visible=wet&&!world.dim;rain.position.set(player.pos.x,player.pos.y-4-(now*.012%3),player.pos.z);
  if(!$('#inv').hidden&&openF)for(const f of Object.values(furnaces))if(I.tickFurnace(f,dt))I.render();
  human.userData.wear.forEach((w,k)=>{const s=I.armor[k];w.list.forEach(o=>o.visible=!!s);if(s)w.m.color.set(['#9b5f34','','#e4e6ea','#f6d33c','#4ee6e0','#ff2d62'][I.tier(s.id)]);});
  const h=held();hand(BLOCKS[h]?h:0,Math.sin(swing*Math.PI),!third,h,h&&!BLOCKS[h]?I.pic(h):null,moved>.001?phase:0);
  fx.update(dt);
  if(playing)drops3.update(dt,player.pos,opt.shadows,hud);
  mine.visible=opt.shadows&&player.ground;
  for(const m of mobs.list){let h=m.g.getObjectByName('shadow');h||=shadow(m.g,.4);h.visible=opt.shadows;}
  shake=Math.max(0,shake-dt);cam.rotation.z=Math.sin(shake*30)*shake*.15;
  if(!$('#menu').hidden){cam.position.y+=7;cam.rotation.set(-.3,now*.00008,0);hand(0,0,false);human.visible=false;}
  renderer.render(scene,cam);
});

if(room){startSync();lanListen();}

// GUI teksturalari
for(const [key,col,amt] of [['--stone','#cfc8ba',14],['--slot','#938c80',18],['--btnbg','#77706a',30],['--wood','#8a4a32',34]]){
  const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,16,16);
  for(let x=0;x<16;x++)for(let y=0;y<16;y++){const v=Math.random()-.5;g.fillStyle=v>0?`rgba(255,255,255,${v*amt/100})`:`rgba(0,0,0,${-v*amt/100})`;g.fillRect(x,y,1,1);}
  document.documentElement.style.setProperty(key,`url(${c.toDataURL()})`);
}
