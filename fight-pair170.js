/* Hit-directed ink accents. The painted fighters themselves stay on the
 * continuous, individually anchored attack and flight cels during launches.
 * Never squeeze a combined still to fit the live distance between stage roots.
 */
(()=>{
'use strict';
const beats=new WeakMap();let last=null;
const dirs={jab:[.995,-.1],cross:[.985,-.175],uppercut:[.28,-.96],'jump-knee':[.52,-.854],roundkick:[.946,-.324],spin:[.99,-.14]};
function observe(s,e){
 const dir=dirs[e.kind];
 if(!dir||(e.type!=='hit'&&e.type!=='block')||!e.contact||e.ground)return;
 const atk=e.side==='player'?s.p:s.e,other=e.side==='player'?s.e:s.p;
 const hand=e.kind==='jab'||e.kind==='cross';
 const fist=hand&&e.side==='player'&&window.FightPunch17?.fist(e.kind,atk.phase,((other.x-atk.x)*atk.face-23)/1.04);
 const foot=!hand&&e.side==='player'&&window.FightNativeAtlas?.turnContact(e.kind,atk,0);
 const x=fist?atk.x+fist[0]*1.04*atk.face:foot?.x??e.x;
 const y=fist?-atk.y+fist[1]*1.04:foot?.y??-e.y;
 const block=e.type==='block',life=block?.10:hand?.137:.16;
 beats.set(s,{id:e.kind,x,y,dx:atk.face*dir[0],dy:dir[1],face:atk.face,side:e.side,attackAt:(atk.attack||atk.victoryLead)?.t||0,at:s.elapsed,life,block,hand});
}
function ink(c,s,floor){
 last=null;const b=beats.get(s);if(!b)return;
 const actor=b.side==='player'?s.p:s.e,lead=actor.victoryLead;
 const age=s.status==='fighting'?s.elapsed-b.at:(lead?.id===b.id?Math.max(s.elapsed-b.at,lead.t-b.attackAt):b.life);
 const q=age/b.life;if(q<0||q>=1){beats.delete(s);return;}

 const ux=b.dx,uy=b.dy,vx=-uy,vy=ux;
 const length=(b.hand?11:15)*(1-.48*q),extra=b.block?0:5;
 const slide=q*(b.hand?9:13);
 c.save();c.translate(b.x+ux*slide,b.y+floor+uy*slide);
 c.transform(ux,uy,vx,vy,0,0);
 // Three short comic-ink glints fanning out from a real contact. No canvas
 // flashes, shadow blur, additive blend, per-frame gradients, RNG or particles.
 const tint=b.block?'#aaf4ff':b.hand?'#ffe5aa':'#fff0c8';
 c.fillStyle=tint;c.globalAlpha=(b.block?.57:.8)*(1-q)*(1-q);c.beginPath();
 for(let side=-1;side<=1;side++){
   const off=side*(4+q*4),base=5+q*4,en=base+length*(side?.83:1);
   c.moveTo(base,off);c.quadraticCurveTo(base+6,off+side*.7,en+extra,off+side*(4+q*3));
   c.lineTo(base+3,off+side*.4+1.6*(1-q));c.closePath();
 }
 c.fill();c.restore();last={id:b.id,block:b.block,phase:q};
}
window.FightPairRedraw170={observe,ink,lastInk:()=>last,
 warm:()=>{},ready:()=>false,plan:()=>null,draw:()=>null,last:()=>null};
})();