// node test/fx-shot.cjs PORT OUTDIR
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const [,,port=8123,out='/tmp']=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const [n,qs,w,h,steps] of [['spray','m=spray',390,844,60],['boost','m=boost&fog=exp',700,420,60],['split','m=spray&v=4&q=low&t=havn',390,844,60],['b1','m=bursts',844,520,[8]],['b2','m=bursts&t=tivoli',844,520,[28]]]){
const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>/error|warn/i.test(m.type())&&console.log(m.text().slice(0,600)));
await p.goto(`http://localhost:${port}/test/fx.html?${qs}`);await p.waitForFunction('window.ready');
console.log(n,await p.evaluate(s=>{let ms=0;if(Array.isArray(s)){step(30);draw();boom();step(s[0])}else{for(let i=0;i<s;i++){const a=performance.now();step(1);ms+=performance.now()-a;if(i%20==0)draw()}}return 'calls '+draw()+' cpu/frame '+(ms/60).toFixed(3)},steps));
await p.screenshot({path:`${out}/fx-${n}.png`});await p.close()}await b.close()})();
