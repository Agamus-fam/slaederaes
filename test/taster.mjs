// Taster: hvor langt flytter et tryk slæden, og hvor meget glider den efter slip? node test/taster.mjs
import { taste } from '../js/input.js'; import { Track } from '../js/track.js'; import { Sim } from '../js/sim.js'; import { COURSES } from '../js/courses.js';
const c=COURSES[0].til(4), T=new Track(c); console.log('halv bredde', T.halfWidth(100).toFixed(1));
for(const ms of [60,100,150,250,400,700]){ const s=new Sim(new Track({...c,entities:[]}),[],1,()=>{},0),r=s.add({id:'a',kind:'local',x:-6,s:60,speed:20}),inp={steer:0,goal:null},M=new Map([['a',inp]]);let k=0,hh=0;
 for(let i=0;i<30;i++)s.step(M,()=>true); const x0=r.x;let mx=0,rel=0,ph=0,pa=0,pv=0,j=0; const n=Math.round(ms/16.67);
 for(let i=0;i<120;i++){const w=i<n?1:0;hh=w?hh+1/60:0;k=taste(k,w,hh,1/60);inp.steer=k;s.step(M,()=>true);if(i===n)rel=r.x;mx=Math.max(mx,Math.abs(r.vx));pa=Math.max(pa,Math.abs(r.vx-pv)*60);pv=r.vx;}
 console.log(`tryk ${ms} ms: flytter ${(r.x-x0).toFixed(2)} m, heraf ${(r.x-rel).toFixed(2)} m efter slip, topfart ${mx.toFixed(1)}, største ryk ${pa.toFixed(0)} m/s2`);}
