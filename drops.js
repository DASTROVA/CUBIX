import * as THREE from './lib/three.module.js';
import {BLOCKS,TILES,makeAtlas,isSolid,isFlat} from './blocks.js';
import * as I from './items.js';
export function shadow(g,r=.3){
  const m=new THREE.Mesh(new THREE.CircleGeometry(r,12),new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.3,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.y=.02;m.name='shadow';g.add(m);return m;
}
const solid=(w,x,y,z)=>{const id=w.get(Math.floor(x),Math.floor(y),Math.floor(z));return isSolid(id);};
function model(id){
  if(BLOCKS[id]&&!isFlat(id)){
    const geo=new THREE.BoxGeometry(.3,.3,.3),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,(BLOCKS[id].t[1]+uv.getX(i))/TILES);
    return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:makeAtlas()}));
  }
  const t=new THREE.TextureLoader().load(I.pic(id));t.magFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(.4,.4),new THREE.MeshBasicMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide}));
}
export class Drops{
  constructor(scene,world){this.scene=scene;this.w=world;this.list=[];}
  add(id,n,x,y,z,vx=0,vz=0){
    const g=new THREE.Group(),mesh=model(id);g.add(mesh);g.position.set(x,y,z);this.scene.add(g);
    this.list.push({id,n,d:this.w.dim,g,mesh,sh:shadow(g,.18),vy:2,vx,vz,age:0});
  }
  update(dt,p,shadows,picked){
    for(let i=this.list.length-1;i>=0;i--){
      const d=this.list[i],q=d.g.position;d.age+=dt;
      if(d.d!==this.w.dim){this.scene.remove(d.g);this.list.splice(i,1);continue;}
      const nx=q.x+d.vx*dt,nz=q.z+d.vz*dt;
      if(!solid(this.w,nx,q.y,nz)){q.x=nx;q.z=nz;}
      d.vy-=14*dt;const ny=q.y+d.vy*dt;
      if(solid(this.w,q.x,ny,q.z)){d.vy=0;d.vx=d.vz=0;q.y=Math.floor(ny)+1;}else q.y=ny;
      d.mesh.position.y=.35+Math.sin(d.age*3)*.08;d.mesh.rotation.y+=dt*2;d.sh.visible=shadows&&d.vy===0;
      if(d.age>.8&&Math.hypot(q.x-p.x,q.z-p.z)<1.4&&Math.abs(q.y-p.y)<2){const left=I.give(d.id,d.n);if(left<d.n)picked();d.n=left;}
      if(!d.n||d.age>300){this.scene.remove(d.g);this.list.splice(i,1);}
    }
  }
}
