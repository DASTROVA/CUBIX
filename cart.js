import * as THREE from './lib/three.module.js';
import {isRail} from './blocks.js';
export function cartModel(){
  const g=new THREE.Group(),add=(w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,y,z);g.add(m);};
  add(.8,.1,1,'#5a5f68',0,.18,0);
  for(const x of [-.4,.4])add(.1,.45,1,'#8b919c',x,.4,0);
  for(const z of [-.48,.48])add(.8,.45,.08,'#777d88',0,.4,z);
  for(const x of [-.36,.36])for(const z of [-.32,.32])add(.1,.22,.22,'#24262b',x,.14,z);
  return g;
}
export class Carts{
  constructor(scene,world){this.scene=scene;this.w=world;this.map=new Map();this.ride=null;}
  set(c){
    let o=this.map.get(c.cid);
    if(!o){o={cid:c.cid,g:cartModel(),dx:0,dz:1,t:0,v:0};this.map.set(c.cid,o);this.scene.add(o.g);}
    Object.assign(o,{d:c.d,x:c.x,y:c.y,z:c.z,dx:c.dx??o.dx,dz:c.dz??o.dz,t:0,v:0,n:null});this.place(o);return o;
  }
  remove(cid){const o=this.map.get(cid);if(!o)return;this.scene.remove(o.g);this.map.delete(cid);if(this.ride===o)this.ride=null;}
  clear(){for(const k of [...this.map.keys()])this.remove(k);}
  data(o){return {cid:o.cid,d:o.d,x:o.x,y:o.y,z:o.z,dx:o.dx,dz:o.dz};}
  all(){return [...this.map.values()].map(o=>this.data(o));}
  pos(o){const n=o.n??o,t=o.n?o.t:0;return {x:o.x+(n.x-o.x)*t+.5,y:o.y+(n.y-o.y)*t+.05,z:o.z+(n.z-o.z)*t+.5};}
  place(o){const p=this.pos(o);o.g.position.set(p.x,p.y,p.z);o.g.rotation.y=Math.atan2(o.dx,o.dz);o.g.visible=o.d===this.w.dim;}
  aim(eye,dir){
    return [...this.map.values()].find(o=>{if(o.d!==this.w.dim||o===this.ride)return false;const v=new THREE.Vector3().copy(this.pos(o));v.y+=.35;v.sub(eye);const t=v.dot(dir);return t>0&&t<4&&v.addScaledVector(dir,-t).length()<.6;});
  }
  rail(x,y,z){return isRail(this.w.get(x,y,z));}
  // keyingi rels: avval to'g'ri, keyin chap yoki o'ng; bir blok balandga/pastga ham chiqadi
  next(o){
    for(const [dx,dz] of [[o.dx,o.dz],[o.dz,-o.dx],[-o.dz,o.dx]])for(const dy of [0,1,-1])
      if(this.rail(o.x+dx,o.y+dy,o.z+dz))return {x:o.x+dx,y:o.y+dy,z:o.z+dz,dx,dz};
  }
  // push: 1 oldinga, -1 tormoz; yaw: o'yinchi qarayotgan tomon
  drive(dt,push,yaw){
    const o=this.ride;if(!o)return;
    if(!o.n&&o.v<.1&&push>0){ // to'xtab turgan bo'lsa qaralgan tomonga yuradi
      const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
      const dirs=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>[0,1,-1].some(dy=>this.rail(o.x+a,o.y+dy,o.z+b))).sort((p,q)=>q[0]*fx+q[1]*fz-p[0]*fx-p[1]*fz);
      if(dirs[0])[o.dx,o.dz]=dirs[0];
    }
    o.v+=(push>0?4:push<0?-9:-.6)*dt;
    if(this.w.get(o.x,o.y,o.z)===51)o.v+=14*dt;
    if(o.n)o.v+=(o.y-o.n.y)*6*dt;
    o.v=Math.max(0,Math.min(12,o.v));
    let move=o.v*dt;
    while(move>0){
      if(!o.n){const n=this.next(o);if(!n){o.v=0;o.dx=-o.dx;o.dz=-o.dz;break;}o.n=n;o.dx=n.dx;o.dz=n.dz;o.t=0;}
      const s=Math.min(move,1-o.t);o.t+=s;move-=s;
      if(o.t>=.999){o.x=o.n.x;o.y=o.n.y;o.z=o.n.z;o.n=null;o.t=0;}
    }
    this.place(o);
  }
}
