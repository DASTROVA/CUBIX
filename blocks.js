import * as THREE from './lib/three.module.js';
// tiles: [top, side, bottom]
export const BLOCKS={
1:{name:'Chim',t:[0,1,2]},2:{name:'Tuproq',t:[2,2,2]},3:{name:'Tosh',t:[3,3,3]},
4:{name:'Qum',t:[4,4,4]},5:{name:'Yog‘och',t:[6,5,6]},6:{name:'Barg',t:[7,7,7]},
7:{name:'Suv',t:[8,8,8]},8:{name:'Taxta',t:[9,9,9]},9:{name:'Qor',t:[10,10,10]},
10:{name:'Koshin',t:[11,11,11]},11:{name:'Paxta',t:[12,12,12]},
12:{name:'Tosh g‘isht',t:[17,17,17]},13:{name:'Shisha',t:[13,13,13]},14:{name:'Verstak',t:[14,14,9]},15:{name:'Pechka',t:[3,15,3]},16:{name:'Ko‘mir rudasi',t:[16,16,16]},
17:{name:'Temir rudasi',t:[18,18,18]},18:{name:'Oltin rudasi',t:[19,19,19]},19:{name:'Olmos rudasi',t:[20,20,20]}};
BLOCKS[30]={name:'Oq jun',t:[21,21,21]};BLOCKS[38]={name:'Oq sopol',t:[29,29,29]};
BLOCKS[31]={name:'Qizil jun',t:[22,22,22]};BLOCKS[39]={name:'Qizil sopol',t:[30,30,30]};
BLOCKS[32]={name:'To‘q sariq jun',t:[23,23,23]};BLOCKS[40]={name:'To‘q sariq sopol',t:[31,31,31]};
BLOCKS[33]={name:'Sariq jun',t:[24,24,24]};BLOCKS[41]={name:'Sariq sopol',t:[32,32,32]};
BLOCKS[34]={name:'Yashil jun',t:[25,25,25]};BLOCKS[42]={name:'Yashil sopol',t:[33,33,33]};
BLOCKS[35]={name:'Ko‘k jun',t:[26,26,26]};BLOCKS[43]={name:'Ko‘k sopol',t:[34,34,34]};
BLOCKS[36]={name:'Binafsha jun',t:[27,27,27]};BLOCKS[44]={name:'Binafsha sopol',t:[35,35,35]};
BLOCKS[37]={name:'Qora jun',t:[28,28,28]};BLOCKS[45]={name:'Qora sopol',t:[36,36,36]};
BLOCKS[46]={name:'G‘isht',t:[37,37,37]};BLOCKS[47]={name:'Somon',t:[38,38,38]};
// rail: yassi, o'tib bo'ladi; h: past blok
BLOCKS[50]={name:'Rels',t:[39,39,39],rail:1,see:1};BLOCKS[51]={name:'Tezlatkich rels',t:[40,40,40],rail:1,see:1};
BLOCKS[52]={name:'Yotoq',t:[41,42,9],h:.56,see:1};
BLOCKS[53]={name:'Yulduz darvozasi',t:[43,43,43]};BLOCKS[54]={name:'Cho‘g‘ darvozasi',t:[44,44,44]};
BLOCKS[55]={name:'Yulduz toshi',t:[45,45,45]};BLOCKS[56]={name:'Tun toshi',t:[46,46,46]};
BLOCKS[57]={name:'Kristall rudasi',t:[47,47,47]};BLOCKS[58]={name:'Nur kristali',t:[48,48,48]};
BLOCKS[59]={name:'Yulduz poyasi',t:[49,49,49]};BLOCKS[60]={name:'Yulduz bargi',t:[50,50,50]};
BLOCKS[61]={name:'Qizg‘ish tosh',t:[51,51,51]};BLOCKS[62]={name:'Kul',t:[52,52,52]};
BLOCKS[63]={name:'Lava',t:[53,53,53],fluid:1};BLOCKS[64]={name:'Cho‘g‘ tosh',t:[54,54,54]};
BLOCKS[65]={name:'Yoqut rudasi',t:[55,55,55]};
BLOCKS[66]={name:'Qizil lola',t:[59,59,59],plant:1,see:1};BLOCKS[67]={name:'Sariq lola',t:[60,60,60],plant:1,see:1};
BLOCKS[68]={name:'Kaktus',t:[62,61,62]};BLOCKS[69]={name:'Gilos bargi',t:[63,63,63]};BLOCKS[76]={name:'Quruq chim',t:[64,65,2]};
// eshik: 80 + tomon(0..3) + ochiq*4 + yuqori*8
for(let i=0;i<16;i++)BLOCKS[80+i]={name:'Eshik',t:i<8?[57,57,57]:[58,58,58],door:1,see:1,hidden:i>0};
export const isDoor=id=>!!BLOCKS[id]?.door;
export const isFlat=id=>!!(BLOCKS[id]?.rail||BLOCKS[id]?.plant||BLOCKS[id]?.door);
// blok egallagan joy: [x0,z0,x1,z1,balandlik]
const T=.19,SIDES=[[0,0,1,T],[1-T,0,1,1],[0,1-T,1,1],[0,0,T,1]];
export const boxOf=id=>{
  if(isDoor(id)){const v=id-80;return [...SIDES[v&4?(v+3)%4:v%4],1];}
  return [0,0,1,1,BLOCKS[id]?.h??1];
};
export const CURVE=56,TILES=66;
export const isSolid=id=>id!==0&&id!==7&&!BLOCKS[id]?.fluid&&!BLOCKS[id]?.rail&&!BLOCKS[id]?.plant;
export const isRail=id=>!!BLOCKS[id]?.rail;
let atlas;
const hash=(x,y,s)=>{const r=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return r-Math.floor(r);};
// tileable value noise
function noise(x,y,cell,s){
  const n=32/cell,X=Math.floor(x/cell),Y=Math.floor(y/cell),f=t=>t*t*(3-2*t),u=f(x/cell-X),v=f(y/cell-Y),h=(a,b)=>hash(a%n,b%n,s);
  return (h(X,Y)*(1-u)+h(X+1,Y)*u)*(1-v)+(h(X,Y+1)*(1-u)+h(X+1,Y+1)*u)*v;
}
const tone=(hex,f)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,parseInt(hex.slice(i,i+2),16)*f|0)).toString(16).padStart(2,'0')).join('');
export function makeAtlas(){
  if(atlas)return atlas.tex;
  const c=document.createElement('canvas');c.width=TILES*32;c.height=32;
  const g=c.getContext('2d');
  const base=['#5fae3f','#8a5c3a','#8a5c3a','#84898f','#e2cf8e','#6d4728','#bb9157','#2f6b28','#3a7ed4','#bd9156','#edf3f8','#1763a6','#4f8a35','#bfe6ee','#b0814a','#777b80','#84898f','#8d9096','#84898f','#84898f','#84898f',
  '#e9ecef','#b8322c','#e8791e','#f2c522','#4f8f2f','#2f5fbf','#7b3fb0','#2a2c31','#d8d3cb','#a4483a','#c4713a','#cfa140','#6b8440','#4a6391','#7d5580','#3d3431','#a94e3b','#d3ac3c'];
  base.push('#8a6038','#8a6038','#c0392b','#8a4a32','#1d1440','#3a0f0a','#d9d7a3','#241b33','#d9d7a3','#8ff0ff','#6f4a8e','#c66ad0','#7c2f2a','#5b5654','#f0641c','#e8a13a','#7c2f2a','#8a6038',
    '#a8763f','#a8763f','#3f8a2f','#3f8a2f','#3d8b4a','#4a9a55','#e58fbb','#b9a94a','#8a5c3a');
  base.forEach((col,i)=>{
    const px=(x,y,color,w=1,h=1)=>{g.fillStyle=color;g.fillRect(i*32+x,y,w,h);};
    const grain=(color,amt,y0=0,y1=32)=>{for(let y=y0;y<y1;y++)for(let x=0;x<32;x++){const v=noise(x,y,8,i)*.45+noise(x,y,4,i+9)*.3+hash(x,y,i)*.25-.5;px(x,y,tone(color,1+Math.round(v*6)/6*amt));}};
    const stones=(n,color,rx,ry,seed)=>{for(let k=0;k<n;k++){const x=hash(k,1,seed)*(32-rx)|0,y=hash(k,2,seed)*(32-ry)|0;px(x,y+1,tone(color,.65),rx,ry);px(x,y,color,rx,ry);px(x,y,tone(color,1.3),rx-1,1);}};
    if(i===13){for(const [x,y,w,h] of [[0,0,32,2],[0,30,32,2],[0,0,2,32],[30,0,2,32]])px(x,y,'#d8f4fb',w,h);for(let k=0;k<9;k++){px(5+k,14-k,'#fff',2,1);px(18+k,27-k,'#fff');}return;}
    if(i===39||i===40){ // to'g'ri rels, shaffof fon
      for(let y=2;y<32;y+=8){px(3,y,'#6d4a28',26,4);px(3,y,'#a47c47',26,1);}
      for(const x of [7,22]){px(x,0,i===40?'#f7cf2e':'#c9ced6',3,32);px(x+2,0,i===40?'#9c7a10':'#6b7079',1,32);}
      if(i===40)for(let y=1;y<32;y+=8)px(14,y,'#e0362c',4,5);return;}
    if(i===CURVE){ // burilish: pastki va o'ng tomonni ulaydi
      const arc=(r,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(i*32+32,32,r,Math.PI,Math.PI*1.5);g.stroke();};
      for(let k=0;k<4;k++){const a=Math.PI+.2+k*.39;g.strokeStyle='#6d4a28';g.lineWidth=4;g.beginPath();g.moveTo(i*32+32+Math.cos(a)*4,32+Math.sin(a)*4);g.lineTo(i*32+32+Math.cos(a)*28,32+Math.sin(a)*28);g.stroke();}
      arc(9,'#c9ced6',3);arc(23,'#c9ced6',3);return;}
    if(i===57||i===58){ // eshik
      px(0,0,'#a8763f',32,32);for(let x=0;x<32;x+=8)px(x,0,'#8a5c2e',1,32);px(0,0,'#5d3c20',3,32);px(29,0,'#5d3c20',3,32);
      if(i===57){px(0,29,'#5d3c20',32,3);for(const y of [3,16]){px(6,y,'#5d3c20',20,11);px(7,y+1,'#b98a50',18,9);}px(24,0,'#f2c522',3,4);}
      else{px(0,0,'#5d3c20',32,3);for(const x of [6,18])for(const y of [6,18]){px(x-1,y-1,'#5d3c20',10,10);g.clearRect(i*32+x,y,8,8);}px(24,29,'#f2c522',3,3);}
      return;}
    if(i===59||i===60){const c=i===59?'#e0262e':'#ffd21f';px(15,14,'#2f7a2a',3,18);px(9,22,'#3f9a35',6,3);px(18,19,'#3f9a35',6,3);px(10,5,c,13,10);px(10,2,c,3,4);px(15,1,c,3,5);px(20,2,c,3,4);px(12,7,'#ffffff66',2,6);return;}
    grain(col,i===8||(i>28&&i<37)?.14:i>20&&i<29?.18:.34);
    if(i===0)for(let k=0;k<60;k++){const x=hash(k,3,1)*31|0,y=hash(k,4,1)*29|0;px(x,y,k%3?'#7cc653':'#468a30',1,3);}
    if(i===1){grain('#5fae3f',.3,0,7);for(let x=0;x<32;x+=2){const h=hash(x,5,2)*6|0;px(x,7,'#55a038',2,h);px(x,7+h,'#3d7829',2,2);}}
    if(i===1||i===2)stones(7,'#a98260',3,2,i+4);
    if(i===3){stones(6,'#979ca2',7,4,31);for(const [x,y] of [[3,9],[17,20],[21,5]])for(let k=0;k<7;k++)px(x+k,y+(k>>1),'#5b6066');}
    if(i===4)for(let y=5;y<32;y+=8)for(let x=0;x<32;x++)px(x,y+Math.round(Math.sin(x*.4)*1.5),'#cdb773');
    if(i===5)for(let x=1;x<32;x+=5)for(let y=0;y<32;y++){const dx=noise(x,y,8,3)>.5?1:0;px(x+dx,y,'#3f2916',2,1);px(x+dx+2,y,'#8a5e37');}
    if(i===6){for(let r=2;r<14;r+=4){g.strokeStyle='#7d5a32';g.lineWidth=2;g.strokeRect(i*32+r+2,r+2,28-2*r,28-2*r);}g.strokeStyle='#5c3b20';g.lineWidth=4;g.strokeRect(i*32+2,2,28,28);}
    if(i===7)for(let k=0;k<70;k++){const x=hash(k,6,7)*28|0,y=hash(k,8,7)*29|0,l=['#3f8a33','#55a843','#79c455'][k%3];px(x+1,y,l,3,1);px(x,y+1,l,4,1);px(x+1,y+2,'#1d4a19',3,1);}
    if(i===8)for(let k=0;k<7;k++){const x=hash(k,1,8)*22|0,y=k*4+2;px(x,y,'#8cc4f5',7,1);px(x+2,y+1,'#2c66b4',8,1);}
    if(i===9||i===14)for(let y=0;y<32;y+=8){px(0,y+7,'#6d4a28',32,1);px(0,y,'#d5ab6e',32,1);px((y*3+5)%30,y,'#6d4a28',1,7);px((y*3+8)%30,y+3,'#55391f',2,2);for(let k=0;k<3;k++)px((k*11+y)%26,y+3+k%2*2,'#a47c47',6,1);}
    if(i===10)for(let k=0;k<12;k++)px(hash(k,2,10)*31|0,hash(k,3,10)*31|0,'#c3d9ea',2,1);
    if(i===11){px(0,0,'#eee6d0',32,2);px(0,0,'#eee6d0',2,32);g.save();g.translate(i*32+17,17);for(const [r,cl] of [[11,'#35c0cc'],[7,'#f4ead0'],[4,'#d07c2c']]){g.fillStyle=cl;for(const a of [0,Math.PI/4]){g.save();g.rotate(a);g.fillRect(-r*.75,-r*.75,r*1.5,r*1.5);g.restore();}}g.restore();}
    if(i===12)for(const [x,y] of [[4,4],[19,3],[11,14],[22,19],[4,22]]){px(x+3,y+6,'#6b4526',2,5);px(x,y+2,'#dfe6ea',9,5);px(x+2,y,'#fff',5,8);px(x+1,y+1,'#fff',4,4);}
    if(i===14){px(2,2,'#5d3c20',28,2);px(2,28,'#5d3c20',28,2);px(2,2,'#5d3c20',2,28);px(28,2,'#5d3c20',2,28);px(11,4,'#5d3c20',1,24);px(20,4,'#5d3c20',1,24);px(4,11,'#5d3c20',24,1);px(4,20,'#5d3c20',24,1);}
    if(i===15){px(2,2,'#575b61',28,6);px(6,14,'#1c1c1e',20,14);px(8,12,'#1c1c1e',16,2);for(let x=8;x<24;x+=2){const h=3+(hash(x,1,15)*6|0);px(x,28-h,'#e8641c',2,h);px(x,28-(h>>1),'#ffc23a',2,h>>1);}}
    if(i===16||(i>17&&i<21)){const gem={16:'#232427',18:'#d9a17a',19:'#f7cf2e',20:'#4fe3df'}[i];for(const [x,y] of [[4,5],[19,4],[11,14],[22,19],[5,22]]){px(x,y+1,'#3f4349',7,5);px(x+1,y,gem,4,5);px(x+4,y+2,tone(gem,.75),3,3);px(x+1,y+1,tone(gem,1.7),2,1);}}
    if(i===17||i===37){const m=i===17?'#53575d':'#dccdb8';for(let y=0;y<32;y+=8){px(0,y+7,m,32,1);px(y%16?8:22,y,m,1,8);px(0,y,tone(col,1.3),32,1);}}
    if(i>20&&i<29)for(let y=0;y<32;y+=4)for(let x=(y%8)/2;x<32;x+=4){px(x,y,tone(col,1.16),2,2);px(x+1,y+2,tone(col,.82),2,1);}
    if(i>28&&i<37){px(0,0,tone(col,1.25),32,2);px(0,30,tone(col,.7),32,2);px(30,0,tone(col,.75),2,32);px(4,4,tone(col,1.35),8,2);px(4,6,tone(col,1.35),2,4);}
    if(i===41){px(0,0,'#8a4a32',32,2);px(0,30,'#8a4a32',32,2);px(3,3,'#f4f1ea',26,9);px(3,11,'#cfcabc',26,1);px(2,14,'#d5473a',28,15);px(2,14,'#f08a7d',28,2);for(let x=5;x<28;x+=7)px(x,20,'#f2c522',3,3);}
    if(i===42){px(0,0,'#c0392b',32,16);px(0,0,'#e8695c',32,3);px(0,16,'#b0814a',32,8);px(0,24,'#000000aa',32,8);px(1,24,'#6d4a28',5,8);px(26,24,'#6d4a28',5,8);}
    if(i===43||i===44){const c=i===43?['#3b2a7a','#7b5cf0','#c9f6ff']:['#8a1f10','#f0641c','#ffe08a'];for(let r=13;r>2;r-=4){g.strokeStyle=c[r>9?0:r>5?1:2];g.lineWidth=3;g.beginPath();g.arc(i*32+16,16,r,0,6.3);g.stroke();}for(let k=0;k<14;k++)px(hash(k,1,i)*31|0,hash(k,2,i)*31|0,c[2]);}
    if(i===45){stones(5,'#ecebc0',7,4,45);for(let k=0;k<12;k++)px(hash(k,5,45)*31|0,hash(k,6,45)*31|0,'#a9a66e',2,2);}
    if(i===46)for(let k=0;k<14;k++)px(hash(k,2,46)*28|0,hash(k,3,46)*30|0,'#5d3f8f',4,1);
    if(i===47||i===55){const gem=i===47?'#57e6ff':'#ff2d62';for(const [x,y] of [[5,4],[20,8],[9,19],[21,22]]){px(x+2,y,gem,2,9);px(x,y+2,gem,6,4);px(x+2,y+2,'#fff',1,3);}}
    if(i===48){for(const x of [3,13,23]){px(x+2,3,'#fff',3,26);px(x,8,'#c9fbff',7,16);px(x+5,8,'#3bb9d6',2,16);}}
    if(i===49)for(let x=2;x<32;x+=6)px(x,0,'#c29ae0',2,32);
    if(i===50)for(let k=0;k<40;k++)px(hash(k,1,50)*30|0,hash(k,2,50)*30|0,k%3?'#f0a8f4':'#8a2f94',2,2);
    if(i===51){stones(7,'#9a4038',6,3,51);for(let k=0;k<6;k++)px(hash(k,7,51)*26|0,hash(k,8,51)*30|0,'#3d1210',6,1);}
    if(i===52)for(let k=0;k<30;k++)px(hash(k,1,52)*31|0,hash(k,2,52)*31|0,k%2?'#8b8480':'#3a3634',2,1);
    if(i===53)for(let k=0;k<12;k++){const x=hash(k,1,53)*24|0,y=hash(k,2,53)*29|0;px(x,y,'#ffc23a',7,2);px(x+2,y+2,'#b8320c',7,1);}
    if(i===54)for(const [x,y] of [[2,3],[18,2],[10,13],[22,19],[3,21]]){px(x,y,'#ffd873',9,7);px(x+2,y+1,'#fff6c8',4,3);}
    if(i===61)for(let x=3;x<32;x+=7){px(x,0,'#2c6b36',2,32);for(let y=x%5;y<32;y+=7)px(x+3,y,'#e9f2c0',1,2);}
    if(i===62){px(0,0,'#2c6b36',32,2);px(0,30,'#2c6b36',32,2);px(0,0,'#2c6b36',2,32);px(30,0,'#2c6b36',2,32);px(12,12,'#e58fbb',8,8);}
    if(i===63)for(let k=0;k<60;k++)px(hash(k,1,63)*29|0,hash(k,2,63)*29|0,['#ffd0e6','#f7aacd','#b85a85','#ffffff'][k%4],3,2);
    if(i===65){grain('#b9a94a',.3,0,8);for(let x=0;x<32;x+=2)px(x,8,'#a09038',2,hash(x,5,65)*5|0);}
    if(i===38){for(let x=0;x<32;x+=3){px(x,0,'#a9821f',1,32);px(x+1,0,'#efd06a',1,32);}px(0,7,'#8a3b22',32,4);px(0,22,'#8a3b22',32,4);}
  });
  const tex=new THREE.CanvasTexture(c);
  tex.magFilter=tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.colorSpace=THREE.SRGBColorSpace;
  atlas={tex,c};return tex;
}
// suv va lava oqishi
export function flow(){
  if(!atlas)return;const g=atlas.c.getContext('2d');
  for(const i of [8,53]){const d=g.getImageData(i*32,0,32,32);g.putImageData(d,i*32,1);g.putImageData(d,i*32,-31,0,31,32,1);}
  atlas.tex.needsUpdate=true;
}
export function color(id){
  makeAtlas();const d=atlas.c.getContext('2d').getImageData(BLOCKS[id].t[1]*32+16,18,1,1).data;return `rgb(${d[0]},${d[1]},${d[2]})`;
}
export function icon(id){
  makeAtlas();const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),t=BLOCKS[id].t;
  g.imageSmoothingEnabled=false;
  if(BLOCKS[id].door){g.drawImage(atlas.c,58*32,0,32,32,16,0,32,32);g.drawImage(atlas.c,57*32,0,32,32,16,32,32,32);return c.toDataURL();}
  if(BLOCKS[id].rail||BLOCKS[id].plant){g.drawImage(atlas.c,t[0]*32,0,32,32,0,0,64,64);return c.toDataURL();}
  const face=(tile,a,b,cc,d,e,f,dark)=>{g.setTransform(a,b,cc,d,e,f);g.drawImage(atlas.c,tile*32,0,32,32,0,0,32,32);g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(0,0,0,${dark})`;g.fillRect(0,0,32,32);g.globalCompositeOperation='source-over';};
  face(t[1],.875,.44,0,.94,4,16,.18);face(t[1],.875,-.44,0,.94,32,30,.38);face(t[0],.875,.44,-.875,.44,32,2,0);
  return c.toDataURL();
}
