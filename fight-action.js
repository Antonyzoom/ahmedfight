/* Visual choreography for authored arcade poses. Does not change damage or controls. */
((host,factory)=>{const a=factory();if(typeof module!=='undefined'&&module.exports)module.exports=a;host.FightAction=a;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(A,B,t)=>[lerp(A[0],B[0],t),lerp(A[1],B[1],t)];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
// Silhouette targets are relative to the painted shoulder / hip in abstract sprite units.
const acts={
 jab:['hand',0,1,-.04,.96,.78,8,.13],cross:['hand',1,1,-.10,.99,.86,13,.19],
 uppercut:['hand',1,.32,-1,.88,.86,8,-.055],fire:['hand',1,1,-.07,.99,.91,12,.18],
 lowblow:['hand',1,.76,.62,.92,.78,9,.21],overhead:['arc',1,.72,.54,.91,.85,9,.18],
 heavy:['hand',1,1,.06,.98,.85,11,.17],counter:['hand',0,.93,-.33,.95,.79,8,.10],
 chain:['hand',0,1,.15,.96,.72,8,.10],frost:['hand',1,.97,.17,.97,.82,13,.20],
 throw:['grab',1,.94,.33,.94,.91,12,.23],burst:['grab',1,1,.12,.95,.82,7,.13],
 kick:['leg',1,1,.14,.95,.89,7,-.09],lowkick:['leg',1,.83,.57,.97,.88,6,-.04],
 spin:['leg',1,1,-.20,.95,.91,9,-.10],roundkick:['leg',1,1,-.31,.99,.97,9,-.12],sweep:['leg',1,1,.52,.92,.89,7,.17],
 tempest:['leg',1,1,-.10,.94,.87,8,-.08]
};

const profiles=Object.freeze({
 jab:[.42,.82,-9,-3,4,.10], cross:[.48,.88,-16,-7,7,.14],
 lowkick:[.49,.79,5,-23,10,.21], kick:[.56,.86,8,-27,9,.21],
 uppercut:[.53,.81,4,18,8,.18], spin:[.57,.79,-15,-24,13,.25],roundkick:[.64,.88,10,-53,18,.27],
 fire:[.54,.87,-23,-10,14,.18], lowblow:[.52,.83,-13,15,8,.22],
 overhead:[.58,.81,-7,-29,13,.23], frost:[.47,.85,-17,-9,16,.22],
 tempest:[.56,.81,-10,-22,14,.26], burst:[.57,.86,-16,-9,18,.24],
 throw:[.44,.78,-8,-4,12,.24], heavy:[.53,.85,-16,-6,9,.21],
 sweep:[.50,.79,-11,-19,8,.22], chain:[.53,.81,-18,-9,10,.21],
 counter:[.47,.83,-12,-6,8,.17]
});
function roundPhases(move){
 const start=move?move.startup/move.end:.35;
 const end=move?Math.min(.73,(move.startup+move.active+.045)/move.end):.54;
 return {coilAt:start*.50,chamberAt:start*.76,contact:start,hold:end,
         retrace:end+(1-end)*.37,done:.96};
}
function roundKick(phase,move,kind,points,target,T,pose){
 const f=roundPhases(move),t=clamp(phase,0,1);
 const until=(a,b)=>sm((t-a)/(b-a));
 const side=points[6][0]>=points[4][0]?1:0,support=1-side;
 const root=T.hip[side], knee=side?5:3,foot=side?6:4,keep=support?6:4,keepKnee=support?5:3;
 const l1=dist(points[root],points[knee]),l2=dist(points[knee],points[foot]);
 if(l1<2||l2<2)return null;
 const isSpin=pose==='spin',n=1-until(f.retrace,f.done);
 const loaded=until(0,f.coilAt)*(1-until(f.chamberAt,f.contact));
 const wind=until(0,f.coilAt)*(1-until(f.coilAt,f.chamberAt));
 const drive=until(f.chamberAt,f.contact)*(1-until(f.hold,f.retrace));
 const tuck=until(f.hold,f.retrace)*n, R=l1+l2;
 const h=target[root], plant=points[keep];
 const shift=loaded*(-.09*R)+drive*(-.17*R)+tuck*(.036*R);
 const drop=4.7*loaded-3.1*drive+4.4*tuck;
 // The painted rig has no physics authority. This is a show pose weighted over one planted sprite foot.
 for(const [id,p] of [[0,1],[T.waist,.93],[T.rib,.70],[1,.59],[T.nape,.42],[2,.36],[T.crown,.24],[T.hip[0],1],[T.hip[1],1]])
   {target[id][0]+=shift*p;target[id][1]+=drop*p;}
 const rootOffset=[h[0]-points[root][0],h[1]-points[root][1]];
 const neutral=[points[foot][0]+rootOffset[0],points[foot][1]+rootOffset[1]];
 const sweep=until(f.contact,f.hold);
 const kick=[h[0]+R*(.957-.079*sweep),h[1]+R*((isSpin?.115:-.026)+.090*sweep)];
 const chamber=[h[0]+R*(.27-.37*wind),h[1]+R*(.36+.30*wind)];
 const tuckTip=[h[0]+R*.16,h[1]+R*.48];
 const want=[neutral[0]+(chamber[0]-neutral[0])*loaded+(kick[0]-neutral[0])*drive+(tuckTip[0]-neutral[0])*tuck,
             neutral[1]+(chamber[1]-neutral[1])*loaded+(kick[1]-neutral[1])*drive+(tuckTip[1]-neutral[1])*tuck];
 // Retain original segment lengths; choose the authored bend side rather than
 // changing the sign mid-clip (which flips the joint abruptly).
 const o=points[root], a=points[knee], b=points[foot];
 const sign=Math.sign((b[0]-o[0])*(a[1]-o[1])-(b[1]-o[1])*(a[0]-o[0]))||1;
 const [newKnee,newFoot]=solve(h,want,l1,l2,sign);
 const solveT=sm(t/(f.coilAt*.70))*(1-sm((t-f.done)/(1-f.done)));
 target[knee]=mix(target[knee],newKnee,solveT);
 target[foot]=mix(target[foot],newFoot,solveT);
 const supportHip=target[T.hip[support]],ps0=points[T.hip[support]],ps1=points[keepKnee];
 const sign2=Math.sign((plant[0]-ps0[0])*(ps1[1]-ps0[1])-(plant[1]-ps0[1])*(ps1[0]-ps0[0]))||1;
 const [weightedKnee]=solve(supportHip,plant,dist(ps0,ps1),dist(ps1,plant),sign2);
 target[keep]=mix(target[keep],plant,solveT);
 target[keepKnee]=mix(target[keepKnee],weightedKnee,solveT*.82);
 // Let the near arm stay nearer the costume while the far arm lags the pivot.
 const armLag=until(f.coilAt,f.contact)*(1-until(f.hold+.06,f.done));
 for(const [el,w,j] of [[7,8,0],[9,10,1]]){
  const counter=(j===side?-1:1)*(kind===2?.75:1);
  target[T.shoulder[j]][0]+=shift*.61+counter*5*drive;
  target[T.shoulder[j]][1]+=drop*.42-counter*3*drive;
  target[el][0]+=counter*(13*armLag-10*loaded)+2*tuck;
  target[el][1]+=counter*(9*armLag+6*tuck)+4*wind;
  target[w][0]+=counter*(19*armLag-12*loaded)+4*tuck;
  target[w][1]+=counter*(13*armLag-5*tuck)+6*wind;
 }
 return {coil:loaded,reach:drive,finish:drive,tuck,type:'leg',peak:f.contact,root,el:knee,wr:foot,support:keep,pitch:-.29*loaded-.88*drive+.33*tuck};
}
function choreography(phase,move,pose){
 const key=profiles[pose]||[.55,.83,-12,-7,8,.20];
 const t=clamp(phase,0,1), peak=clamp((move.startup+(['jab','cross','kick'].includes(pose)?0:.012))/move.end,.21,.53);
 const wind=peak*key[0];
 const show={jab:.042,cross:.058,kick:.074,spin:.091,throw:.066}[pose];
 const hold=Math.min(peak+(show?Math.min(.25,show/move.end):Math.min(.086,move.active/move.end*.32)),.68);
 const retrace=hold+(1-hold)*key[5]+.02;
 const done=clamp(key[1],retrace+.04,.94);
 let coil=0, reach=0, finish=0, tuck=0;
 if(t<=wind){coil=sm(t/wind);}
 else if(t<=peak){reach=sm((t-wind)/(peak-wind));coil=1-reach;}
 else if(t<=hold){reach=1;finish=sm((t-peak)/(hold-peak));}
 else if(t<=retrace){const s=sm((t-hold)/(retrace-hold));reach=1-s;finish=1-s;tuck=s;}
 else if(t<=done){tuck=1-sm((t-retrace)/(done-retrace));}
 return {coil,reach,finish,tuck,wind,peak,hold,retrace,done};
}

function solve(origin,want,upper,lower,knee){
 const dx=want[0]-origin[0],dy=want[1]-origin[1],length=Math.hypot(dx,dy)||1;
 const D=clamp(length,Math.abs(upper-lower)+.1,upper+lower-.08);
 const nx=dx/length,ny=dy/length;
 const along=(upper*upper-lower*lower+D*D)/(2*D),bend=Math.sqrt(Math.max(0,upper*upper-along*along))*knee;
 return [[origin[0]+nx*along-ny*bend,origin[1]+ny*along+nx*bend],[origin[0]+nx*D,origin[1]+ny*D]];
}
function stages(t,peak){
 const wind=peak*.55, hold=Math.min(peak+.085,.72);
 if(t<=wind)return {coil:sm(t/wind),reach:0,finish:0};
 if(t<=peak){const x=sm((t-wind)/(peak-wind));return {coil:1-x,reach:x,finish:0};}
 if(t<=hold)return {coil:0,reach:1,finish:sm((t-peak)/(hold-peak))};
 const x=sm((t-hold)/(1-hold));return {coil:0,reach:1-x,finish:1-x};
}
function punchTiming(phase,move,pose){
 const t=phase*move.end,h=move.startup,cross=pose==='cross';
 const wind=h*(cross?.49:.43), hold=h+(cross?.098:.091), retrace=hold+(cross?.108:.096);
 const coil=t<wind?sm(t/wind):1-sm((t-wind)/(h-wind));
 const reach=sm((t-wind)/(h-wind))*(1-sm((t-hold)/(retrace-hold)));
 const flow=sm((t-h)/Math.max(.001,hold-h));
 const relax=sm((t-hold)/(retrace-hold))*(1-sm((t-retrace)/(move.end-retrace)));
 return {coil,reach,flow,relax};
}
function punch(pose,t,move,kind,points,target,T){
 const {coil,reach,flow,relax}=punchTiming(t,move,pose),cross=pose==='cross';
 const front=points[8][0]>points[10][0]?0:1, side=cross?1-front:front;
 const shift=(i,x,y)=>{target[i][0]+=x;target[i][1]+=y;};
 const roll=(cross?17:11)*(reach*(.81+.19*flow)-coil*.42);
 for(const [index,part] of [[0,.22],[T.waist,.44],[T.rib,.70],[1,.85],[T.nape,.79],[2,.76],[T.crown,.73]])shift(index,roll*part,coil*part*2);
 shift(T.shoulder[side],roll+(cross?9:5)*reach,-2.8*reach);
 shift(T.shoulder[1-side],roll*.42-reach*4,relax*1.6);
 const root=T.shoulder[side],el=side===0?7:9,wr=side===0?8:10;
 const d1=dist(points[root],points[el]),d2=dist(points[el],points[wr]);
 if(d1<2||d2<2)return null;
 const p=target[root],origin=[p[0]+points[wr][0]-points[root][0],p[1]+points[wr][1]-points[root][1]];
 // A legible painted silhouette: chamber, forward travel, contact, wrist return.
 const length=(d1+d2)*(cross?.98:.96);
 const load=[origin[0]-(cross?10:7),origin[1]+(cross?7:4)];
 const tip=[p[0]+length-(cross?1:.6)+(flow-.5)*3,p[1]-(cross?4:8)+(3*flow)];
 const aim=mix(mix(origin,load,coil),tip,reach);
 aim[1]+=relax*(cross?8:5);
 const [joint,fist]=solve(p,aim,d1,d2,1);
 const amount=clamp(coil+reach+relax*.8,0,1);
 target[el]=mix(target[el],joint,amount);target[wr]=mix(target[wr],fist,amount);
 const rest=1-side;
 shift(rest===0?7:9,2*coil-4*reach,1-2*reach);
 shift(rest===0?8:10,1*coil-3*reach,-(cross?7:4)*reach);
 return {type:'punch',root,el,wr,reach};
}
function apply(pose,phase,move,kind,points,target,T){
 if((pose==='jab'||pose==='cross')&&move)return punch(pose,phase,move,kind,points,target,T);
 if((pose==='roundkick'||pose==='spin')&&move)return roundKick(phase,move,kind,points,target,T,pose);
 const a=acts[pose];if(!a||!move)return null;
 const [part,preferred,dx,dy,reaches,blend,advance,dip]=a;
 const side=part==='leg'?(points[6][0]>=points[4][0]?1:0):preferred;

 const art=profiles[pose]||[.55,.83,-12,-7,8,.20];
 const {coil,reach,finish,tuck,peak}=choreography(phase,move,pose);
 function shift(id,x,y){target[id][0]+=x;target[id][1]+=y;}
 const active=reach*.91+finish*.09, lead=advance*(active-.55*coil)-tuck*3.6;
 const lean=35*(active*.95-.28*coil)*dip+(pose==='lowblow'?4.5*coil:0)+tuck*2.7;
 shift(0,lead*.25,0);shift(T.waist,lead*.51,lean*.18);shift(T.rib,lead*.81,lean*.65);shift(1,lead,lean);
 shift(T.nape,lead*.97,lean*.82);shift(2,lead*.91,lean*.60);shift(T.crown,lead*.88,lean*.60);
 for(let i=0;i<2;i++){
  const swing=art[4]*(reach-.62*coil+.12*finish);
  shift(T.shoulder[i],lead+(i===side?swing:-swing*.52),lean*.85+(i===side?-swing*.12:swing*.14));
  shift(T.hip[i],lead*.26,0);
 }

 const ground=part==='leg';
 const root=ground?T.hip[side]:T.shoulder[side];
 const [el,wr]=ground?(side?[5,6]:[3,4]):(side?[9,10]:[7,8]);
 const L1=dist(points[root],points[el]), L2=dist(points[el],points[wr]);
 if(L1<2||L2<2)return null;
 const baseTip=[target[root][0]+points[wr][0]-points[root][0],target[root][1]+points[wr][1]-points[root][1]];
 let aim=[dx,dy];

 if(pose==='spin')aim=[dx,dy+finish*.17];

 const lon=Math.hypot(...aim)||1,R=(L1+L2)*reaches, p=target[root];
 const want=[p[0]+aim[0]/lon*R,p[1]+aim[1]/lon*R];
 const bent=part==='arc'?[p[0]+.22*R,p[1]-.89*R]:
  [baseTip[0]+art[2],baseTip[1]+art[3]];
 const retract=ground?[baseTip[0]+(pose==='sweep'?-11:8),baseTip[1]-13]:
  [baseTip[0]+(part==='grab'?5:-5),baseTip[1]-(pose==='uppercut'?12:5)];
 // During launch interpolate BETWEEN the loaded and extended silhouettes, not via a snap to idle.
 const loaded=mix(baseTip,bent,.87), chamber=reach>0&&coil>0?mix(loaded,want,reach):
  mix(mix(baseTip,bent,coil*.87),want,reach);
 const screen=mix(chamber,retract,tuck*.79);
 const [joint,tip]=solve(p,screen,L1,L2,1);
 const f=clamp((coil+reach+tuck*.86)*blend,0,1);
 target[el]=mix(target[el],joint,f);target[wr]=mix(target[wr],tip,f);
 // Keep support foot planted through chamber, impact and the retraction beat.
 if(ground){const keep=side?4:6;target[keep]=mix(target[keep],points[keep],clamp(reach*.90+coil*.64+tuck*.77,0,.96));}

 else if(part==='grab'){
  const other=1-side,r=T.shoulder[other],j=other?9:7,k=other?10:8;
  const a=dist(points[r],points[j]),b=dist(points[j],points[k]),p=target[r];
  const [joint,wrist]=solve(p,[p[0]+(a+b)*.88,p[1]+(a+b)*.16],a,b,1);
  target[j]=mix(target[j],joint,reach*.82);target[k]=mix(target[k],wrist,reach*.82);
 }
 return {coil,reach,finish,tuck,type:part,peak,root,el,wr};
}
return Object.freeze({apply,solve,stages,acts,choreography,roundPhases,punchTiming});
});