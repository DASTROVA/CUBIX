import {BLOCKS,icon} from './blocks.js';
const ITEMS={20:['Ko‘mir','#222'],21:['Xom go‘sht','#d96a6a'],22:['Pishgan go‘sht','#8a4b25'],23:['Tayoq','#8a6038'],25:['Temir quyma','#e4e6ea'],26:['Oltin quyma','#f6d33c'],27:['Olmos','#4ee6e0'],28:['Charm','#9b5f34'],
70:['Yulduz kristali','#57e6ff'],71:['Yoqut','#ff2d62'],72:['Aravacha','#aab0ba'],73:['Pat','#f4f4f4'],74:['Yulduz yadrosi','#fff27a'],75:['Yulduz qilichi','#9ff3ff']};
export const MATS=[['Yog‘och','#b98f55',8],['Tosh','#8c9096',3],['Temir','#e4e6ea',25],['Oltin','#f6d33c',26],['Olmos','#4ee6e0',27],['Yoqut','#ff2d62',71]];
const TOOLS=['kirka','qilich','lapatka','bolta'],WEAR=['shlem','ko‘krak zirhi','ishtoni','oyoq kiyimi'];
const ARMOR=[['Charm','#9b5f34',28],null,MATS[2],MATS[3],MATS[4],MATS[5]];
MATS.forEach((m,i)=>TOOLS.forEach((t,k)=>ITEMS[100+i*10+k]=[m[0]+' '+t,m[1]]));
ARMOR.forEach((m,i)=>m&&WEAR.forEach((t,k)=>ITEMS[200+i*10+k]=[m[0]+' '+t,m[1]]));
// 8x8 icon shapes: kirka, qilich, lapatka, bolta, shlem, ko‘krak, ishton, etik
const SHAPE=['.mmmmm../m...sm../....s.m./...s..m./..s...m./.s....../s......./........',
'......mm/.....mmm/....mmm./...mmm../s.mmm.../.smm..../.ss...../s..s....',
'.....mm./....mmmm/....mmmm/...s.mm./..s...../.s....../s......./........',
'...mmm../..mmmm../..mmsm../...s..../..s...../.s....../s......./........',
'......../.mmmmmm./mmmmmmmm/mm....mm/mm....mm/......../......../........',
'mm....mm/mmm..mmm/mmmmmmmm/.mmmmmm./.mmmmmm./.mmmmmm./.mmmmmm./........',
'.mmmmmm./.mmmmmm./.mm..mm./.mm..mm./.mm..mm./.mm..mm./.mm..mm./........',
'......../......../.mm..mm./.mm..mm./.mm..mm./mmm..mmm/mmm..mmm/........'];
export const armor=Array(4).fill(null);
export const kind=id=>id>=100&&id<200?id%10:-1,tier=id=>Math.floor(id%100/10);
export const defence=()=>armor.reduce((a,s,k)=>a+(s?[1,0,2,2,3,4][tier(s.id)]*[1,1.5,1.25,1][k]:0),0);
export const ALL=[...Object.keys(BLOCKS).filter(k=>!BLOCKS[k].hidden),...Object.keys(ITEMS)].map(Number);
export const name=id=>BLOCKS[id]?.name??ITEMS[id][0];
const cache={};
export function pic(id){
  if(cache[id])return cache[id];if(BLOCKS[id])return cache[id]=icon(id);
  const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle=ITEMS[id][1];
  if(id===75||id>=100)SHAPE[id===75?1:id<200?id%10:4+id%10].split('/').forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch!=='.'){g.fillStyle=ch==='s'?'#7a5128':ITEMS[id][1];g.fillRect(x*2,y*2,2,2);}}));
  else if(id===23){for(let i=2;i<14;i++)g.fillRect(i,15-i,2,2);}
  else{const rows={20:[6,9,11,11,10,7],21:[6,10,12,11,8,4],22:[6,10,12,11,8,4],25:[8,10,12,12],26:[8,10,12,12],27:[6,10,12,8,4,2],28:[10,8,10,12,10,6],70:[2,6,10,10,6,2],71:[6,10,8,6,4,2],72:[14,12,12,10,4],73:[2,4,6,6,4,2],74:[4,10,14,14,10,4]}[id];rows.forEach((w,y)=>g.fillRect(8-w/2,8-rows.length+y*2,w,2));}
  const d=g.getImageData(0,0,16,16),a=d.data.slice(),on=(x,y)=>x>=0&&y>=0&&x<16&&y<16&&a[(y*16+x)*4+3]>0;
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){const i=(y*16+x)*4;
    if(on(x,y)){const f=!on(x-1,y)||!on(x,y-1)?1.35:!on(x+1,y)||!on(x,y+1)?.7:(x*7+y*3)%5?1:.9;for(let k=0;k<3;k++)d.data[i+k]=a[i+k]*f;}
    else if(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1)){d.data.set([30,22,18,255],i);}}
  g.putImageData(d,0,0);
  return cache[id]=c.toDataURL();
}
const max=id=>id>=100||id===72||id===75?1:64;
export const slots=Array(36).fill(null);
export function give(id,n=1){
  for(const s of slots)if(s&&s.id===id){const k=Math.min(n,max(id)-s.n);s.n+=k;n-=k;}
  for(let i=0;i<36&&n>0;i++)if(!slots[i]){const k=Math.min(n,max(id));slots[i]={id,n:k};n-=k;}
  return n;
}
export function use(i){if(slots[i]&&!--slots[i].n)slots[i]=null;}
const R=(rows,out,n=1)=>[rows.map(r=>r.join()).join('/'),out,n];
const RECIPES=[R([[5]],8,4),R([[8],[8]],23,4),R([[8,8],[8,8]],14),R([[3,3,3],[3,0,3],[3,3,3]],15),
  R([[3,3],[3,3]],12,4),R([[4,4],[3,3]],10,4)];
