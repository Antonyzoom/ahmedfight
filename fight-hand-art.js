/* Painted arcade punch. The elbow, forearm and fist are isolated sprite layers. */
(()=>{
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,t)=>a+(b-a)*t;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const load=file=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src='art3/'+file+'.webp';});
let parts;
function cut(img,box,mask){
 const [x,y,w,h]=box,c=canvas(w,h),g=c.getContext('2d');
 g.beginPath();for(const [a,b] of mask)g.lineTo(a-x,b-y);g.closePath();g.clip();g.drawImage(img,-x,-y);
 return c;
}
Promise.all([load('hero-guard'),load('hero-impact'),load('hero-arc-throw')]).then(([guard,punch,toss])=>{
 const torso=cut(guard,[12,12,488,731],[[0,0],[505,0],[505,142],[376,142],[363,155],[349,165],[340,185],[333,214],[333,243],[328,264],[316,280],[330,306],[350,337],[505,344],[505,751],[0,751]]);
 const upper=cut(punch,[331,95,113,82],[[332,99],[374,95],[411,100],[443,102],[443,159],[430,164],[374,177],[335,172]]);
 const lower=cut(punch,[411,94,175,79],[[415,103],[448,101],[586,96],[586,171],[449,170],[414,162]]);
 const open=cut(toss,[236,428,110,66],[[238,452],[270,449],[290,437],[301,429],[338,430],[346,453],[338,475],[315,480],[263,494],[238,493]]);
 // One clean torso layer for both actors to share the screen during the clinch.
 const body=cut(torso,[0,0,488,731],[[0,0],[488,0],[488,731],[0,731],[0,343],[120,343],[130,310],[135,279],[123,249],[111,222],[99,229],[0,229]]);
 const v=body.getContext('2d');v.save();
 v.beginPath();v.moveTo(132,234);v.bezierCurveTo(180,234,217,225,230,200);
 v.lineTo(237,226);v.lineTo(240,253);v.lineTo(283,279);v.lineTo(287,330);
 v.bezierCurveTo(250,357,172,349,112,343);v.lineTo(131,311);v.closePath();v.clip();
 // Repaint the exposed tank-top where the neutral pose had a folded arm.
 let fabric=v.createLinearGradient(122,252,282,315);
 fabric.addColorStop(0,'#383033');fabric.addColorStop(.24,'#252128');fabric.addColorStop(.65,'#191a1c');fabric.addColorStop(1,'#0d1016');
 v.fillStyle=fabric;v.fillRect(108,192,185,173);
 for(let i=0;i<6;i++){
  v.beginPath();v.moveTo(122,264+i*15);v.bezierCurveTo(162,299+i*9,217,271+i*11,282,284+i*10);
  v.strokeStyle=i%2?'#35343c66':'#11111688';v.lineWidth=2;v.stroke();
 }
 v.restore();
 const head=cut(torso,[170,0,234,177],[[170,0],[404,0],[404,131],[354,137],[325,165],[300,177],[280,177],[266,156],[212,134],[170,110]]);
 const leg=(axis,box,poly)=>({axis,box,im:cut(guard,box,poly)});
 const legArt=[
  [
   leg([[170,415],[138,529]],[77,373,188,198],[[86,365],[259,369],[265,426],[218,485],[185,554],[120,573],[73,556],[70,485]]),
   leg([[138,529],[59,663]],[16,500,174,191],[[109,501],[188,501],[192,542],[141,607],[97,658],[81,687],[21,689],[15,650],[45,595],[76,561]]),
   leg([[59,663],[56,733]],[5,648,106,100],[[32,645],[92,653],[100,681],[101,748],[4,748],[5,692]])
  ],[
   leg([[256,415],[362,520]],[184,373,258,198],[[201,371],[332,365],[379,393],[430,438],[443,487],[432,548],[345,575],[295,543],[244,507],[190,466]]),
   leg([[362,520],[400,670]],[284,490,166,200],[[302,485],[413,490],[448,527],[447,588],[430,631],[441,688],[330,690],[310,651],[323,608],[323,558],[297,534]]),
   leg([[400,670],[413,733]],[331,653,171,96],[[363,651],[435,656],[453,684],[503,705],[503,748],[330,748],[338,700]])
  ]
 ];
 const throwArm=cut(toss,[458,500,191,106],[[472,509],[486,501],[500,501],[525,511],[540,524],[550,533],[567,535],[578,542],[593,548],[607,555],[622,562],[640,560],[647,566],[645,587],[636,602],[620,604],[600,603],[581,601],[562,601],[545,597],[528,589],[512,579],[494,570],[479,571],[464,561],[458,542],[464,521]]);
 const throwPalm=cut(toss,[616,536,94,75],[[616,559],[629,563],[641,558],[650,552],[656,539],[669,537],[680,553],[707,560],[710,596],[704,609],[678,610],[650,606],[626,599],[616,595]]);
 const hipCloth=cut(guard,[91,345,258,151],[[92,342],[272,340],[308,367],[345,406],[339,441],[298,461],[246,469],[213,483],[182,493],[135,487],[98,458],[91,410]]);
 parts={torso,upper,lower,open,body,head,legArt,hipCloth,throwArm,throwPalm};
}).catch(()=>{});
function pose(tag,t,range){
 const m=window.FightCore.moves[tag],sec=clamp(t)*m.end,cross=tag==='cross';
 const wind=cross?.030:.021, keep=m.startup+(cross?.103:.096),back=cross?.118:.110;
 const step=ease((sec-wind)/(m.startup-wind))*(1-ease((sec-keep)/back));
 const coil=ease(sec/wind)*(1-ease((sec-wind)/(m.startup-wind)));
 const drift=ease((sec-m.startup)/.065)*(1-ease((sec-keep)/back));
 const aim=Number.isFinite(range)?clamp(range,64,130):null;
 const short=aim==null?0:clamp((121-aim)/73);
 const x=38+step*((cross?17:10)-short*27)-coil*(cross?8:5),y=-156+(cross?8:0)+coil*5-drift*2;
 const a=mix(.88,-.070,step)+coil*.23, b=mix(-1.43,.033,step)-coil*.15;
 const scale=aim==null?1:mix(1,clamp((aim-x)/86,.54,1.08),step);
 const e=[x+Math.cos(a)*32*scale,y+Math.sin(a)*32*scale];
 const wrist=[e[0]+Math.cos(b)*43*scale,e[1]+Math.sin(b)*43*scale],fist=[wrist[0]+Math.cos(b)*11*scale,wrist[1]+Math.sin(b)*11*scale];
 return {x,y,a,b,e,wrist,fist,step,coil,drift,cross,scale};
}
const grappleKeys=[
 // normalized beat, torso pitch, crouch, upper-arm angle, forearm angle, leg anchor offset
 [0,.03,.01,.62,-1.22,0],
 [.12,.14,.07,.39,-.55,0],
 [.22,.22,.11,.34,-.65,4],
 [.34,.11,.07,-.35,-.93,2],
 [.46,-.07,.05,-.96,-1.40,-1],
 [.55,-.14,.08,-1.38,-1.98,-3],
 [.67,-.23,.12,-2.46,-3.22,-4],
 [.81,-.19,.10,-3.62,-3.79,-1],
 [.89,-.11,.07,-4.41,-2.51,-2],
 [1,0,0,-5.403185307,-1.43,0]
];
function throwPose(t){
 let i=1;while(i<grappleKeys.length-1&&t>grappleKeys[i][0])i++;
 const A=grappleKeys[i-1],B=grappleKeys[i];
 const [,lean,squat,a,b,d]=A.map((v,k)=>mix(v,B[k],ease((t-A[0])/(B[0]-A[0]))));
 const x=35+lean*158+d,y=-155*(1-squat),e=[x+Math.cos(a)*35,y+Math.sin(a)*35];
 return {lean,squat,a,b,d,x,y,e};
}
function draw(ctx,k,s){
 if(k!==0||!parts||!['jab','cross','grapple'].includes(s.pose))return false;
 const toss=s.pose==='grapple',p=toss?throwPose(clamp(Number(s.phase)||0)):pose(s.pose,Number(s.phase)||0,s.reachX);
 const sg=s.face<0?-1:1,sc=s.scale||1,L=p.scale??1;
 const {x,y,a,b,e}=p;
 ctx.save();ctx.translate(s.x,s.y);ctx.scale(sc*sg*(s.turnWidth||1),sc);
 const lean=toss?p.lean:(p.cross?.091:.055)*p.step-p.coil*.045;
 ctx.save();ctx.transform(1,0,-lean,toss?1-p.squat:1,p.d||0,0);
 ctx.drawImage(parts.torso,-68.5,-211,141,212);ctx.restore();
 ctx.save();ctx.translate(x,y);ctx.rotate(a+.034);ctx.scale(L,1);
 ctx.drawImage(parts.upper,-12,-14,toss?54:50,33);ctx.restore();
 ctx.save();ctx.translate(...e);ctx.rotate(b+.045);ctx.scale(L,1);
 if(toss)ctx.drawImage(parts.open,-9,-16,57,34);
 else ctx.drawImage(parts.lower,-7,-13,64,28);
 ctx.restore();ctx.restore();return true;
}
// Authored game poses: offset, skew and squash are image-space only.
const pairBeats=[
 // phase, hip x, chest tilt, dip, width, left boot x/lift, right boot x/lift
 [0,0,.04,.025,1,-48,0,49,0],
 [.09,3,.064,.125,1,-48,0,49,0],
 [.16,8,.112,.205,.99,-48,0,49,0],
 [.25,6,.10,.153,.96,-42,0,38,5],
 [.36,1,.055,.048,.93,-40,0,34,0],
 [.48,-5,-.048,.025,.92,-40,0,34,0],
 [.56,-6,-.106,.054,.91,-40,0,34,0],
 [.65,-13,-.202,.157,.88,-53,8,34,0],
 [.74,-16,-.19,.200,.91,-61,0,34,0],
 [.86,-9,-.095,.116,.95,-61,0,38,3],
 [.94,-3,-.033,.048,.99,-53,0,49,0],
 [1,0,0,0,1,-48,0,49,0]
];
const lerpPoint=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
function beatValue(table,t){
 let i=1;while(i<table.length-1&&t>table[i][0])i++;
 const a=table[i-1],b=table[i],w=b[0]-a[0],u=(t-a[0])/w,u2=u*u,u3=u2*u;
 const slope=(l,m,r,k)=>{
  if(!l||!r)return 0;
  const left=(m[k]-l[k])/(m[0]-l[0]),right=(r[k]-m[k])/(r[0]-m[0]);
  return left*right>0?2*left*right/(left+right):0;
 };
 return a.map((v,k)=>{
  if(!k)return t;
  const l=slope(table[i-2],a,b,k),r=slope(a,b,table[i+1],k);
  // Monotone cubic: no overshoot or stopping between adjacent cels.
  return (2*u3-3*u2+1)*v+(u3-2*u2+u)*w*l+(-2*u3+3*u2)*b[k]+(u3-u2)*w*r;
 });
}
function poseLeg(c,i,hip,ankle,tip){
 // Two independently anchored sprite joints; boot stays level during a planted beat.
 const [kx,ky]=FightAction.solve(hip,ankle,i?45:42,i?48:46,i?-1:1)[0];
 const knee=[kx,ky],joints=[hip,knee,ankle,tip];
 for(let j=0;j<3;j++){
  const {axis,box,im}=parts.legArt[i][j],a=joints[j],b=joints[j+1];
  const [s0,s1]=axis,d0=Math.hypot(s1[0]-s0[0],s1[1]-s0[1]);
  const d1=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const rot=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.atan2(s1[1]-s0[1],s1[0]-s0[0]);
  c.save();c.translate(...a);c.rotate(rot);
  c.scale(clamp(d1/d0,.22,.38),clamp(d1/d0,.22,.38));
  c.drawImage(im,box[0]-s0[0],box[1]-s0[1]);c.restore();
 }
 return knee;
}
// One illustrated arm skin across all the joints. Rows are cross-sections
// in the original open-hand painting, not independent clipped limb parts.
const skinRows=[
 [[475,501],[458,563]],[[505,503],[478,573]],[[532,515],[503,583]],
 [[550,531],[528,590]],[[572,535],[546,600]],[[590,546],[572,605]],
 [[611,552],[601,602]],[[632,556],[624,603]]
].map(row=>row.map(([x,y])=>[x-458,y-500]));
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k],diff=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const unit=v=>{const n=Math.hypot(...v)||1;return [v[0]/n,v[1]/n];};
const norm=v=>[-v[1],v[0]];
// Fixed upper/forearm proportions. A small visual offset of the grip target and a
// preserved elbow side keep the mesh from folding inside out around the wrists.
function armRig(sh,goal,near,t){
 const upper=near?49:46, lower=near?47:44;
 const aim0=unit(diff(goal,sh)), palmInset=(near?8:7)*ease((t+.03)/.15);
 const desired=add(goal,aim0,-palmInset),delta=diff(desired,sh);
 const rawLen=Math.hypot(...delta), dir=rawLen>.01?unit(delta):[1,0];
 const len=clamp(rawLen,28,upper+lower-2), foot=(upper*upper-lower*lower+len*len)/(2*len);
 const offset=Math.sqrt(Math.max(0,upper*upper-foot*foot));
 const el=add(add(sh,dir,foot),norm(dir),offset),wr=add(sh,dir,len);
 const a=unit(diff(el,sh)),b=unit(diff(wr,el));
 const toward=diff(goal,wr),reach=Math.hypot(...toward);
 const hand=reach>.3?unit(add(b,unit(toward),.26)):b;
 const palm=add(wr,hand,near?9:8);
 return {sh,el,wr,palm,...{a,b,hand},near};
}
// Drawing clipped affine triangles on the same painted arm retains detail at
// the elbow. Slightly overlap the opaque interior edges to prevent a hairline.
function skinTri(c,im,s,d){
 const [[sx,sy],[tx,ty],[ux,uy]]=s,[[x,y],[xx,yy],[xy,yx]]=d;
 const l=tx-sx,m=ty-sy,n=ux-sx,o=uy-sy,det=l*o-m*n;
 if(Math.abs(det)<.001)return;
 const a=((xx-x)*o-(xy-x)*m)/det,b=((yy-y)*o-(yx-y)*m)/det;
 const cc=((xy-x)*l-(xx-x)*n)/det,dd=((yx-y)*l-(yy-y)*n)/det;
 const mid=[(x+xx+xy)/3,(y+yy+yx)/3];
 c.save();c.beginPath();
 d.forEach((v,i)=>{const a=add(v,unit(diff(v,mid)),.39);if(i)c.lineTo(...a);else c.moveTo(...a);});
 c.closePath();c.clip();c.transform(a,b,cc,dd,x-a*sx-cc*sy,y-b*sx-dd*sy);
 c.drawImage(im,0,0);c.restore();
}
function throwArm(c,r,closed){
 const {sh,el,wr,a,b,hand,near}=r;
 const bend=unit(add(a,b)),n=(u,v,t)=>unit(lerpPoint(norm(u),norm(v),t));
 const rowSpec=[
  [add(sh,a,-8),norm(a),17,18],
  [add(sh,a,6),norm(a),18,19],
  [lerpPoint(sh,el,.43),norm(a),15,17],
  [lerpPoint(sh,el,.76),n(a,bend,.24),13,14],
  [el,n(a,bend,1),12,11],
  [lerpPoint(el,wr,.29),n(bend,b,.82),11,14],
  [lerpPoint(el,wr,.68),norm(b),9,11],
  [add(wr,b,3),norm(b),7,8]
 ];
 const q=rowSpec.map(([p,d,l,r],i)=>{const w=near?1:.85;return [add(p,d,-l*w),add(p,d,r*w)];});
 for(let i=0;i<q.length-1;i++){
  const [v,w]=q[i],[x,y]=q[i+1],[a,b]=skinRows[i],[p,z]=skinRows[i+1];
  skinTri(c,parts.throwArm,[a,b,p],[v,w,x]);skinTri(c,parts.throwArm,[b,p,z],[w,x,y]);
 }
 c.save();c.translate(...wr);c.rotate(Math.atan2(hand[1],hand[0]));
 // The same attached painted wrist stays in place as the fingers contract.
 const width=(near?27:23)*(1-.18*closed), height=(near?21:18)*(1-.26*closed);
 c.drawImage(parts.throwPalm,-6,-height*.48,width,height);c.restore();
}
// Interpolate the measured artwork contacts. The opponent's atlas remains
// discrete, but the actor's arms must not jump to the next tile early.
function throwContacts(k,s,t){
 const n=window.FightNativeAtlas,all=window.FightTossAnchors?.[k];
 if(!n||!all?.length)return null;
 const i=n.tossSlot(t),i0=t<n.tossPhase(i)?Math.max(0,i-1):i,i1=Math.min(all.length-1,i0+1);
 const a=n.tossPhase(i0),b=n.tossPhase(i1),u=b>a?clamp((t-a)/(b-a)):0;
 return all[i0].map((p,index)=>lerpPoint(p,all[i1][index],u)).map(([x,y])=>[s.x+x*s.scale*s.face,s.y+y*s.scale]);
}
const throwFree=[
 [[0,14,-135],[.48,24,-203],[.56,16,-202],[.66,-3,-185],[.75,-34,-153],[.85,-23,-134],[.94,1,-139],[1,14,-135]],
 [[0,58,-173],[.48,11,-210],[.56,0,-214],[.66,-12,-210],[.75,-13,-203],[.86,7,-191],[.95,48,-185],[1,58,-173]]
];
function pairedThrow(c,hero,other,k,floor){
 if(!parts||hero.pose!=='grapple'||!other.toss?.player)return null;
 const n=window.FightNativeAtlas,t=clamp(other.phase),f=other.toss.face,sc=1.04;
 const h={x:hero.x,y:floor,face:f,scale:sc,phase:t,pose:'grapple',kind:0};
 const v={x:other.x,y:floor-other.y,face:-f,scale:sc,phase:t,pose:'tossed',kind:k};
 let anchors=throwContacts(k,v,t);
 // Safe first-frame fallback while the companion atlas decodes, using the same artwork.
 if(!anchors)anchors=[[v.x-f*12,v.y-148],[v.x-f*24,v.y-107]];
 // The open silhouette is anchored at the sprite bottom, not its chest.
 // Recenter only the artwork during the shared pose so the shoulders and
 // palms meet the painted fabric without stretching the forearms.
 const lowestReach=floor-225*sc;
 const carry=ease((t-.135)/.22)*(1-ease((t-.59)/.245));
 const bias=Math.min(92,Math.max(0,lowestReach-Math.min(...anchors.map(z=>z[1]))))*carry;
 v.y+=bias;anchors=anchors.map(([x,y])=>[x,y+bias]);
 const toLocal=([x,y])=>[(x-h.x)/sc*f,(y-h.y)/sc];
 const grip=anchors.map(toLocal);
 const [,d,lean,dip,width,rearX,rearAir,frontX,frontAir]=beatValue(pairBeats,t);
 const start=ease(t/.09), unbind=ease((t-.516)/.176);
 const guards=[[14,-135],[58,-173]];
 const bodyTransform=([x,y])=>[x*width-lean*y+d,y*(1-dip)];
 const sh=[bodyTransform([-15,-159]),bodyTransform([27,-161])];
 // The rear anchor sometimes passes directly through the rear shoulder.
 // Let the entire forearm pass around that occluded shoulder on one side,
 // rather than reverse its elbow orientation across a zero-length target.
 const farFront=[Math.max(grip[0][0],sh[1][0]+35),Math.min(grip[0][1],sh[1][1]-14)];
 const farHigh=[grip[0][0],Math.min(grip[0][1],sh[1][1]-43)];
 const reach=[grip[1],lerpPoint(farFront,farHigh,ease((t-.116)/.193))];
 const targets=[0,1].map(i=>lerpPoint(lerpPoint(guards[i],reach[i],start),beatValue(throwFree[i],t).slice(1),unbind));
 const arms=[armRig(sh[0],targets[0],true,t),armRig(sh[1],targets[1],false,t)];
 const at=(fn)=>{c.save();c.translate(h.x,h.y);c.scale(f*sc,sc);const result=fn();c.restore();return result;};
 const plant=at(()=>{
  const a=poseLeg(c,0,bodyTransform([-16,-95]),[rearX,-19-rearAir],[rearX-1,-1-rearAir]);
  const b=poseLeg(c,1,bodyTransform([7,-95]),[frontX,-20-frontAir],[frontX+3,-2-frontAir]);
  return {a,b,rearX,rearAir,frontX,frontAir};
 });
 const paintBody=()=>at(()=>{
  c.transform(width,0,-lean,1-dip,d,0);
  c.drawImage(parts.hipCloth,-68.5+(91-12)*141/488,-211+(345-12)*212/731,258*141/488,151*212/731);
  c.drawImage(parts.body,0,0,488,424,-68.5,-211,141,123);
 });
 const paintVictim=()=>{if(!n?.drawThrow(c,k,v))window.FightArt?.draw(c,v);};
 // Keep each arm under the objects that cover it for the whole motion.
 // No independent palm over the fighter or cut back to the neutral silhouette.
 const closed=t>=.055&&t<.62;
 const curl=ease((t-.026)/.087)*(1-ease((t-.537)/.111));
 at(()=>throwArm(c,arms[1],curl));
 paintBody();paintVictim();
 at(()=>{c.transform(width,0,-lean,1-dip,d,0);
   c.drawImage(parts.head,-68.5+170*141/488,-211,234*141/488,177*212/731);});
 at(()=>throwArm(c,arms[0],curl));
 return {phase:t,cel:n?.tossSlot(t),beat:t<.155?'grab':t<.44?'lift':t<.55?'hold':t<.875?'release':'land',
   hand:arms[0].palm,farHand:arms[1].palm,grip:grip[1],farGrip:grip[0],plant,closed,behind:(other.x-hero.x)*f<0,
   limbs:arms.map(a=>[a.sh,a.el,a.wr,a.palm]),targets};
}
window.FightHandArt={draw,pose,pairedThrow,ready:()=>!!parts};
})();
