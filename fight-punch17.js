/* Separately illustrated left and right hand animation for Ahmedych. */
(()=>{
'use strict';
const assets=new Map(),clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function asset(id,near=false){
 const d=window.FightPunch17Data?.[id];if(!d)return null;
 const key=id+(near?':close':'');let a=assets.get(key);
 if(!a){const im=new Image();im.decoding='async';im.src=near?d.file.replace('.webp','-close174.webp'):d.file;
  a={d,im};assets.set(key,a);}
 return a.im.complete&&a.im.naturalWidth===d.w*d.cols&&a.im.naturalHeight===d.h*Math.ceil(d.n/d.cols)?a:null;
}
function warm(){for(const id of ['jab','cross']){asset(id);asset(id,true);}}
const sm=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function fist(d,n,near){const [x,y]=d.fists[n];
 // Same inverse of the above-sleeve-only offline mapping as the two near sheets.
 return [near&&x>26?26+(x-26)*(1-.285*sm((y+d.floor-22)/23)*sm((112-y-d.floor)/30)):x,y];
}
let activeId='',lastPhase=-1,near=false,last=null;
function choose(id,t,reachX){
 // Latch the painted distance for the attack: knockback cannot resize the art.
 if(activeId!==id||t+.015<lastPhase){near=Number.isFinite(reachX)&&reachX<68;activeId=id;}
 lastPhase=t;return near;
}
function frame(id,phase,reachX){
 const normal=asset(id);if(!normal)return null;
 const t=clamp(Number(phase)||0,0,1),n=Math.round(t*(normal.d.n-1));
 const close=choose(id,t,reachX)&&asset(id,true),a=close||normal;
 return {d:a.d,im:a.im,n,near:!!close};
}
function draw(c,k,s){
 if(k!==0||s.exportFrame)return false;
 const a=frame(s.pose,s.phase,s.reachX); if(!a)return false;
 const {n,d,im}=a,sc=s.scale||1,face=s.face<0?-1:1;
 c.save();c.translate(s.x,s.y);c.scale(sc*face,sc);
 c.drawImage(im,n%d.cols*d.w,Math.floor(n/d.cols)*d.h,d.w,d.h,-d.anchor,-d.floor,d.w,d.h);
 c.restore();
 last={id:s.pose,hand:s.pose==='jab'?'left':'right',frame:n,face,near:a.near};
 return true;
}
window.FightPunch17={draw,warm,ready:()=>['jab','cross'].every(k=>!!asset(k)&&!!asset(k,true)),
 fist:(id,t,x)=>{const a=frame(id,t,x);return a&&fist(a.d,a.n,a.near);},last:()=>last,reset:()=>{last=null;}};
warm();
})();