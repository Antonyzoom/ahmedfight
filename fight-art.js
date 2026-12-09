(function(){
'use strict';
const assets=Array(4).fill(null);
let photoHead=null, portraitReady=false;
function bakeHeroHead(){
 const raster=assets[0];if(!raster||!photoHead)return;
 const ctx=raster.getContext('2d');ctx.clearRect(0,0,160,160);
 ctx.save();ctx.imageSmoothingQuality='high';
 ctx.shadowColor='#202038';ctx.shadowBlur=2.2;
 ctx.drawImage(photoHead,34,2,86,73);ctx.restore();
 portraitReady=true;
}
const portrait=new Image();
portrait.onload=()=>{photoHead=portrait;bakeHeroHead()};
portrait.src='art/portrait-hero.webp';
for(let i=0;i<assets.length;i++){
 const a=new Image();
 a.onload=()=>{const raster=document.createElement('canvas');raster.width=a.naturalWidth;raster.height=a.naturalHeight;raster.getContext('2d').drawImage(a,0,0);assets[i]=raster;if(i===0)bakeHeroHead();};
 a.src='art/fighter-'+i+'.svg';
}
const cells={head:0,body:1,upper:2,lower:3,thigh:4,shin:5,boot:6,fist:7};
const size=160;
function stamp(ctx,img,id,x,y,angle,sx=1,sy=1) {
 const i=cells[id];ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(sx,sy);
 ctx.drawImage(img,(i%4)*size,Math.floor(i/4)*size,size,size,-80,-26,size,size);ctx.restore();
}
const turns=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1])*-1;
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const smooth=(t)=>t*t*(3-2*t);
const base=[0,-95, 10,-148, 14,-160, -42,-61,-55,-7, 37,-55,49,-7, -25,-123,25,-137, 39,-112,64,-145];
const enhanced={
 fire:[14,-95,34,-149,36,-160,-48,-57,-60,-7,44,-59,65,-7,44,-143,103,-141,74,-125,142,-133],
 lowblow:[12,-67,39,-112,43,-125,-62,-40,-71,-7,43,-39,70,-7,20,-82,58,-117,85,-81,122,-80],
 overhead:[11,-106,35,-164,29,-176,-38,-59,-58,-7,48,-55,74,-7,62,-190,102,-163,68,-168,124,-138],
 frost:[-12,-92,-13,-145,-7,-159,-54,-52,-68,-7,41,-56,66,-7,16,-137,83,-115,65,-134,118,-118],
 tempest:[-4,-105,-14,-158,-15,-170,-68,-58,-88,-8,57,-61,82,-8,-65,-155,-106,-123,59,-162,111,-128]
};
const reactions={
 fire:[
 [-12,-93,-48,-143,-52,-160,-42,-52,-58,-7,32,-53,51,-7,-58,-125,-93,-156,-28,-112,7,-90],
 [-16,-113,-49,-156,-57,-163,-24,-65,-42,-34,51,-84,76,-47,-62,-147,-104,-132,-16,-127,42,-109],
 [-14,-85,-49,-127,-57,-140,-41,-50,-65,-7,38,-57,61,-7,-58,-122,-86,-91,-20,-104,25,-124]
 ],
 lowblow:[
 [2,-57,20,-94,32,-108,-41,-32,-53,-7,48,-29,66,-7,13,-73,25,-57,49,-73,49,-58],
 [-6,-75,29,-105,43,-111,-46,-57,-81,-11,53,-44,73,-7,19,-79,38,-67,48,-87,58,-67],
 [3,-63,31,-106,37,-117,-47,-40,-62,-7,47,-50,68,-8,11,-93,39,-56,56,-82,59,-53]
 ],
 overhead:[
 [-14,-61,-19,-112,-13,-129,-61,-29,-68,-7,55,-32,71,-7,-42,-118,-43,-156,17,-101,37,-82],
 [-21,-67,-55,-109,-62,-120,-50,-32,-84,-7,23,-34,46,-7,-95,-96,-119,-85,-20,-125,9,-146],
 [-10,-69,-27,-112,-26,-123,-62,-34,-85,-7,43,-31,68,-7,-48,-115,-20,-145,20,-112,46,-144]
 ],
 frost:[
 [0,-94,-5,-146,0,-160,-47,-50,-60,-7,39,-57,56,-7,-53,-129,-65,-101,43,-122,72,-116],
 [-6,-89,-13,-138,-7,-153,-42,-46,-57,-7,51,-49,66,-7,-55,-128,-78,-97,38,-111,69,-81],
 [0,-88,-22,-136,-28,-149,-41,-50,-65,-7,33,-48,42,-7,-51,-117,-59,-84,21,-104,36,-90]
 ],
 tempest:[
 [-17,-107,-64,-140,-82,-144,-50,-55,-70,-20,41,-83,76,-92,-92,-128,-125,-111,-26,-154,22,-161],
 [-23,-105,-78,-114,-98,-106,-3,-69,49,-57,36,-103,82,-111,-111,-92,-130,-65,-49,-101,-19,-67],
 [-21,-101,-54,-136,-72,-147,-48,-60,-70,-34,38,-69,64,-51,-73,-145,-110,-153,-8,-124,37,-108]
 ]
};
for(const [id,arr] of Object.entries(reactions)) for(let k=0;k<3;k++) enhanced['react-'+id+'-'+k]=arr[k];
const rigs={...enhanced,
 crouch:[0,-66,15,-110,19,-121,-56,-35,-53,-7,52,-40,60,-7,-24,-82,28,-108,45,-77,59,-111],
 jump:[0,-94,4,-144,7,-156,-43,-75,-45,-31,39,-82,63,-52,-31,-126,14,-154,39,-116,58,-153],
 block:[-7,-91,-5,-148,3,-159,-45,-53,-56,-7,37,-55,53,-7,13,-113,36,-151,40,-112,68,-155],
 victory:[0,-94,6,-151,9,-165,-38,-56,-46,-7,36,-53,47,-7,-38,-164,-46,-199,45,-165,57,-211],
 jab:[8,-95,25,-148,29,-160,-42,-59,-55,-7,37,-55,57,-7,-17,-124,34,-139,79,-145,119,-148],
 cross:[13,-95,34,-146,39,-158,-45,-60,-58,-7,40,-56,58,-7,74,-140,121,-143,31,-108,51,-135],
 uppercut:[9,-101,26,-156,22,-169,-46,-61,-53,-7,37,-62,56,-7,-16,-129,26,-121,62,-168,49,-222],
 kick:[-14,-98,-44,-144,-44,-157,-43,-56,-48,-7,55,-128,109,-143,-74,-118,-109,-128,-15,-108,22,-128],
 lowkick:[-9,-88,-17,-139,-15,-151,-40,-49,-44,-7,52,-66,118,-39,-51,-111,-76,-120,19,-110,51,-120],
 sweep:[-15,-57,-54,-99,-61,-112,-56,-33,-84,-7,45,-40,124,-22,-76,-81,-114,-77,-4,-89,38,-80],
 spin:[-6,-96,-24,-140,-23,-152,-42,-54,-46,-7,51,-111,116,-122,-68,-105,-114,-87,23,-134,66,-161],
 roundkick:[-10,-97,-26,-141,-28,-152,-42,-53,-47,-7,49,-118,109,-131,-70,-105,-111,-84,26,-129,60,-151],
 tossed:[-13,-85,-31,-126,-49,-139,-28,-36,-46,-6,44,-59,65,-32,-53,-133,-70,-156,30,-121,70,-131],
 throw:[11,-76,39,-120,41,-135,-48,-43,-72,-7,44,-59,73,-7,73,-118,110,-133,95,-133,138,-122],
 chain:[5,-94,27,-149,32,-161,-39,-57,-56,-7,49,-58,61,-7,-31,-119,3,-138,67,-147,108,-156],
 heavy:[22,-91,36,-143,43,-156,-37,-59,-56,-7,49,-55,69,-7,38,-169,84,-147,77,-131,124,-123],
 counter:[-4,-99,9,-147,11,-161,-48,-59,-53,-7,49,-61,56,-7,18,-125,56,-134,62,-121,111,-131],
 burst:[0,-100,0,-154,3,-169,-58,-53,-76,-7,58,-53,78,-7,-54,-143,-96,-134,56,-143,104,-133],
 hit:[-22,-91,-40,-140,-47,-157,-54,-55,-66,-7,24,-57,46,-7,-64,-110,-91,-135,4,-116,31,-125],
 down:[-15,-36,-66,-36,-89,-34,29,-49,55,-11,32,-26,79,-17,-78,-71,-103,-54,-52,-15,-24,-10]
};
function joints(p,t,k=0) {
 const z=base.slice();
 if(p==='walk'){
  const mot=window.FightMotion,b=mot.walkBody(t,k);
  z[0]+=b.x;z[1]+=b.y;z[2]+=b.x*.77;z[3]+=b.y*.86;z[4]+=b.x*.44;z[5]+=b.y*.61;
  for(const [kn,ank,phase,sign] of [[6,8,t+.5,-1],[10,12,t,1]]){
   const f=mot.walkStep(phase,k);
   z[ank]+=f.dx-sign*5;z[ank+1]+=f.dy;
   z[kn]+=f.dx*.48+8-sign*4;z[kn+1]+=f.dy*.35+b.y*.54;
  }
  z[14]+=10*b.arm;z[16]+=8*b.arm;z[18]-=9*b.arm;z[20]-=7*b.arm;return z;
 }
 if(p==='idle'){
  const f=[[7,6,6,.45],[5,7.9,7,.25],[7,10,5,.80],[5,6.6,3,.52]][k]||[6,6,6,.5];
  const [rock,depth,hand,d]=f, a=t*Math.PI*2;
  const sway=Math.sin(a)*(1-d*.35)+Math.sin(a*2-.4)*d*.35;
  const load=(1-Math.cos(a))*.5, breath=.5-.5*Math.cos(a*2-.55);
  const x=sway*rock, y=depth*load;
  z[0]+=x;z[1]+=y;                       // planted feet, weight through hips and knees
  z[2]+=x*.72+2.3*Math.sin(a-.54);z[3]+=y*.76-breath*2.5;
  z[4]+=x*.44+1.4*Math.sin(a-.94);z[5]+=y*.39-breath*1.9;
  for(const [kn,sign] of [[6,-1],[10,1]]){
   z[kn]+=x*.42+sign*(load*5.7+sway*2);z[kn+1]+=y*.58;
  }
  for(const [el,w,sign] of [[14,16,-1],[18,20,1]]){
   const wrist=Math.sin(a-.78+sign*.40)*hand;
   z[el]+=x*.42+wrist*.86;z[el+1]+=y*.66+sign*breath*2.6;
   z[w]+=x*.31+wrist;z[w+1]+=y*.43-3.1*breath+sign*2.2*Math.sin(a-.55);
  }
  return z;
 }
 if(!rigs[p]){
  // Planted soles with a different spring and weight transfer for each fighter.
  const a=t*Math.PI*2, b=Math.sin(a), c=Math.cos(a), wave=(1-c)*.5;
  const [lift,rock,guard]=[[5.9,3.8,1],[5,4.7,.74],[6.6,4.4,.63],[4.3,2.7,.51]][k]||[5,3.6,.7];
  z[0]+=b*rock;z[1]+=lift*wave; // hips
  z[2]+=b*rock*1.72;z[3]+=lift*wave*.84; // chest
  z[4]+=b*rock*1.54;z[5]+=lift*wave*.72; // head, slightly lagged
  z[6]-=wave*lift*.91;z[7]+=wave*lift*.57;
  z[10]+=wave*lift*.78;z[11]+=wave*lift*.5;
  // Elbows tuck; hands counterbalance without covering the face.
  z[14]+=2.8*c*guard;z[15]+=lift*wave*.64;
  z[16]+=3.4*Math.sin(a+.39)*guard;z[17]+=1.7*c*guard+wave*lift*.26;
  z[18]+=3.0*Math.sin(a+.63)*guard;z[19]+=lift*wave*.68;
  z[20]+=3.2*Math.sin(a+.81)*guard;z[21]+=2.1*c*guard+wave*lift*.32;
  return z;
 }
 const r=rigs[p];
 if(p.startsWith('react-')){
  const dock=p.includes('frost')?.94:p.includes('tempest')?.62:.54;
  const envelope=t<.18?smooth(t/.18):t<dock?1:1-smooth((t-dock)/(1-dock));
  return lerp(base,r,envelope);
 }
 const fixed=['down','block','crouch','jump','victory'].includes(p);
 const f=p==='hit'?.16+.84*Math.sin(Math.PI*Math.min(1,t*1.08))**.81:p==='tossed'?Math.sin(Math.PI*(t*.8))**.78:fixed?1:t<.19?-0.14*Math.sin(t/.19*Math.PI):t<.53?smooth((t-.19)/.34):1-smooth((t-.53)/.47);
 return lerp(base,r,f);
}
function limb(ctx,img,id,a,b,n){stamp(ctx,img,id,a[0],a[1],turns(a,b),n,Math.min(1.7,Math.max(.24,dist(a,b)/48)))}
const fighterSize=[1,1.08,.99,1.02];
const bodyWidth=[1.05,1.18,.92,1.04];
if(window.FightTexture&&window.FightSkinData)FightTexture.load(FightSkinData);
const draw=(ctx,s)=>{
 if(window.FightHandArt?.draw(ctx,Number(s.kind)||0,s)||window.FightTexture?.draw(ctx,Number(s.kind)||0,s,base,joints))return;
 let k=Number(s.kind)||0;const img=assets[k];if(!img)return;
 const pose=String(s.pose||'idle'),raw=Math.min(1,Math.max(0,Number(s.phase)||0)),phase=pose==='walk'&&s.backward?1-raw:raw;
 const air=pose==='jump'||pose==='land', dir=Math.sign(s.jumpDir??(s.backward?-1:0));
 const stroke=pose==='uppercut'||pose==='jump-knee';
 const p=(stroke&&window.FightMotion?.risingStroke(base,pose,phase,k,window.FightCore.moves[pose]))||(air&&window.FightMotion?.airJoints(base,pose,phase,k,dir))||joints(pose,phase,k);
 const j=(i)=>[p[i*2],p[i*2+1]], hip=j(0), shoulder=j(1), hd=j(2), lk=j(3), lf=j(4), rk=j(5), rf=j(6), le=j(7), lh=j(8), re=j(9), rh=j(10);
 const weight=fighterSize[k],scale=(Number(s.scale)||1)*weight, frontArm=[shoulder[0]+14,shoulder[1]+6], rearArm=[shoulder[0]-13,shoulder[1]+1];
 const backHip=[hip[0]-13,hip[1]],frontHip=[hip[0]+12,hip[1]+2];
 ctx.save();ctx.translate(s.x,s.y);ctx.scale(scale*(s.face<0?-1:1),scale);
 ctx.globalAlpha*=.78;
 limb(ctx,img,'thigh',backHip,lk,1);limb(ctx,img,'shin',lk,lf,1);
 stamp(ctx,img,'boot',lf[0],lf[1],pose==='walk'?FightMotion.walkStep(phase+.5,k).pitch:pose==='jump'?-.26*Math.sin(Math.PI*phase):0);
 limb(ctx,img,'upper',rearArm,le,bodyWidth[k]);limb(ctx,img,'lower',le,lh,1);
 stamp(ctx,img,'fist',lh[0],lh[1],turns(le,lh)-1.57,.82,.82);
 ctx.globalAlpha/=.78;
 limb(ctx,img,'thigh',frontHip,rk,1.04);limb(ctx,img,'shin',rk,rf,1.06);
 const footAngle=pose==='walk'?FightMotion.walkStep(phase,k).pitch:pose==='jump-knee'?.39*Math.sin(Math.PI*phase):['kick','spin','roundkick','lowkick','sweep'].includes(pose)?-Math.min(1.35,Math.abs((rf[0]-frontHip[0])/90)):0;
 stamp(ctx,img,'boot',rf[0],rf[1],footAngle);
 stamp(ctx,img,'body',shoulder[0],shoulder[1],turns(shoulder,hip),bodyWidth[k],dist(shoulder,hip)/55);
 const headAngle=pose.includes('react-lowblow')?.24:pose.includes('react-tempest')?-.46:pose==='down'?-1.35:pose==='hit'?-.34:pose==='uppercut'?-.08:pose==='crouch'?.18:(shoulder[0]-hip[0])*.008;
 stamp(ctx,img,'head',hd[0],hd[1]-31*(pose==='down'?0:1),headAngle,1.04,1.02);
 limb(ctx,img,'upper',frontArm,re,bodyWidth[k]);limb(ctx,img,'lower',re,rh,1);
 stamp(ctx,img,'fist',rh[0],rh[1],turns(re,rh)-1.57,1,1);
 if(k===2){
  const swing=pose==='chain'?Math.sin(phase*Math.PI)*1.6:0;
  ctx.save();ctx.translate(rh[0]+7,rh[1]);ctx.rotate(-swing);
  for(let i=0;i<8;i++){const f=(i+1)/8,c=i%2;ctx.save();ctx.translate(5*i+5*(swing?Math.sin(i*.65+phase*6):0),i*6);ctx.rotate(c?-.45:.2);ctx.strokeStyle='#25213e';ctx.lineWidth=3.1;ctx.beginPath();ctx.ellipse(0,0,c?4:6,3,0,0,2*Math.PI);ctx.stroke();ctx.strokeStyle='#b9ccdc';ctx.lineWidth=1.5;ctx.stroke();ctx.restore()}
  ctx.restore();
 }
 ctx.restore();
};
window.FightArt={draw,ready:()=>assets.every(Boolean),portraitReady:()=>portraitReady,detailedReady:()=>!!window.FightTexture?.ready()};
})();