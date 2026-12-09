/* Hand-painted reach transition. One immutable blit, no gameplay authority. */
(()=>{
 'use strict';
 const W=226,H=224,N=25,COLS=5,AX=68,AY=218;
 const atlas=new Image();atlas.decoding='async';atlas.src='art3/grab175.webp';
 if(atlas.decode)atlas.decode().catch(()=>{});
 const ready=()=>atlas.complete&&atlas.naturalWidth===W*COLS&&atlas.naturalHeight===H*10;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
 function cel(t){
  // Gesture starts on first visual tick and is already fully extended before the contact test.
  // On a miss keep the palms visible briefly, then recover without traversing the entire
  // 1.14s throw film: its remaining time is the original game's recovery.
  const sec=clamp(t)*(window.FightCore?.moves.throw.end||1.14);
  let u;
  if(sec<.095){const v=clamp(sec/.095);u=.40*v+.60*ease(v);}
  else if(sec<.178)u=1;
  else u=1-ease((sec-.178)/.195);
  return Math.round((N-1)*u);
 }
 function blit(ctx,x,y,face,scale,i){
  if(!ready())return false;
  ctx.save();ctx.translate(x,y);ctx.scale((face<0?-1:1)*scale,scale);
  ctx.drawImage(atlas,W*(i%COLS),H*Math.floor(i/COLS),W,H,-AX,-AY,W,H);ctx.restore();return true;
 }
 const selected=new WeakMap();
 function track(x,face,gap,fighter){
  const key=fighter?.attack;
  if(key&&selected.has(key))return selected.get(key);
  // Both ranges are fully open palms. The compact take bends the elbows: no
  // squeezing the fighter, shortening bones, or moving his boots at the wall.
  const room=face<0?x:1000-x;
  const offset=(room<133||(gap>0&&gap<65))?N:0;
  if(key)selected.set(key,offset);
  return offset;
 }
 function draw(ctx,k,s,gap,fighter){
  if(k!==0||s.pose!=='throw'||s.exportFrame||s.airborne||fighter?.y>=.01)return false;
  return blit(ctx,s.x,s.y,s.face,s.scale||1,track(s.x,s.face,gap,fighter)+cel(s.phase||0));
 }
 function contact(ctx,x,y,face,t,gap,fighter){return blit(ctx,x,y,face,1.04,track(x,face,gap,fighter)+N-1);}
 window.FightGrab175=Object.freeze({draw,contact,ready,cel});
})();
