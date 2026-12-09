/* АхмедФайт: original, procedural arcade mix. No network requests. */
(function(g){
 'use strict';
 const AudioContext=g.AudioContext||g.webkitAudioContext;
 let ctx, master, musicGain, fxGain, noise, enabled=true, wanted=false, clock=null, next=0, step=0;
 try { enabled=g.localStorage.getItem('ahmed-fight-muted')!=='1'; } catch(_) {}
 function remember(){try{g.localStorage.setItem('ahmed-fight-muted',enabled?'0':'1');}catch(_){}}
 function setup(){
   if(ctx||!AudioContext)return;
   try{
    ctx=new AudioContext({latencyHint:'interactive'});
    master=ctx.createGain(); fxGain=ctx.createGain(); musicGain=ctx.createGain();
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-16; limiter.knee.value=22; limiter.ratio.value=5; limiter.attack.value=.005; limiter.release.value=.15;
    master.gain.value=enabled?.71:0; fxGain.gain.value=.62; musicGain.gain.value=.22;
    fxGain.connect(master); musicGain.connect(master); master.connect(limiter); limiter.connect(ctx.destination);
    noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.52),ctx.sampleRate);
    const data=noise.getChannelData(0); let rng=9876543;
    for(let i=0;i<data.length;i++){rng=(Math.imul(rng,1664525)+1013904223)|0; data[i]=(rng>>>0)/2147483648-1;}
   }catch(_){ctx=null;}
 }
 function unlock(){
   setup();
   if(ctx&&enabled&&ctx.state!=='running')ctx.resume().catch(()=>{});
   if(enabled&&wanted)startMusic();
 }
 function env(node,start,sec,vol,attack=.011){
   const gain=ctx.createGain(), peak=start+Math.min(attack,sec*.35);
   gain.gain.setValueAtTime(.0001,start);
   gain.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),peak);
   gain.gain.exponentialRampToValueAtTime(.0001,start+sec);
   node.connect(gain); return gain;
 }
 function tone(type,start,sec,freq,end,vol,out=fxGain,filterFreq=0){
   if(!ctx)return;
   const o=ctx.createOscillator(); o.type=type;
   o.frequency.setValueAtTime(freq,start);
   if(end&&end!==freq)o.frequency.exponentialRampToValueAtTime(end,start+sec*.87);
   let source=o;
   if(filterFreq){const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=filterFreq;o.connect(lp);source=lp;}
   const gain=env(source,start,sec,vol); gain.connect(out); o.start(start); o.stop(start+sec+.015);
 }
 function hiss(start,sec,hz,to,vol,out=fxGain,q=.8){
   if(!ctx||!noise)return;
   const s=ctx.createBufferSource(),bp=ctx.createBiquadFilter();s.buffer=noise;
   bp.type='bandpass';bp.Q.value=q;
   bp.frequency.setValueAtTime(hz,start); bp.frequency.exponentialRampToValueAtTime(to,start+sec*.86);
   s.connect(bp); env(bp,start,sec,vol,.006).connect(out);
   s.start(start,Math.random()*.06,Math.min(sec+.01,.44));
 }
 function play(kind){
   if(!enabled)return;
   setup();
   if(!ctx||ctx.state!=='running')return;
   const t=ctx.currentTime+.006;
   switch(kind){
    case 'uppercut': tone('triangle',t,.14,255,91,.38); hiss(t,.19,1640,395,.22); break;
    case 'hit': tone('triangle',t,.16,140,43,.48); hiss(t,.115,1200,410,.45); break;
    case 'block': tone('triangle',t,.105,830,555,.32); hiss(t,.11,3100,1000,.25,fxGain,2.2); break;
    case 'swing': hiss(t,.135,600,2300,.155); break;
    case 'throw': tone('sine',t,.29,121,37,.58); hiss(t,.31,1130,190,.33); break;
    case 'chain': for(let i=0;i<4;i++){tone('triangle',t+i*.022,.088,900+i*163,554,.18);hiss(t+i*.021,.088,2500+i*320,1700,.16,fxGain,3.8);}break;
    case 'fire': hiss(t,.30,1800,390,.37); tone('sawtooth',t,.24,137,45,.32,fxGain,910); break;
    case 'lowblow': tone('triangle',t,.095,320,192,.29);tone('sine',t+.055,.16,525,175,.21);break;
    case 'overhead': tone('sine',t,.33,143,34,.48);hiss(t+.01,.23,990,174,.31);break;
    case 'frost': for(let i=0;i<4;i++){tone('triangle',t+i*.023,.15,780+190*i,630+100*i,.16);hiss(t+i*.023,.095,3700,2600,.11,fxGain,2.1);}break;
    case 'tempest': hiss(t,.37,510,2600,.31);tone('triangle',t,.29,60,205,.27);break;
    case 'burst': tone('sawtooth',t,.26,302,51,.23,fxGain,1430);hiss(t,.33,3400,240,.42);tone('triangle',t+.076,.24,161,53,.34);break;
    case 'ko': tone('triangle',t,.42,139,35,.60);hiss(t,.27,1650,180,.45);tone('sine',t+.1,.32,75,31,.32);break;
    case 'start': [196,294,392].forEach((f,i)=>tone('triangle',t+i*.065,.29,f,f*.985,.27));break;
    default: break;
   }
 }
 const bpm=113, beat=60/bpm, bass=[43,43,43,43,46,46,41,41,43,43,43,43,39,39,41,41];
 const theme=[67,0,74,0,70,0,72,0,67,0,65,0,63,0,65,0];
 const hz=n=>440*Math.pow(2,(n-69)/12);
 function pump(){
   if(!ctx||ctx.state!=='running'||!enabled||!wanted||g.document&&document.hidden)return;
   if(next<ctx.currentTime-.05)next=ctx.currentTime+.035;
   while(next<ctx.currentTime+.16){
     const n=step%16, f=hz(bass[n]);
     if(n%4===0||n===10||n===15){
       tone('sine',next,.22,132,42,.49,musicGain);
       tone('sawtooth',next+.025,beat*.68,f,f*.97,.32,musicGain,320);
     }
     if(n%8===4){hiss(next,.14,1400,800,.29,musicGain);tone('triangle',next,.123,185,115,.17,musicGain);}
     if(n%2===0||n===7||n===13||n===15)hiss(next,.047,7600,3900,n%4===0?.12:.17,musicGain,1.1);
     if(theme[n]){
       const m=hz(theme[n]);
       tone('triangle',next+.018,.25,m,m*.99,.13,musicGain);
       tone('sine',next+.19,.24,m,m,.042,musicGain);
     }
     step++; next+=beat/4;
   }
 }
 function startMusic(){
   if(clock!=null||!enabled||!wanted)return;
   setup(); if(!ctx)return;
   musicGain.gain.cancelScheduledValues(ctx.currentTime);
   musicGain.gain.setTargetAtTime(.22,ctx.currentTime,.06);
   next=ctx.currentTime+.035;clock=g.setInterval(pump,52);pump();
 }
 function stopMusic(){
   if(clock!=null){g.clearInterval(clock);clock=null;}
   if(ctx&&musicGain){musicGain.gain.cancelScheduledValues(ctx.currentTime);musicGain.gain.setTargetAtTime(.0001,ctx.currentTime,.034);}
 }
 function music(on){wanted=!!on;if(wanted&&enabled)startMusic();else stopMusic();}
 function toggle(){
   enabled=!enabled;remember();
   if(enabled)unlock();else{stopMusic();}
   if(ctx&&master)master.gain.setTargetAtTime(enabled?.71:.0001,ctx.currentTime,.033);
   return enabled;
 }
 if(g.document)document.addEventListener('visibilitychange',()=>{
   if(document.hidden){stopMusic();}
   else if(enabled&&wanted)startMusic();
 });
 g.FightAudio={unlock,play,toggle,music,enabled:()=>enabled};
})(typeof window!=='undefined'?window:globalThis);
