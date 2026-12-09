/* Independently painted two-fighter key poses. Presentation only: FightCore stays authoritative. */
((realm,make)=>{
 const api=make(realm);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(realm?.document)realm.FightPairArt=api;
})(typeof globalThis==='undefined'?this:globalThis,(root)=>{
 'use strict';
 const pairs=Object.freeze(['grom','rauf','inspector']);
 const strikes=Object.freeze(['jab','roundkick','uppercut']);
 const extras=Object.freeze([
  {player:['cross','lowkick'],enemy:['heavy']},
  {player:[],enemy:['sweep','chain']},
  {player:['kick','spin'],enemy:['counter']}
 ]);
 const cutId={throw:'throw'};
 function newCut(index,id,side){const k=cutId[id];return index===0&&side==='player'&&root.FightStrike160?.[k]?k:null;}
 function sequence(index,id,side){
  const pair=pairs[index];
  if(!pair)return null;
  if(side==='player'&&index===0&&id==='uppercut')return 'grom-up';
  if(side==='player'&&index===0&&id==='jump-knee')return 'grom-knee';
  if(side==='player'&&index===0&&id==='kick')return 'grom-front15';
  if(side==='player'&&index===1&&(id==='roundkick'||id==='spin'))return 'rauf-turn15';
  if(side==='player'&&id==='throw')return key(pair,'throw');
  if(side==='player'&&id===strikes[index])return key(pair,'strike');
  return extras[index][side]?.includes(id)?key(pair,id):null;
 }
 const images=new Map(), seen=new WeakMap();
 const kick=id=>root.FightPairArtKicks?.[id];
 const rising=id=>root.FightRisingPairArt?.[id];
 const cut=id=>root.FightStrike160?.[id];
 const clipLength=id=>rising(id)||cut(id)?1:kick(id)?.length??5;
 let warmIndex=-1;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const smooth=n=>{const t=clamp(n,0,1);return t*t*(3-2*t);};
 function key(suffix,kind){return suffix+'-'+kind;}
 function image(id,index){
  if(typeof root.Image!=='function')return null;
  const path='art3/'+(rising(id)?'rising/':cut(id)?'strike160/':'pair/')+id+'-'+index+'.webp';
  if(!images.has(path)){
   const img=new root.Image();
   img.decoding='async';img.src=path;images.set(path,img);
  }
  return images.get(path);
 }
 function warm(index){
  if(!pairs[index])return;
  if(warmIndex!==index){images.clear();warmIndex=index;}
  const names=[key(pairs[index],'throw'),key(pairs[index],'strike')];
  if(index<2)names.push(index===0?'grom-front15':'rauf-turn15');
  if(index===0){names.push('grom-up','grom-knee');for(const id of Object.keys(root.FightStrike160||{}))names.push(id);}
  for(const id of names)for(let i=1;i<=clipLength(id);i++)image(id,i);
 }
 function observe(s,e){
  if(!s||!['player','enemy'].includes(e.side))return;
  const id=e.kind, name=sequence(s.index,id,e.side)||newCut(s.index,id,e.side);
  if(!name)return;
  if(e.type==='attack'){
   for(let i=1;i<=clipLength(name);i++)image(name,i);
   return;
  }
  if(e.type!=='hit'&&!(e.type==='grab'&&id==='throw'))return;
  const who=e.side==='player'?s.p:s.e;
  seen.set(s,{id,side:e.side,attackerX:who.x,face:who.face,at:s.elapsed,status:e.type,ground:!!e.ground});
 }
 function phase(s,moves){
  const pair=pairs[s?.index], a=s?.p,b=s?.e;
  if(!pair||!a||!b)return null;
  const record=seen.get(s), gap=Math.abs(b.x-a.x);
  const sceneOk=()=>gap<166&&a.x>100&&a.x<900&&b.x>100&&b.x<900;
  if(a.pose==='grapple'||a.toss||b.toss)return null;

  if(s.status!=='fighting'||!sceneOk())return null;
  const candidate=newCut(s.index,a.attack?.id,'player');
  if(candidate&&a.attack?.landed&&record?.side==='player'&&record.id===a.attack.id&&record.status==='hit'&&b.y<3&&!b.sceneFall){
   const age=s.elapsed-record.at,img=image(candidate,1);
   const nearby=candidate==='combo'?gap>=51&&gap<=105:gap>=63&&gap<=128;
   if(nearby&&age>=0&&age<=(candidate==='combo'?.047:.079)&&img?.complete&&img.naturalWidth)
    return {id:candidate,frame:1,face:record.face<0?-1:1,kind:'strike',gap,side:'player'};
  }
  for(const [side,w,d] of [['player',a,b],['enemy',b,a]]){
   const atk=w.attack,id=atk?.id, name=sequence(s.index,id,side),m=moves?.[id];
   // Full-canvas stills hid the actual rotation; leave both fighters live for these two moves.
   if(!name||!m||['throw','roundkick','spin','jab','cross','kick','uppercut','jump-knee'].includes(id)||w.y>3)continue;
   const hit=record?.id===id&&record.side===side&&record.status==='hit';
   // One contact painting, then let the new fall render, rather than snapping it to the old stills.
   if(d.sceneFall&&d.sceneFall.t>.077)continue;
   const face=(hit?record.face:w.face)<0?-1:1;
   const timeline=kick(name);
   if(timeline){
    if(w.y>3||d.y>3)continue;
    const contact=timeline.findIndex(z=>z.beat==='contact')+1;
    const paint=(frame,edge)=>({id:name,frame,face,kind:frame<contact?'wind':'strike',gap,side,edge});
    if(atk.landed&&atk.checked&&hit&&d.reaction?.id===id){
     const t=s.elapsed-record.at;
     if(t>=0&&t<=.262&&gap<=158) {
      const hold=(newCut(s.index,id,side)&&image(newCut(s.index,id,side),1)?.naturalWidth>0&&gap>=63&&gap<=128) ? .083 : .112;
      const tail=Math.min(.248,m.end-m.startup-.008);
      if(t>tail)continue;
      const recovery=clamp((t-hold)/(tail-hold-.009),0,.999);
      const frame=t<hold?contact:contact+1+Math.floor(recovery*(timeline.length-contact));
      return paint(frame,smooth((t-tail+.050)/.050));
     }
    }
    if(!atk.checked&&(d.x-w.x)*face>0&&gap<=m.range-10&&!d.guard&&!d.low&&!d.attack&&!d.stun)
     return paint(clamp(1+Math.floor(atk.t*(contact-1)/m.startup),1,contact-1),1-smooth(atk.t/.060));
    continue;
   }
   const hinted=root.FightPairArtManifest?.[name]?.findIndex(z=>z?.beat==='contact')??-1;
   const contact=hinted>=1?clamp(hinted+1,2,4):3;
   if(atk.landed&&atk.checked&&hit&&d.reaction?.id===id){
    const t=s.elapsed-record.at;
    const stopped=t<=((id==='jab'||id==='cross')?.052:.070);
    // Keep the readable painted impact, but let the continuous rig animate the recoil.
    if(t>=0&&stopped&&gap<=148)
     return {id:name,frame:contact,face,kind:'strike',gap,side};
   }
   if(!atk.checked&&d.y<=3&&(d.x-w.x)*face>0&&gap<=Math.min(m.range,72)&&!d.guard&&!d.low&&!d.attack&&!d.stun)
     return {id:name,frame:clamp(1+Math.floor(atk.t*(contact-1)/m.startup),1,contact-1),face,kind:'wind',gap,side};
  }
  return null;
 }
 function layout(s,moves,floor){
  const q=phase(s,moves);
  if(!q)return null;
  const img=image(q.id,q.frame);
  if(!img?.complete||!img.naturalWidth||!img.naturalHeight)return null;
  const isKick=kick(q.id);
  const meta=rising(q.id)??cut(q.id)??(isKick??root.FightPairArtManifest?.[q.id])?.[q.frame-1]??{};
  if(meta.disabled)return null;
  let x=(s.p.x+s.e.x)/2;
  const h=isKick?278:Number.isFinite(meta.actorHeight)?meta.actorHeight:208;
  const sy=clamp((isKick?211:197)/h,.64,1.34);
  const nominal=Number.isFinite(meta.actorGap)?Math.abs(meta.actorGap):86;
  const sx=sy*(isKick?.65+.21*smooth((q.gap-86)/68):clamp(q.gap/Math.max(28,nominal*sy),.74,1.18));
  const face=(meta.flip?-1:1)*q.face;
  const anchor=Number.isFinite(meta.anchorX)?meta.anchorX:.5;
  const fy=Number.isFinite(meta.floor)?meta.floor:.91;
  if((isKick&&q.edge>0||cut(q.id))&&Number.isFinite(meta.plantX)){
   // Align the single illustrated silhouette to the live actor at the edges of the clip.
   const paintedFoot=x+(meta.plantX-anchor)*img.naturalWidth*face*sx;
   x+=clamp(s.p.x-paintedFoot,-19,19)*(q.edge??.72);
  }
  return {q,img,x,floor,sy,sx:face*sx,anchor,fy,meta};
 }
 function impactPoint(s,e,moves,floor){
  if(e?.type!=='hit')return null;
  const z=layout(s,moves,floor);
  if(!z||!Array.isArray(z.meta.contact))return null;
  const record=seen.get(s);
  if(record?.id!==e.kind||record.side!==e.side)return null;
  const [u,v]=z.meta.contact;
  if(!Number.isFinite(u)||!Number.isFinite(v))return null;
  return {x:z.x+(u-z.anchor)*z.img.naturalWidth*z.sx,y:z.floor+(v-z.fy)*z.img.naturalHeight*z.sy};
 }
 function draw(ctx,s,moves,floor){
  const z=layout(s,moves,floor);
  if(!z)return null;
  ctx.save();ctx.translate(z.x,z.floor);ctx.scale(z.sx,z.sy);
  ctx.drawImage(z.img,-z.img.naturalWidth*z.anchor,-z.img.naturalHeight*z.fy);
  ctx.restore();return z.q;
 }
 return Object.freeze({observe,phase,draw,warm,impactPoint, ready:()=>images.size>0&&[...images.values()].every(i=>i.complete&&i.naturalWidth>0)});
});
