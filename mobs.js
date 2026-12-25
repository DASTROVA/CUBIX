import * as THREE from './lib/three.module.js';
import {Player} from './player.js';
let skin;
function grainMap(){
  if(skin)return skin;const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');
  for(let x=0;x<8;x++)for(let y=0;y<8;y++){const v=200+Math.random()*55|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,1,1);}
  skin=new THREE.CanvasTexture(c);skin.magFilter=THREE.NearestFilter;return skin;
}
// quti: [en, bo'y, chuqurlik, rang, x, y, z]; mobning yuzi -z tomonda
function build(parts){
  const g=new THREE.Group();
  for(const [w,h,d,c,x,y,z,anim] of parts){
    const geo=new THREE.BoxGeometry(w,h,d),m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:c,map:grainMap()}));m.position.set(x,y,z);
    if(anim==='leg'){geo.translate(0,-h/2,0);m.position.y=y+h/2;m.userData.leg=x*(z>0?-1:1)>0?1:-1;}
    if(anim==='wing'){const s=Math.sign(x);geo.translate(x-s*.65,0,0);m.position.x=s*.65;m.userData.wing=s;}
    m.userData.base=m.material.color.clone();g.add(m);
  }
  return g;
}
const legs=(c,h,x,z,w=.16)=>[-x,x].flatMap(a=>(z?[-z,z]:[0]).map(b=>[w,h,w,c,a,h/2,b,'leg']));
const eyes=(c,y,z,x=.1)=>[-x,x].map(a=>[.08,.07,.03,c,a,y,z]);
export const TYPES={
  qoy:{name:'Qo‘y',dim:0,hp:8,drops:[[21,2],[28,1]],parts:()=>[[.6,.55,.9,'#f1ead9',0,.7,0],[.42,.42,.42,'#6e5442',0,1,-.6],...legs('#5b4636',.5,.2,.3),...eyes('#111',1.05,-.82)]},
  sigir:{name:'Sigir',dim:0,hp:12,drops:[[21,3],[28,2]],parts:()=>[[.75,.7,1.15,'#6b4330',0,.85,0],[.77,.35,.45,'#f4f1ea',0,.95,.1],[.5,.5,.45,'#6b4330',0,1.2,-.75],[.34,.18,.08,'#e6a2a0',0,1.07,-1],[.08,.2,.08,'#e8e0c8',-.28,1.52,-.75],[.08,.2,.08,'#e8e0c8',.28,1.52,-.75],...legs('#4a2e20',.55,.26,.4,.2),...eyes('#111',1.3,-.99,.13)]},
  tovuq:{name:'Tovuq',dim:0,hp:4,h:.4,drops:[[21,1],[73,2]],parts:()=>[[.36,.34,.45,'#fafafa',0,.42,0],[.06,.22,.3,'#e4e4e4',-.21,.45,0],[.06,.22,.3,'#e4e4e4',.21,.45,0],[.24,.3,.22,'#fafafa',0,.72,-.24],[.14,.07,.14,'#f0a020',0,.7,-.4],[.06,.1,.12,'#d62828',0,.92,-.24],...legs('#f0a020',.26,.1,0,.06),...eyes('#111',.79,-.36,.08)]},
  tuya:{name:'Tuya',dim:0,hp:14,h:1.3,desert:1,drops:[[21,3],[28,3]],parts:()=>[[.6,.65,1.2,'#c99a55',0,1.3,0],[.45,.4,.35,'#b8863f',0,1.8,-.22],[.45,.4,.35,'#b8863f',0,1.8,.3],[.24,.8,.24,'#c99a55',0,1.7,-.7],[.32,.3,.5,'#c99a55',0,2.15,-.85],...legs('#a87a3c',1,.22,.45),...eyes('#111',2.2,-1.11)]},
  soya:{name:'Soya',dim:0,bad:1,night:1,hp:12,dmg:3,h:1.2,drops:[[20,2]],parts:()=>[[.6,1,.35,'#2a1b3d',0,1,0],[.42,.42,.42,'#2a1b3d',0,1.72,0],...legs('#1a1028',.5,.2,0),...eyes('#ffb020',1.76,-.22)]},
  orgimchak:{name:'O‘rgimchak',dim:0,bad:1,night:1,hp:10,dmg:2,h:.4,fast:1,drops:[[11,1]],parts:()=>[[.6,.4,.6,'#2b2420',0,.45,.2],[.42,.34,.34,'#3a302a',0,.45,-.28],...[-.3,0,.3,.55].flatMap(z=>[[.5,.08,.08,'#1a1512',-.52,.38,z],[.5,.08,.08,'#1a1512',.52,.38,z],[.08,.38,.08,'#1a1512',-.76,.19,z],[.08,.38,.08,'#1a1512',.76,.19,z]]),...eyes('#ff2020',.52,-.46)]},
  // Yulduz olami
  kiyik:{name:'Yulduz kiyigi',dim:1,hp:14,h:1,drops:[[21,2],[70,1]],parts:()=>[[.5,.55,.95,'#7a63c8',0,1,0],[.34,.36,.4,'#9a86e0',0,1.5,-.6],...[-.2,.2].flatMap(x=>[[.07,.5,.07,'#8ff0ff',x,1.9,-.55],[.07,.07,.34,'#8ff0ff',x,2.05,-.68]]),...legs('#4a3a86',.75,.18,.32,.12),...eyes('#fff',1.56,-.81)]},
  koz:{name:'Bo‘shliq ko‘zi',dim:1,bad:1,fly:1,hp:14,dmg:3,drops:[[70,2]],parts:()=>[[.75,.75,.75,'#1b1030',0,1,0],[.5,.42,.06,'#f4f0ff',0,1,-.39],[.2,.34,.06,'#c020e0',0,1,-.43],...[-.25,0,.25].map(x=>[.08,.5,.08,'#5d3f8f',x,.4,.1])]},
  ajdar:{name:'Yulduz ajdari',dim:1,bad:1,fly:1,boss:1,hp:220,dmg:5,r:2,drops:[[74,1],[70,16],[27,4]],parts:()=>[[1.3,1.1,2.2,'#2a1d55',0,1,0],[.95,.8,1,'#3c2a78',0,1.35,-1.6],[.6,.3,.5,'#57e6ff',0,1.1,-2.2],...[-.3,.3].map(x=>[.14,.55,.14,'#fff27a',x,1.95,-1.4]),...eyes('#fff27a',1.5,-2.12,.28),[.8,.7,.9,'#35256a',0,1,1.5],[.5,.45,.9,'#2a1d55',0,1,2.3],[.25,.25,.8,'#57e6ff',0,1,3.1],...[-1,1].flatMap(s=>[[1.7,.12,1.3,'#6a4fd0',s*1.5,1.45,0,'wing'],[1.3,.08,.9,'#8ff0ff',s*2.9,1.45,.2,'wing']])]},
  // Cho'g' olami
  chogmax:{name:'Cho‘g‘ maxluq',dim:2,bad:1,hp:18,dmg:4,h:1.2,drops:[[71,1],[20,2]],parts:()=>[[.75,.85,.45,'#5a1a12',0,1.05,0],[.55,.5,.5,'#7c2f2a',0,1.73,0],[.45,.12,.04,'#ffb020',0,1.15,-.24],[.1,.3,.1,'#f4ead0',-.26,2.1,0],[.1,.3,.1,'#f4ead0',.26,2.1,0],[.2,.8,.2,'#7c2f2a',-.5,1.05,0],[.2,.8,.2,'#7c2f2a',.5,1.05,0],...legs('#3a0f0a',.62,.2,0,.24),...eyes('#ffe04a',1.8,-.27,.13)]},
  ruh:{name:'Olov ruhi',dim:2,bad:1,fly:1,hp:10,dmg:3,drops:[[20,3]],parts:()=>[[.45,.45,.45,'#ffc23a',0,1.2,0],...[[-.45,0],[.45,0],[0,-.45],[0,.45]].map(([x,z])=>[.14,.6,.14,'#f0641c',x,.85,z]),...eyes('#3a0f0a',1.25,-.24)]},
  toshbaqa:{name:'Kul toshbaqasi',dim:2,hp:20,h:.5,drops:[[21,2],[64,2]],parts:()=>[[.9,.45,1,'#3a3634',0,.55,0],[.65,.2,.75,'#f0641c',0,.86,0],[.3,.28,.32,'#8b8480',0,.55,-.68],...legs('#8b8480',.32,.34,.34,.22),...eyes('#ffb020',.6,-.85,.08)]}
};
let serial=0;
export class Mobs{
  constructor(scene,world){this.scene=scene;this.w=world;this.list=[];this.wait=0;}
  add(type,x,y,z,mid){
    const T=TYPES[type],g=build(T.parts());this.scene.add(g);g.position.set(x,y,z);
    const m={mid:mid??Math.floor(Math.random()*1e6)*100+serial++%100,type,T,g,hp:T.hp,body:new Player(this.w,{x,y,z}),yaw:Math.random()*6.28,t:0,cool:0,flash:0,dead:0};
    this.list.push(m);return m;
  }
  remove(m){this.scene.remove(m.g);m.g.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});const i=this.list.indexOf(m);if(i>=0)this.list.splice(i,1);}
  clear(){for(const m of [...this.list])this.remove(m);}
  spawn(p,night){
    const dim=this.w.dim,a=Math.random()*6.28,far=14+Math.random()*10,x=p.x+Math.cos(a)*far,z=p.z+Math.sin(a)*far;
    const bx=Math.floor(x),bz=Math.floor(z),ground=dim?this.w.surface(bx,bz):this.w.heightAt(bx,bz);
    if(ground<1||(dim===0&&ground<=20)||(dim===2&&ground<16))return;
    const bad=dim===0?night&&Math.random()<.7:Math.random()<.55;
    if(this.list.filter(m=>!!m.T.bad===bad&&!m.T.boss).length>=(bad?5:7))return;
    const desert=dim===0&&this.w.biome(bx,bz)==='desert';
    const pool=Object.keys(TYPES).filter(k=>{const t=TYPES[k];return t.dim===dim&&!t.boss&&!!t.bad===bad&&(dim||bad||!!t.desert===desert);});
    if(!pool.length)return;
    const type=pool[Math.random()*pool.length|0];
    this.add(type,x,ground+(TYPES[type].fly?3:1.1),z);
  }
  // players: [{id,pos,safe}] — faqat shu olamdagilar; hurt(id,zarar)
  update(dt,players,night,hurt,boss){
    this.wait-=dt;
    if(this.wait<0){
      this.wait=2.5;this.spawn(players[Math.random()*players.length|0].pos,night);
      if(boss&&this.w.dim===1&&!this.list.some(m=>m.T.boss)&&players.some(p=>Math.hypot(p.pos.x-8,p.pos.z-8)<40))this.add('ajdar',34,46,8);
    }
    for(const m of [...this.list]){
      this.paint(m,dt);
      if(m.dead){if(m.dead<0)this.remove(m);continue;}
      const T=m.T,q=m.body.pos;
      let near=null,d=Infinity,any=Infinity;
      for(const p of players){const v=Math.hypot(p.pos.x-q.x,p.pos.z-q.z);any=Math.min(any,v);if(!p.safe&&v<d){d=v;near=p;}}
      if((!T.boss&&(any>45||(T.night&&!night)))||q.y<-5){this.remove(m);continue;}
      m.t-=dt;m.cool-=dt;
      const chase=T.bad&&near&&d<(T.boss?40:16);
      if(chase)m.yaw=Math.atan2(q.x-near.pos.x,q.z-near.pos.z);else if(m.t<0){m.t=2+Math.random()*4;m.yaw=Math.random()*6.28;m.go=Math.random()<.6;}
      if(T.boss){ // aylanib uchadi, vaqti-vaqti bilan hujum qiladi
        m.phase=(m.phase||0)+dt;const dive=chase&&m.phase%14>8;
        const a=m.phase*.35,tx=dive?near.pos.x:8+Math.cos(a)*20,ty=dive?near.pos.y:42+Math.sin(m.phase)*3,tz=dive?near.pos.z:8+Math.sin(a)*20;
        const vx=tx-q.x,vy=ty-q.y,vz=tz-q.z,l=Math.hypot(vx,vy,vz)||1,s=Math.min(l,(dive?9:7)*dt)/l;
        q.x+=vx*s;q.y+=vy*s;q.z+=vz*s;if(l>.5)m.yaw=Math.atan2(-vx,-vz);
      }else if(T.fly){
        const ty=chase?near.pos.y+.3:q.y+Math.sin(performance.now()/500+m.mid);
        if(chase?d>1:m.go){m.body.move('x',-Math.sin(m.yaw)*2.2*dt);m.body.move('z',-Math.cos(m.yaw)*2.2*dt);}
        m.body.move('y',Math.max(-1.5,Math.min(1.5,ty-q.y))*dt);
      }else{
        const go=chase?d>1:m.go,ox=q.x,oz=q.z;
        m.body.update(dt,0,go?(chase?(T.fast?-.95:-.6):-.25):0,m.yaw,m.blocked,false);
        m.blocked=go&&Math.hypot(q.x-ox,q.z-oz)<.001;
      }
      if(chase&&Math.hypot(near.pos.x-q.x,near.pos.z-q.z)<(T.r??1.3)&&Math.abs(near.pos.y-q.y)<(T.boss?3:1.6)&&m.cool<0){m.cool=1.2;hurt(near.id,T.dmg);}
      m.g.position.copy(q);m.g.rotation.y=m.yaw;
    }
  }
  paint(m,dt){
    // yurish, qanot qoqish va nafas olish
    const q=m.g.position,last=m.last||(m.last={x:q.x,z:q.z,phase:0,amp:0});
    const moved=Math.hypot(q.x-last.x,q.z-last.z);last.x=q.x;last.z=q.z;
    last.phase+=Math.min(moved,.5)*7;last.amp+=((moved>.002?.7:0)-last.amp)*Math.min(1,dt*10);
    const t=performance.now()/1000;
    for(const c of m.g.children){
      const u=c.userData;
      if(u.leg)c.rotation.x=Math.sin(last.phase)*last.amp*u.leg;
      else if(u.wing)c.rotation.z=Math.sin(t*4)*.45*u.wing;
    }
    m.g.scale.y=1+Math.sin(t*2+m.mid)*.015;
    m.flash-=dt;
    const red=m.flash>0||m.dead;
    if(red||m.red)for(const c of m.g.children){if(!c.userData.base)continue;c.material.color.copy(c.userData.base);if(red)c.material.color.lerp(new THREE.Color('#f00'),.6);}
    m.red=red;
    if(m.dead){m.dead-=dt;m.g.rotation.z=Math.min(1.57,(.6-m.dead)*4);}
  }
  // urilgan mobga zarar; o'lsa true
  damage(m,n,dx,dz){
    if(m.dead)return false;
    m.flash=.2;m.hp-=n;if(!m.T.boss){m.body.move('x',dx*.6);m.body.move('z',dz*.6);}
    if(m.hp>0)return false;m.dead=.6;return true;
  }
  snapshot(){const r=v=>Math.round(v*100)/100;return this.list.map(m=>[m.mid,m.type,r(m.body.pos.x),r(m.body.pos.y),r(m.body.pos.z),r(m.yaw),m.hp,m.dead?1:0]);}
  // boshqa o'yinchi boshqarayotgan moblarni ko'rsatish
  apply(list){
    const seen=new Set();
    for(const [mid,type,x,y,z,yaw,hp,dead] of list){
      if(!Object.hasOwn(TYPES,type)||![x,y,z,yaw,hp].every(Number.isFinite))continue;
      seen.add(mid);let m=this.list.find(o=>o.mid===mid)||this.add(type,x,y,z,mid);
      if(hp<m.hp)m.flash=.2;m.hp=hp;m.yaw=yaw;if(dead&&!m.dead)m.dead=.6;
      Object.assign(m.body.pos,{x,y,z});m.g.position.set(x,y,z);m.g.rotation.y=yaw;
    }
    for(const m of [...this.list])if(!seen.has(m.mid))this.remove(m);
  }
  aim(eye,dir){
    let best,bt=Infinity;
    for(const m of this.list){
      if(m.dead)continue;const v=new THREE.Vector3().copy(m.body.pos);v.y+=m.T.boss?1.1:m.T.fly?1:m.T.h??.7;v.sub(eye);
      const t=v.dot(dir),r=m.T.r??.6;if(t>0&&t<(m.T.boss?7:4)&&t<bt&&v.addScaledVector(dir,-t).length()<r){best=m;bt=t;}
    }
    return best;
  }
}
