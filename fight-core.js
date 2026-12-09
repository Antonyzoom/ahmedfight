/* АхмедФайт — frame-rate-independent offline arcade simulation. */
((root, factory) => {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FightCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const move = (label, startup, active, end, range, damage, stun, push, level, more = {}) =>
    Object.freeze({label, startup, active, end, range, damage, stun, push, level, ...more});
  const LINK_WINDOW=1.35, CHAIN_WINDOW=2.4, INPUT_WINDOW=1.25;
  const UPPER_CHORD=.060, UPPER_INPUT=.74, KNEE_SPEED=404;
  // Slow the visible turn by 12.5% without shifting the contact cel or total travel.
  const TURN_TEMPO=9/8;
  const WALK_CADENCE=[.0085,.0089,.0091,.0080];
  const GRAB_RETREAT_PAD=10;
  const JUMP_SPEED=410, GRAVITY=1150, LAND_TIME=.16, PASS_HEIGHT=38, TOSS_TIME=1.02, TOSS_IMPACT=.875;
  const moves = Object.freeze({
    jab:      move('Прямой',     .070, .075, .330,  86,  7, .23,  55, 'mid'),
    cross:    move('Двойка',     .090, .080, .365, 105,  9, .29, 100, 'mid', {lunge:90}),
    lowkick:  move('Лоу-кик',    .125, .090, .385, 116, 10, .29,  80, 'low'),
    kick:     move('Удар ногой', .143, .095, .400, 139, 12, .32, 155, 'mid'),
    uppercut: move('Апперкот',   .125, .090, .410, 103, 14, .44, 115, 'mid', {launch:290}),
    'jump-knee':move('Колено в прыжке',.199,.108,.610,118,16,.47,136,'high',{lunge:148}),
    spin:     move('Разворот',   .195*TURN_TEMPO, .090*TURN_TEMPO, .540*TURN_TEMPO, 151, 16, .43, 210, 'mid', {lunge:135/TURN_TEMPO}),
    roundkick: move('Удар ногой с разворота', .205*TURN_TEMPO, .105*TURN_TEMPO, .575*TURN_TEMPO, 156, 17, .43, 210, 'mid', {lunge:90/TURN_TEMPO}),
    throw:    move('Бросок',     .115, .085, 1.14, 100, 17, .40, 0, 'grab', {lunge:115}),
    heavy:    move('Тяжёлый',    .270, .115, .630, 114, 18, .42, 215, 'mid', {lunge:78}),
    sweep:    move('Подсечка',   .190, .110, .520, 134, 12, .37, 150, 'low'),
    chain:    move('Цепь',       .320, .105, .680, 154, 13, .33, 170, 'mid'),
    counter:  move('Контратака', .170, .090, .460, 103, 15, .41, 175, 'mid', {lunge:81})
  });
  const rivals = Object.freeze([
    {name:'Громила', hp:175, speed:168, preferred:90, wait:.35, colour:'#f6af65'},
    {name:'Цепник', hp:195, speed:190, preferred:120, wait:.31, colour:'#8be6ef'},
    {name:'Инспектор', hp:215, speed:219, preferred:99, wait:.25, colour:'#b6adff'}
  ]);
  const makeFighter = (name, x, hp, speed, face) => ({
    name, x, y:0, vy:0, vx:0, hp, maxHp:hp, speed, face, pose:'idle', phase:0,
    attack:null, queue:null, lock:0, stun:0, guard:false, low:false, guardTimer:0, combo:0,
    comboTime:0, reaction:null, ritual:0, next:'', nextDelay:0, wasUp:false,
    chainInputs:[], second:null, handLink:0, jumpUntil:-1, jumpDir:0, jumpIntent:0, airMove:0, landing:0, toss:null, sceneFall:null, fallFace:0,
  });
  function create(stageIndex = 0, options = {}) {
    const index = clamp(Math.trunc(Number(stageIndex) || 0),0,rivals.length-1);
    const enemy = rivals[index];
    return {p:makeFighter('Ахмедыч',290,225,249,1),
      e:makeFighter(enemy.name,710,enemy.hp,enemy.speed,-1), rival:enemy, index,
      time:90, elapsed:0, status:'fighting', events:[], cpu:options.cpu !== false,
      rng:(Number(options.seed) >>> 0) || 672804213+index*13639, aiTime:.52, aiGuard:0, aiRetreat:0};
  }
  const grounded = f => f.y <= .1 && f.vy <= 0;
  const groundOnly = id => ['throw','lowkick','uppercut','sweep'].includes(id);
  const toward = (f, input) => !!input[f.face === 1 ? 'right' : 'left'];
  const away = (f, input) => !!input[f.face === 1 ? 'left' : 'right'];
  const event = (s,type,x,y,kind,damage=0,extra={}) => (s.events.push({type,x,y,kind,damage,...extra}));
  function random(s) {
    s.rng = (Math.imul(s.rng,1664525) + 1013904223) >>> 0; return s.rng / 4294967296;
  }
  function choose(f, key, input) {
    if(key==='a'&&input.down)return 'uppercut';
    if(key==='b'&&!input.down&&(input.up||!grounded(f)))return 'jump-knee';
    if(!grounded(f))return key==='a'?'jab':key==='b'?'kick':'throw';
    if (key === 'a') return input.down || input.up ? 'uppercut' :
      (f.attack?.id === 'jab' || (!f.attack && f.handLink>0) ? 'cross' : 'jab');
    if (key === 'b') return input.down ? 'lowkick' :
      (away(f,input) ? 'roundkick' : input.up || toward(f,input) || (f.combo >= 2 && f.comboTime > 0) ? 'spin' : 'kick');
    return 'throw';
  }
  const risingAttack=id=>id==='uppercut'||id==='jump-knee';
  function faceRising(s,f,id){
    const dx=(f===s.p?s.e.x:s.p.x)-f.x;
    if(risingAttack(id)&&grounded(f)&&Math.abs(dx)>3)f.face=Math.sign(dx);
  }
  function begin(s,f,id) {
    const data = moves[id];
    if (!data || f.stun > 0 || f.hp === 0) return false;
    faceRising(s,f,id);
    f.attack={id,t:0,landed:false,checked:false};
    if(id==='throw'&&f===s.p){
      const other=s.e, gap=other.x-f.x;
      // C should face the actual rival even on the first tick after crossing.
      if(grounded(f)&&Math.abs(gap)>3)f.face=Math.sign(gap);
      f.attack.nearAtStart=grounded(f)&&grounded(other)&&!other.sceneFall&&Math.abs(gap)<=data.range;
    }
    f.handLink=id==='jab'?.65:0;
    f.guard=false; f.low=false; f.pose=id; f.phase=0;
    if(id==='jump-knee'){
      if(grounded(f))f.vy=KNEE_SPEED;
      else if(f.y<62)f.vy=Math.max(f.vy,Math.min(160,Math.sqrt(2*GRAVITY*(72-f.y))));
      f.airMove=0;
      f.landing=0;f.jumpUntil=-1;f.jumpIntent=0;
    }
    event(s,'attack',f.x,f.y+75,id,0,{side:f===s.p?'player':'enemy'});
    if (id === 'chain') event(s,'chain',f.x,f.y+75,id,0,{side:f===s.p?'player':'enemy'});
    return true;
  }
  function resetInput(s) {
    if(!s)return;
    const f=s.p; f.queue=f.second=null; f.chainInputs.length=0; f.jumpUntil=-1; f.jumpIntent=0;
  }
  function queueMove(f,entry) {
    if(!f.queue)f.queue=entry;
    else f.second=entry;
  }
  function popMove(f) {
    const entry=f.queue; f.queue=f.second; f.second=null; return entry;
  }
  function requestJump(s,input={}) {
    if(s?.status==='fighting'){
      s.p.jumpUntil=s.elapsed+.16;
      s.p.jumpIntent=Number(!!input.right)-Number(!!input.left);
    }
  }
  function attack(s, key, input = {}) {
    if (s.status !== 'fighting' || (key !== 'a' && key !== 'b' && key !== 'c')) return false;
    const f=s.p;
    if (f.stun > .17) return false;
    const at=s.elapsed, tail=f.chainInputs;
    if(tail.length&&at-tail.at(-1).at>LINK_WINDOW)tail.length=0;
    const dx=s.e.x-f.x;
    const intoGrab=key==='c'&&!!input[(Math.abs(dx)>3?Math.sign(dx):f.face)>0?'right':'left'];
    if(key==='c')tail.length=0;
    else {tail.push({key,at});if(tail.length>3)tail.shift();}
    const dir={up:!!input.up,down:!!input.down,left:!!input.left,right:!!input.right};
    const classic=key==='b'&&tail.length===3&&tail[0].key==='a'&&tail[1].key==='a'&&at-tail[0].at<=CHAIN_WINDOW;
    const named=classic&&!Object.values(dir).some(Boolean)&&grounded(f)?'spin':null;
    if(f.attack || f.stun > 0 || f.lock > 0 || (!grounded(f)&&(key==='c'||(key==='a'&&dir.down)))) {
      const entry={key,input:dir,at,named};
      if(intoGrab){f.queue=entry;f.second=null;}else queueMove(f,entry);
      return true;
    }
    const chordable=key==='a'&&!dir.up&&!dir.down&&grounded(f);
    const ok=begin(s,f,named||choose(f,key,dir));
    if(ok&&chordable)f.attack.upperChord=true;
    return ok;
  }
  // Accept a slightly late Down without holding up ordinary A presses.
  function requestUppercutChord(s){
    if(s?.status!=='fighting')return false;
    const f=s.p,q=f.second||f.queue;
    if(q?.key==='a'&&!q.named&&!q.input.down&&!q.input.up&&s.elapsed-q.at<=UPPER_CHORD){
      q.input.down=true;
      return true;
    }
    const a=f.attack;
    if(!a?.upperChord||a.checked||a.t>UPPER_CHORD||!grounded(f)||f.toss||f.stun)return false;
    faceRising(s,f,'uppercut');
    f.attack={id:'uppercut',t:a.t,landed:false,checked:false};f.handLink=0;
    f.jumpUntil=-1;f.jumpIntent=0;f.pose='uppercut';f.phase=a.t/moves.uppercut.end;
    const last=s.events.at(-1);
    if(last?.type==='attack'&&last.kind===a.id&&last.side==='player')s.events.pop();
    event(s,'attack',f.x,f.y+75,'uppercut',0,{side:'player'});
    return true;
  }
  function requestCombo(s) {
    if(s?.status!=='fighting') return false;
    const f=s.p;
    if(f.attack||f.queue||f.toss||f.stun||f.lock||!grounded(f)) return false;
    if(!begin(s,f,'jab'))return false;
    resetInput(s);
    f.queue={named:'cross',at:s.elapsed};
    f.second={named:'spin',at:s.elapsed};
    return true;
  }
  function clearMotion(f) {
    f.attack=f.queue=f.second=null; f.toss=null; f.sceneFall=null; f.guard=false; f.low=false; f.pose='idle'; f.phase=0;
  }
  function endFight(s,status) {
    if (s.status !== 'fighting') return;
    s.status=status;
    const a=status==='win'?s.p:s.e, b=status==='win'?s.e:s.p;
    const lead=a.attack&&['jab','cross','kick','spin','roundkick','uppercut','jump-knee'].includes(a.attack.id)?{...a.attack}:null;
    clearMotion(a);
    if(lead&&b.hp<=0){a.victoryLead=lead;a.pose=lead.id;a.phase=lead.t/moves[lead.id].end;a.vx=0;}
    else{a.pose='victory';a.y=a.vy=a.vx=0;}
    b.attack=b.queue=null; b.guard=false; b.low=false;
    if (!b.reaction&&!b.toss&&!b.sceneFall) {
      if(b.hp<=0)startSceneFall(b,'ko',.84,Math.sign(b.x-a.x)||1);
      else{clearMotion(b);b.pose='down';b.y=b.vy=b.vx=0;}
    }
    event(s,'ko',b.x,75,status,0,{side:status==='win'?'enemy':'player',timeout:b.hp>0&&s.time<=0});
  }
  const sideInput = (face, movingToward) => {
    const sign = movingToward ? face : -face; return sign===1 ? {right:true} : {left:true};
  };
  function cpu(s,dt) {
    if (!s.cpu) return {};
    const f=s.e, p=s.p, dist=Math.abs(p.x-f.x), rule=s.rival;
    s.aiGuard=Math.max(0,s.aiGuard-dt);
    s.aiRetreat=Math.max(0,s.aiRetreat-dt);
    // The final rival gets a real recovery window instead of burning it during the attack.
    if(s.index!==2||!f.attack)s.aiTime-=dt;
    if (f.attack || f.stun>0 || f.sceneFall) return {};
    const line = () => ({...sideInput(f.face,false),down:p.attack && moves[p.attack.id].level==='low'});
    if (s.aiGuard>0) return line();
    if (s.aiRetreat>0) return sideInput(f.face,false);
    if (s.aiTime>0) {
      if (dist > rule.preferred+31 && dist < 550) return sideInput(f.face,true);
      if (s.index===1 && dist < 85 && f.x>130 && f.x<870) return sideInput(f.face,false);
      return dist>550 ? sideInput(f.face,true) : {};
    }
    const roll=random(s);
    s.aiTime = rule.wait*(.60+random(s)*.90)+(1-f.hp/f.maxHp)*.02;
    if (p.attack && dist < 157 && p.attack.t < .20 &&
        roll < (s.index===0?.19:s.index===1?.37:.64) && moves[p.attack.id].level!=='grab') {
      s.aiGuard=.18+random(s)*.21; return line();
    }
    if (s.index===0) {
      if (dist < 71 && p.guard && roll < .36) begin(s,f,'throw');
      else if(dist < 105) begin(s,f,roll<.57?'heavy':roll<.79?'jab':'sweep');
      else if(dist < 137 && roll < .42) begin(s,f,'kick');
    } else if (s.index===1) {
      if (dist < 100 && roll < .43) begin(s,f,roll<.22?'sweep':'jab');
      else if (dist <= moves.chain.range && roll < .74) begin(s,f,'chain');
      else if (dist < 108 && f.x>137 && f.x<863) {s.aiRetreat=.23; return sideInput(f.face,false);}
    } else {
      if (dist < 69 && p.guard && roll < .29) begin(s,f,'throw');
      else if (dist < 106) begin(s,f,roll<.34?'counter':roll<.62?'cross':'sweep');
      else if (dist<149 && roll < .35) begin(s,f,'spin');
    }
    return f.attack ? {} : dist>rule.preferred-14 ? sideInput(f.face,true) : {};
  }
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  const mix=(a,b,t)=>a+(b-a)*t;
  const fallProfiles={
    uppercut:[146,61,13],'jump-knee':[151,86,14],ko:[26,26,7],
    jab:[16,21,4],cross:[27,38,7],kick:[39,56,9],roundkick:[48,65,11],spin:[51,69,11],
    sweep:[14,30,4],lowkick:[13,24,4],heavy:[35,53,8],chain:[28,48,7],counter:[33,49,8],
  };
  function startSceneFall(f,id,duration,direction){
    const [lift,travel,bounce]=fallProfiles[id]||fallProfiles.ko;
    f.fallFace=-direction;
    f.sceneFall={id,t:0,duration,direction,originY:f.y,originX:f.x,lift,travel,bounce,landed:false};
    f.vx=f.vy=0;f.stun=duration;
  }
  function advanceSceneFall(s,f,dt){
    const q=f.sceneFall, land=.70;
    q.t=Math.min(q.duration,q.t+dt);
    const t=q.t/q.duration, drift=1-(1-t)**2.1, p=clamp(t/land,0,1);
    f.x=clamp(q.originX+q.direction*q.travel*drift,41,959);
    const arc=risingAttack(q.id)?Math.sin(Math.PI*p)**.94:Math.sin(Math.PI*p)**1.25;
    const lift=risingAttack(q.id)?Math.min(q.lift,172-q.originY*.5):q.lift;
    f.y=t<land?Math.max(0,q.originY*(1-p)+lift*arc):
      t<.89?q.bounce*Math.sin(Math.PI*(t-land)/(.89-land))**1.2:0;
    f.phase=t;f.pose=f.reaction?.pose||'hit';f.stun=Math.max(0,q.duration-q.t);
    if(t>=land&&!q.landed){
      f.y=0;q.landed=true;event(s,'landing',f.x,0,q.id,0,{side:f===s.p?'enemy':'player',ground:true});
    }
    if(t>=1){
      f.sceneFall=null;f.y=f.vy=f.vx=0;f.phase=0;
      if(f.hp>0&&s.status==='fighting'){
        f.stun=.29;f.reaction={id:q.id,pose:'cinematic-rise',duration:f.stun};f.pose='cinematic-rise';
      }else{f.reaction=null;f.stun=0;f.pose='down';f.phase=1;}
    }
  }
  // Remap the clock, not the pose anchors: shorten the hold and give the
  // same shoulder-crossing drawing room to play at mobile refresh rates.
  const tossClock=[[0,0,1.3],[.12,.155,1.18],[.40,.44,1.24],[.46,.55,1.25],[.85,TOSS_IMPACT,.86],[1,1,.80]];
  function tossPhase(u){
    let i=1;while(i<tossClock.length-1&&u>tossClock[i][0])i++;
    const [x0,y0,m0]=tossClock[i-1],[x1,y1,m1]=tossClock[i],w=x1-x0,t=(u-x0)/w;
    const t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*y0+(t3-2*t2+t)*w*m0+(-2*t3+3*t2)*y1+(t3-t2)*w*m1;
  }
  function tickToss(s,f,dt){
    const q=f.toss, actor=q.player?s.p:s.e;
    q.t+=dt;
    const t=tossPhase(clamp(q.t/TOSS_TIME,0,1)), gather=smooth(t/.155), shift=smooth(t/.54);
    const lift=smooth((t-.155)/.285), roll=smooth((t-.55)/(TOSS_IMPACT-.55));
    actor.x=mix(q.actorStart,q.actorEnd,shift);
    const heldX=actor.x+q.face*(mix(67,26,lift)-5*smooth((t-.44)/.11));
    const rebound=clamp((t-TOSS_IMPACT)/(1-TOSS_IMPACT),0,1);
    f.x=clamp(mix(mix(q.from,heldX,gather),q.to,roll)-q.face*13*smooth(rebound),41,959);
    // Pause on the paired silhouette, not the whole game. A slight bob keeps the held frame alive.
    const top=167;
    f.y=t<.155?0:t<.44?top*lift:t<.55?top+2.5*Math.sin(Math.PI*(t-.44)/.11):
      t<TOSS_IMPACT?top*(1-((t-.55)/(TOSS_IMPACT-.55))**1.74):12*Math.sin(Math.PI*rebound)**1.24;
    if(t>=1)f.y=0;
    f.vy=f.vx=0;f.guard=f.low=false;f.pose='tossed';f.phase=t;
    actor.pose='grapple';actor.phase=t;
    if(actor.attack)actor.attack.t+=dt;
    if(t>=TOSS_IMPACT&&!q.impact){
      f.y=0;q.impact=true;f.hp=Math.max(0,f.hp-q.damage);
      event(s,'hit',f.x,0,'throw',q.damage,{side:q.player?'player':'enemy',combo:q.combo,ground:true});
    }
    if(t>=1){
      f.toss=null;f.phase=0;
      f.pose='slam-down';f.stun=moves.throw.stun;
      f.reaction={id:'throw',pose:'slam-down',duration:f.stun};
    }
  }
  function tickFighter(s,f,other,dt,input) {
    f.stun=Math.max(0,f.stun-dt);f.handLink=Math.max(0,f.handLink-dt);
    f.guardTimer=Math.max(0,f.guardTimer-dt);
    f.lock=Math.max(0,f.lock-dt);
    f.comboTime=Math.max(0,f.comboTime-dt);
    if(f.comboTime===0) f.combo=0;
    if(f.queue && s.elapsed-f.queue.at>(f.queue.key==='a'&&f.queue.input?.down?UPPER_INPUT:INPUT_WINDOW))popMove(f);
    f.landing=Math.max(0,f.landing-dt);
    const onGround=grounded(f);
    const diff=other.x-f.x;
    if(onGround && !f.attack && f.stun===0 && Math.abs(diff)>3) f.face=Math.sign(diff);
    const movement=Number(!!input.right)-Number(!!input.left);
    const newJump=input.up && !f.wasUp;
    f.wasUp=!!input.up;
    if(newJump&&!input.down){f.jumpUntil=s.elapsed+.16;f.jumpIntent=movement;}
    if(f.toss)return;
    if(f.sceneFall){advanceSceneFall(s,f,dt);return;}
    if(f.stun>0) {
      f.guard=false; f.low=false;
      if(f.reaction) { f.pose=f.reaction.pose; f.phase=clamp(1-f.stun/f.reaction.duration,0,1); }
      else { f.pose='hit'; f.phase=clamp(1-f.stun/.5,0,1); }
    } else if(f.attack) {
      f.reaction=null;
      const current=f.attack, m=moves[current.id];
      current.t+=dt; f.phase=clamp(current.t/m.end,0,1); f.pose=current.id;
      if(f===s.p&&current.id==='throw'&&!current.checked&&current.t<=m.startup+dt&&
         grounded(f)&&grounded(other)&&Math.abs(diff)>3&&Math.abs(diff)<=m.range)
        f.face=Math.sign(diff);
      if(m.lunge && (current.id!=='throw'||!current.checked) && current.t>m.startup*.4 && current.t<m.startup+m.active)
        f.x+=m.lunge*f.face*dt;
    } else {
      f.reaction=null;
      const nextId=f.queue&&(f.queue.named||choose(f,f.queue.key,f.queue.input));
      if (nextId && f.lock===0 && (onGround||!groundOnly(nextId))) {
        popMove(f); begin(s,f,nextId);
      } else {
        if(onGround && f.jumpUntil>=s.elapsed && !input.down && !f.lock) {
          f.vy=JUMP_SPEED; f.jumpUntil=-1; f.landing=0;
          f.airMove=movement||f.jumpIntent; f.jumpDir=f.airMove*f.face; f.jumpIntent=0;
        }
        const aerial=!onGround||f.vy>0;
        if(aerial&&movement)f.airMove=movement;
        f.guard=onGround && f.vy<=0 && away(f,input) && !input.up;
        f.low=onGround && f.vy<=0 && !!input.down;
        if(!f.lock && !f.low) f.x += (aerial?f.airMove*.86:movement)*f.speed*dt*(f.guard?.58:1);
        const nextPose = !onGround || f.vy>0 ? 'jump' :
          f.landing>0 && !f.low ? 'land' :
          f.guard && f.low ? 'block' : f.low ? 'crouch' :
          movement && !f.lock ? 'walk' : f.guard ? 'block' : 'idle';
        if(nextPose!==f.pose) f.phase=0;
        f.pose=nextPose;
        f.phase=nextPose==='jump' ? clamp((JUMP_SPEED-f.vy)/(2*JUMP_SPEED),0,1) :
          nextPose==='land' ? 1-f.landing/LAND_TIME :
          (f.phase+dt*(nextPose==='walk'?f.speed*(f.guard?.58:1)*WALK_CADENCE[f===s.p?0:s.index+1]:1.04))%1;
      }
    }
    if (!onGround || f.vy>0) {
      f.y=Math.max(0,f.y+f.vy*dt-.5*GRAVITY*dt*dt); f.vy-=GRAVITY*dt;
      if(f.y===0&&f.vy<0){f.vy=0;
        if(!f.attack&&!f.stun){f.landing=LAND_TIME;f.pose='land';f.phase=0;}
      }
    }
    f.x=clamp(f.x+f.vx*dt,41,959);
    f.vx*=Math.exp(-dt*8.0);
    if(Math.abs(f.vx)<2) f.vx=0;
  }
  function prepareHit(f,g) {
    const a=f.attack;
    if(!a || a.checked || g.toss || (g.sceneFall&&g.sceneFall.t>=g.sceneFall.duration*.34)) return null;
    const m=moves[a.id];
    if(a.t<m.startup || a.t>m.startup+m.active+.001) return null;
    const forward=(g.x-f.x)*f.face, dh=g.y-f.y;
    const below=a.id==='jump-knee'?-84:-78;
    const reachable=m.range+(a.id==='throw'&&a.nearAtStart?GRAB_RETREAT_PAD:0);
    if(forward < -16 || forward>reachable || dh < below || dh>(m.level==='low'?20:74)) return null;
    if(m.level==='grab' && (!grounded(g)||!grounded(f))) return null;
    if(g.low && f.y>29 && m.level==='mid' && !['uppercut','chain'].includes(a.id)) return null;
    return {f,g,a,m,blocked:g.guard && m.level!=='grab' &&
      (m.level!=='low'||g.low) && (m.level!=='high'||!g.low)};
  }
  function applyHit(s,hit) {
    const {f,g,a,m,blocked}=hit;
    a.checked=true; a.landed=!blocked;
    const side=f===s.p?'player':'enemy';
    const rising=a.id==='uppercut'||a.id==='jump-knee';
    const contactX=g.x-f.face*(rising?13:g.low?18:24);
    const contactY=g.y+(m.level==='low'?54:rising?(g===s.e?[177,185,180][s.index]:175):m.level==='high'?137:(a.id==='jab'||a.id==='cross')?151:112)-(g.low?23:0);
    if(blocked) {
      const damage=0;
      g.lock=Math.max(g.lock,.12);g.guardTimer=.17; g.vx+=m.push*f.face*.25;
      event(s,'block',contactX,contactY,a.id,damage,{side,contact:true});
      return;
    }
    f.combo+=1; f.comboTime=1.15;
    const damage=Math.max(3,Math.round(m.damage*(1-.09*Math.min(5,f.combo-1))));
    g.combo=g.comboTime=0;
    if(a.id!=='throw')g.hp=Math.max(0,g.hp-damage);
    if(g.reaction?.protected && a.id!=='throw'&&g.hp>0) {
      // A late follow-up may damage but never truncates the named reaction.
      event(s,'hit',contactX,contactY,a.id,damage,
        {side,contact:true,combo:f.combo,reaction:g.reaction.pose});
      return;
    }
    if(a.id==='throw') {
      // Only a valid short grab can use these few extra units: catch up with
      // a retreat that started during wind-up. No long-range grabs.
      const chase=clamp((g.x-f.x)*f.face-m.range,0,GRAB_RETREAT_PAD);
      f.x=clamp(f.x+chase*f.face,41,959);
      const travel=side==='player'?[112,129,127][s.index]:102;
      const to=clamp(f.x-f.face*travel,41,959), actorEnd=clamp(to+f.face*travel,41,959);g.sceneFall=null;
      g.fallFace=f.face;g.toss={from:g.x,to,face:f.face,t:0,player:f===s.p,actorStart:f.x,actorEnd,damage,combo:f.combo,impact:false};
      g.vx=g.vy=0;
    } else g.vx=f.face*m.push;
    g.stun=m.stun; g.guardTimer=0;g.guard=false; g.low=false; g.attack=null; g.queue=g.second=null; g.handLink=0; g.chainInputs.length=0; g.jumpUntil=-1; g.landing=0; g.pose='hit'; g.phase=0;
    if(m.launch&&!g.toss) {g.vy=m.launch; g.y=Math.max(g.y,1);}
    if(a.id==='roundkick') {
      g.reaction={id:a.id,pose:'stagger-kick',duration:m.stun};
      g.pose=g.reaction.pose;
    } else if(a.id!=='throw'&&g.hp>0){
      const shape=m.level==='low'?'low':m.launch?'lift':m.push>=145?'heavy':'mid';
      g.reaction={id:a.id,pose:'recoil-'+shape,duration:m.stun};
      g.pose=g.reaction.pose;
    } else g.reaction=null;
    if(a.id==='throw'){
      f.pose='grapple';f.phase=0;g.pose='tossed';g.phase=0;
      event(s,'grab',g.x,89,a.id,0,{side});return;
    }
    if(a.id==='uppercut'||a.id==='jump-knee'){
      startSceneFall(g,a.id,a.id==='uppercut'?1.16:1.15,f.face);
      if(g.reaction)g.reaction.protected=true;
    }
    // A finishing hit always completes its knockdown, even if it had a standing recoil.
    if(g.hp<=0&&!g.sceneFall)startSceneFall(g,a.id,.84,f.face);
    event(s,'hit',contactX,contactY,a.id,damage,
      {side,contact:true,combo:f.combo,reaction:g.reaction?.pose,...(rising?{launched:true}:{})});
  }
  function finishAttack(s,f) {
    const a=f.attack;
    if(!a) return;
    const m=moves[a.id];
    if (f.queue && a.id!=='throw') {
      const q=f.queue, ready=a.landed&&a.t>=Math.max(m.startup+m.active*.70,m.end*.55)&&f.combo<6;
      const id=q.named||choose(f,q.key,q.input);
      if(ready&&(grounded(f)||!groundOnly(id))){popMove(f); if(begin(s,f,id))return;}
    }
    if(a.t>=m.end) {
      if(!a.checked) event(s,'whiff',f.x,f.y+75,a.id,0,{side:f===s.p?'player':'enemy'});
      f.attack=null; f.pose='idle'; f.phase=0;
      if(f===s.e&&s.cpu)s.aiTime=Math.max(s.aiTime,.25+.025*s.index);
    }
  }
  function tick(s,dt,input) {
    s.elapsed+=dt; s.time=Math.max(0,s.time-dt);
    const latched=s.p.toss?s.p:s.e.toss?s.e:null;
    if(latched){
      tickToss(s,latched,dt);
      // Resolve KO and timeout after the paired animation has completed.
      if(!latched.toss&&(s.e.hp<=0||s.p.hp<=0||s.time<=0)){
        const win=s.p.hp>0&&(s.e.hp<=0||s.p.hp/s.p.maxHp>=s.e.hp/s.e.maxHp);
        endFight(s,win?'win':'lose');
      }
      return;
    }
    const cpuInput=cpu(s,dt);
    tickFighter(s,s.p,s.e,dt,input);
    tickFighter(s,s.e,s.p,dt,cpuInput);
    let diff=s.e.x-s.p.x;
    if(!s.p.toss&&!s.e.toss&&Math.abs(diff)<47 && Math.abs(s.e.y-s.p.y)<PASS_HEIGHT) {
      const side=diff===0?s.p.face:Math.sign(diff), push=(47-Math.abs(diff))/2;
      s.p.x=clamp(s.p.x-side*push,41,959); s.e.x=clamp(s.e.x+side*push,41,959);
      diff=s.e.x-s.p.x;
      if(Math.abs(diff)<47) {
        if(s.p.x===41 || s.p.x===959) s.e.x=clamp(s.p.x+side*47,41,959);
        else if(s.e.x===41 || s.e.x===959) s.p.x=clamp(s.e.x-side*47,41,959);
      }
    }
    const pHit=prepareHit(s.p,s.e), eHit=prepareHit(s.e,s.p);
    if(pHit?.m.level==='grab')applyHit(s,pHit);
    else if(eHit?.m.level==='grab')applyHit(s,eHit);
    else { if(pHit)applyHit(s,pHit); if(eHit)applyHit(s,eHit); }
    if(s.p.toss||s.e.toss)return;
    if (s.e.hp<=0 || s.p.hp<=0 || s.time<=0) {
      const win=s.e.hp<=0 && s.p.hp>0 || s.p.hp>0 && s.time<=0 && s.p.hp/s.p.maxHp >= s.e.hp/s.e.maxHp;
      endFight(s,win?'win':'lose'); return;
    }
    finishAttack(s,s.p); finishAttack(s,s.e);
    if(s.events.length>96)s.events.splice(0,s.events.length-96);
  }
  function step(s, dtSeconds, input={}) {
    if(!Number.isFinite(dtSeconds) || dtSeconds<=0) return s;
    let left=Math.min(dtSeconds,.125);
    while(left>1e-8 && s.status==='fighting') {
      const dt=Math.min(left,1/120); tick(s,dt,input); left-=dt;
    }
    if(s.status!=='fighting') {
      for(const f of [s.p,s.e]) {
        if(f.victoryLead){
          const q=f.victoryLead, dt=Math.min(.125,dtSeconds),done=moves[q.id].end;
          q.t+=dt;f.phase=Math.min(1,q.t/done);
          if(f.y>0||f.vy>0){f.y=Math.max(0,f.y+f.vy*dt-.5*GRAVITY*dt*dt);f.vy-=GRAVITY*dt;}
          if(q.t>=done&&f.y<=.1){f.victoryLead=null;f.pose='victory';f.phase=0;f.y=f.vy=0;}
        }else if(f.toss)tickToss(s,f,Math.min(.125,dtSeconds));
        else if(f.sceneFall)advanceSceneFall(s,f,Math.min(.125,dtSeconds));
        else if(f.hp===0&&f.pose==='hit'&&f.y>0){
          const dt=Math.min(.125,dtSeconds);f.y=Math.max(0,f.y+f.vy*dt);f.vy-=GRAVITY*dt;
          f.x=clamp(f.x+f.vx*dt,41,959);f.vx*=Math.exp(-dt*8);
          if(f.y===0){f.pose='down';f.phase=0;f.vx=f.vy=0;}
        } else if(f.reaction) {
          const dt=Math.min(.125,dtSeconds);
          f.stun=Math.max(0,f.stun-dt);
          f.phase=clamp(1-f.stun/f.reaction.duration,0,1);
          f.x=clamp(f.x+f.vx*dt,41,959);f.vx*=Math.exp(-dt*8);
          if(f.y>0||f.vy>0){f.y=Math.max(0,f.y+f.vy*dt);f.vy-=1035*dt;if(f.y===0&&f.vy<0)f.vy=0;}
          if(f.stun===0){const flat=f.pose==='slam-down';f.reaction=null;f.pose='down';f.phase=flat?1:0;f.y=f.vy=f.vx=0;}
        } else f.phase=clamp(f.phase+dtSeconds*(f.pose==='down'?2:1),0,1);
      }
    }
    return s;
  }
  const qa=(typeof module!=='undefined'&&module.exports)||(globalThis.location?.hostname==='localhost'&&globalThis.location.search==='?qa=1');
  const startNamed=(s,id,side='player')=>begin(s,side==='enemy'?s.e:s.p,id);
  return Object.freeze({create,step,attack,requestCombo,resetInput,requestJump,requestUppercutChord,moves,rivals,...(qa?{startNamed}:{})});
});

