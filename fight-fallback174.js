(() => {
 'use strict';
 const data=window.FightFallback174Data,bank=new Map();
 const warm=k=>{
  for(const id of bank.keys())if(id!==0&&id!==k)bank.delete(id);
  for(const id of k?[0,k]:[0]){
   if(!data?.[id]||bank.has(id))continue;
   const img=new Image();img.decoding='async';img.src=data[id].file;bank.set(id,img);
   if(img.decode)img.decode().catch(()=>{});
  }
 };
 function draw(ctx,k,s){
  if(s.exportFrame)return false;
  const d=data?.[k],im=bank.get(k);
  if(!d||!im?.complete||im.naturalWidth!==d.width||im.naturalHeight!==d.height)return false;
  const pose=s.backward&&(s.pose==='jump'||s.pose==='land')?s.pose+'-back':s.pose;
  const row=d.map[pose];if(!row?.length)return false;
  const phase=Math.max(0,Math.min(1,s.phase||0)),i=Math.round(phase*(row.length-1));
  const [x,y,w,h,ax,ay]=d.frames[row[i]],a=s.scale||1,r=1/d.scale;
  ctx.save();ctx.translate(s.x,s.y);ctx.scale(a*(s.face<0?-1:1)*(s.turnWidth||1),a);
  ctx.drawImage(im,x,y,w,h,-ax*r,-ay*r,w*r,h*r);
  ctx.restore();return true;
 }
 window.FightFallback174={warm,draw};
 if(/Android/i.test(navigator.userAgent))warm(0);
})();
