import * as THREE from './lib/three.module.js';
import {BLOCKS,TILES,makeAtlas} from './blocks.js';
const mat=(c,o)=>new THREE.MeshBasicMaterial({color:c,...o});
function paint(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  draw((color,x,y,a=1,b=1)=>{g.fillStyle=color;g.fillRect(x,y,a,b);});
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;
  return mat('#fff',{map:t});
}
const box=(w,h,d,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);return o;};
// striped chapan
const chapan=paint(8,8,p=>{p('#1f4e8c',0,0,8,8);for(let x=1;x<8;x+=3){p('#e8d9a8',x,0,1,8);p('#2e8b57',x+1,0,1,8);}});
export function makeHuman(){
  const root=new THREE.Group(),skin=mat('#d9a074');
  const face=paint(8,8,p=>{p('#d9a074',0,0,8,8);p('#24170f',0,0,8,1);p('#24170f',1,2,2);p('#24170f',5,2,2);p('#fff',1,3);p('#fff',6,3);p('#3b2314',2,3);p('#3b2314',5,3);p('#b97d55',3,4,2);p('#8d4a3a',2,6,4);});
  const doppi=paint(8,8,p=>{p('#14181c',0,0,8,8);for(const [x,y] of [[1,1],[5,1],[1,5],[5,5]]){p('#fff',x,y,2,1);p('#fff',x,y+1);}});
  root.add(box(.46,.46,.46,[skin,skin,skin,skin,skin,face],0,1.55),box(.48,.14,.48,doppi,0,1.84),box(.5,.66,.28,chapan,0,.99),box(.52,.09,.3,mat('#a5281e'),0,.84));
  const limb=(x,y,w,h,m,end,endM)=>{const g=new THREE.Group();g.position.set(x,y,0);g.add(box(w,h,w,m,0,-h/2),box(w+.02,end,w+.02,endM,0,-h-end/2));root.add(g);return g;};
  const boot=mat('#2a1c14'),pants=mat('#2b2f38');
  root.userData.limbs=[limb(-.36,1.3,.2,.52,chapan,.16,skin),limb(.36,1.3,.2,.52,chapan,.16,skin),limb(-.13,.66,.22,.5,pants,.16,boot),limb(.13,.66,.22,.5,pants,.16,boot)];
  const L=root.userData.limbs;
  root.userData.wear=[[[root,.52,.18,.52,0,1.82]],[[root,.56,.6,.34,0,1.03]],[[L[2],.26,.42,.26,0,-.22],[L[3],.26,.42,.26,0,-.22]],[[L[2],.28,.2,.28,0,-.57],[L[3],.28,.2,.28,0,-.57]]].map(parts=>{const m=mat('#fff');return {m,list:parts.map(([p,w,h,d,x,y])=>{const o=box(w,h,d,m,x,y);p.add(o);return o;})};});
  return root;
}
export function makeHand(camera){
  const hand=new THREE.Group(),top={depthTest:false,transparent:true};
  const arm=box(.16,.16,.55,[mat('#1a4278',top),mat('#1f4e8c',top),mat('#2a62a8',top),mat('#163866',top),mat('#1f4e8c',top),mat('#d9a074',top)]);
  arm.rotation.set(.35,.25,0);arm.renderOrder=10;
  const cube=box(.22,.22,.22,mat('#fff',{map:makeAtlas(),...top}),-.08,.14,-.32);
  cube.rotation.set(.3,.7,0);cube.renderOrder=11;
  const uv=cube.geometry.attributes.uv,orig=uv.array.slice();
  const tool=new THREE.Mesh(new THREE.PlaneGeometry(.42,.42),mat('#fff',{...top}));tool.position.set(-.1,.2,-.3);tool.renderOrder=11;hand.add(tool);
  const texs={};
  hand.add(arm,cube);camera.add(hand);let shown;
  return (id,swing,visible,item,url,walk=0)=>{
    tool.visible=!!url;
    if(url){texs[item]||=new THREE.TextureLoader().load(url,t=>{t.magFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;});if(tool.material.map!==texs[item]){tool.material.map=texs[item];tool.material.needsUpdate=true;}}
    hand.visible=visible;
    hand.position.set(.42-swing*.15+Math.sin(walk*.5)*.02,-.36-swing*.12-Math.abs(Math.cos(walk*.5))*(walk?.025:0),-.7-swing*.1);hand.rotation.x=-swing*.8;
    cube.visible=!!id;
    if(id&&id!==shown){shown=id;for(let i=0;i<uv.count;i++)uv.setX(i,(BLOCKS[id].t[1]+orig[i*2])/TILES);uv.needsUpdate=true;}
  };
}
