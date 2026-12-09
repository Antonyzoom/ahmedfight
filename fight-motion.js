/* Animation curves only. No inputs, collision, or combat timing are changed. */
((host,factory)=>{const a=factory();if(typeof module!=='undefined'&&module.exports)module.exports=a;host.FightMotion=a;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const rad=x=>x*Math.PI/180;
// Lead at hips, then belt / ribs, shoulder line, and only then the face.
const arcs={
 jab:[7,7,21,-4,1],cross:[9,10,35,-7,3],kick:[-7,1,39,9,1],
 lowkick:[-4,9,30,3,7],uppercut:[-12,7,33,-13,1],'jump-knee':[-9,-10,27,-11,0],
 spin:[4,10,61,-15,4],roundkick:[-5,13,64,-15,5],throw:[22,16,46,-7,13],burst:[-4,10,31,2,3],
 fire:[10,13,39,-6,6],lowblow:[12,19,24,-3,14],overhead:[13,21,30,5,12],
 frost:[14,8,25,-6,7],tempest:[4,14,54,-8,4],heavy:[9,17,34,-8,7],
 sweep:[15,13,43,4,12],chain:[7,6,40,-9,4],counter:[10,11,26,-6,4]
};
function strikePeak(p,m){return m?clamp((m.startup+.021)/m.end,.22,.52):.53;}
function actionArc(t,peak,lag=0){
 const a=clamp(t-lag*Math.sin(Math.PI*t),0,1),k=peak*.55,r=peak+.13;
 if(a<k)return -.52*ease(a/k);
 if(a<peak)return lerp(-.52,1,ease((a-k)/(peak-k)));
 if(a<r)return lerp(1,.72,ease((a-peak)/(r-peak)));
 return .72*(1-ease((a-r)/(1-r)));
}
function remap(p,t,m){
 if(!m)return t;
 const peak=strikePeak(p,m),wind=peak*.55,hold=peak+.11;
 if(t<=wind)return .19*t/wind;
 if(t<=peak)return lerp(.19,.53,(t-wind)/(peak-wind));
 if(t<=hold)return lerp(.53,.60,(t-peak)/(hold-peak));
 return lerp(.60,1,(t-hold)/(1-hold));
}
// Relative-to-neutral 2D rig keyframes for a painted arcade jump. The stage
// position comes from the game physics; these values only animate the sprite.
const flight=[
 // t, hips xy, rear knee xy/foot xy, front knee xy/foot xy, rear arm xy, front arm xy
 [0,     0,0,    0,0,0,0,       0,0,0,0,       0,0, 0,0],
 [.12,   0,-4,   3,-4,-1,-1,   -2,-5,2,-1,    -3,-7,4,-8],
 [.35,   2,-1,  18,-20,14,-23, -8,-31,-2,-26,  -3,-12,7,-18],
 [.52,   3, 0,  26,-31,20,-33,  19,-48,19,-46,   -9,-10,14,-26],
 [.72,   3, 0,  15,-16,14,-18, -1,-26,8,-23,   7,-4,8,-9],
 [.88,   1, 0,   7,-4, 8,-6,   -1,-3, 4,-6,    6,-2,4,-3],
 [1,      0, 0,   2, 1, 2, 0,    1, 1, 2, 0,    2, 0,2, 0]
];
const landing=[
 [0,     0,0,    2,1,2,0,   1,1,2,0,    2,0,2,0],
 [.31,   2,13,   7,6,2,0,   8,6,2,0,    4,4,7,7],
 [.66,   1,6,    3,3,1,0,   4,3,1,0,    1,2,4,4],
 [1,     0,0,    0,0,0,0,   0,0,0,0,    0,0,0,0]
];
function keyframe(frames,t){
 let i=1;while(i<frames.length-1&&t>frames[i][0])i++;
 const a=frames[i-1],b=frames[i],delta=b[0]-a[0],x=clamp((t-a[0])/delta,0,1);
 const A=frames[Math.max(0,i-2)],B=frames[Math.min(frames.length-1,i+1)];
 return a.slice(1).map((u,n)=>{
  n++;const v=b[n], dm=(v-A[n])/Math.max(delta,b[0]-A[0])*delta,dp=(B[n]-u)/Math.max(delta,B[0]-a[0])*delta;
  const start=i===1?0:dm,end=i===frames.length-1?0:dp;
  const x2=x*x,x3=x2*x;
  return clamp((2*x3-3*x2+1)*u+(x3-2*x2+x)*start+(-2*x3+3*x2)*v+(x3-x2)*end,Math.min(u,v)-.35,Math.max(u,v)+.35);
 });
}
function airJoints(base,p,t,k=0,dir=0){
 const airborne=p==='jump', z=base.slice(), v=keyframe(airborne?flight:landing,clamp(t,0,1));
 const scale=[1,.94,1.08,.87][k]??1, bell=Math.sin(Math.PI*t)**2;
 const lead=dir===0?0:dir*(airborne?bell*5:bell*2);
 const offsets=[[0,0,1],[6,2,3],[8,4,5],[10,6,7],[12,8,9],[14,10,11],[16,10,11],[18,12,13],[20,12,13]];
 for(const [joint,x,y] of offsets){
  const wrist=joint===16||joint===20, s=scale*(wrist?1.13:1);
  z[joint]+=v[x]*s;z[joint+1]+=v[y]*s;
 }
 z[0]+=lead*.48;z[2]+=z[0]-base[0]+lead*.60;z[3]+=(z[1]-base[1])*.8;
 z[4]+=z[2]-base[2];z[5]+=(z[1]-base[1])*.75;
 if(airborne){
  z[6]+=lead*.64;z[8]+=lead;z[10]+=lead*.9;z[12]+=lead*1.30;
  z[14]+=lead*.26;z[16]+=lead*.36;z[18]+=lead*.44;z[20]+=lead*.60;
 }
 return z;
}
function roundTurn(t,m){
 const f=globalThis.FightAction?.roundPhases(m)||{coilAt:.18,chamberAt:.27,contact:.35,hold:.54,retrace:.71,done:.96};
 const before=ease(t/(f.chamberAt*.83))*(1-ease((t-f.chamberAt)/(f.contact-f.chamberAt)));
 const after=ease((t-f.hold)/(f.retrace-f.hold))*(1-ease((t-f.retrace)/(f.done-f.retrace)));
 return Math.max(before,after*.64);
}
const recoil=[
 // Pelvis, ribs, head, rear & front knee/ankle, rear & front elbow/wrist (x,y).
 [0,    0,0,    0,0,   0,0,     0,0,0,0,      0,0,0,0,       0,0,0,0,        0,0,0,0],
 [.14, -3,4,  -11,6, -13,6,   -2,2,0,0,     -8,8,0,0,     -9,2,-14,7,    -11,9,-21,18],
 [.38,-10,8,  -15,8, -20,4,   -9,9,0,0,    -13,2,-9,-8,   -16,5,-21,9,     -2,7,-4,4],
 [.57, -5,9,   -9,8, -10,7,    1,9,0,0,     -4,7,-4,0,     -8,4,-10,7,      3,8,4,6],
 [.77, -2,4,   -4,4,  -7,5,    1,3,0,0,      2,1,0,0,      -3,3,-4,4,       1,4,4,3],
 [1,    0,0,    0,0,   0,0,     0,0,0,0,      0,0,0,0,       0,0,0,0,        0,0,0,0]
];
function recoilJoints(base,t,k=0){
 const person=[[1,.94,1],[.96,1.10,.79],[1.11,.88,1.15],[.78,1.23,.86]][k]||[1,1,1];
 const pose=keyframe(recoil,clamp(t,0,1));
 return base.map((v,i)=>v+pose[i]*person[i<6?0:i<14?1:2]);
}
// A clean body hit breaks the guard. Weight transfers to the back boot
// before the front boot catches up; the arms recover on different beats.
const openImpact=[
 [0, 0,0, 0,0, 0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
 [.09, -5,4, -11,2, -15,0, -4,4,-3,0, -1,3,0,0, -11,4,-19,17, 0,6,-6,16],
 [.22, -9,8, -18,7, -25,4, -10,7,-12,-6, -6,9,0,0, -15,7,-37,24, -4,14,-26,34],
 [.40, -7,10, -13,10, -15,6, -12,9,-16,0, -9,13,-2,0, -10,13,-32,37,  1,16,-14,44],
 [.59, -4,6, -7,10, -8,12, -9,6,-11,0, -3,7,-8,-8, -5,10,-16,27,  3,11,-7,31],
 [.80, -1,3, -1,4, -1,4, -3,4,-3,0, -3,5,-3,-5, 1,4,-4,12,  2,3,1,7],
 [1, 0,0, 0,0, 0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0]
];
function impactJoints(base,t,k=0){
 const z=keyframe(openImpact,clamp(t,0,1));
 const scale=[[.95,.96,.96],[1.04,1.02,1],[.98,1.14,1.08],[1.14,.91,.94]][k]??[1,1,1];
 return base.map((v,i)=>v+z[i]*scale[i<6?0:i<14?1:2]);
}
function pairedRecoil(base,p,t,k=0){
  if(p==='recoil-impact')return impactJoints(base,t,k);
  if(p==='recoil-block'){
   const f=ease(t/.18)*(1-ease((t-.18)/.82)),z=base.slice();
   z[0]-=3*f;z[1]+=5*f;z[2]-=4*f;z[3]+=7*f;z[4]-=6*f;z[5]+=7*f;
   z[6]-=3*f;z[7]+=6*f;z[10]+=3*f;z[11]+=6*f;
   z[14]+=4*f;z[15]-=3*f;z[16]+=10*f;z[17]-=9*f;
   z[18]+=5*f;z[19]-=2*f;z[20]-=3*f;z[21]-=7*f;
   return z;
  }
  const u=ease(t/.18)*(1-ease((t-.18)/.77)), follow=ease((t-.1)/.23)*(1-ease((t-.36)/.64));
  const person=[1,1.08,.94,1.15][k]??1, high=p==='recoil-lift', low=p==='recoil-low', block=p==='recoil-block';
  const power=p==='recoil-heavy'?1.16:high?1.09:low?.92:block?.58:.76;
  const z=recoilJoints(base,t,k).map((v,i)=>base[i]+(v-base[i])*power);
  const x=low?8:high?-7:-2,y=low?17:high?-12:block?5:3;
  z[0]+=x*u;z[1]+=y*u*person*.6;z[2]+=x*1.68*u;z[3]+=y*u;
  z[4]+=x*1.95*u;z[5]+=(low?12:-9)*follow;
  z[6]+=(low?13:-4)*u;z[7]+=(low?12:5)*u;
  z[10]+=(high?0:8)*u;z[11]+=(low?16:6)*u;
  if(high){z[8]+=8*follow;z[9]-=19*follow;z[12]+=19*follow;z[13]-=16*follow;}
  z[14]+=4*u;z[15]+=(low?23:-12)*u;z[16]+=(block?13:5)*u;z[17]+=(low?25:-19)*u;
  z[18]+=(block?16:-5)*u;z[19]+=(low?16:-7)*u;z[20]+=(block?17:-6)*u;z[21]+=(low?22:-18)*u;
  return z;
}
function sample(p,t,k=0,m,dir=0){
 t=clamp(t,0,1);
 let pelvis=0,ribs=0,yaw=0,neck=0,dip=0,fall=0;
 const t2=t*Math.PI*2;
 if(p==='roundkick'||p==='spin'){
  const f=globalThis.FightAction?.roundPhases(m)||{coilAt:.18,chamberAt:.27,contact:.35,hold:.54,retrace:.71,done:.96};
  const u=(a,b)=>ease((t-a)/(b-a));
  const wind=u(0,f.coilAt)*(1-u(f.coilAt,f.contact));
  const hipLead=u(f.coilAt*.84,f.contact)*(1-u(f.hold,f.retrace));
  const follow=u(f.chamberAt,f.contact)*(1-u(f.hold,f.done));
  const late=u(f.contact,f.contact+.075)*(1-u(f.retrace,f.done));
  pelvis=-11*wind-9*hipLead+4*late;
  ribs=9*wind-6*hipLead-8*late;
  yaw=-52*wind+48*hipLead-17*late;
  neck=17*wind-13*follow+7*late;
  dip=2.7*wind+2.6*late;
 }else if(p==='recoil-impact'){
  const slam=ease(t/.14)*(1-ease((t-.20)/.63));
  const settle=ease((t-.22)/.28)*(1-ease((t-.61)/.39));
  pelvis=-6*slam+5*settle;ribs=-19*slam+10*settle;
  yaw=24*slam-5*settle;neck=-11*slam+9*settle;dip=2*slam+4*settle;
 }else if(p.startsWith('recoil-')){
  const slow=ease(t/.14)*(1-ease((t-.17)/.81)), settle=ease((t-.08)/.25)*(1-ease((t-.36)/.64));
  const low=p==='recoil-low',high=p==='recoil-lift',block=p==='recoil-block';
  pelvis=(low?11:high?-12:block?-3:-8)*slow;
  ribs=(low?21:high?-18:block?-7:-13)*slow+8*settle;
  yaw=(low?-13:block?9:21)*slow;neck=(low?6:high?-13:-7)*slow;
  dip=(low?11:block?4:6)*slow;
 }else if(p==='stagger-kick'){
  const power=[.96,1,.91,1.09][k]??1;
  const jab=ease(t/.115)*(1-ease((t-.155)/.68));
  const sway=ease((t-.09)/.27)*(1-ease((t-.37)/.63));
  pelvis=-8*jab*power-6*sway;
  ribs=-15*jab*power+12*sway;
  yaw=26*jab*power-14*sway;
  neck=-13*jab+7*sway;
  dip=7*jab+5*sway;
 }else if((p==='jab'||p==='cross')&&m&&globalThis.FightAction?.punchTiming){
  const {coil,reach,flow,relax}=globalThis.FightAction.punchTiming(t,m,p), rear=p==='cross';
  const weight=reach*(.82+.18*flow)-coil*.45;
  pelvis=(rear?11:7)*weight;ribs=(rear?8:5)*weight;
  yaw=(rear?27:16)*weight;neck=-5*weight+2*relax;dip=1.6*coil+1.4*relax;
 }else if(arcs[p]){
  const [hip,chest,turn,look,down]=arcs[p],peak=strikePeak(p,m);
  const a=actionArc(t,peak,-.027),b=actionArc(t,peak,.006),c=actionArc(t,peak,.039);
  pelvis=hip*a;ribs=chest*b;yaw=turn*b;neck=look*c-4*actionArc(t,peak,-.03);dip=down*Math.abs(a)*.58;
 }else if(p==='idle'){
  const speed=[1,.94,1.08,.87][k]||1;
  pelvis=[4.7,4.3,6.1,3.8][k]*Math.sin(t2)*speed;
  ribs=-[3.0,2.4,4.0,2.1][k]*Math.sin(t2-.46)+1.2*Math.sin(t2*2-.8);
  yaw=[9.4,6.4,11.2,5.8][k]*Math.sin(t2-.38);
  neck=-3.3*Math.sin(t2-.76);dip=1.45*(1-Math.cos(t2));
 }else if(p==='walk'){
  pelvis=[2.6,2.2,3.0,2.4][k]*Math.sin(t2+.12);ribs=-2.2*Math.sin(t2-.12);
  yaw=[8.5,7.4,9.3,6.1][k]*Math.sin(t2-.28);neck=-1.85*Math.sin(t2-.46);dip=.8*(1-Math.cos(2*t2-.86));
 }else if(p==='crouch'||p==='block'){
  pelvis=p==='crouch'?8:2;ribs=p==='crouch'?16:7;yaw=p==='crouch'?9:-9;neck=p==='crouch'?-11:-8;dip=p==='crouch'?7:2;
 }else if(p==='jump'){
  const arc=Math.sin(Math.PI*t)**2, asym=Math.sin(t2)*arc, kStretch=[1,.91,1.12,.8][k]??1;
  pelvis=(2.7*dir*arc-1.6*asym)*kStretch;ribs=(4.0*dir*arc-3.1*asym)*kStretch;
  yaw=(5.4+1.6*dir)*arc;neck=-2.2*dir*arc+1.7*asym;
 }else if(p==='land'){
  const compression=t<.30?ease(t/.30):1-ease((t-.30)/.70);
  pelvis=(2+dir)*compression;ribs=(3.8+dir)*compression;
  yaw=3.0*compression;neck=-4.5*compression;dip=1.6*compression;
 }else if(p.startsWith('react-')||p==='hit'){
  const i=Math.max(0,Number(p.slice(-1))||0), a=ease(t/.18)*(1-ease((t-.55)/.45));
  const low=p.includes('lowblow')||p.includes('overhead'), cold=p.includes('frost');
  pelvis=a*(low?[11,15,9][i]:cold?-4:-9);
  ribs=a*(low?[22,14,18][i]:cold?-9:-14);
  yaw=a*(low?-12:15+i*4);neck=a*(low?9:-12);dip=a*(low?11:4);
 }else if(p==='down'){
  fall=t<.18?.14*ease(t/.18):.14+.86*ease((t-.18)/.55);pelvis=-6*fall;ribs=-9*fall;neck=6*fall;yaw=8*fall;
 }
 let roll=0;
 if(p==='tossed'){const u=Math.sin(Math.PI*t);roll=-u*.82;dip=1.5*u;pelvis=7*u;ribs=-9*u;neck=-10*u;}
 return {pelvis:rad(pelvis),ribs:rad(ribs),yaw:rad(yaw),neck:rad(neck),dip,fall,roll};
}
// Distances in local painted pixels at combat scale 1.04. Each full
// phase covers two contacts; support travels against world displacement.
// A short shuffle stays in guard, rather than crossing the two leg layers.
const striders=[
 {cad:.0085,plant:.56,lift:14.5,drop:3.3,sway:4.7,roll:1.04,arms:.93},
 {cad:.0089,plant:.57,lift:12.0,drop:4.0,sway:4.3,roll:.89,arms:.78},
 {cad:.0091,plant:.55,lift:16.5,drop:2.7,sway:5.0,roll:1.06,arms:1.08},
 {cad:.0080,plant:.60,lift:10.0,drop:4.8,sway:5.2,roll:.77,arms:.68}
];
function walkStep(phase,kind){
 const p=striders[kind]||striders[0],t=((phase%1)+1)%1,plant=p.plant;
 const span=plant/(p.cad*1.04),s=clamp((t-plant)/(1-plant),0,1);
 let pitch,dx,clear;
 if(t<plant){
  const u=t/plant;
  dx=span*(.5-u);clear=0;
  pitch=-.17*(1-ease(u/.24))+.27*ease((u-.58)/.42);
 }else{
  const v=-(1-plant)/plant, blend=s*s*(3-2*s)+v*s*(1-s)*(1-2*s);
  dx=span*(blend-.5);
  pitch=.27*(1-ease(s/.63))-.17*ease((s-.42)/.55);
  // Recover the trailing heel first; reach forward with a low, decelerating boot.
  clear=p.lift*Math.pow(Math.sin(Math.PI*s),1.68)*(1.26-.52*s);
 }
 pitch*=p.roll;
 const sole=Math.max(15*Math.sin(pitch),-10*Math.sin(pitch));
 return {dx,dy:-clear-sole,pitch,support:t<plant};
}
function walkBody(t,kind){
 const p=striders[kind]||striders[0],a=t*Math.PI*2;
 // Weight settles briefly just after each contact; the head is carried by
 // the hips, with less vertical travel than the belt rather than a whole-sprite bob.
 return {x:p.sway*Math.sin(a+.32),y:p.drop+(1-Math.cos(2*a-.95))*1.65,
  arm:p.arms*Math.sin(a-.27)};
}
// Local artistic keys: t, horizontal body fold, pelvis, front/rear hand reach and knee tuck.
const fallKeys=[
 [0,0,0,0,0,0,0,0],
 [.12,.08,-4,2,4,0,5,3],
 [.28,.33,-11,-7,16,-12,16,24],
 [.43,.57,-13,-13,23,-23,27,34],
 [.59,.81,-7,-13,31,-12,20,19],
 [.755,1,1,-6,32,14,9,10],
 [.81,.90,-4,-9,24,1,20,15],
 [.89,.96,-1,-4,32,11,12,8],
 [1,1,0,0,35,13,5,6],
];
const riseKeys=[
 [0,1,0,0,35,13,5,6],
 [.20,.94,-5,4,29,6,12,14],
 [.42,.59,-10,15,12,-9,22,18],
 [.68,.24,-3,19,3,-8,14,13],
 [.88,.08,0,9,3,0,5,5],
 [1,0,0,0,0,0,0,0],
];
function cinematic(base,pose,t,kind){
 const keys=pose==='cinematic-rise'?riseKeys:fallKeys;
 t=clamp(t,0,1);
 const [fall,hx,hy,hand,elbow,kneeA,kneeB]=keyframe(keys,t);
 const z=base.slice(), w=[1,.94,1.08,.87][kind]||1;
 z[0]+=hx;z[1]+=hy;z[2]+=hx*.41-5*fall;z[3]+=hy*.68;z[4]+=hx*.20-9*fall;z[5]+=hy*.56;
 z[6]+=8*fall;z[7]-=kneeA*w;z[8]+=16*fall;z[9]-=kneeA*w*.68;
 z[10]-=12*fall;z[11]-=kneeB*w;z[12]-=8*fall;z[13]-=kneeB*w*.76;
 const drop=pose!=='cinematic-rise', wait=drop?Math.sin(Math.PI*ease((t-.18)/.58)):0;
 const tail=drop?Math.sin(Math.PI*ease((t-.62)/.30)):0;
 const [reach,tuck,weight]=[[1,1.05,.86],[1.14,.86,1.16],[.88,1.18,.79],[.76,1.05,1.32]][kind]??[1,1,1];
 // Limbs trail through the apex; their settling peaks occur at different times.
 z[6]+=8*wait*tuck;z[7]-=11*wait*tuck;z[8]+=7*wait;z[9]-=8*tail;
 z[10]-=12*wait*tuck;z[11]-=(6*wait+10*tail)*weight;z[12]-=8*wait;z[13]-=16*tail;
 z[14]-=hand*.40+9*wait*reach;z[15]+=elbow*.80;z[16]-=hand*.71+13*wait*reach;z[17]+=elbow+9*tail;
 z[18]+=hand*.63;z[19]+=elbow*.53;z[20]+=hand;z[21]+=elbow;
 return {rig:z,motion:{pelvis:-.22*fall+.13*wait,ribs:.11*fall-.19*wait,
  yaw:.14*fall+.22*wait*reach,neck:.09*fall-.17*wait+.09*tail,dip:5*tail*weight,fall}};
}
function risingStroke(base,pose,t,kind,move,swapped=false){
 const h=move.startup/move.end;
 const wave=(a,b,c)=>ease((t-a)/(b-a))*(1-ease((t-b)/(c-b)));
 const load=wave(0,h*.52,h), drive=ease((t-h*.48)/(h*.52))*(1-ease((t-h-.075)/(.87-h-.075)));
 if(pose==='uppercut'){
  const wind=[-10,15,-18,18,-15,11,-8,12,-2,0,9,16,2,0,-12,11,-19,20,11,26,1,39];
  const peak=[11,-12,18,-17,13,-13,2,-1,1,0,-1,-5,2,0,-1,6,-5,9,31,-40,15,-79];
  const follow=wave(h+.06,.74,1),settle=[5,4,8,-3,6,-5,1,1,0,0,4,2,0,0,-1,2,-2,3,7,-9,4,-18];
  return base.map((v,i)=>v+wind[i]*load+peak[i]*drive+settle[i]*follow);
 }
 const w=[1,.94,1.08,.88][kind]||1;
 const wind=[-12,13,-15,6,-13,7,-6,-2,-1,-8,10,-32,-7,-19,-16,7,-16,11,7,5,2,4];
 const peak=[12,-12,13,-13,9,-12,-14,17,-12,-12,43,-100,17,-68,-18,5,-12,14,2,-13,9,-10];
 const retract=wave(h+.06,.69,.96), recovery=[-5,3,-10,5,-6,5,-8,4,-6,-11,15,-42,-7,-29,3,7,-6,6,-11,5,-6,6];
 return base.map((v,i)=>{
  const j=swapped&&i>=6&&i<14?(i<10?i+4:i-4):i;
  return v+(wind[j]*load+peak[j]*drive+recovery[j]*retract)*(i>=6&&i<14?w:1);
 });
}
return Object.freeze({sample,remap,strikePeak,airJoints,roundTurn,recoilJoints,pairedRecoil,walkStep,walkBody,cinematic,risingStroke});
});