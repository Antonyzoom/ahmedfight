(()=>{
'use strict';
const $=q=>document.querySelector(q), ring=$('#ring'), ctx=ring.getContext('2d',{alpha:false});
const androidView=/Android/i.test(navigator.userAgent),W=1000,H=560,G=409, foes=['Гром','Цепник','Инспектор ДПС'];
const places=['Двор под неоном','Старая котельная','Ночной пост'];
const colors=[['#101933','#42567b','#22f5d6','#eab17b'],['#211829','#613343','#f08a56','#ffe29f'],['#12182c','#3e3a68','#52c6ff','#bfa9ff']];
const M=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=M.matches, state=null, stage=0, frozen=false, time=0, dt=0, last=0, lag=0, sprites=[], callTime=0, announceUntil=0, intro=0, finished=0, titleReady=false,audioOn=true, unlocked=0;
let pairMode=false, shot=null;
let renderLevel=0, slowDebt=0, allRaster=0;
const easyFx=()=>reduced||renderLevel>0;
const cabinet=$('#cabinet');
function setRenderLevel(level){
 if(level===renderLevel)return;
 renderLevel=level;
 const ratio=[1,.80,.67][level];
 ring.width=Math.round(W*ratio);ring.height=Math.round(H*ratio);
 ctx.setTransform(ring.width/W,0,0,ring.height/H,0,0);
}
function monitorRender(raw){
 if(!androidView||raw<.010||raw>.8||!state||frozen||portraitBlocked())return;
 slowDebt=Math.max(0,slowDebt+(raw>.043?2:raw>.030?1:-2));
 if(slowDebt>=20&&renderLevel<2){setRenderLevel(renderLevel+1);slowDebt=0;}
}
let move={left:false,right:false,up:false,down:false}, pointer=null, keys=new Set(), pending=null, stickBox=null, downUntil=0;
const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a;};
const stages=colors.map((palette,i)=>paintStage(palette,i));
const cover=new Image();
cover.onload=()=>{titleReady=true;$('#cabinet').style.setProperty('--cover','url("'+cover.getAttribute('src')+'")');};
cover.onerror=()=>{titleReady=false;$('#cabinet').style.removeProperty('--cover');};
cover.src='art/cover.webp';
function paintStage(p,i){
 const c=canvas(W,H), a=c.getContext('2d');let seed=804+197*i;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function rect(x,y,w,h,fill){a.fillStyle=fill;a.fillRect(x,y,w,h);}
 function line(x,y,x2,y2,stroke,w=1){a.beginPath();a.moveTo(x,y);a.lineTo(x2,y2);a.strokeStyle=stroke;a.lineWidth=w;a.stroke();}
 let sky=a.createLinearGradient(0,0,0,G);sky.addColorStop(0,p[0]);sky.addColorStop(1,p[1]);rect(0,0,W,H,sky);
 const moonX=690-i*142;
 let light=a.createRadialGradient(moonX,132,11,moonX,132,160);light.addColorStop(0,p[3]+'bb');light.addColorStop(1,p[1]+'00');
 rect(moonX-165,0,330,295,light);a.fillStyle=p[3];a.beginPath();a.arc(moonX,132,31,0,Math.PI*2);a.fill();
 for(let j=0;j<90;j++){const x=r()*W,y=r()*260;rect(x,y,r()*2+.6,r()*2+.6,'#a6c8e453');}
 for(let k=0;k<2;k++)for(let x=-15;x<W;){const w=29+r()*85,h=30+r()*145, y=G-24-h+k*11;rect(x,y,w,h,k?'#161c30':'#283153');rect(x+3,y-3,w-7,4,'#586b873b'); if(r()>.65)line(x+w*.6,y,x+w*.6,y-23,'#212b42',2);
  for(let px=x+9;px<x+w-6;px+=12)for(let py=y+10;py<y+h-7;py+=14)if(r()>.47)rect(px,py,4+r()*2,5,r()>.65?p[3]+'99':'#53688355'); x+=w+4+r()*12;}
 // Distinct silhouette in each venue, above the fighter line.
 if(i===0){rect(0,221,159,187,'#222739');rect(3,237,149,10,'#435061');for(let y=252;y<394;y+=12)line(0,y,157,y,'#11192288');rect(37,269,87,38,'#151d24');a.font='bold 19px sans-serif';a.fillStyle=p[2];a.fillText('ДВОР',52,296);line(42,306,117,306,p[2],2);}
 if(i===1){for(const x of [70,112,162,813,859]){rect(x,231-(x%40),26,158+x%40,'#251f2b');rect(x-4,229-(x%40),34,11,'#664350'); for(let k=0;k<6;k++)line(x,260+k*19,x+26,260+k*19,'#72505366',2);}rect(21,362,202,15,'#312c36');}
 if(i===2){for(const x of [64,864]){rect(x,295,115,91,'#232a45');rect(x-4,293,124,11,'#414a71');for(let j=0;j<6;j++)rect(x+9+j*16,320,8,28,'#0c182b');line(x+58,293,x+58,209,'#647292',3);rect(x+55,210,7,5,p[2]);}rect(68,299,102,24,'#1f3a65');line(68,323,170,323,'#9cc3e9',1);a.font='bold 14px sans-serif';a.fillStyle='#dbebfe';a.fillText('ПОСТ ДПС',77,317);for(let j=0;j<9;j++){rect(340+32*j,395,22,3,'#a4a9b980');}line(635,364,748,364,'#d9d4c6',5);for(let j=0;j<6;j++)line(637+j*19,361,645+j*19,367,'#b95659',5);}
 for(const x of [183,817]){line(x,389,x,269,'#111d28',6);line(x,273,x+(x<500?24:-24),266,'#151e2f',5);const ox=x+(x<500?24:-24); let g=a.createRadialGradient(ox,266,2,ox,266,86);g.addColorStop(0,p[3]+'b0');g.addColorStop(1,p[3]+'00');rect(ox-86,180,172,172,g);rect(ox-11,265,23,4,p[3]);}
 rect(0,379,W,7,'#102133');rect(0,381,W,2,'#83a0bf65');for(let x=0;x<W;x+=48)rect(x,384,4,22,'#1b2b3c');rect(0,403,W,5,'#080e18');rect(0,407,W,2,p[2]+'72');
 let floor=a.createLinearGradient(0,409,0,H);floor.addColorStop(0,'#2b3345');floor.addColorStop(.12,'#273140');floor.addColorStop(1,'#0c111d');rect(0,410,W,H-410,floor);
 for(let x=-450;x<W+500;x+=94)line(500+(x-500)*.5,410,x,560,'#66859b42');for(const off of [11,25,48,80,123])line(0,410+off,W,410+off,'#5e7d972f');
 for(let j=0;j<78;j++){let x=r()*W,y=416+r()*130;rect(x,y,2+r()*22,1,r()>.8?p[2]+'55':'#a2b3c61d');} 
 let shade=a.createRadialGradient(500,290,220,500,290,640);shade.addColorStop(0,'#04081200');shade.addColorStop(1,'#03060bc9');rect(0,0,W,H,shade);return c;
}
const callout=$('#callout');
function notify(text,secs=.9,cinematic=false,compact=false){callout.textContent=text;callout.classList.toggle('cinema-caption',cinematic);callout.classList.toggle('impact-tag',compact);callout.style.opacity='1';callTime=secs;}
function button(text,action,cls=''){let b=document.createElement('button');b.textContent=text;b.className=cls;b.addEventListener('click',action);return b;}
function modal(tag,title,body,buttons){$('#overTag').textContent=tag;$('#overTitle').textContent=title;$('#overBody').innerHTML=body;$('#overActions').replaceChildren(...buttons);$('#overlay').hidden=false;$('#overActions').firstElementChild?.focus();}
function hideModal(){ $('#overlay').hidden=true;$('#overlay').classList.remove('roster-overlay');}
const controlsText='<ul><li><b>Движение:</b> стрелки, WASD или джойстик. Направление от соперника — блок.</li><li><b>A / J:</b> удар рукой. Вниз + A — апперкот.</li><li><b>B / K:</b> удар ногой. Вниз + B — лоу-кик, назад + B — удар с разворота, вверх + B — колено в прыжке.</li><li><b>C / L:</b> бросок вблизи соперника.</li><li><b>КОМБО / Z:</b> серия одной кнопкой. Вручную: A → A → B.</li><li><b>Esc:</b> пауза.</li></ul>';
const roster=[['Ахмедыч','Герой турнира','Чёрная шляпа, рыжая борода и золотой медальон.','hero-guard'],['Гром','Боец двора','Чёрный спортивный костюм Adidas с тремя белыми полосами, кепка и кроссовки.','thunder-v4'],['Рауф «Цепник»','Боец из Баку','Фиолетовая куртка, тканая вставка с геометрическим узором и стальная цепь.','chain-v4'],['Инспектор ДПС','Финальный соперник','Дородный инспектор в фуражке и сигнальном жилете. У пояса полосатый жезл.','inspector-v4']];
function showRoster(i){
 const [name,tag,bio,file]=roster[i];$('#overlay').classList.add('roster-overlay');
 modal(tag,name,'',[button('‹ Предыдущий',()=>showRoster((i+3)%4)),button('Следующий ›',()=>showRoster((i+1)%4),'primary'),button('В меню',hideModal)]);
 const section=document.createElement('div');section.className='roster-card';
 const img=document.createElement('img');img.src='art3/'+file+'.webp';img.alt=name;
 const text=document.createElement('p');text.textContent=bio;section.append(img,text);$('#overBody').append(section);
}
$('#rosterButton').onclick=()=>showRoster(0);
$('#help').onclick=()=>modal('ШКОЛА ТУРНИРА','Управление',controlsText,[button('Понятно',hideModal,'primary')]);
const portraitBlocked=()=>window.FightLandscape?.blocked===true;
function begin(index){
 if(portraitBlocked())return;
 if(!window.FightCore){modal('ОШИБКА ЗАПУСКА','Нет игрового ядра','<p>Проверь, что все файлы игры находятся рядом с index.html.</p>',[button('Назад',hideModal)]);return;}
 pairMode=false;clearInput();hideModal();stage=index;state=FightCore.create(index);window.FightPairArt?.warm(index);window.FightPairRedraw170?.warm(index);window.FightNativeAtlas?.warm(index+1);if(androidView)window.FightFallback174?.warm(index+1);window.FightThrow172?.warm(index+1);window.FightPunch17?.warm();cabinet.classList.remove('near-left','near-right');frozen=false;finished=0;intro=0;sprites=[];shot=null;time=0;lag=0;
 $('#front').hidden=true;$('#hud').hidden=false;$('#controls').hidden=false;$('#pause').hidden=false;$('#cabinet').classList.add('playing');
 $('#enemyName').textContent=foes[index].toUpperCase();$('#arenaNo').textContent=(index+1)+' / 3';window.FightAudio?.unlock();window.FightAudio?.music(true);sfx('start');notify(places[index].toUpperCase(),.9);hud();
}
function home(){groundLayers.hide();state=null;frozen=false;sprites=[];clearInput();hideModal();window.FightAudio?.music(false);$('#front').hidden=false;$('#hud').hidden=true;$('#controls').hidden=true;$('#pause').hidden=true;$('#cabinet').classList.remove('playing');$('#callout').style.opacity='0';$('#start').focus();}
function end(){clearInput();$('#controls').hidden=true;window.FightAudio?.music(false);const yes=state.status==='win',final=stage===2;
 if(yes){unlocked=Math.max(unlocked,stage+1);}
 const caption=yes?(final?'Все три соперника побеждены.':'Следующая арена: '+places[stage+1]+'.'):'Попробуй блокировать отходом и менять высоту атак.';
 modal(yes?'НОЧНОЙ ТУРНИР':'НОВЫЙ ШАНС',yes?(final?'Чемпион!':'Победа!'):'Раунд проигран','<p>'+caption+'</p>',[
 yes&&!final?button('Следующий бой',()=>begin(stage+1),'primary'):button(yes?'Начать заново':'Повторить бой',()=>begin(yes?0:stage),'primary'),button('Главное меню',home)]);
}
function pause(){if(!state||state.status!=='fighting')return;clearInput();frozen=!frozen;
 window.FightAudio?.music(!frozen);
 if(!frozen){hideModal();return;}
 modal(places[stage].toUpperCase(),'Пауза',controlsText,[button('Продолжить',pause,'primary'),button('В меню',home)]);
}
$('#start').onclick=()=>begin(0);$('#pause').onclick=pause;
$('#audio').onclick=()=>{window.FightAudio?.unlock();audioOn=window.FightAudio?.toggle()??!audioOn;$('#audio').textContent=audioOn?'♫':'♩';$('#audio').setAttribute('aria-pressed',String(!audioOn));};
function fxButton(){ $('#cabinet').classList.toggle('reduced',reduced);$('#fx').textContent=reduced?'✧':'✦';$('#fx').setAttribute('aria-pressed',String(!reduced));}
$('#fx').onclick=()=>{reduced=!reduced;fxButton();};fxButton();
const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'};
const strikes={KeyJ:'a',KeyK:'b',KeyL:'c',KeyZ:'combo'};
const directions=Array.from(document.querySelectorAll('[data-dir]'));
const attackButtons=Array.from(document.querySelectorAll('[data-move]'));
function applyDirections(next){
 const prior=move.up, priorDown=move.down;
 if(next.up||next.down)downUntil=0;
 else if(priorDown&&!frozen&&state?.status==='fighting')downUntil=performance.now()+105;
 if(!priorDown&&next.down&&!next.up&&!frozen&&intro<=0) FightCore.requestUppercutChord(state);
 if(state&&!frozen&&Object.keys(move).some(k=>next[k]&&!move[k]))pending={...next};
 for(const k of Object.keys(move))move[k]=!!next[k];
 for(const b of directions)b.classList.toggle('held',move[b.dataset.dir]);
 if(!prior&&move.up&&!move.down&&!frozen&&intro<=0) FightCore.requestJump(state,move);
}
function keyUpdate(){
 const next={};for(const c of keys)next[map[c]]=true;
 applyDirections(next);
}
function doAttack(id){
 if(portraitBlocked()||!state||frozen||state.status!=='fighting'||intro>0)return false;
 if(id==='combo')return FightCore.requestCombo(state);
 const held=Object.values(move).some(Boolean)?move:(pending||move);
 if(id==='a'&&!held.up&&(held.down||performance.now()<downUntil)){
  downUntil=0;
  if(pending?.down&&!move.down)pending=null;
  return FightCore.attack(state,id,{...held,down:true});
 }
 return FightCore.attack(state,id,held);
}
document.addEventListener('keydown',e=>{if(portraitBlocked())return;if(e.code==='Escape'&&state){e.preventDefault();if(!e.repeat)pause();return;} if(!state||(!map[e.code]&&!strikes[e.code]))return;e.preventDefault();if(frozen)return;if(map[e.code]&&pointer===null){keys.add(e.code);keyUpdate();}if(strikes[e.code]&&!e.repeat){doAttack(strikes[e.code]);$('#controls [data-move="'+strikes[e.code]+'"]').classList.add('active');}});
document.addEventListener('keyup',e=>{if(map[e.code]){keys.delete(e.code);if(pointer===null)keyUpdate();}if(strikes[e.code])$('#controls [data-move="'+strikes[e.code]+'"]').classList.remove('active');});
function moveStick(e){
 const a=stickBox??stick.getBoundingClientRect();
 const dx=(e.clientX-a.left-a.width/2)/(a.width/2),dy=(e.clientY-a.top-a.height/2)/(a.height/2);
 const x=Math.abs(dx),y=Math.abs(dy);
 // Larger forgiving sectors; the central dead zone still lets the player release.
 applyDirections({left:dx<-.18&&x>=y*.54,right:dx>.18&&x>=y*.54,
   up:dy<-.22&&y>=x*.58,down:dy>.22&&y>=x*.58});
 const den=Math.max(1,Math.hypot(dx,dy));
 $('#knob').style.setProperty('--dx',(dx/den*a.width*.12)+'px');
 $('#knob').style.setProperty('--dy',(dy/den*a.height*.12)+'px');
}
const stick=$('#stick');stick.addEventListener('pointerdown',e=>{ if(e.button!==0||pointer!==null||frozen||portraitBlocked())return;e.preventDefault();pointer=e.pointerId;stickBox=stick.getBoundingClientRect();stick.setPointerCapture(pointer);moveStick(e);});
stick.addEventListener('pointermove',e=>{if(pointer===e.pointerId)moveStick(e);});
function offStick(e){if(pointer===e.pointerId){pointer=null;stickBox=null;keyUpdate();$('#knob').style.cssText='';}}
['pointerup','pointercancel','lostpointercapture'].forEach(x=>stick.addEventListener(x,offStick));
// Android may emit a detail=0 compatibility click after touch. The actual
// action starts on pointerdown; only keyboard/assistive clicks go through here.
attackButtons.forEach(b=>{
 let pointed=-Infinity;
 b.addEventListener('pointerdown',e=>{
  e.preventDefault();if(e.button!==0)return;
  pointed=e.timeStamp;b.setPointerCapture(e.pointerId);b.classList.add('active');doAttack(b.dataset.move);
 });
 ['pointerup','pointercancel','lostpointercapture'].forEach(type=>b.addEventListener(type,e=>{
  pointed=e.timeStamp;b.classList.remove('active');
 }));
 b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')pointed=-Infinity;});
 b.addEventListener('click',e=>{
  if(e.detail!==0||e.pointerType||e.sourceCapabilities?.firesTouchEvents||e.timeStamp-pointed<380)return;
  doAttack(b.dataset.move);
 });
});
function clearInput(){keys.clear();const held=pointer;pointer=null;if(held!==null&&stick.hasPointerCapture(held))stick.releasePointerCapture(held);keyUpdate();pending=null;stickBox=null;downUntil=0;window.FightCore?.resetInput(state);$('#knob').style.cssText='';document.querySelectorAll('.active').forEach(x=>x.classList.remove('active'));}
window.addEventListener('fight:orientation',e=>{clearInput();lag=0;if(e.detail.blocked)window.FightAudio?.music(false);else if(state&&!frozen&&state.status==='fighting')window.FightAudio?.music(true);});
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(state&&!frozen&&state.status==='fighting')pause();}});
function sfx(k){if(pairMode)return;try{window.FightAudio?.play(k);}catch(err){console.warn('Audio cue',k,err);}}
const meters=[$('#hp'),$('#ehp')],timer=$('#clock');
function hud(){
 const {p,e,time}=state;
 cabinet.classList.toggle('near-left',Math.min(p.x,e.x)<263);
 cabinet.classList.toggle('near-right',Math.max(p.x,e.x)>707);
 [p,e].forEach((f,i)=>{
  const el=meters[i];
  if(el.getAttribute('aria-valuemax')!==String(f.maxHp))el.setAttribute('aria-valuemax',f.maxHp);
  if(el.getAttribute('aria-valuenow')!==String(f.hp))el.setAttribute('aria-valuenow',f.hp);
  const fraction=String(Math.max(0,Math.min(1,f.hp/f.maxHp)));
  if(el.style.getPropertyValue('--life')!==fraction)el.style.setProperty('--life',fraction);
 });
 const text=String(Math.max(0,Math.ceil(time)));if(timer.textContent!==text)timer.textContent=text;

}

