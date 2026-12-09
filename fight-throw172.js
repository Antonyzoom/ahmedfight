/* Painted throw keys. Bounds, floor projection and cels share one render-space path. */
(() => {
 'use strict';
 const data=window.FightThrow172Data,cache=new Map(),mode=new WeakMap(),settled=new WeakMap();
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),lerp=(a,b,t)=>a+(b-a)*t;
 const ease=v=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
 const LAND=.875,RIM=20; // Includes overscan for the short, off-centre cinematic zoom.
 let active=0,stamp=null;
 function warm(k){
   if(!data?.[k-1])return;
   if(active!==k){cache.clear();stamp=null;active=k;}
   if(!cache.has(k)){
     const img=new Image();img.decoding='async';img.src=data[k-1].file;cache.set(k,img);
     if(img.decode)img.decode().catch(()=>{});
   }
 }
 function ready(k){
   const d=data?.[k-1],img=cache.get(k);
   return !!(d&&img?.complete&&img.naturalWidth===d.width&&img.naturalHeight===d.height);
 }
 function celIndex(clock,t){
   let lo=0,hi=clock.length;
   while(lo+1<hi){const mid=(lo+hi)>>1;if(clock[mid]<=t+1e-8)lo=mid;else hi=mid;}
   return lo;
 }
 function blit(ctx,img,c,x,y,face,sx=1,sy=1){
   ctx.save();ctx.translate(x,y);
   if(face<0||sx!==1||sy!==1)ctx.scale(face*sx,sy);
   ctx.drawImage(img,c[0],c[1],c[2],c[3],-c[4],-c[5],c[2],c[3]);ctx.restore();
 }
 const extent=c=>[c[4],c[2]-c[4]];
 const union=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1])];
 const oriented=(e,f)=>f<0?[e[1],e[0]]:e;
 const fit=(x,e,face)=>{const a=oriented(e,face);return clamp(x,RIM+a[0],1000-RIM-a[1]);};
 // The height and width of a cel can change suddenly on a key. At a wall a naive clamp
 // would then move the entire drawing in a single frame. A continuous majorant of
 // adjoining extents anticipates each silhouette without clipping either cel.
 const profiles=new Map();
 function profile(k,d){
   if(profiles.has(k))return profiles.get(k);
   const times=d.clock.concat(d.splitClock),he=[],ve=[];
   for(let j=0;j<times.length;j++){
     if(j<d.head){
       he.push(extent(d.frames[j===0&&d.lead?d.lead[0]:j]));
       ve.push(j===0&&d.lead?extent(d.frames[d.lead[1]]):[0,0]);
     }else{
       const p=d.split[j-d.head];
       he.push(extent(d.frames[p[0]]));ve.push(extent(d.frames[p[1]]));
     }
   }
   const first=d.head, rel=ve[first];
   // At the cut from the coupled painting to the two isolated figures, retain
   // the exact common horizontal correction (including the victim's release offset).
   const seam=union(he[first-1],union(he[first],[rel[0]-d.release[0],rel[1]+d.release[0]]));
   const knots=arr=>arr.map((e,j)=>j?union(e,arr[j-1]):e);
   const H=knots(he),V=knots(ve);H[first]=seam;
   const o={times,H,V};profiles.set(k,o);return o;
 }
 function env(kn,j,p){const a=kn[j],b=kn[Math.min(j+1,kn.length-1)];return [lerp(a[0],b[0],p),lerp(a[1],b[1],p)];}
 function pose(hero,other,k,floor){
   if(hero.pose!=='grapple'||!other.toss?.player)return null;
   const d=data?.[k-1],q=other.toss;
   if(!d)return null;
   if(!mode.has(q))mode.set(q,ready(k));
   if(!mode.get(q)||!ready(k))return null;
   if(stamp?.q===q&&stamp.t===other.phase&&stamp.x0===hero.x&&stamp.x1===other.x&&stamp.z0===hero.y&&stamp.z1===other.y&&stamp.floor===floor)return stamp;
   const p=profile(k,d),t=clamp(other.phase,0,1),face=q.face<0?-1:1,release=d.splitClock[0];
   const i=celIndex(p.times,t),w=ease((t-p.times[i])/Math.max(.0001,(p.times[i+1]??1)-p.times[i]));
   const rx=hero.x,y=floor-(hero.y||0),hx=fit(rx,env(p.H,i,w),face);
   let h,v=null,vx=null,vy=null;
   // Small silhouette squash anchored at the floor on first contact; no lingering
   // deformation, and never an optical blend between arms in different positions.
   const impact=t>=LAND&&t<.94?Math.sin(Math.PI*(t-LAND)/(.94-LAND))**2:0;
   const sx=1+.016*impact,sy=1-.036*impact;
   if(i>=d.head){
     const n=i-d.head,u=clamp((t-release)/(LAND-release),0,1);
     [h,v]=d.split[n].map(j=>d.frames[j]);
     const drop=1-(1-u)*(1-u)*(.88+.12*(1-u)),fall=u*u*(1.16-.16*u);
     // Carry the shared release offset only at separation, then use an independent
     // wall inset for the falling silhouette. The hero's planted foot stays still.
     const releaseBase=q.actorEnd??rx, seamOffset=fit(releaseBase,p.H[d.head],face)-releaseBase;
     vx=t<LAND?lerp(rx+d.release[0]*face,q.to,drop)+seamOffset*(1-ease(u)):other.x;
     vy=t<LAND?y+d.release[1]*(1-fall):floor-other.y;
     const ev=env(p.V,i,w);vx=fit(vx,[ev[0]*sx,ev[1]*sx],face);
     if(t>=LAND)settled.set(other,{k,face});
   }else if(d.lead&&i===0){
     h=d.frames[d.lead[0]];v=d.frames[d.lead[1]];
     vx=lerp(q.from,hx+d.lead[2]*face,ease(t/(d.clock[1]||.03)));
     vx=fit(vx,env(p.V,i,w),face);vy=y;
   }else h=d.frames[i];
   // Coupled drawings contain both people, so their two shadows must project to
   // a shared moving footprint rather than the unrelated physical body pivot.
   const intro=ease(t/.155),sweep=ease((t-.155)/(release-.155));
   const near=d.lead?.[2]??Math.abs(q.from-q.actorStart);
   const vShadow=v?vx:lerp(q.from,hx+face*lerp(near,d.release[0],sweep),intro);
   const lift=v?Math.max(0,floor-vy):Math.max(0,other.y||0);
   const eh=oriented(extent(h),face),ev=v?oriented(extent(v),face):[0,0];
   const lb=hx-eh[0],rb=hx+eh[1];
   const bounds=v?[Math.min(lb,vx-ev[0]*sx),Math.max(rb,vx+ev[1]*sx)]:[lb,rb];
   return stamp={q,t,k,face,i,h,v,hx,y,vx,vy,sx,sy,impact,vShadow,lift,bounds,
     floor,x0:rx,x1:other.x,z0:hero.y,z1:other.y,release};
 }
 function rest(f,k){
   const m=settled.get(f);
   if(!m||m.k!==k||!ready(k)||f.toss||f.reaction?.id!=='throw'||f.pose!=='slam-down')return null;
   const c=data[k-1].frames[data[k-1].rest],x=fit(f.x,extent(c),m.face);
   return {c,x,face:m.face};
 }
 function recoveryX(f,k){
   const a=rest(f,k);if(!a)return null;
   return lerp(a.x,f.x,f.hp>0?ease((f.phase-.36)/.47):0);
 }
 function shadow(ctx,x,floor,rx,ry,alpha){
   ctx.fillStyle='rgba(7,18,29,'+alpha+')';ctx.beginPath();
   ctx.ellipse(x,floor+3,rx,ry,0,0,Math.PI*2);ctx.fill();
 }
 function shadows(ctx,hero,other,k,floor){
   const a=pose(hero,other,k,floor);
   if(!a){
     const restX=recoveryX(other,k);if(restX==null)return false;
     shadow(ctx,hero.x,floor,43-Math.min(19,hero.y*.11),9,.44);
     shadow(ctx,restX,floor,43+6*(1-ease(other.phase)),9,.44);return true;
   }
   const air=clamp(a.lift/150,0,1),down=ease((a.t-.76)/.13);
   shadow(ctx,a.hx,floor,43,9,.44);
   shadow(ctx,a.vShadow,floor,lerp(43+7*down,24,air)+4*a.impact,lerp(9,5.6,air),lerp(.43,.19,air));return true;
 }
 function impactX(hero,other,k,floor){const a=pose(hero,other,k,floor);return a?.v?a.vx:null;}
 function draw(ctx,hero,other,k,floor){
   const a=pose(hero,other,k,floor);if(!a)return null;
   const im=cache.get(k);
   if(a.v)blit(ctx,im,a.v,a.vx,a.vy,a.face,a.sx,a.sy);
   if(!(k===1&&a.i===0&&a.v&&window.FightGrab175?.contact(ctx,a.hx,a.y,a.face,a.t,Math.abs(a.vx-a.hx),hero)))
     blit(ctx,im,a.h,a.hx,a.y,a.face);
   return {source:'painted173',phase:a.t,cel:a.i,count:data[k-1].total,face:a.face,
     beat:a.t<.145?'grab':a.t<.39?'lift':a.t<a.release?'hold':a.t<LAND?'release':'land',
     separated:!!a.v,heroX:a.hx,rivalX:a.vx,rivalY:a.vy,bounds:a.bounds,shadowX:[a.hx,a.vShadow]};
 }
 function drawRest(ctx,f,k,floor){
   const a=rest(f,k);if(!a||(f.hp>0&&f.phase>=.36))return false;
   blit(ctx,cache.get(k),a.c,a.x,floor-f.y,a.face);return true;
 }
 window.FightThrow172={warm,ready,draw,drawRest,celIndex,shadows,impactX,recoveryX};
 warm(1);
})();
