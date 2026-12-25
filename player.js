import {CFG} from './config.js';
import {isSolid,boxOf} from './blocks.js';
export class Player{
  constructor(world,pos){this.w=world;this.pos=pos;this.vy=0;this.ground=false;}
  hits(x,y,z){
    for(let a=Math.floor(x-.3);a<=Math.floor(x+.3);a++)
    for(let b=Math.floor(y);b<=Math.floor(y+1.79);b++)
    for(let c=Math.floor(z-.3);c<=Math.floor(z+.3);c++){const id=this.w.get(a,b,c);if(!isSolid(id))continue;const [x0,z0,x1,z1,h]=boxOf(id);if(y<b+h&&x+.3>a+x0&&x-.3<a+x1&&z+.3>c+z0&&z-.3<c+z1)return true;}
    return false;
  }
  move(axis,d){
    const p={...this.pos};p[axis]+=d;
    if(this.hits(p.x,p.y,p.z))return false;
    this.pos[axis]=p[axis];return true;
  }
  update(dt,mx,mz,yaw,jump,run){
    const at=this.w.get(Math.floor(this.pos.x),Math.floor(this.pos.y+.5),Math.floor(this.pos.z)),wet=at===7||at===63;
    const len=Math.max(1,Math.hypot(mx,mz)),sp=(run?CFG.run:CFG.walk)*(wet?.6:1)/len;
    const dx=(mx*Math.cos(yaw)+mz*Math.sin(yaw))*sp*dt,dz=(mz*Math.cos(yaw)-mx*Math.sin(yaw))*sp*dt;
    if(wet){this.vy=Math.max(-3,this.vy-8*dt);if(jump)this.vy=4;}
    else{this.vy=Math.max(-30,this.vy-CFG.gravity*dt);if(jump&&this.ground)this.vy=CFG.jump;}
    this.move('x',dx);this.move('z',dz);
    this.ground=false;
    const steps=Math.ceil(Math.abs(this.vy*dt)/.2)||1;
    for(let i=0;i<steps;i++)if(!this.move('y',this.vy*dt/steps)){this.ground=this.vy<0;this.vy=0;break;}
  }
}
