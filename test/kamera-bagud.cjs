const { chromium } = require('playwright'); const out=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await Promise.all([[390,844],[820,1180],[844,390]].map(async([w,h])=>{const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
await p.addInitScript(()=>{let q=[],t=1000;performance.now=()=>t;window.requestAnimationFrame=(f)=>q.push(f);window.__tick=()=>{t+=1000/60;const l=q;q=[];for(const f of l)f(t);};window.__auto=setInterval(()=>__tick(),30);});
await p.goto('http://localhost:8100/?auto=1&fixed=1');await p.waitForTimeout(5000);await p.evaluate(()=>__start('by',1,{bots:3,level:0}));await p.waitForTimeout(3000);
await p.evaluate(()=>{clearInterval(__auto);const S=__G.race.sim,r=__R.render.bind(__R);let on=false;__R.render=(...a)=>on&&r(...a);for(let i=0;i<360;i++)__tick();S.control=()=>({steer:0});S.pack=()=>1;const [a,b,c,d]=S.racers;const pos=()=>{for(const [q,ds,x] of [[a,0,0],[b,-8.5,-2.4],[c,-10,2],[d,14,3]]){q.s=q.ps=300+ds;q.x=q.px=x;q.speed=18;q.vx=0;}};for(let i=0;i<90;i++){pos();__tick();}pos();on=true;__tick();});
await p.screenshot({path:`${out}/${w}.png`});}));await b.close();})();
