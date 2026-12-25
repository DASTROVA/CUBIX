import * as THREE from './lib/three.module.js';
export function makeFX(scene){
  const bits=[],geo=new THREE.BoxGeometry(.12,.12,.12);
  const stages=[1,2,3,4].map(s=>{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle='#000c';
    for(let a=0;a<s+2;a++){let x=8,y=8;for(let n=0;n<s*3;n++){x+=Math.round(Math.cos(a*2.4)+Math.sin(n*5+a)*.7);y+=Math.round(Math.sin(a*2.4)+Math.cos(n*3+a)*.7);g.fillRect(x,y,1,1);}}
    const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;return t;});
  const crack=new THREE.Mesh(new THREE.BoxGeometry(1.01,1.01,1.01),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:stages[0]}));
  crack.visible=false;scene.add(crack);let life=0;
  return {
    crack(p,f){crack.position.set(p[0]+.5,p[1]+.5,p[2]+.5);crack.material.map=stages[Math.min(3,f*4|0)];crack.visible=true;life=.5;},
    burst(p,color,n=14){crack.visible=false;const m=new THREE.MeshBasicMaterial({color});for(let i=0;i<n;i++){const o=new THREE.Mesh(geo,m);o.position.set(p[0]+Math.random(),p[1]+Math.random(),p[2]+Math.random());scene.add(o);bits.push({o,t:.6,v:new THREE.Vector3(Math.random()*4-2,Math.random()*4,Math.random()*4-2)});}},
    update(dt){
      if((life-=dt)<0)crack.visible=false;
      for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.v.y-=14*dt;b.o.position.addScaledVector(b.v,dt);if((b.t-=dt)<0){scene.remove(b.o);bits.splice(i,1);}}
    }
  };
}
