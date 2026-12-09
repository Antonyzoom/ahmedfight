/* Grounded animation sheets built from the same fighter rigs as the live combat. */
(()=>{
'use strict';
const CELL_W=216,CELL_H=240,ORIGIN_Y=233,COLS=7,IDLE=16,WALK=40,sh=new Map(),film=new Map(),react=new Map(),toss=new Map();
function prepare(kind){
 if(!sh.has(kind)){const img=new Image();img.decoding='async';img.src='art3/motion-native-'+kind+'.webp';sh.set(kind,img);}
 return sh.get(kind);
}
function filmImage(kind){
 if(!film.has(kind)){const img=new Image();img.decoding='async';img.src='art3/film-native-'+kind+'.webp';film.set(kind,img);}
 return film.get(kind);
}
function reactImage(kind){
 if(!react.has(kind)){const img=new Image();img.decoding='async';img.src='art3/recoil-native-'+kind+'.webp';react.set(kind,img);}
 return react.get(kind);
}
let attackSheet=null,kneeSheet=null,turnSheet=null,punchSheet=null;
 const HAND_FRAMES=96,HAND_W=156,HAND_H=142,HAND_COLS=12,HAND_SCALE=.59,HAND_AX=50,HAND_AY=130;
 function preparePunch(){
  if(!punchSheet){punchSheet=new Image();punchSheet.decoding='async';punchSheet.src='art3/hand-native-0.webp';}
  return punchSheet;
 }
 function drawPunch(ctx,k,s){
  if(k!==0||s.exportFrame||(s.pose!=='jab'&&s.pose!=='cross'))return false;
  if(Number.isFinite(s.reachX)&&window.FightHandArt?.draw(ctx,k,{...s,phase:Math.round(s.phase*(HAND_FRAMES-1))/(HAND_FRAMES-1)}))return true;
  const im=preparePunch();if(!im.complete||!im.naturalWidth)return false;
  const i=Math.round(Math.max(0,Math.min(1,s.phase))*(HAND_FRAMES-1))+(s.pose==='cross'?HAND_FRAMES:0);
  const a=s.scale||1;ctx.save();ctx.translate(s.x,s.y);ctx.scale(a*(s.face<0?-1:1)*(s.turnWidth||1),a);
  ctx.drawImage(im,(i%HAND_COLS)*HAND_W,Math.floor(i/HAND_COLS)*HAND_H,HAND_W,HAND_H,-HAND_AX/HAND_SCALE,-HAND_AY/HAND_SCALE,HAND_W/HAND_SCALE,HAND_H/HAND_SCALE);
  ctx.restore();return true;
 }
const TOSS_FRAMES=136,TOSS_W=186,TOSS_H=154,TOSS_COLS=14,TOSS_SCALE=.48,TOSS_AX=93,TOSS_AY=139;
 function tossImage(kind){
  if(!toss.has(kind)){const img=new Image();img.decoding='async';img.src='art3/throw-native-'+kind+'.webp';toss.set(kind,img);}
  return toss.get(kind);
 }
 // Concentrate painted frames around the very fast turn over the shoulder.
 const tossSlot=value=>{
  const t=Math.max(0,Math.min(1,value));
  return Math.round(t<=.54?t/.54*49:t<=.88?49+(t-.54)/.34*71:120+(t-.88)/.12*15);
 };
 const tossPhase=i=>i<=49?i/49*.54:i<=120?.54+(i-49)/71*.34:.88+(i-120)/15*.12;
 function throwAnchors(k,s){
  const pair=window.FightTossAnchors?.[k]?.[tossSlot(s.phase)];
  return pair?.map(([x,y])=>[s.x+x*s.scale*s.face,s.y+y*s.scale]);
 }
 function drawThrow(ctx,k,s){
  if(s.exportFrame||(s.pose!=='grapple'&&s.pose!=='tossed'))return false;
  const img=tossImage(k);if(!img.complete||!img.naturalWidth)return false;
  const i=tossSlot(s.phase)+(s.pose==='tossed'?TOSS_FRAMES:0);
  const a=s.scale||1;ctx.save();ctx.translate(s.x,s.y);ctx.scale(a*(s.face<0?-1:1),a);
  ctx.drawImage(img,(i%TOSS_COLS)*TOSS_W,Math.floor(i/TOSS_COLS)*TOSS_H,TOSS_W,TOSS_H,
   -TOSS_AX/TOSS_SCALE,-TOSS_AY/TOSS_SCALE,TOSS_W/TOSS_SCALE,TOSS_H/TOSS_SCALE);
  ctx.restore();return true;
 }
 const TURN_FRAMES=44, TURN_W=214, TURN_H=207, TURN_COLS=8, TURN_SCALE=.72;
function prepareTurn(){
 if(!turnSheet){turnSheet=new Image();turnSheet.decoding='async';turnSheet.src='art3/turn-native-0.webp';}
 return turnSheet;
}
function turnFrame(s){
 return Math.round(Math.max(0,Math.min(1,s.phase))*(TURN_FRAMES-1))+(s.pose==='spin'?TURN_FRAMES:0);
}
// Rightmost opaque boot pixel in the contact cells of the painted strip.
const turnBoots={
 roundkick:[[177,88],[177,88],[177,87],[178,86],[172,108],[172,108],[172,107],[172,106]],
 spin:[[172,92],[172,92],[172,91],[172,91],[168,112],[168,111],[168,111],[168,110]]
};
function turnContact(pose,f,floor){
 if(!turnBoots[pose]||!f.attack)return null;
 const n=turnFrame({pose,phase:f.phase})-(pose==='spin'?TURN_FRAMES:0);
 if(n<15||n>22)return null;
 const [x,y]=turnBoots[pose][n-15],scale=1.04;
 return {x:f.x+(x-TURN_W*.5)*scale*f.face/TURN_SCALE,
  y:floor-f.y+(y/TURN_SCALE-255)*scale};
}
function drawTurn(ctx,k,s){
 if(k!==0||(s.pose!=='spin'&&s.pose!=='roundkick')||s.exportFrame)return false;
 const img=prepareTurn();if(!img.complete||!img.naturalWidth)return false;
 const i=turnFrame(s),a=s.scale||1;ctx.save();ctx.translate(s.x,s.y);
 ctx.scale(a*(s.face<0?-1:1)*(s.turnWidth||1),a);
 ctx.drawImage(img,(i%TURN_COLS)*TURN_W,Math.floor(i/TURN_COLS)*TURN_H,TURN_W,TURN_H,
  -TURN_W/2/TURN_SCALE,-255,TURN_W/TURN_SCALE,TURN_H/TURN_SCALE);
 ctx.restore();return true;
}
function prepareAttack(){
 if(!attackSheet){attackSheet=new Image();attackSheet.decoding='async';attackSheet.src='art3/attack-native-0.webp';}
 return attackSheet;
}
function prepareKnee(){
 if(!kneeSheet){kneeSheet=new Image();kneeSheet.decoding='async';kneeSheet.src='art3/knee171/hero-knee.webp';}
 return kneeSheet;
}
function warm(rival){window.FightGait174?.warm(rival);
 for(const map of [sh,film,react,toss])for(const k of map.keys())if(k!==0&&k!==rival)map.delete(k);
 prepare(0);prepare(rival);filmImage(0);filmImage(rival);reactImage(0);reactImage(rival);prepareAttack();prepareKnee();prepareTurn();preparePunch();tossImage(0);tossImage(rival);
}
function ready(k){const img=sh.get(k);return !!(img?.complete&&img.naturalWidth);}
function drawReaction(ctx,k,s){
 if(s.exportFrame||(s.pose!=='recoil-impact'&&s.pose!=='recoil-block'))return false;
 const img=reactImage(k);if(!img.complete||!img.naturalWidth)return false;
 const block=s.pose==='recoil-block',scale=s.scale||1;
 const i=Math.round(Math.max(0,Math.min(1,s.phase))*(block?12:20))+(block?21:0);
 ctx.save();ctx.translate(s.x,s.y);ctx.scale(scale*(s.face<0?-1:1)*(s.turnWidth||1),scale);
 ctx.drawImage(img,(i%6)*176,Math.floor(i/6)*180,176,180,-88/.65,-249,176/.65,180/.65);
 ctx.restore();return true;
}
function draw(ctx,k,s){
 if(k===0&&(s.pose==='uppercut'||s.pose==='jump-knee')){
  const knee=s.pose==='jump-knee',img=knee?prepareKnee():prepareAttack();
  if(!img.complete||img.naturalWidth!==1620||img.naturalHeight!==(knee?1050:2100))return false;
  const phase=Math.max(0,Math.min(1,s.phase)),i=Math.round(phase*53);
  const a=s.scale||1;ctx.save();ctx.translate(s.x,s.y);ctx.scale(a*(s.face<0?-1:1)*(s.turnWidth||1),a);
  ctx.drawImage(img,(i%9)*180,Math.floor(i/9)*175,180,175,-90/.64,-246,180/.64,175/.64);
  ctx.restore();return true;
 }
 if(s.pose.startsWith('cinematic-')){
  const img=filmImage(k);if(!img.complete||!img.naturalWidth)return false;
  const phase=Math.max(0,Math.min(1,s.phase)),rise=s.pose==='cinematic-rise';
  const launch=s.pose==='cinematic-launch';
  const i=Math.round(phase*(launch?60:rise?18:34))+(launch?54:rise?35:0);
  const a=s.scale||1;ctx.save();ctx.translate(s.x,s.y);ctx.scale(a*(s.face<0?-1:1),a);
  ctx.drawImage(img,(i%8)*218,Math.floor(i/8)*222,218,222,-109/.60,-270,218/.60,222/.60);
  ctx.restore();return true;
 }
 if(window.FightGait174?.drawBridge(ctx,k,s))return true;
 if(s.pose!=='idle'&&s.pose!=='walk')return false;
 const img=prepare(k);
 if(!ready(k))return false;
 const phase=s.pose==='walk'&&s.backward?1-s.phase:s.phase;
 const count=s.pose==='walk'?WALK:IDLE;
 const i=(Math.round(Math.max(0,Math.min(1,phase))*count)%count)+(s.pose==='walk'?IDLE:0);
 const scale=s.scale||1;ctx.save();ctx.translate(s.x,s.y);ctx.scale(scale*(s.face<0?-1:1)*(s.turnWidth||1),scale);
 ctx.drawImage(img,(i%COLS)*CELL_W,Math.floor(i/COLS)*CELL_H,CELL_W,CELL_H,-CELL_W/2,-ORIGIN_Y,CELL_W,CELL_H);
 ctx.restore();return true;
}
window.FightNativeAtlas={draw,warm,ready,drawTurn,drawReaction,drawPunch,drawThrow,throwAnchors,tossPhase,tossSlot,turnContact};
// Warm the repaired strip during the title screen, before the first touch.
prepareKnee();
})();