const effectLabel={'jump-knee':'КОЛЕНО В ПРЫЖКЕ',roundkick:'УДАР С РАЗВОРОТА',uppercut:'АППЕРКОТ', lowkick:'ЛОУ-КИК',spin:'РАЗВОРОТ',throw:'БРОСОК'};
function process(){
 for(const e of state.events.splice(0)){
  window.FightPairArt?.observe(state,e);
  window.FightPairRedraw170?.observe(state,e);
  const kind=e.kind??e.move??'',own=e.side==='player',impact=e.type==='hit'||e.type==='block'||e.type==='ko',flash=kind==='chain'||e.type==='ko',active=e.type==='attack';
  if(active){sfx(['uppercut','throw','chain','roundkick'].includes(kind)?(kind==='roundkick'?'swing':kind):'swing');if(own&&effectLabel[kind]&&kind!=='spin'&&kind!=='roundkick')notify(effectLabel[kind],.84);}
  if(e.type==='whiff'&&kind==='throw'&&own)notify('ЧУТЬ БЛИЖЕ ДЛЯ БРОСКА',.55);
  if(e.type==='grab'){
   sfx('swing');notify('БРОСОК',.60,true);shot={at:time,duration:.64,x:e.x,color:'#ffc676',power:.65};
  }
  if(e.type==='hit'&&e.launched){
   const upper=kind==='uppercut',tint=upper?'#ffb65c':'#82e9ff',face=own?state.p.face:state.e.face;
   shot={at:time,duration:.68,x:e.x,color:tint,power:.83};
   notify(effectLabel[kind],.56,false,true);
   sprites.push({x:e.x,y:G-e.y,t:0,life:.57,color:tint,shape:'upRibbon',face});
   sprites.push({x:e.x,y:G-e.y,t:0,life:.69,color:tint,shape:'launchTrail',face,target:own?state.e:state.p});
  }
  if(e.type==='ko'){shot={at:time,duration:.79,x:e.x,color:'#ffd785',power:1};notify(e.timeout?'ВРЕМЯ':'НОКАУТ',.77,true);}
  const throwGround=own&&kind==='throw'&&e.type==='hit'&&e.ground;
  const floorX=throwGround?(window.FightThrow172?.impactX?.(state.p,state.e,stage+1,G)??e.x):e.x;
  if(e.type==='landing'||(e.type==='hit'&&e.ground)){
   const tint=kind==='jump-knee'?'#82e9ff':'#ffc97a';if(e.type==='landing')sfx('hit');
   sprites.push({x:floorX,y:G-3,t:0,life:.53,color:tint,shape:'floorBurst'});
   for(let j=0;j<(easyFx()?4:10);j++)sprites.push({x:floorX,y:G-4,t:0,life:.28+j%3*.045,color:j%2?tint:'#faf0dc',shape:'spark',vx:(j%2?1:-1)*(65+j*22),vy:-45-j*8});
  }
  if(impact)sfx(e.ground?'throw':e.type);
  if(impact||e.type==='chain'){
   const block=e.type==='block',turn=kind==='spin'||kind==='roundkick',actor=own?state.p:state.e;
   const foot=own&&(e.type==='hit'||block)?(turn?window.FightNativeAtlas?.turnContact(kind,actor,G):kind==='kick'&&actor.y<.01?window.FightKick175?.bootContact?.(actor,state.e,G):null):null;
   const boxer=own&&['jab','cross'].includes(kind)&&(e.type==='hit'||block)&&window.FightHandArt;
   const fist=boxer&&(window.FightPunch17?.fist(kind,actor.phase,
     (((own?state.e:state.p).x-actor.x)*actor.face-23)/1.04)??boxer.pose?.(kind,actor.phase,(e.x-actor.x)*actor.face/1.04)?.fist);
   const contact=(throwGround?{x:floorX,y:G-4}:null)??foot??(fist?{x:actor.x+fist[0]*1.04*actor.face,y:G-actor.y+fist[1]*1.04}:null)??window.FightPairArt?.impactPoint(state,e,FightCore.moves,G);const x=contact?.x??e.x??500,y=contact?.y??(e.ground?G-4:e.contact?G-e.y:G-(e.y??0)-(kind==='lowblow'?63:kind==='overhead'?155:(e.y??0)>0?33:101));
   const tint=e.type==='block'?'#86f5ff':flash?'#c198ff':own?'#ffd16a':'#ff8463';
   const punch=kind==='jab'||kind==='cross';const lite=easyFx();if(sprites.length>(lite?25:90))sprites.length=lite?18:72;
   sprites.push({x,y,t:0,life:block?.20:punch?.16:turn?.22:flash?.48:.29,color:tint,shape:block?'parry':punch?'punchPop':turn?'bootPop':flash?'lightning':'ring',face:actor.face});
   for(let i=0;i<(block?4:punch?4:turn?6:lite?5:flash?16:10);i++){const angle=i*2.399+time, v=60+(i%6)*49;sprites.push({x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,t:0,life:.20+(i%5)*.045,color:tint,shape:'spark'});}
   if(block||(turn&&own&&e.type==='hit'))notify(block?'\u0411\u043b\u043e\u043a':effectLabel[kind],.46,false,true);
   else if(own&&state.p.combo>=2&&e.type==='hit'&&kind!=='uppercut')notify(state.p.combo+' × КОМБО',.62);
  }
 }
}
function ageSprites(elapsed){
 let count=0;
 for(const f of sprites){f.t+=elapsed;if(f.t<f.life)sprites[count++]=f;}
 sprites.length=count;
}
function drawEffects(){
 if(!sprites.length)return;
 const lite=easyFx();
 ctx.save();if(!lite)ctx.globalCompositeOperation='lighter';
 for(const f of sprites){
  const a=f.t/f.life;ctx.globalAlpha=(1-a)*.91;ctx.strokeStyle=f.color;ctx.fillStyle=f.color;
  if(f.shape==='upRibbon'){
   ctx.globalAlpha=Math.sin(Math.PI*a)*.92;
   for(let i=0;i<(lite?1:3);i++){
    ctx.lineWidth=(1-a)*(i===0?3.5:1.55)+.65;
    ctx.beginPath();ctx.moveTo(f.x-f.face*(19+i*8),f.y+26);
    ctx.quadraticCurveTo(f.x+f.face*(23+i*7),f.y-29-44*a,f.x+f.face*(11+i*8),f.y-45-84*a);
    ctx.stroke();
   }continue;
  }
  if(f.shape==='launchTrail'){
   const q=f.target.sceneFall;if(!q||q.landed)continue;
   const x=f.target.x,y=G-f.target.y-105,d=f.face;
   ctx.globalAlpha=Math.sin(Math.PI*a)*(lite?.38:.66);
   // A slim, forward-sloping trail and small embers, not a second silhouette.
   for(let i=0;i<(lite?1:3);i++){
    const n=(i-1)*11;
    ctx.lineWidth=(1-a)*(i===1?3:1.5)+.6;
    ctx.beginPath();ctx.moveTo(f.x+n,f.y+13);
    ctx.quadraticCurveTo(x-d*(30+i*7),Math.min(f.y+4,y+86),x+n,y+13+i*5);ctx.stroke();
   }continue;
  }
  if(f.shape==='floorBurst'){
   for(let i=0;i<(lite?1:3);i++){
    ctx.globalAlpha=Math.max(0,1-a-i*.12)*.77;
    ctx.lineWidth=1.2+(1-a)*(2-i*.6);ctx.beginPath();
    ctx.ellipse(f.x,f.y+i*2,11+108*a+i*15,3+12*a+i*1.2,0,0,Math.PI*2);ctx.stroke();
   }
   continue;
  }
  if(f.shape==='orbit'){
   if(!lite){ctx.globalAlpha=.72*Math.sin(a*Math.PI);ctx.lineWidth=3.1*(1-a)+.8;
    for(let i=0;i<2;i++){ctx.beginPath();ctx.ellipse(f.x-34*f.face*a,f.y-43*a,26+a*67,17+41*a,-.55*f.face,(a-.6)*2.5,a*2.7+1.6+i*.32);ctx.stroke();}
   }continue;
  }
  if(f.shape==='punchPop'){
   const d=f.face<0?-1:1, span=8+15*a;
   ctx.lineWidth=1+1.6*(1-a);ctx.beginPath();
   ctx.moveTo(f.x-d*4,f.y-9*a);ctx.lineTo(f.x+d*span,f.y-(5+9*a));
   ctx.moveTo(f.x-d*2,f.y+5);ctx.lineTo(f.x+d*span*.8,f.y+(7+6*a));ctx.stroke();continue;
  }
  if(f.shape==='parry'||f.shape==='bootPop'){
   const block=f.shape==='parry',d=f.face<0?-1:1;
   ctx.lineWidth=1.2+2.7*(1-a);ctx.beginPath();
   if(block){ctx.moveTo(f.x-d*4,f.y-14-12*a);ctx.quadraticCurveTo(f.x+d*(19+16*a),f.y,f.x-d*4,f.y+14+12*a);}
   else{ctx.ellipse(f.x,f.y,6+25*a,4+12*a,-.25*d,0,Math.PI*2);}
   ctx.stroke();continue;
  }
  if(f.shape==='spark'){const x=f.x+f.vx*f.t,y=f.y+f.vy*f.t+f.t*f.t*171;ctx.lineWidth=2.2*(1-a)+.65;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-f.vx*.052,y-f.vy*.052);ctx.stroke();continue;}
  if(['flame','pop','slam','ice','vortex'].includes(f.shape)){
   ctx.lineWidth=(1-a)*3+1;
   if(f.shape==='vortex'){for(let j=0;j<(lite?2:4);j++){ctx.beginPath();ctx.ellipse(f.x,f.y-26*a+j*11,(22+70*a)-j*3,7+j*4,j*.18+1.6*a,Math.PI*a,Math.PI*a+4.4);ctx.stroke();}}
   if(f.shape==='ice'){for(let j=0;j<(lite?4:9);j++){const ang=j*2.39,rr=13+85*a, x=f.x+Math.cos(ang)*rr,y=f.y+Math.sin(ang)*rr*.74;ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+7,y);ctx.lineTo(x,y+9);ctx.lineTo(x-3,y);ctx.closePath();ctx.stroke();}}
   if(f.shape==='slam'){ctx.beginPath();ctx.moveTo(f.x,f.y-64*(1-a));ctx.lineTo(f.x,f.y+26*a);ctx.stroke();for(const k of [-1,1]){ctx.beginPath();ctx.moveTo(f.x+k*12,f.y+41);ctx.lineTo(f.x+k*(17+110*a),f.y+52+20*a);ctx.stroke();}}
   if(f.shape==='flame'){for(let j=0;j<(lite?3:7);j++){const w=7+j*2,x=f.x+(j-3)*10,y=f.y-a*53;ctx.beginPath();ctx.moveTo(x-w,y+15);ctx.quadraticCurveTo(x-w*2,y-9,x+(j%2?7:-9),y-13-j*5);ctx.quadraticCurveTo(x+w*2,y-2,x+w,y+15);ctx.stroke();}}
   if(f.shape==='pop'){for(let j=0;j<7;j++){const ang=j*2*Math.PI/7;ctx.beginPath();ctx.moveTo(f.x+Math.cos(ang)*13,f.y+Math.sin(ang)*13);ctx.lineTo(f.x+Math.cos(ang)*(23+45*a),f.y+Math.sin(ang)*(23+45*a));ctx.stroke();}}
   continue;
  }
  ctx.lineWidth=(1-a)*3+.6; ctx.beginPath();ctx.ellipse(f.x,f.y,(14+75*a)*(f.shape==='lightning'?1.5:1),8+36*a,-.42,0,Math.PI*2);ctx.stroke();
  if(f.shape==='lightning'&&!lite){for(let j=0;j<4;j++){ctx.beginPath();ctx.moveTo(f.x,f.y);for(let n=1;n<7;n++){const q=j*1.57+n*.7;ctx.lineTo(f.x+Math.sin(j*1.57)*n*(9+14*a)+Math.sin(q)*9,f.y+Math.cos(j*1.57)*n*(8+10*a)+Math.cos(q)*13);}ctx.stroke();}}
 }
 ctx.restore();
}

