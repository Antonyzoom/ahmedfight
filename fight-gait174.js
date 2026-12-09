/* Distance-locked, reversible combat footwork. Visual only: no input filtering, drift or hitbox changes. */
(()=>{'use strict';
const byFighter=new WeakMap(),images=new Map(),rest=[.20,.30,.225,.375],cad=[.0085,.0089,.0091,.0080];
const P=20,W=152,H=168,N=10,scale=152/216, anchor=233*scale, durationIn=.095,durationOut=.135;
const wrap=t=>t-Math.floor(t);
function imageFor(k){let img=images.get(k);if(!img){img=new Image();img.decoding='async';img.src='art3/gait-plant174-'+k+'.webp';images.set(k,img);}return img;}
function warm(k){imageFor(0);if(k>0)imageFor(k);}
function apply(f,k,s,now){
 let v=byFighter.get(f);
 if(!v){v={x:f.x,t:now,phase:rest[k],weight:0,idle:s.phase||0,prev:'idle'};byFighter.set(f,v);}
 const dt=Math.max(0,Math.min(.13,now-v.t)),dx=f.x-v.x;v.t=now;v.x=f.x;
 // A hit, jump, teleport or throw clip should never advance the gait clock.
 if(!['idle','walk'].includes(s.pose)||Math.abs(dx)>49){
   v.prev=s.pose;v.weight=0;v.phase=rest[k];v.idle=.375;
   return;
 }
 const source=s.pose;
 const active=source==='walk'&&Math.abs(dx)>.03;
 if(active)v.phase=wrap(v.phase+dx*f.face*cad[k]);
 if(v.prev==='walk'&&source==='idle')v.idle=.375;
 if(!active)v.idle=wrap(v.idle+dt*1.04);
 const old=v.weight;
 v.weight=active?Math.min(1,old+dt/durationIn):Math.max(0,old-dt/durationOut);
 v.prev=source;
 if(!v.weight){
   s.pose='idle';s.phase=v.idle;s.backward=false;
   if(source==='walk'||s.transition?.pose==='walk')s.transition=null;
   return;
 }
 s.pose='walk';s.phase=v.phase;s.backward=false;s.transition=null;
 // Only one painted silhouette. The bridge cels have the same skeleton and
 // sole registration as the full walk, not a cross-fade of two sprites.
 if(v.weight<.999){s.gaitWeight=v.weight; s.transition={pose:'idle',phase:.375,t:1-Math.sqrt(1-v.weight),backward:false,jumpDir:0};}
}
function drawBridge(ctx,k,s){
 if(!(s.pose==='walk'&&s.gaitWeight>0&&s.gaitWeight<.999))return false;
 const a=s.gaitWeight,level=Math.max(1,Math.min(3,Math.round(a*4)));
 // At the last eighth of the ramp use the full-size, 40-frame walk directly.
 if(a>=.875)return false;
 const img=imageFor(k);if(!img.complete||!img.naturalWidth)return false;
 const id=(level-1)*P+(Math.round(wrap(s.phase)*P)%P),z=s.scale||1;
 ctx.save();ctx.translate(s.x,s.y);ctx.scale(z*(s.face<0?-1:1)*(s.turnWidth||1),z);
 ctx.drawImage(img,(id%N)*W,Math.floor(id/N)*H,W,H,-W/2/scale,-anchor/scale,W/scale,H/scale);ctx.restore();return true;
}
window.FightGait174={apply,drawBridge,warm};
})();