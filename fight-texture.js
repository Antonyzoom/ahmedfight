(()=>{
'use strict';
const doc=document, skins=[], launchSkins=[];
 // Existing separately painted recoil art, anchored to its own wrists and elbows.
 const launchArt=[{"file":"art3/hero-keys.webp","bounds":[81,457,303,755],"height":207,"center":0.5314,"points":[[0.5314,0.5447],[0.3371,0.2809],[0.1886,0.1277],[0.7886,0.5702],[0.84,0.9106],[0.3143,0.6979],[0.2171,0.9362],[0.6286,0.2851],[0.8286,0.3319],[0.1486,0.4553],[0.2743,0.5787]]},{"file":"art3/thunder-keys.webp","bounds":[71,481,343,750],"height":218,"center":0.486,"points":[[0.486,0.5425],[0.285,0.2972],[0.1589,0.1415],[0.7477,0.684],[0.9019,0.9245],[0.3084,0.7264],[0.1589,0.934],[0.5421,0.2877],[0.6215,0.2406],[0.1028,0.4057],[0.2196,0.4481]]},{"file":"art3/chain-keys.webp","bounds":[67,475,291,757],"height":206,"center":0.4759,"points":[[0.4759,0.5149],[0.3369,0.234],[0.2353,0.1149],[0.7914,0.566],[0.8182,0.9191],[0.2406,0.6426],[0.1337,0.9191],[0.5882,0.2511],[0.8075,0.2255],[0.1711,0.383],[0.2246,0.5234]]},{"file":"art3/inspector-keys.webp","bounds":[72,469,311,739],"height":214,"center":0.4712,"points":[[0.4712,0.5702],[0.3317,0.2936],[0.1683,0.1447],[0.7019,0.6426],[0.875,0.8979],[0.4327,0.7149],[0.4712,0.9277],[0.5529,0.2766],[0.625,0.1787],[0.101,0.4043],[0.226,0.3957]]}];
const bodyBones=[[0,1,1.00],[1,2,.61],[0,3,.75],[3,4,.65],[4,4,.59],[0,5,.75],[5,6,.65],[6,6,.59],[1,7,.63],[7,8,.52],[8,8,.52],[1,9,.63],[9,10,.52],[10,10,.52]];
const create=(w,h)=>{const a=doc.createElement('canvas');a.width=w;a.height=h;return a;};
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function invDistance(x,y,a,b,r){
 const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
 return (Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)+r)/r;
}
function make(img,d){
 const nw=img.naturalWidth,nh=img.naturalHeight, baseHeight=d.height||220;
 const [L,T,R,B]=d.bounds||[0,0,nw,nh];
 if(B<=T||R<=L)return null;
 const h=B-T,w=R-L, mult=baseHeight/h, ox=(d.center??.50)*w*mult,oy=h*mult-2;
 const cw=Math.max(1,Math.round(w*mult)),ch=Math.max(1,Math.round(h*mult)), im=create(cw,ch),it=im.getContext('2d');
 it.drawImage(img,L,T,w,h,0,0,cw,ch);
 const points=d.points.map(([x,y])=>[x*cw,y*ch]), bones=bodyBones.slice(), hands=[];
 // Wrist, palm and four knuckle axes at sprite scale. The points affect the painted
 // texture only around its corresponding glove; they are not collision boxes.
 for(const [side, elbow,wrist] of [[0,7,8],[1,9,10]]){
   const [ax,ay]=points[elbow],[wx,wy]=points[wrist];
   const r=Math.hypot(wx-ax,wy-ay)||1;
   let dx=(wx-ax)/r,dy=(wy-ay)/r;
   const supplied=d.hands?.[side];let cx=wx+dx*4,cy=wy+dy*4;
   if(supplied){cx=supplied[0]*cw;cy=supplied[1]*ch;const dist=Math.hypot(cx-wx,cy-wy);if(dist>.5){dx=(cx-wx)/dist;dy=(cy-wy)/dist;}}
   const palm=points.push([cx,cy])-1;
   bones.push([wrist,palm,.35]);
   const tips=[];
   for(let finger=0;finger<4;finger++){const span=(finger-1.5)*2.15;
     const px=cx+dx*(3.25-Math.abs(span)*.22)-dy*span;
     const py=cy+dy*(3.25-Math.abs(span)*.22)+dx*span;
     tips.push(points.push([px,py])-1);bones.push([palm,tips[finger],.19]);
   }
   hands.push({elbow,wrist,dx,dy,palm,tips});
 }

 const interpolate=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
 const add=(x,y)=>points.push([x,y])-1, pair=(a,b,w)=>bones.push([a,b,w]);
 const [P,S,H]=points;
 const waist=points.push(interpolate(P,S,.34))-1, rib=points.push(interpolate(P,S,.7))-1;
 const nape=points.push(interpolate(S,H,.57))-1;
 const crown=add(H[0]+(H[0]-S[0])*.25,H[1]-baseHeight*.11);
 const shoulder=([7,9]).map((idx,i)=>add(S[0]+clamp((points[idx][0]-S[0])*.41,-26,26),S[1]+(i===0?2:5)));
 const hip=([3,5]).map(idx=>add(P[0]+clamp((points[idx][0]-P[0])*.58,-16,16),P[1]+2));
 bones[0]=[0,waist,.90];bones[1]=[1,nape,.54]; // local chest and skull have their own guides
 for(const [a,b,w] of [[waist,rib,.99],[rib,1,.93],[1,nape,.54],[nape,2,.48],[2,crown,.92],[1,shoulder[0],.73],[1,shoulder[1],.73],[0,hip[0],.65],[0,hip[1],.65]])pair(a,b,w);
 bones[2]=[hip[0],3,.67];bones[5]=[hip[1],5,.67];
 bones[8]=[shoulder[0],7,.59];bones[11]=[shoulder[1],9,.59];
 const torso={waist,rib,nape,crown,shoulder,hip,cw,ch};

 const vertices=[], triangles=[], cache=new Map(), nx=Math.max(9,Math.ceil(cw/13)),ny=18;
 for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
  const u=x*cw/nx,v=y*ch/ny;
  let weights=bones.map(([a,b,r],i)=>[i,1/Math.pow(invDistance(u,v,points[a],points[b],r*31),5.2)]).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const sum=weights.reduce((a,b)=>a+b[1],0);weights=weights.map(([i,w])=>[i,w/sum]);vertices.push({u,v,weights});
 }
 const cells=d.cells?new Set(d.cells):null;
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  if(cells&&!cells.has(y*nx+x))continue;
  const a=y*(nx+1)+x,bb=a+1,cc=a+nx+1,dd=cc+1;
  triangles.push([a,bb,cc],[bb,dd,cc]);
 }
 const active=[...new Set(triangles.flat())],ink=[];
 // Android's local WebView can protect canvas readback. The exact ink bounds
 // are already present in the shipped atlas; a live fallback uses mesh bounds.
 let pixels;
 try{pixels=it.getImageData(0,0,cw,ch).data;}catch{}
 if(pixels)for(const i of active){
  const q=vertices[i];let seen=false;
  for(let dy=-6;dy<=6&&!seen;dy+=3)for(let dx=-6;dx<=6;dx+=3){
   const x=Math.round(q.u+dx),y=Math.round(q.v+dy);
   if(x>=0&&x<cw&&y>=0&&y<ch&&pixels[(y*cw+x)*4+3]>35){seen=true;break;}
  }
  if(seen)ink.push(i);
 }
 return {im,points,ox,oy,vertices,triangles,cache,bones,hands,torso,active,ink:ink.length?ink:active};
}
function loadSkin(d,kind,bank=skins){
 if(!d)return;
 const i=new Image();i.onload=()=>{try{bank[kind]=make(i,d);}catch(e){console.warn('Skin',kind,e);}};i.src=d.file;
}
function affine(ctx,im,uv,xy){
 const [a,b,c]=uv,[A,B,C]=xy, x1=b.u-a.u,y1=b.v-a.v,x2=c.u-a.u,y2=c.v-a.v,det=x1*y2-x2*y1;
 if(!det)return;
 const kx=B.x-A.x,ky=B.y-A.y,lx=C.x-A.x,ly=C.y-A.y;
 const m0=(kx*y2-lx*y1)/det,m1=(ky*y2-ly*y1)/det,m2=(lx*x1-kx*x2)/det,m3=(ly*x1-ky*x2)/det;
 // A tiny overlap removes seams when canvas antialiases each triangle independently.
 const mx=(A.x+B.x+C.x)/3,my=(A.y+B.y+C.y)/3, add=.58;
 ctx.save();ctx.beginPath();
 for(const p of xy){const r=Math.hypot(p.x-mx,p.y-my)||1;ctx.lineTo(p.x+(p.x-mx)*add/r,p.y+(p.y-my)*add/r);}
 ctx.closePath();ctx.clip();ctx.transform(m0,m1,m2,m3,A.x-m0*a.u-m2*a.v,A.y-m1*a.u-m3*a.v);ctx.drawImage(im,0,0);ctx.restore();
}
function bake(o,p,base,pose,phase,kind,motion,grip,walkMix=1){
 const L=o.torso, physical=motion||{pelvis:0,ribs:0,yaw:0,neck:0,dip:0,fall:0};
 const mix=(A,B,t)=>[lerp(A[0],B[0],t),lerp(A[1],B[1],t)];
 const bend=(v,root,a)=>{const cs=Math.cos(a),sn=Math.sin(a),x=v[0]-root[0],y=v[1]-root[1];return [root[0]+x*cs-y*sn,root[1]+x*sn+y*cs];};
 const small=/^(?:idle|walk)$/.test(pose),gain=small?.96:.92;
 if(pose==='down'){const z=base.slice(),f=physical.fall;z[6]+=11*f;z[7]-=11*f;z[8]+=30*f;z[9]-=19*f;z[10]-=17*f;z[11]-=16*f;z[12]-=30*f;z[13]-=1*f;z[15]+=16*f;z[17]+=24*f;z[19]+=7*f;z[21]+=16*f;p=z;}
 const target=o.points.slice(0,11).map(([u,v],i)=>[u+(p[i*2]-base[i*2])*gain,v+(p[i*2+1]-base[i*2+1])*gain]);
 // Reconstruct waist, rib cage, collar and skull separately; eye line follows the action,
 // then eases out a few frames after the shoulders. Hips counter-rotate under the ribs.
 const [P,S,H]=o.points;
 const p0=target[0];p0[1]+=physical.dip*.56;
 const originalLean=Math.atan2(S[0]-P[0],-(S[1]-P[1]));
 let shiftX=(p[2]-base[2])-(p[0]-base[0]);
 const shiftY=(p[3]-base[3])-(p[1]-base[1]);
 if(pose==='down')shiftX*=.25;
 const freshDelta=[S[0]-P[0]+shiftX*.25,S[1]-P[1]+shiftY*.34];
 target[L.waist]=bend([p0[0]+freshDelta[0]*.34,p0[1]+freshDelta[1]*.34],p0,physical.pelvis);
 const waist=target[L.waist];const a=physical.pelvis*.55+physical.ribs;
 target[L.rib]=bend([waist[0]+freshDelta[0]*.36,waist[1]+freshDelta[1]*.36],waist,a*.81);
 const rib=target[L.rib];target[1]=bend([rib[0]+freshDelta[0]*.30,rib[1]+freshDelta[1]*.30],rib,a);
 const ch=target[1];const oldCh=[S[0]+(p[2]-base[2])*gain,S[1]+(p[3]-base[3])*gain];
 const yaw=physical.yaw, aperture=Math.cos(yaw*.79), lift=Math.sin(yaw);
 const shoulderShifts=[];
 for(let side=0;side<2;side++){
  const sign=side===0?-1:1, sh=o.points[L.shoulder[side]], hip=o.points[L.hip[side]];
  const ss=bend([ch[0]+(sh[0]-S[0])*aperture+sign*lift*5.9,ch[1]+sh[1]-S[1]+sign*lift*5.2],ch,a*.55);
  target[L.shoulder[side]]=ss;
  target[L.hip[side]]=bend([p0[0]+(hip[0]-P[0])*(1-.12*Math.abs(lift))-sign*lift*3.1,p0[1]+hip[1]-P[1]-sign*lift*2.7],p0,-physical.pelvis*.22);
  shoulderShifts.push([ss[0]-(oldCh[0]+sh[0]-S[0]),ss[1]-(oldCh[1]+sh[1]-S[1])]);
 }
 for(const [side,elbow,wrist] of [[0,7,8],[1,9,10]]){
   const ds=shoulderShifts[side];for(const [id,f] of [[elbow,.71],[wrist,.54]]){target[id][0]+=ds[0]*f;target[id][1]+=ds[1]*f;}
 }
 const neckAngle=physical.neck+a*.37;
 target[2]=bend([ch[0]+H[0]-S[0]+lift*3.5,ch[1]+H[1]-S[1]],ch,neckAngle);
 target[L.nape]=mix(ch,target[2],.57);
 const head=target[2], crown=o.points[L.crown];
 target[L.crown]=bend([head[0]+crown[0]-H[0],head[1]+crown[1]-H[1]],head,physical.neck+a*.18);
 if(pose==='grapple'&&grip){
  // Bind the drawn wrists to the same contact anchor as the other sprite.
  for(const [side,el,wr] of [[0,7,8],[1,9,10]]){
   const b=target[L.shoulder[side]],a=o.points[L.shoulder[side]];
   const upper=Math.hypot(a[0]-o.points[el][0],a[1]-o.points[el][1]);
   const lower=Math.hypot(o.points[el][0]-o.points[wr][0],o.points[el][1]-o.points[wr][1]);
   const [joint,wrist]=FightAction.solve(b,[o.ox+grip.x+side*7,o.oy+grip.y-side*8],upper,lower,1);
   target[el]=mix(target[el],joint,grip.weight);target[wr]=mix(target[wr],wrist,grip.weight);
  }
 }
 const walk=pose==='walk'&&window.FightMotion?.walkStep;
 const toeRoll=new Map();
 if(walk){
  // Solve the two rigid links on the painted fighter's own proportions.
  const front=o.points[4][0]>o.points[6][0]?0:1;
  for(let side=0;side<2;side++){
   const k=3+side*2,j=k+1,h=L.hip[side],advance=side===front;
   const f=walk(phase+(advance?0:.5),kind),a=o.points[h],b=o.points[k],c=o.points[j];
   const upper=Math.hypot(b[0]-a[0],b[1]-a[1]),lower=Math.hypot(c[0]-b[0],c[1]-b[1]);
   // Combat art is drawn in a wide static guard. Bias toward the hip before
   // solving the step, so the rear knee need not slam into full extension.
   const legGap=Math.abs(o.points[4][0]-o.points[6][0]);
   const safeGap=[81,81,79,88][kind];
   const narrow=clamp((legGap-safeGap)*.5,-4,8);
   const wanted=[c[0]+f.dx+(advance?-narrow:narrow),c[1]+f.dy];
   const [knee,ankle]=FightAction.solve(target[h],wanted,upper,lower,-1);
   target[k]=mix(target[k],knee,walkMix);target[j]=mix(target[j],ankle,walkMix);
   toeRoll.set(j,f.pitch*walkMix);
   // Arms follow the opposite leg, with a delayed wrist and a smaller
   // guarded range. Derive which shoulder is forward from this fighter's art.
   const swingSide=o.points[8][0]>o.points[10][0]?0:1;
   const el=7+side*2,wr=el+1,opp=side===swingSide?-1:1;
   const a0=(phase*2*Math.PI+.4),a1=a0-.27,fac=[1,.82,1.12,.73][kind]*walkMix;
   const neutralEl=o.points[el],neutralWr=o.points[wr],ds=shoulderShifts[side];
   target[el]=[neutralEl[0]+ds[0]+opp*Math.cos(a0)*5.5*fac,neutralEl[1]+ds[1]+Math.sin(a0)*opp*1.7*fac];
   target[wr]=[neutralWr[0]+ds[0]+opp*Math.cos(a1)*8.5*fac,neutralWr[1]+ds[1]+Math.sin(a1)*opp*2.7*fac];
  }
 }
 if(pose==='jump-knee'){
  const front=o.points[4][0]>o.points[6][0]?4:6;
  toeRoll.set(front,.39*Math.sin(Math.PI*phase));
 }
 const action=window.FightAction?.apply(pose,phase,window.FightCore?.moves?.[pose],kind,o.points,target,L);
 if(action?.pitch!=null)toeRoll.set(action.wr,action.pitch);
 for(const [side,h] of o.hands.entries()){
  const [wx,wy]=target[h.wrist],[ex,ey]=target[h.elbow],[rx,ry]=o.points[h.wrist];
  const [ox,oy]=o.points[h.elbow];
  const swing=Math.atan2(wy-ey,wx-ex)-Math.atan2(ry-oy,rx-ox);
  const mid=Math.sin(Math.PI*phase), os=Math.sin(phase*Math.PI*2+side*.9);
  const relax=/idle|walk/.test(pose), grab=/throw|block|victory/.test(pose);
  const angle=swing+(relax?.08*os:grab?-.22*mid:.17*mid)*(side===0?-1:1);
  const cs=Math.cos(angle),sn=Math.sin(angle);
  const curl=relax?.41+.28*os:grab?-.40*mid:.68*mid;
  for(const [n,index] of [h.palm,...h.tips].entries()){
   const [u,v]=o.points[index];
   const bend=n?curl*(.65+n*.23):0;
   const lx=u-rx-h.dx*bend,ly=v-ry-h.dy*bend;
   target[index]=[wx+lx*cs-ly*sn,wy+lx*sn+ly*cs];
  }
 }
 const trans=o.bones.map(([a,b])=>{
  const A=o.points[a],B=o.points[b],C=target[a],D=target[b];
  const ax=B[0]-A[0],ay=B[1]-A[1],dx=D[0]-C[0],dy=D[1]-C[1];
  const theta=a===b?(toeRoll.get(a)||0):Math.atan2(dy,dx)-Math.atan2(ay,ax);
  const ratio=a===b?1:clamp(Math.hypot(dx,dy)/(Math.hypot(ax,ay)||1),.68,1.32);
  return [A,C,Math.cos(theta),Math.sin(theta),ratio];
 });
 const raw=o.vertices.map(({u,v,weights})=>{
  let x=0,y=0;
  for(const [i,w] of weights){const [A,C,cs,sn,z]=trans[i],du=u-A[0],dv=v-A[1];
   x+=(C[0]+(du*cs-dv*sn)*z)*w;y+=(C[1]+(du*sn+dv*cs)*z)*w;}
  const widthMask=clamp(1-Math.abs(v-(P[1]+S[1])*.5)/(Math.abs(P[1]-S[1])*.72||1),0,1)*clamp(1-Math.abs(u-(P[0]+S[0])*.5)/36,0,1);
  const twist=clamp((1-aperture)*1.13,0,.33)*widthMask;
  x=lerp(x,(p0[0]+ch[0])*.5,twist);
  y+=widthMask*lift*clamp((u-(P[0]+S[0])*.5)/8,-4,4);
  return {x:x-o.ox,y:y-o.oy};
 });
 // Carry a content-safe lower-spine warp as a fallback, not whole-body tilt.
 // Pull only folded cells toward it before doing any global blending.
 const co=Math.cos(physical.pelvis*.45),si=Math.sin(physical.pelvis*.45);
 const soft=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 const stable=o.vertices.map(({u,v})=>{
  const y=v-o.oy,up=clamp((P[1]-v)/(P[1]-H[1]||1),0,1.10),foot=clamp((o.oy-v)/38,0,1);
  const x=u-o.ox, X=x*co+Math.max(0,-y-24)*si*foot;
  let xx=X+(p0[0]-P[0])*foot*.65+(ch[0]-S[0]-(p0[0]-P[0])*.65)*up*.69;
  let yy=y+(p0[1]-P[1])*foot*.4+(ch[1]-S[1])*up*.39;
  // Even the backup map keeps an articulated leg/arm. Folding a tiny cell must
  // not snap the animated foot back into the pre-strike stance.
  if(action?.type==='leg'){
   const near=invDistance(u,v,o.points[action.el],o.points[action.wr],21);
   const other=invDistance(u,v,o.points[action.el===5?3:5],o.points[action.el===5?4:6],21);
   const along=soft((v-P[1]+13)/(o.oy-P[1]||1));
   const part=soft((other-near+.29)/1.69)*along;
   const amp=action.reach*part;const lo=/lowkick|sweep/.test(pose);
   xx+=amp*(lo?24:37);yy-=amp*(lo?16:37);
  }
  if((pose==='grapple'&&grip)||pose==='recoil-impact'||pose==='recoil-block'||pose==='tossed'){
   // During mesh repair follow the animated forearm, rather than snapping it back into guard.
   const trunk=invDistance(u,v,P,S,10);
   let best=0;
   for(const [side,el,wr] of [[0,7,8],[1,9,10]]){
    const sh=L.shoulder[side],A=o.points[el],B=o.points[wr], near=invDistance(u,v,A,B,10);
    const mask=(pose==='recoil-impact'||pose==='tossed')?
      soft((trunk-near+.38)/1.12)*soft((2.35-near)/1.20):
      soft((trunk-near+.08)/1.20)*soft((2.3-near)/1.3);
    if(mask<=best)continue;best=mask;
    const dx=B[0]-A[0],dy=B[1]-A[1];
    const m=clamp(((u-A[0])*dx+(v-A[1])*dy)/(dx*dx+dy*dy||1),0,1);
    xx+=lerp(target[el][0]-A[0],target[wr][0]-B[0],m)*mask*.80;
    yy+=lerp(target[el][1]-A[1],target[wr][1]-B[1],m)*mask*.80;
   }
  }
  if(action?.type==='grab'||action?.type==='punch'){
   // When a nearly straight sleeve or wrist would invert a mesh cell, use a
   // locally articulated arm as the repair target rather than retracting it.
   const sh=o.points[action.root],el=o.points[action.el],tip=o.points[action.wr];
   const p1=invDistance(u,v,sh,el,10),p2=invDistance(u,v,el,tip,10);
   const p3=invDistance(u,v,tip,tip,10),torso=invDistance(u,v,P,S,10);
   const arm=Math.min(p1,p2,p3),part=soft((torso-arm+.33)/1.53);
   const length=clamp(1.33-arm*.315,0,.98)*part*(action.type==='punch'?1.25:1);
   const near=p1<p2?[action.root,action.el,sh,el]:[action.el,action.wr,el,tip];
   const [i,j,A,B]=near,ax=B[0]-A[0],ay=B[1]-A[1];
   const n=clamp(((u-A[0])*ax+(v-A[1])*ay)/(ax*ax+ay*ay||1),0,1);
   xx+=lerp(target[i][0]-o.points[i][0],target[j][0]-o.points[j][0],n)*length*.56;
   yy+=lerp(target[i][1]-o.points[i][1],target[j][1]-o.points[j][1],n)*length*.56;
  }
  if(pose==='jump'||pose==='jump-knee'||pose==='recoil-impact'||walk){
   // Preserve the knee lift even when the mesh corrects a locally folded cell.
   const ground=clamp((v-P[1])/(o.oy-P[1]||1),0,1);
   const v1=invDistance(u,v,o.points[3],o.points[4],9);
   const v2=invDistance(u,v,o.points[5],o.points[6],9);
   const front=soft((v1-v2+.60)/1.20),ankle=soft((ground-.43)/.57);
   const delta=(i,j,c)=>(lerp(target[i][c]-o.points[i][c],target[j][c]-o.points[j][c],ankle));
   xx+=lerp(delta(3,4,0),delta(5,6,0),front)*ground*.88;
   yy+=lerp(delta(3,4,1),delta(5,6,1),front)*ground*.95;
  }
  return {x:xx,y:yy};
 });
 for(let i=0;i<raw.length;i++){
  const p=raw[i],q=stable[i];p.x=clamp(p.x,q.x-68,q.x+(action?110:68));p.y=clamp(p.y,q.y-(action?91:65),q.y+68);
 }
 const area=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const threshold=area(...o.triangles[0].map(i=>stable[i]))*.31;
 let xyz=raw;
 if(walk){
  // The generic fold repair switches the entire picture back toward a rest
  // pose whenever one tiny trouser cell crosses a threshold. That gave every
  // fighter the same sudden jump at mid-stride. Use a constant, smoothly
  // varying warp over the legs for locomotion instead. Ankles keep their
  // own boot orientation; the opposite leg has negligible weight there.
  const blend=(a,b,u)=>a+(b-a)*u;
  xyz=o.vertices.map(({u,v},i)=>{
   const ht=soft((v-P[1]+13)/(o.oy-P[1]+13));
   if(ht===0)return raw[i];
   const leg=(k,j,hip)=>{
    const A=o.points[hip],B=o.points[k],C=o.points[j];
    // Interpolate projected displacement by height, not nearest segment:
    // closest-segment switching at the bent knee otherwise creases the pants.
    const kneeMix=soft((v-A[1])/(B[1]-A[1]||1));
    const ankleMix=soft((v-B[1])/(C[1]-B[1]||1));
    const delta=axis=>lerp(lerp(target[hip][axis]-A[axis],target[k][axis]-B[axis],kneeMix),
                              target[j][axis]-C[axis],ankleMix);
    const ang=toeRoll.get(j)||0,cs=Math.cos(ang),sn=Math.sin(ang);
    const lx=u-C[0],ly=v-C[1],shoe=soft((v-(C[1]-11))/13);
    return [delta(0)+shoe*((cs-1)*lx-sn*ly),delta(1)+shoe*(sn*lx+(cs-1)*ly)];
   };
   const d0=Math.min(invDistance(u,v,o.points[L.hip[0]],o.points[3],12),invDistance(u,v,o.points[3],o.points[4],12));
   const d1=Math.min(invDistance(u,v,o.points[L.hip[1]],o.points[5],12),invDistance(u,v,o.points[5],o.points[6],12));
   const q=soft(.5+(d0-d1)*.52),a=leg(3,4,L.hip[0]),b=leg(5,6,L.hip[1]);
   const tx=u-o.ox+blend(a[0],b[0],q),ty=v-o.oy+blend(a[1],b[1],q);
   return {x:lerp(raw[i].x,tx,ht),y:lerp(raw[i].y,ty,ht)};
  });
  // Keep the triangle winding in the overlapping trouser legs. Ease the
  // correction continuously while an ankle passes, not as a global snap.
  const neutral=o.vertices.map(v=>({x:v.u-o.ox,y:v.v-o.oy}));
  const minArea=area(...o.triangles[0].map(i=>neutral[i]))*.45;
  for(let pass=0;pass<6;pass++){
    const amounts=new Float32Array(xyz.length);
    for(const tri of o.triangles){
      const frac=area(...tri.map(i=>xyz[i]))/minArea;
      const w=.43*soft((1-frac)*.75);
      for(const i of tri)if(w>amounts[i])amounts[i]=w;
    }
    for(let i=0;i<xyz.length;i++)if(amounts[i]>0){
      const z=xyz[i],n=neutral[i],w=amounts[i];
      z.x=lerp(z.x,n.x,w);z.y=lerp(z.y,n.y,w);
    }
  }
 }else{
 for(let pass=0;pass<6;pass++){
  const bad=new Set();for(const t of o.triangles)if(area(...t.map(i=>xyz[i]))<threshold)t.forEach(i=>bad.add(i));
  if(!bad.size)break;
  const amount=pass<2?.30:.47;
  for(const i of bad){const a=xyz[i],b=stable[i];a.x=lerp(a.x,b.x,amount);a.y=lerp(a.y,b.y,amount);}
 }
 for(let pass=0;pass<6 && o.triangles.some(t=>area(...t.map(i=>xyz[i]))<threshold);pass++)
  for(let i=0;i<xyz.length;i++){xyz[i].x=lerp(xyz[i].x,stable[i].x,.35);xyz[i].y=lerp(xyz[i].y,stable[i].y,.35);}
 }
 if(physical.fall>0){const fall=physical.fall,theta=-1.52*fall,cs=Math.cos(theta),sn=Math.sin(theta);
  const anchor=p0[0]-o.ox,mid=-L.ch*.48;let bottom=-1e9;
  for(let i=0;i<xyz.length;i++){
   const q=xyz[i],x=q.x-anchor,y=q.y-mid,v=o.vertices[i].v;
   const lower=clamp((v-P[1]+4)/(o.oy-P[1]||1),0,1);
   q.x=anchor+x*cs-y*sn;
   // The feet settle toward the same floor as the body; starting wide stance must
   // not become a vertically spread middle-air scissor when resting on the ground.
   q.y=mid+(x*sn+y*cs)*(1-.66*fall*lower);
  }
  let bodyFloor=-1e9;
  for(const i of o.active){
   bottom=Math.max(bottom,xyz[i].y);
   const v=o.vertices[i];if(v.v>=S[1]&&v.v<=P[1]+4&&Math.abs(v.u-(S[0]+P[0])*.5)<L.cw*.31)
    bodyFloor=Math.max(bodyFloor,xyz[i].y);
  }
  const impact=pose.startsWith('cinematic-')&&Number.isFinite(bodyFloor)?
   clamp(bottom-bodyFloor,0,10)*clamp((fall-.87)/.13,0,1):0;
  const drop=(3-bottom)*fall+impact;
  for(const q of xyz)q.y+=drop;
 }
 if(pose==='tossed'&&physical.roll){
  const co=Math.cos(physical.roll),si=Math.sin(physical.roll),mid=-L.ch*.46;
  for(const z of xyz){
   const x=z.x,y=z.y-mid;
   z.x=x*co-y*si;z.y=mid+x*si+y*co;
  }
  const bottom=Math.max(...o.ink.map(i=>xyz[i].y));
  const contact=clamp((phase-.10)/.22,0,1);
  for(const z of xyz)z.y-=(bottom-3)*contact;
 }
 const l=Math.floor(Math.min(...xyz.map(p=>p.x)))-2,t=Math.floor(Math.min(...xyz.map(p=>p.y)))-2;
 const w=Math.ceil(Math.max(...xyz.map(p=>p.x)))-l+3,h=Math.ceil(Math.max(...xyz.map(p=>p.y)))-t+3;
 const cl=create(w,h),cx=cl.getContext('2d');cx.translate(-l,-t);
 for(const tri of o.triangles)affine(cx,o.im,tri.map(i=>o.vertices[i]),tri.map(i=>xyz[i]));
 // Keep the lowest visible planted boot on the same baseline on every frame.
 // Do this while baking, not via a game-loop readback (WebView file origins
 // can forbid it). Native and browser share the same drawing and pivot.
 let floorOffset=0;
 if(walk){
   try{const pix=cx.getImageData(0,0,w,h).data;
     let bottom=-1;
     outer:for(let row=h-1;row>=0;row--)for(let x=0;x<w;x++){
       if(pix[(row*w+x)*4+3]>100){bottom=row;break outer;}
     }
     if(bottom!==-1)floorOffset=clamp(1-(bottom+t),-10,10);
   }catch{}
 }
 // Read both decorative contact marks from the same deformed grid that was painted.
 let anchors=null;
 if(pose==='tossed'){
  const nx=Math.max(9,Math.ceil(L.cw/13)),ny=18;
  const point=(ratio,dx,dy)=>{
   const u=clamp((lerp(P[0],S[0],ratio)+dx)*nx/L.cw,0,nx-.001);
   const v=clamp((lerp(P[1],S[1],ratio)+dy)*ny/L.ch,0,ny-.001);
   const i=Math.floor(u),j=Math.floor(v),a=j*(nx+1)+i,fu=u-i,fv=v-j;
   const v0=xyz[a],v1=xyz[a+1],v2=xyz[a+nx+1],v3=xyz[a+nx+2];
   return ['x','y'].map(k=>lerp(lerp(v0[k],v1[k],fu),lerp(v2[k],v3[k],fu),fv));
  };
  anchors=[point(.72,13,5),point(.27,17,5)];
 }
 return {cl,l,t:t+floorOffset,anchors};
}
const authored=[];
function loadKeys(items){
 const groups=new Map();
 const extra=[
  {role:'wind',moves:['overhead'],bounds:[70,1,298,382],height:226,origin:[184,378]},
  {role:'strike',moves:['overhead'],bounds:[400,60,740,382],height:197,origin:[562,378]},
  {role:'wind',moves:['throw'],bounds:[44,392,347,764],height:212,origin:[179,760]},
  {role:'strike',moves:['throw'],bounds:[392,423,718,765],height:207,origin:[549,760]},
 ].map(x=>({...x,kind:0,file:'art3/hero-arc-throw.webp'}));
 for(const config of [...(items||[]),...extra]){if(!groups.has(config.file))groups.set(config.file,[]);groups.get(config.file).push(config);}
 for(const [file,row] of groups){const img=new Image();
  img.onload=()=>{for(const config of row){const [l,t,r,b]=config.bounds,w=r-l,h=b-t;const scale=config.height/h;
   const c=create(Math.round(w*scale*1.6),Math.round(h*scale*1.6));
   c.getContext('2d').drawImage(img,l,t,w,h,0,0,c.width,c.height);
   authored.push({...config,canvas:c,scale,w,h,l,t});}};img.src=file;
 }
}
function selectKey(kind,pose,t){
 const move=window.FightCore.moves[pose];
 const id=kind||0,row=authored.filter(x=>(x.kind??0)===id);
 if(pose==='down'&&t>=.66)return row.find(x=>x.role==='down');
 if(pose==='down'&&t>=.10&&t<.22)return row.find(x=>x.role==='recoil');
 if(pose==='hit'&&t>=.06&&t<.64)return row.find(x=>x.role==='recoil');
 if(pose.startsWith('react-')&&/fire|overhead|tempest/.test(pose)&&t>.08&&t<.16)return row.find(x=>x.role==='recoil');
 if(!move)return null;
 const hit=move.startup/move.end;
 if(t>hit*.40&&t<hit*.68)return row.find(x=>x.role==='wind'&&x.moves.includes(pose));
 if(t>=hit-.012&&t<hit+.16)return row.find(x=>x.role==='strike'&&x.moves.includes(pose))||row.find(x=>!x.role&&x.moves.includes(pose));
 return null;
}
// Delay the key pose only where it isn't visible or isn't yet at full weight.
// The atlas artwork is never a separate gameplay timeline.
const soften=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
function visualKey(kind,pose,t){
 const m=window.FightCore.moves[pose];
 const row=authored.filter(x=>(x.kind??0)===(kind||0));
 const span=(role,a,b,c,d,alt=false)=>{
  if(t<=a||t>=d)return null;
  const key=row.find(x=>x.role===role&&(!m||x.moves.includes(pose)))||(alt&&row.find(x=>!x.role&&x.moves.includes(pose)));
  if(!key)return null;
  return {key,alpha:t<b?soften((t-a)/(b-a)):t<=c?1:1-soften((t-c)/(d-c))};
 };
 if(pose==='down')return span('down',.53,.70,1.005,1.01)||span('recoil',.02,.12,.19,.32);
 if(pose==='hit')return span('recoil',.015,.145,.49,.73);
 if(pose.startsWith('react-')&&/fire|overhead|tempest/.test(pose))return span('recoil',.045,.105,.15,.23);
 if(!m)return null;
 const h=m.startup/m.end,fade=Math.min(.10,.033/m.end),drawn=pose==='overhead'||pose==='throw';
 const striking=span('strike',h-fade*.86,h+.015,h+(pose==='throw'?.065:drawn?.20:.143),h+(pose==='throw'?.17:drawn?.28:.21),true);
 const winding=span('wind',h*(drawn?.27:.22),h*.43,h*.88,h*1.025);
 return (!winding||(striking&&striking.alpha>=winding.alpha))?striking:winding;
}
function keyAt(ctx,key,s,pose){
 const rs=key.scale;
 ctx.save();
 const t=Number(s.phase)||0, m=window.FightCore.moves[pose];
 if(key.role==='recoil'){const recoil=Math.sin(Math.PI*clamp((t-.05)/.55,0,1));ctx.rotate(-.045*recoil);ctx.scale(1.007+.015*recoil,1-.018*recoil);}
 if(key.role==='strike'&&m){const s=clamp((t-m.startup/m.end)/.16,0,1);ctx.rotate(.032*s);ctx.scale(1-.024*s,1);}
 ctx.drawImage(key.canvas,(key.offsetX??0)-(key.origin[0]-key.l)*rs,-(key.origin[1]-key.t)*rs,key.w*rs,key.h*rs);
 ctx.restore();
}
const landingArt=[], braceArt=[], tumbleArt=[], floorCache=new Map();
// Draw an independently painted horizontal pose. The feet, hips, ribs and loose
// sleeve follow four different damped curves; the floor is a hard lower bound.
function floorFrame(kind,model,t,isRise){
 const key=kind+':'+Number(isRise)+':'+Math.round(t*30);
 let hit=floorCache.get(key);if(hit)return hit;
 const {canvas:im}=model,w=im.width,h=im.height;
 const width=[215,223,214,220][kind]??216,scale=width/w;
 const cw=Math.ceil(width)+18,ch=Math.ceil(h*scale)+32;
 const c=create(cw,ch),cx=c.getContext('2d');
 const [knee,weight,lag]=[[1,.85,.13],[.90,1.08,.04],[1.23,.83,.09],[.86,1.28,.17]][kind]??[1,1,.10];
 const bump=(x,b,e)=>Math.sin(Math.PI*clamp((x-b)/(e-b),0,1));
 const points=[],nx=16,ny=6;
 const floor=ch-4,baseY=floor-h*scale;
 const first=bump(t,0,.53), second=bump(t,lag,.76+lag), third=bump(t,.19,.95);
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny;
   const hip=Math.exp(-((u-.49)**2)/.049),arm=Math.exp(-((u-.33)**2)/.032)*(.22+.78*v),
      calf=Math.exp(-((u-.77)**2)/.036)*(.85+.15*(1-v)),head=Math.exp(-((u-.13)**2)/.023);
   const roll=isRise?Math.pow(t,1.2):0;
   const y=baseY+v*h*scale+(1-roll)*(first*(4.4*head+7.5*hip*weight)-second*(9.5*calf*knee+3*arm)+third*(2.5*hip-4*arm))-roll*(18*head+12*arm+7*hip);
   const x=9+u*width+(isRise?roll*3*hip:first*4*(u-.5)+second*5*calf-third*3*arm);
   points.push({u:u*w,v:v*h,x,y:Math.min(floor,y)});
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const a=j*(nx+1)+i,b=a+1,d=a+nx+1,e=d+1;
  for(const tri of [[a,b,d],[b,e,d]]){const pts=tri.map(i=>points[i]);affine(cx,im,pts,pts);}
 }
 hit={c,x:9+width*[.45,.48,.46,.49][kind],y:floor};floorCache.set(key,hit);
 if(floorCache.size>116)floorCache.delete(floorCache.keys().next().value);
 return hit;
}
function drawFloor(ctx,s,kind,phase,isRise){
 const model=landingArt[kind]||authored.find(x=>x.kind===kind&&x.role==='down');
 if(!model)return false;
 const q=floorFrame(kind,model,phase,isRise),a=s.scale||1;
 ctx.save();ctx.translate(s.x,s.y);ctx.scale(a*(s.face<0?-1:1),a);
 ctx.drawImage(q.c,-q.x,-q.y+2);
 ctx.restore();return true;
}
function loadLandings(){
 for(let kind=0;kind<4;kind++){
  for(const [name,bank] of [['land',landingArt],['brace',braceArt],['air',tumbleArt]]){
   const img=new Image();
   img.onload=()=>{
    const c=create(img.naturalWidth,img.naturalHeight);c.getContext('2d').drawImage(img,0,0);
    bank[kind]={canvas:c};floorCache.clear();
   };
   img.src='art3/falls/'+name+'-'+kind+'.webp';
  }
 }
}
function drawBrace(ctx,s,kind,t,airborne=false){
 const im=(airborne?tumbleArt:braceArt)[kind]?.canvas;if(!im)return false;
 const a=s.scale||1,w=(airborne?[192,194,179,187]:[203,210,198,206])[kind],h=w*im.height/im.width;
 const u=soften(t),hip=[.44,.48,.46,.49][kind];
 ctx.save();ctx.translate(s.x,s.y);ctx.scale(a*(s.face<0?-1:1),a);
 ctx.translate(4*(1-u),-8*(1-u)-h*.56);ctx.rotate((airborne?-.13+.20*u:.09*(1-u)));
 ctx.scale(.96+.04*u,1.04-.04*u);
 ctx.drawImage(im,-w*hip,-h*.44,w,h);
 ctx.restore();return true;
}
// Relative sprite poses for the paired cinematic beat. Feet remain on the
// stage for the actor, while the other character opens and folds in flight.
const throwActor=[
 // t, hips x/y, chest x/y, arm1 x/y, arm2 x/y, lean/yaw, dip
 [0,2,2,7,5,12,2,17,1,.20,.12,3],
 [.10,5,13,16,15,20,5,27,-4,.32,.28,9],
 [.22,0,18,9,23,14,-1,22,-11,.40,.48,10],
 [.36,-6,9,6,9,18,-20,26,-32,.20,.66,4],
 [.47,-9,4,-7,9,4,-39,8,-49,-.13,.77,2],
 [.57,-9,10,-16,16,-14,-32,-11,-42,-.33,.68,5],
 [.70,-8,17,-23,21,-23,-10,-20,-22,-.48,.46,7],
 [.82,-6,12,-16,15,-18,10,-12,3,-.33,.29,5],
 [.91,-4,7,-9,9,-10,8,-7,6,-.16,.16,3],
 [1,0,0,0,0,0,0,0,0,0,0,0]
];
const throwVictim=[
 // t, hips/chest offset, independent arm release, knees, torso roll
 [0,0,0,0,0,3,7,-4,6,0,0,0],
 [.09,3,4,4,5,1,15,-9,10,3,2,.03],
 [.16,7,9,10,12,-2,21,-14,12,-2,-4,.14],
 [.25,6,3,6,7,-5,19,-20,20,-11,-7,.45],
 [.34,3,7,1,10,-12,16,-29,18,-22,-12,.95],
 [.43,-3,1,-7,2,-19,9,-30,20,-27,-17,1.42],
 [.50,-4,0,-6,3,-18,11,-29,18,-28,-18,1.47],
 [.55,-4,1,-4,4,-21,12,-27,22,-26,-17,1.52],
 [.61,-2,1,-2,7,-24,8,-32,23,-21,-21,1.90],
 [.68,0,4,7,5,-22,16,-25,26,-25,-15,2.30],
 [.75,6,4,7,9,-19,26,-26,19,-17,-5,1.98],
 [.875,3,1,1,8,-14,29,-17,24,-8,2,1.60],
 [.93,-2,5,-3,5,-8,25,-20,19,-10,-2,1.49],
 [1,2,3,2,5,-10,25,-14,22,-6,1,1.57]
];
// Local offsets for independently illustrated open-sleeve skins. Each set has
// different timing for the dangling limbs, the approach to the floor and settling.
const tossLimbs=[
 [[0,0,0,0,0,0,0,0,0],[1,0,0,0,0,0,0,0,0]],
 [[0,0,0,0,0,0,0,0,0],[.15,-7,7,10,-6,9,0,3,-4],
  [.38,-35,31,11,26,10,-11,-19,10],[.51,-41,22,25,34,13,-21,-12,10],
  [.67,-22,35,22,47,19,-13,-22,23],[.80,-6,20,29,30,-5,18,14,-20],
  [.875,18,7,25,14,-14,14,24,-14],[.94,15,12,16,19,-9,16,19,-9],
  [1,11,16,17,14,-9,13,16,-7]],
 [[0,0,0,0,0,0,0,0,0],[.15,5,12,-7,2,2,-5,-4,1],
  [.38,-34,19,33,-7,-13,15,30,-24],[.51,-29,33,39,-18,-16,11,36,-32],
  [.67,-41,23,21,3,14,9,38,-29],[.80,-29,34,28,30,-5,5,19,-19],
  [.875,-21,23,16,47,17,-16,11,11],[.94,-19,17,20,39,14,-10,8,7],
  [1,-13,19,24,28,11,-6,12,3]],
 [[0,0,0,0,0,0,0,0,0],[.15,-11,11,1,16,5,-4,1,0],
  [.38,-28,39,29,31,-12,-29,7,-24],[.51,-32,45,24,38,-16,-28,13,-25],
  [.67,-31,39,17,48,3,-18,-14,-13],[.80,-19,20,34,48,18,14,6,-6],
  [.875,7,21,36,23,25,4,-3,11],[.94,6,24,26,25,21,9,-2,6],
  [1,10,26,24,23,20,10,2,2]]
];
function sampled(table,t){
 let i=1;while(i<table.length-1&&t>table[i][0])i++;
 const a=table[i-1],b=table[i],f=soften((t-a[0])/(b[0]-a[0]));
 return a.map((k,j)=>lerp(k,b[j],f));
}
function throwPose(base,t,kind,actor){
 const keys=actor?throwActor:throwVictim;
 let i=1;while(i<keys.length-1&&t>keys[i][0])i++;
 const a=keys[i-1],b=keys[i],p=soften((t-a[0])/(b[0]-a[0])),z=a.map((v,k)=>lerp(v,b[k],p));
 const [,hx,hy,cx,cy,ax,ay,bx,by,v,w,h]=z;
 const s=base.slice(),mass=[1,.98,1.07,.88][kind]??1;
 s[0]+=hx;s[1]+=hy;s[2]+=cx;s[3]+=cy;s[4]+=cx*.85;s[5]+=cy*.77;
 for(const [el,wr,x,y] of [[14,16,ax,ay],[18,20,bx,by]]){
  s[el]+=x*.62;s[el+1]+=y*.51;s[wr]+=x;s[wr+1]+=y;
 }
 if(actor){
  s[6]+=hx*.36-3*hy/18;s[7]+=hy*.59;s[10]+=hx*.39+6*hy/18;s[11]+=hy*.62;
  return {rig:s,motion:{pelvis:v*.46,ribs:v*.82,yaw:w,neck:-v*.45,dip:h,fall:0}};
 }
 s[6]-=v*.42;s[7]+=v*.61;s[8]+=w*.37;s[9]+=v*.71;
 s[10]+=w*.47;s[11]+=w*.58;s[12]-=v*.54;s[13]+=w*.71;
 const [,lax,lay,rax,ray,llx,lly,rlx,rly]=sampled(tossLimbs[kind],t);
 // These positions are explicitly keyed relative to the painted sprite:
 // reciprocal ankle motion plus independent elbow and wrist silhouettes.
 for(const [e,j,x,y] of [[14,16,lax,lay],[18,20,rax,ray],[6,8,llx,lly],[10,12,rlx,rly]]){
   s[e]+=x*.52;s[e+1]+=y*.67;s[j]+=x;s[j+1]+=y;
 }
 const twist=Math.sin(Math.PI*clamp((t-.18)/.65,0,1));
 // The open source poses lean considerably farther back than the guard art.
 // Shape their final painted cels into distinct near-horizontal silhouettes.
 const settle=soften((t-.72)/.155),roll=([0,.57,.45,.62][kind]||0)*settle;
 const give=Math.sin(Math.PI*soften((t-.875)/.125))*([0,.055,-.065,.044][kind]||0);
 const shift=roll+give;
 return {rig:s,motion:{pelvis:twist*.18,ribs:-twist*.25*mass,yaw:twist*.52,neck:-twist*.22,dip:0,fall:0,roll:h+shift}};
}
function draw(ctx,kind,s,base,joints){
 const incomingPose=s.pose||'idle',phase0=clamp(Number(s.phase)||0,0,1);
 if((incomingPose==='cinematic-fall'||incomingPose==='cinematic-launch')&&phase0>=.766){
  if(drawFloor(ctx,s,kind,(phase0-.766)/.234,false))return true;
 }
 if(incomingPose==='cinematic-launch'&&phase0>=.445&&phase0<.61){
  if(drawBrace(ctx,s,kind,(phase0-.445)/.165,true))return true;
 }
 if((incomingPose==='cinematic-fall'||incomingPose==='cinematic-launch')&&phase0>=.61&&phase0<.766){
  if(drawBrace(ctx,s,kind,(phase0-.61)/.156))return true;
 }
 if(incomingPose==='cinematic-rise'&&phase0<.23){
  if(drawFloor(ctx,s,kind,phase0/.23,true))return true;
 }
 const takeoff=incomingPose==='cinematic-launch'&&s.phase<.756&&launchSkins[kind];
 const openToss=incomingPose==='tossed'&&kind!==0&&launchSkins[kind];
 const o=openToss||takeoff||skins[kind];if(!o)return false;
 const pose=incomingPose==='cinematic-launch'&&!takeoff?'cinematic-fall':incomingPose;
 const turn=pose==='spin'||pose==='roundkick';
 const asset=turn||pose==='jab'||pose==='cross'||pose==='kick'||pose==='uppercut'||pose==='jump-knee'||pose==='throw'?null:visualKey(kind,pose,Number(s.phase)||0);
 const incoming=s.transition, prior=incoming&&/^(idle|walk|land|crouch|block|jump)$/.test(incoming.pose)&&/^(idle|walk|land|crouch|block|jump)$/.test(pose)?incoming:null;
 const scale=Number(s.scale)||1;
 const t0=clamp(Number(s.phase)||0,0,1);
 // Keep the pivot planted; compress the visual silhouette as it turns through profile.
 const pivot=turn?(window.FightMotion?.roundTurn?.(t0,window.FightCore.moves[pose])??0):0;
 const support=(o.points[6][0]>=o.points[4][0]?o.points[4]:o.points[6])[0]-o.ox;
 const locate=()=>{ctx.save();ctx.translate(s.x,s.y);
  ctx.scale(scale*(s.face<0?-1:1)*(s.turnWidth??1),scale);
  if(turn){ctx.translate(support,0);ctx.transform(1-.38*pivot,0,-.078*pivot,1,0,0);ctx.translate(-support,0);}
  if(pose==='throw')ctx.rotate(.055*Math.sin(Math.PI*clamp((t0-.14)/.65,0,1)));
  if(pose==='jump'&&s.jumpDir)ctx.rotate(.11*s.jumpDir*Math.sin(Math.PI*t0)**2);

 };
 // Only a single silhouette reaches the canvas. A grounded transform eases
 // the drawn frame into the adjoining rig phase without alpha ghosts.
 if(asset&&asset.alpha>=.46){
  const u=1-asset.alpha,role=asset.key.role,wind=role==='wind';
  const low=wind&&pose!=='overhead',move=window.FightCore.moves[pose];
  const before=move&&s.phase<move.startup/move.end;
  const scaleX=wind?1-u*.10:(role==='down'?1-u*.13:1-u*.30);
  const scaleY=low?1+u*.14:wind?1-u*.08:1+u*.10;
  locate();ctx.transform(scaleX,0,(wind?-.023:before?.056:.035)*u,scaleY,0,0);
  keyAt(ctx,asset.key,s,pose);ctx.restore();return true;
 }
 const air=pose==='jump'||pose==='land',dir=air?Math.sign(s.jumpDir??(s.backward?-1:0)):0;
 const moving=!!window.FightCore?.moves?.[pose];
 const cinematic=pose.startsWith('cinematic-');
 const showBins={jab:76,cross:76,kick:68,spin:76,roundkick:84,throw:78,grapple:78,uppercut:64,'jump-knee':64};
 const bins=cinematic?(pose==='cinematic-launch'?64:pose==='cinematic-fall'?52:28):showBins[pose]??(pose==='idle'?32:pose==='walk'?42:pose==='jump'?30:pose==='land'?14:moving?40:30);
 const phase=clamp(Number(s.phase)||0,0,1),step=Math.round((pose==='walk'&&s.backward?1-phase:phase)*bins);
 // Lateral jumps share the same flight timings, but not the same body pose.
 const key=pose+':'+step+(air?':'+dir:'');let frame=s.exportFrame||prior||s.grip?null:o.cache.get(key);
 if(!frame){
  const t=s.exportFrame?(pose==='walk'&&s.backward?1-phase:phase):step/bins,move=window.FightCore?.moves?.[pose],mot=window.FightMotion;
  let motion=mot?.sample(pose,t,kind,move,dir);
  const timing=mot?.remap(pose,t,move)??t;
  let rig=air?mot?.airJoints(base,pose,timing,kind,dir):null;
  rig=(pose==='stagger-kick'?mot?.recoilJoints?.(base,t,kind):pose.startsWith('recoil-')?mot?.pairedRecoil?.(base,pose,t,kind):null)||rig||joints(pose,timing,kind);
  if(pose==='grapple'||pose==='tossed'||pose==='slam-down'){
   if(pose==='grapple'||pose==='tossed'){
    const key=throwPose(base,t,kind,pose==='grapple');
    rig=key.rig;motion=key.motion;
   }else{
   const q=soften, a=pose==='grapple', floored=pose==='slam-down';
   const fold=a?q(t/.20)*(1-q((t-.85)/.15)):floored?1-q((t-.52)/.48):q(t/.25);
   const loading=q((t-.19)/.30)*(1-q((t-.53)/.30));
   const lift=a?loading:!floored?loading:0;
   const weight=[1,1.08,.87,1.18][kind]??1;
   rig=base.slice();
   rig[0]+=(a?9:7)*fold;rig[1]+=(a?14:7)*fold*weight;
   rig[2]+=(a?23:14)*fold-19*lift;rig[3]+=(a?12:9)*fold;
   rig[4]+=(a?17:10)*fold;rig[5]+=14*fold-6*lift;
   rig[6]-=7*fold;rig[7]+=a?11*fold:-18*lift;rig[8]+=a?0:26*lift;rig[9]-=a?0:25*lift;
   rig[10]+=8*fold;rig[11]+=a?12*fold:-31*lift*weight;rig[12]+=a?0:12*lift;rig[13]-=a?0:34*lift;
   rig[14]+=(a?19:-13)*fold;rig[15]+=12*fold-16*lift;
   rig[16]+=(a?29:-5)*fold;rig[17]+=14*fold-25*lift;
   rig[18]+=(a?17:23)*fold;rig[19]+=7*fold-17*lift;
   rig[20]+=(a?33:28)*fold;rig[21]+=12*fold-23*lift;
   const sl=a?q((t-.53)/.26)*(1-q((t-.81)/.19)):0;
   const fall=a?0:floored?fold:q((t-.24)/.61);
   motion={...motion,pelvis:.11*fold-.18*lift+.16*sl,ribs:.17*fold-.23*lift+.17*sl,yaw:.22*sl,neck:-.08*fold-.08*sl,dip:5*fold,fall};
   }
  }
  if(pose==='throw'&&move){
   // Lift comes after contact; bring hands down gradually so the throw doesn't freeze in a grab.
   const h=move.startup/move.end;
   const lift=soften((t-h)/.16)*(1-soften((t-h-.16)/.27));
   rig[3]+=7*lift;rig[5]+=7*lift;rig[15]-=17*lift;rig[17]-=32*lift;
   rig[19]-=16*lift;rig[21]-=29*lift;
  }
  if((turn||pose==='jab'||pose==='cross')&&move)rig=base.slice(); // One authored motion, without doubling it in the generic rig.
  if(cinematic){
    const c=mot.cinematic(base,pose,t,kind);rig=c.rig;motion=c.motion;
    if(takeoff){
     // The new artwork already leans back, with both hands clear of the face.
     // Animate on that basis without recreating the neutral-guard silhouette.
     const swing=Math.sin(t*Math.PI*1.50),release=soften((t-.35)/.32);
     for(const [side,el,wr] of [[-1,14,16],[1,18,20]]){
      const flap=Math.sin(t*7.4+side*.56);
      rig[el]=base[el]+side*(2.5*swing-3*release);
      rig[el+1]=base[el+1]+4*flap+4*release;
      rig[wr]=base[wr]+side*(5.5*swing-8*release);
      rig[wr+1]=base[wr+1]+6*flap+9*release;
     }
     motion={...motion,fall:Math.max(0,c.motion.fall-.22*(1-soften((t-.58)/.19)))};
    }
   }
  if(pose==='uppercut'||pose==='jump-knee')rig=mot.risingStroke(base,pose,t,kind,move,o.points[4][0]>o.points[6][0]);
  if(prior&&motion){
   const v=clamp(prior.t,0,1),u=1-(1-v)*(1-v);
   const p=prior.pose,h=prior.backward&&p==='walk'?1-prior.phase:prior.phase;
   const old=(['jump','land'].includes(p)?mot.airJoints(base,p,h,kind,prior.jumpDir):null)||joints(p,h,kind);
   const m=mot.sample(p,h,kind,undefined,prior.jumpDir);
   rig=rig.map((x,i)=>lerp(old[i],x,u));
   motion=Object.fromEntries(Object.entries(motion).map(([k,x])=>[k,lerp(m[k]||0,x,u)]));
  }
  frame=bake(o,rig,base,pose,t,kind,motion,s.grip,prior?1-(1-clamp(prior.t,0,1))**2:1);
  if(!s.exportFrame&&!prior&&!s.grip){
   o.cache.set(key,frame);
   if(o.cache.size>106)o.cache.delete(o.cache.keys().next().value);
  }
 }
 locate();
 if(s.capture&&frame.anchors)s.capture.anchors=frame.anchors;
 ctx.drawImage(frame.cl,frame.l,frame.t);
 ctx.restore();return true;
}
window.FightTexture={load:(arr)=>{arr.forEach((d,i)=>loadSkin(d,i));launchArt.forEach((d,i)=>loadSkin(d,i,launchSkins));loadKeys(window.FightAuthored);loadLandings();},draw,selectKey,keyCount:()=>authored.length,landingReady:()=>landingArt.filter(Boolean).length+braceArt.filter(Boolean).length+tumbleArt.filter(Boolean).length,ready:(i)=>i==null?skins.filter(Boolean).length===4&&launchSkins.filter(Boolean).length===4:!!skins[i]&&!!launchSkins[i]};
})();