// Android only: in a slow WebView, avoid submitting a full arena bitmap for
// two moving atlas rectangles. Keep the arena painted once; move clips of the
// very same fight artwork in compositor layers. Nontrivial scenes still use
// the original single canvas, including QA/export, with no change to physics.
const ringContext=ctx;
const groundLayers=(()=>{
 let root=null,world=null,nodes=null,resize=null,scaleX=0,scaleY=0,active=false;
 let arena=-1,backing=0,frames=0,mode='auto';
 const make=(tag,css,parent)=>{const e=document.createElement(tag);e.style.cssText=css;parent?.append(e);return e;};
 const place='position:absolute;left:0;top:0;transform-origin:0 0;';
 const write=(e,k,v)=>{if(e.style[k]!==v)e.style[k]=v;};
 function ensure(){
  if(root)return;
  root=make('div',place+'inset:0;pointer-events:none;overflow:hidden;display:none;');root.setAttribute('aria-hidden','true');
  root.id='ground-art-layer';ring.after(root);
  world=make('div',place+'width:1000px;height:560px;',root);
  nodes=[0,1].map(()=>{
   const shadow=make('div',place+'width:86px;height:18px;border-radius:50%;background:#07121d70;will-change:transform;',world);
   const clip=make('div',place+'overflow:hidden;will-change:transform;',world);
   const img=make('img',place+'max-width:none;max-height:none;will-change:transform;pointer-events:none;',clip);
   img.alt='';img.draggable=false;
   return {shadow,clip,img,src:'',xform:'',imagePos:'',width:0,height:0,sx:0,sy:0};
  });
  const sizes=(w,h)=>{if(w>0&&h>0){scaleX=w/W;scaleY=h/H;world.style.transform='scale('+scaleX+','+scaleY+')';}};
  sizes(ring.clientWidth,ring.clientHeight);
  if(window.ResizeObserver){resize=new ResizeObserver(([e])=>sizes(e.contentRect.width,e.contentRect.height));resize.observe(ring);}
  else window.addEventListener('resize',()=>sizes(ring.clientWidth,ring.clientHeight));
 }
 // Record one immutable atlas blit. The grounded pipeline uses only save,
 // translate, scale and restore. Unsupported art goes to the full renderer.
 function sink(){
  const m={x:0,y:0,a:1,d:1,depth:0,stack:[],op:null,count:0,recordOnly:true,
   reset(){this.x=this.y=this.depth=this.count=0;this.a=this.d=1;this.op=null;return this;},
   save(){let q=this.stack[this.depth];if(!q)this.stack[this.depth]=q=[0,0,1,1];q[0]=this.x;q[1]=this.y;q[2]=this.a;q[3]=this.d;this.depth++;},
   restore(){if(!this.depth)return;const q=this.stack[--this.depth];this.x=q[0];this.y=q[1];this.a=q[2];this.d=q[3];},
   translate(x,y){this.x+=this.a*x;this.y+=this.d*y;},scale(x,y){this.a*=x;this.d*=y;},
   drawImage(im,sx,sy,sw,sh,dx,dy,dw,dh){
    if(++this.count!==1||!im?.currentSrc||!im.complete||!(sw>0&&sh>0&&dw>0&&dh>0))return;
    this.op={im,sx,sy,sw,sh,x:this.x+this.a*dx,y:this.y+this.d*dy,a:this.a*dw/sw,d:this.d*dh/sh};
   }
  };return m;
 }
 const pens=[sink(),sink()];
 const grounded=f=>f&&f.y<.01&&f.hp>0&&!f.toss&&!f.sceneFall&&!f.attack&&!(f.guardTimer>0||f.stun>0)&&(f.pose==='walk'||f.pose==='idle');
 function hide(){if(active){root.style.display='none';active=false;}arena=-1;}
 function show(a,b){
  if(mode==='canvas'||(!androidView&&mode!=='layers')||(!renderLevel&&mode!=='layers')||!state||pairMode||!easyFx()||sprites.length||!grounded(a)||!grounded(b))return false;
  ensure();if(!scaleX||!scaleY)return false;
  const fighters=[a,b];for(let i=0;i<2;i++)fighter(fighters[i],i?stage+1:0,pens[i].reset());
  for(let i=0;i<2;i++){const op=pens[i].op;if(pens[i].count!==1||!op)return false;
   const node=nodes[i],u=op.im.currentSrc;if(node.src!==u){node.src=u;node.img.src=u;}}
  if(!nodes.every(q=>q.img.complete&&q.img.naturalWidth))return false;
  for(let i=0;i<2;i++){
   const q=nodes[i],v=pens[i].op;
   if(q.width!==v.sw){q.width=v.sw;q.clip.style.width=v.sw+'px';}if(q.height!==v.sh){q.height=v.sh;q.clip.style.height=v.sh+'px';}
   const xform='matrix('+v.a+',0,0,'+v.d+','+v.x+','+v.y+')';
   if(q.xform!==xform){q.xform=xform;q.clip.style.transform=xform;}
   const pos='translate3d('+(-v.sx)+'px,'+(-v.sy)+'px,0)';
   if(pos!==q.imagePos){q.imagePos=pos;q.img.style.transform=pos;}
   const sh='translate3d('+(fighters[i].x-43)+'px,'+(G-6)+'px,0)';
   if(q.sh!==sh){q.sh=sh;q.shadow.style.transform=sh;}
   write(q.clip,'zIndex',(a.x<b.x)===(i===0)?'2':'1');
  }
  if(arena!==stage||backing!==ring.width){ctx.drawImage(stages[stage],0,0);arena=stage;backing=ring.width;}
  if(!active){root.style.display='block';active=true;}
  frames++;return true;
 }
 return {show,hide,get active(){return active;},get frames(){return frames;},setMode(v){mode=v==='layers'||v==='canvas'?v:'auto';hide();}};
})();
const visualState=new WeakMap();
function shadow(f){ctx.fillStyle='#07121d70';ctx.beginPath();ctx.ellipse(f.x,G+3,43-Math.min(19,f.y*.11),9,0,0,Math.PI*2);ctx.fill();}
function fighter(f,k,ctx=ringContext){const y=G-f.y, x=window.FightThrow172?.recoveryX?.(f,k)??f.x;if(!state)shadow(f);
 if(state&&window.FightThrow172?.drawRest(ctx,f,k,G)){allRaster++;return;}
 let v=visualState.get(f);
 if(!v){v={x,face:f.face,prior:f.face,at:-2,dx:0,pose:f.pose,phase:f.phase,old:null,sw:-2};visualState.set(f,v);}
 if(v.pose!==f.pose){
   v.old={pose:v.pose,phase:v.phase,backward:!!v.backward,jumpDir:v.jumpDir||0};
   v.pose=f.pose;v.sw=time;
 }
 v.phase=f.phase;v.backward=v.dx*f.face<0;v.jumpDir=f.jumpDir;
 const age=(time-v.sw)+dt, dur=f.pose==='idle'?.096:f.pose==='walk'?.085:.066;
 const tr=v.old&&age<dur?{...v.old,t:age/dur}:null;
 const dx=x-v.x;if(Math.abs(dx)>.03)v.dx=dx;v.x=x;
 if(f.face!==v.face){v.prior=v.face;v.face=f.face;v.at=time;}
 const ftime=Math.max(0,Math.min(1,(time-v.at)/.12));
 const facing=ftime<.5?v.prior:v.face, turnWidth=1-.39*Math.sin(ftime*Math.PI);
 // A jump knee keeps its real attack direction. The generic turnaround
 // would temporarily squeeze the attacking leg or flip the whole pose.
 const knee=f.pose==='jump-knee';
 const liveKick=k===0&&f.y<.01&&f.pose==='kick';
 const orient=knee||liveKick||f.pose==='grapple'||f.pose==='throw'||f.pose==='jab'||f.pose==='cross'?f.face:facing;
 const grip=null; // Both throw sprites share the keyed toss phase rather than independent idle cycles.
 const opponent=state&&(f===state.p?state.e:state.p);
 const gap=opponent&&(opponent.x-x)*orient;
 const reachX=k===0&&f.attack&&['jab','cross'].includes(f.pose)&&gap>0&&gap<FightCore.moves[f.pose].range+32&&Math.abs(f.y-opponent.y)<45?(gap-23)/1.04:undefined;
 const guard=f.guardTimer>0&&f.hp>0&&!f.stun&&!f.attack;
 const airborneToss=!!f.toss;
 const recover=f.pose==='slam-down'||f.pose==='cinematic-rise'||(f.pose==='down'&&f.hp<=0&&(f.fallFace||v.cineFace));
 const settling=f.pose==='slam-down'&&f.phase<.36;
 // The landed clip settles with the same drawing as the last airborne cel.
 // Switching immediately to a generic KO bitmap made wrists and boots pop.
 const throwRest=f.pose==='slam-down'&&(settling||f.hp<=0);
 const launch=(f.sceneFall&&['uppercut','jump-knee','kick','roundkick','spin'].includes(f.sceneFall.id));
 const open=f.y<4&&f.stun>0&&!f.sceneFall&&['kick','roundkick','spin'].includes(f.reaction?.id);
 const pose=airborneToss||throwRest?'tossed':guard?'recoil-block':open?'recoil-impact':launch?'cinematic-launch':f.sceneFall?'cinematic-fall':recover?(f.hp>0&&!settling?'cinematic-rise':'cinematic-fall'):f.pose;
 const phase=throwRest?1:guard?1-f.guardTimer/.17:airborneToss?f.phase:
  f.sceneFall?Math.min(1,f.sceneFall.t/f.sceneFall.duration*1.08):settling?.91+.09*f.phase/.36:recover&&f.hp<=0?1:f.pose==='slam-down'?Math.max(0,(f.phase-.36)/.64):f.phase;
 const face=airborneToss?-f.toss.face:throwRest?-f.fallFace:f.sceneFall?-f.sceneFall.direction:recover?f.fallFace||v.cineFace||orient:orient;
 if(airborneToss||f.sceneFall)v.cineFace=face;
 const shape={kind:k,x,y,face,pose,phase,grip,reachX,scale:1.04,backward:['jump','land'].includes(f.pose)?f.jumpDir<0:v.dx*f.face<0,jumpDir:f.jumpDir,turnWidth:airborneToss||knee||liveKick||['throw','grapple','jab','cross'].includes(pose)?1:turnWidth,transition:tr};
 if(state)window.FightGait174?.apply(f,k,shape,state.elapsed);
 const flying=f.sceneFall&&!f.sceneFall.landed&&['uppercut','jump-knee'].includes(f.sceneFall.id);
 if(flying){
  const u=clampShot(f.sceneFall.t/(f.sceneFall.duration*.70)), bell=Math.sin(Math.PI*u);
  const roll=(-.12+.19*u)*bell*[.94,1.08,1.18,.88][k] -(f.sceneFall.id==='jump-knee'?.072:0)*bell;
  ctx.save();ctx.translate(x,y-92);ctx.rotate(roll*face);ctx.translate(-x,92-y);
 }
 if((f.y<.01&&window.FightGrab175?.draw(ctx,k,shape,gap,f))||(f.y<.01&&window.FightKick175?.draw(ctx,k,shape,f,opponent))||window.FightPunch17?.draw(ctx,k,shape)||window.FightNativeAtlas?.drawPunch(ctx,k,shape)||window.FightNativeAtlas?.drawThrow(ctx,k,shape)||window.FightNativeAtlas?.drawTurn(ctx,k,shape)||window.FightNativeAtlas?.drawReaction(ctx,k,shape)||(state&&(androidView||pose==='jump-knee'||pose==='uppercut')&&window.FightNativeAtlas?.draw(ctx,k,shape)))allRaster++;
 else if(!ctx.recordOnly){
  if(androidView&&state&&window.FightFallback174?.draw(ctx,k,shape))allRaster++;
  else window.FightArt?.draw(ctx,shape);
 }
 if(flying)ctx.restore();
}
let paintedPair=null, stagedThrow=null, redrawPair=null;
const clampShot=x=>Math.max(0,Math.min(1,x));
function scene(){
 paintedPair=null;stagedThrow=null;redrawPair=null;window.FightPunch17?.reset();
 if(groundLayers.show(state?.p,state?.e))return;
 groundLayers.hide();
 const t=shot?clampShot((time-shot.at)/shot.duration):1;
 const amp=shot&&t<1?Math.sin(Math.PI*t)*shot.power:0;
 ctx.save();
 if(amp&&!easyFx()){
  const x=Math.max(240,Math.min(760,shot.x)),s=1+.040*amp;
  ctx.translate(x,G-100);ctx.scale(s,s);ctx.translate(-x,100-G);
 }
 ctx.drawImage(stages[stage],0,0);
 if(!easyFx()){
  // Batch by opacity instead of changing canvas state for every star.
  ctx.fillStyle='#a5d5e0';
  for(let n=0;n<3;n++){ctx.globalAlpha=.12+n*.075;ctx.beginPath();
   for(let i=n;i<18;i+=3){const x=(i*144.5+time*(7+i%5))%W,y=38+(i*69+Math.sin(i+time*.4)*22)%321;ctx.rect(x,y,1.3,1.3);}
   ctx.fill();
  }
  ctx.globalAlpha=1;
 }
 if(state){
  const a=state.p,b=state.e;
  if(!window.FightThrow172?.shadows?.(ctx,a,b,stage+1,G)){shadow(a);shadow(b);}
  const drawLiveFighters=()=>{
    if(b.toss||a.toss){
      const victim=b.toss?b:a, actor=b.toss?a:b, k=b.toss?stage+1:0, j=b.toss?0:stage+1;
      if(victim.phase<.39){fighter(victim,k);fighter(actor,j);}else{fighter(actor,j);fighter(victim,k);}
    }else if(a.pose==='jump-knee'){fighter(b,stage+1);fighter(a,0);}
    else if(b.pose==='jump-knee'){fighter(a,0);fighter(b,stage+1);}
    else if(a.y<.01&&(a.pose==='throw'||a.pose==='kick')){fighter(b,stage+1);fighter(a,0);}
    else if(a.pose==='jab'||a.pose==='cross'||(!(b.pose==='jab'||b.pose==='cross')&&a.x<b.x)){fighter(b,stage+1);fighter(a,0);}
    else{fighter(a,0);fighter(b,stage+1);}
  };
  stagedThrow=window.FightThrow172?.draw(ctx,a,b,stage+1,G)??window.FightHandArt?.pairedThrow(ctx,a,b,stage+1,G)??null;
  if(!stagedThrow){
   redrawPair=window.FightPairRedraw170?.draw(ctx,state,G,who=>who==='player'?fighter(a,0):fighter(b,stage+1))??null;
   if(!redrawPair){
    paintedPair=window.FightPairArt?.draw(ctx,state,FightCore.moves,G)??null;
    if(!paintedPair)drawLiveFighters();
   }
  }
  drawEffects();
  window.FightPairRedraw170?.ink?.(ctx,state,G);
 }
 else if(!titleReady&&window.FightArt){fighter({x:743,y:0,face:-1,pose:'idle',phase:(time*.7)%1},0);}
 ctx.restore();
 if(amp&&!easyFx()){
  ctx.save();ctx.globalAlpha=amp*.44;ctx.fillStyle='#060816';ctx.fillRect(0,0,W,13);ctx.fillRect(0,H-13,W,13);
  ctx.strokeStyle=shot.color;ctx.globalAlpha=amp*.28;ctx.beginPath();ctx.moveTo(0,13);ctx.lineTo(W,13);ctx.moveTo(0,H-13);ctx.lineTo(W,H-13);ctx.stroke();ctx.restore();
 }
}
function raf(t){
 if(pairMode){last=t;requestAnimationFrame(raf);return;}
 if(!state&&titleReady){last=t;requestAnimationFrame(raf);return;}
 const raw=Math.max(0,(t-(last||t))/1000);last=t;
 if(frozen||portraitBlocked()||(state&&finished<0)){requestAnimationFrame(raf);return;}
 monitorRender(raw);
 // Independent clock: a slow draw must not put walking and combat in
 // slow motion. Limit catch-up to 15 fixed ticks after a long interruption.
 const simDt=Math.min(.125,raw);
 // The effects, held poses and KO transitions use the same capped wall-clock
 // delta as simulation. At 15 FPS a separate 50 ms cap visibly drifts.
 dt=simDt;
 if(!frozen&&!portraitBlocked()){time+=dt;if(callTime>0&&(callTime-=dt)<=0)$('#callout').style.opacity='0';
 if(state){if(state.status==='fighting'){if(intro>0){intro-=dt;}else{lag=Math.min(.125,lag+simDt);if(pending&&lag<1/120)lag=1/120;while(lag>=1/120){const input=Object.values(move).some(Boolean)?move:(pending||move);pending=null;FightCore.step(state,1/120,input);lag-=1/120;}process();hud();}}
 else if(finished>=0){FightCore.step(state,dt,{});process();hud();finished+=dt;if(finished>=1.12){const fallen=state.status==='win'?state.e:state.p;if(finished>=1.75||(!fallen.reaction&&!fallen.sceneFall&&(fallen.pose!=='down'||fallen.phase>=.71))){finished=-1;end();}}}
 ageSprites(dt);}}
 scene();requestAnimationFrame(raf);
}
function pairStart(index,id,side='player',options={}){
 setRenderLevel(0);stage=index;state=FightCore.create(index,{cpu:false});window.FightPairArt?.warm(index);window.FightPairRedraw170?.warm(index);window.FightNativeAtlas?.warm(index+1);if(androidView)window.FightFallback174?.warm(index+1);window.FightThrow172?.warm(index+1);time=0;dt=1/120;sprites=[];shot=null;pairMode=true;callTime=0;callout.style.opacity='0';
 const m=FightCore.moves[id];
 if(!m)throw Error('Unknown move '+id);
 const d=options.gap??(id==='chain'?126:id==='throw'?72:Math.min(96,m.range*.78));
 state.p.x=500-d*.5;state.e.x=500+d*.5;
 if(options.ko)(side==='enemy'?state.p:state.e).hp=1;
 if(!FightCore.startNamed(state,id,side))throw Error('Cannot start '+id);
 return state;
}
function pairTick(n=1,input={}){
 const events=[];
 for(let i=0;i<n;i++){
   FightCore.step(state,1/120,input);
   events.push(...state.events);
   process();time+=1/120;
   ageSprites(1/120);
 }
 return events;
}
function pairFrame(){
 hud();scene();const snap=f=>({x:f.x,y:f.y,face:f.face,pose:f.pose,phase:f.phase,hp:f.hp});
 return {p:snap(state.p),e:snap(state.e),time:state.elapsed,status:state.status,paintedPair,stagedThrow,redrawPair,punchArt:window.FightPunch17?.last()??null,impact:sprites.filter(f=>f.shape==='bootPop'||f.shape==='parry').map(({shape,x,y})=>({shape,x,y}))};
}
if(location.hostname==='localhost'&&location.search==='?qa=1')window.FightQA={pairStart,pairTick,pairFrame,get state(){return state;},begin,attack:doAttack,input:move,get ready(){return intro<=0;},get reduced(){return reduced;},get renderLevel(){return renderLevel;},get layerFrames(){return groundLayers.frames;},get layerActive(){return groundLayers.active;},setLayerMode(v){groundLayers.setMode(v);},get rasterDraws(){return allRaster;},get unlocked(){return unlocked;}};
requestAnimationFrame(raf);
})();