RECIPES.push(R([[11,11],[11,11]],30),R([[2,2],[2,2]],38,4),R([[2,4],[4,2]],46,4),R([[6,6],[6,6]],47));
for(const b of [30,38])for(let i=0;i<8;i++)RECIPES.push(R([[b+i]],b+(i+1)%8));
RECIPES.push(R([[25,0,25],[25,23,25],[25,0,25]],50,16),R([[26,0,26],[26,23,26],[26,20,26]],51,6),R([[25,0,25],[25,25,25]],72),
  R([[11,11,11],[8,8,8]],52),R([[30,30,30],[8,8,8]],52),R([[12,12,12],[12,27,12],[12,12,12]],53),R([[12,12,12],[12,26,12],[12,12,12]],54),
  R([[70,70],[70,70]],58),R([[74],[27],[23]],75),R([[8,8],[8,8],[8,8]],80));
const make=(id,m,p)=>RECIPES.push(R(p.map(r=>[...r].map(c=>c==='m'?m:c==='s'?23:0)),id));
MATS.forEach((m,i)=>[['mmm','.s.','.s.'],['m','m','s'],['m','s','s'],['mm','ms','.s']].forEach((p,k)=>make(100+i*10+k,m[2],p)));
ARMOR.forEach((m,i)=>m&&[['mmm','m.m'],['m.m','mmm','mmm'],['mmm','m.m','m.m'],['m.m','m.m']].forEach((p,k)=>make(200+i*10+k,m[2],p)));
function match(grid,w){
  const used=grid.map((s,i)=>s?i:-1).filter(i=>i>=0);if(!used.length)return;
  const xs=used.map(i=>i%w),ys=used.map(i=>i/w|0),rows=[];
  for(let y=Math.min(...ys);y<=Math.max(...ys);y++){const r=[];for(let x=Math.min(...xs);x<=Math.max(...xs);x++)r.push(grid[y*w+x]?.id??0);rows.push(r.join());}
  return RECIPES.find(r=>r[0]===rows.join('/'));
}
const SMELT={4:13,21:22,3:12,17:25,18:26},FUEL={20:8,5:2,8:1};
export function tickFurnace(f,dt){
  const [a,b,o]=f.s,out=a&&SMELT[a.id];
  if(!out||(o&&(o.id!==out||o.n>63))){f.t=0;return false;}
  if(!f.burn){if(!b||!FUEL[b.id])return false;f.burn=FUEL[b.id];if(!--b.n)f.s[1]=null;}
  f.t+=dt;if(f.t<3)return false;
  f.t=0;f.burn--;if(!--a.n)f.s[0]=null;if(o)o.n++;else f.s[2]={id:out,n:1};return true;
}
let book=true;
export const toggleBook=()=>{book=!book;render();};
let cur=null,grid=[],width=2,furnace=null,creative=false,onChange;
export function open(kind,f,isCreative,changed){
  width=kind==='table'?3:2;furnace=kind==='furnace'?f:null;grid=Array(width*width).fill(null);creative=isCreative;onChange=changed;render();
}
export function close(){for(const s of [...grid,cur])if(s)give(s.id,s.n);grid=[];cur=null;furnace=null;}
function click(a,i,half){
  const s=a[i];
  if(!cur){if(!s)return;const k=half?Math.ceil(s.n/2):s.n;cur={id:s.id,n:k};s.n-=k;if(!s.n)a[i]=null;}
  else if(!s||s.id===cur.id){const k=Math.min(half?1:cur.n,max(cur.id)-(s?.n??0));a[i]={id:cur.id,n:(s?.n??0)+k};cur.n-=k;if(!cur.n)cur=null;}
  else{a[i]=cur;cur=s;}
  render();
}
function cell(s,fn,cls=''){
  const b=document.createElement('button');b.className='cell '+cls;
  if(s){b.innerHTML=`<img src="${pic(s.id)}" alt="">${s.n>1?s.n:''}`;b.title=name(s.id);}
  b.onclick=()=>fn(false);b.oncontextmenu=()=>fn(true);return b;
}
const parse=k=>k.split('/').map(r=>r.split(',').map(Number));
function needs(key){const n={};for(const i of parse(key).flat())if(i)n[i]=(n[i]||0)+1;return n;}
const count=id=>slots.reduce((a,s)=>a+(s?.id===id?s.n:0),0);
function craftable([key,out,n]){
  const p=parse(key);if(p.length>width||p[0].length>width)return false;
  return Object.entries(needs(key)).every(([i,c])=>count(+i)>=c)&&slots.some(s=>!s||(s.id===out&&s.n+n<=max(out)));
}
function quick([key,out,n]){
  for(let [i,c] of Object.entries(needs(key)))for(let k=0;k<36&&c;k++){const s=slots[k];if(s?.id!==+i)continue;const t=Math.min(c,s.n);s.n-=t;c-=t;if(!s.n)slots[k]=null;}
  give(out,n);render();
}
function equip(){
  if(!cur||cur.id<200)return;const k=cur.id%10;[armor[k],cur]=[cur,armor[k]];render();
}
export function render(){
  const $=s=>document.querySelector(s),row=(a,from,to)=>a.slice(from,to).map((s,i)=>cell(s,h=>click(a,i+from,h)));
  $('#held').textContent=cur?`Qo‘lda: ${name(cur.id)} ${cur.n}`:'Bosing: olish yoki qo‘yish. Uzoq bosing yoki o‘ng tugma: yarmi. Zirhni slotga yoki qahramon ustiga qo‘ying.';
  const work=$('#work');work.style.gridTemplateColumns=`repeat(${furnace?3:width},var(--s))`;
  if(furnace){work.replaceChildren(...[0,1].map(i=>cell(furnace.s[i],h=>click(furnace.s,i,h))));
    $('#res').replaceChildren(cell(furnace.s[2],()=>{const o=furnace.s[2];if(o){give(o.id,o.n);furnace.s[2]=null;render();}}));}
  else{
    work.replaceChildren(...row(grid,0,grid.length));const r=match(grid,width);
    $('#res').replaceChildren(cell(r&&{id:r[1],n:r[2]},()=>{
      if(!r||(cur&&(cur.id!==r[1]||cur.n+r[2]>max(r[1]))))return;
      cur={id:r[1],n:(cur?.n??0)+r[2]};grid.forEach((s,i)=>{if(s&&!--s.n)grid[i]=null;});render();
    }));
  }
  $('#armor').replaceChildren(...armor.map((s,k)=>{const b=cell(s,()=>{
    if(cur&&!(cur.id>=200&&cur.id%10===k))return;[armor[k],cur]=[cur,armor[k]];render();});if(!s)b.textContent=WEAR[k].split(' ')[0];return b;}));
  [...$('#doll').children].forEach((el,k)=>el.style.background=armor[k]?ITEMS[armor[k].id][1]:['#d9a074','#1f4e8c','#2b2f38','#2a1c14'][k]);
  $('#doll').onclick=equip;
  $('#grid').replaceChildren(...row(slots,9,36),...row(slots,0,9));
  $('#all').replaceChildren(...(creative?ALL.map(id=>cell({id,n:1},()=>{cur={id,n:max(id)};render();})):[]));
  $('#all').hidden=!creative;
  const list=furnace?[]:RECIPES.filter(craftable);
  $('#book').hidden=!book||!!furnace;
  $('#book').replaceChildren(Object.assign(document.createElement('b'),{textContent:list.length?'Yasash mumkin':'Hozircha material yetmaydi'}),...list.map(r=>{
    const d=document.createElement('div');
    d.append(cell({id:r[1],n:r[2]},()=>quick(r)),`${name(r[1])}: ${Object.entries(needs(r[0])).map(([i,c])=>c+' '+name(+i)).join(', ')}`);
    return d;
  }));
  onChange?.();
}
