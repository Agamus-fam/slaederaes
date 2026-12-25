const { chromium } = require('playwright'); const [W,H]=process.argv[2].split('x').map(Number), ud=process.argv[3];
(async()=>{ const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']}); 
 const p=await b.newPage({viewport:{width:W,height:H},hasTouch:true,isMobile:true}); p.on('pageerror',e=>console.log('FEJL',e.stack)); p.on('console',m=>m.type()==='error'&&console.log('KONSOL',m.text()));
 await p.addInitScript(()=>{ localStorage.setItem('slaederaes.ovet','1'); localStorage.setItem('slaederaes.v1', localStorage.getItem('slaederaes.v1')||JSON.stringify({aar:'vinter'})); });
 await p.goto('http://localhost:8100/?q=low'); await p.waitForTimeout(3500); await p.screenshot({path:ud+'-1.png'});
 await p.click('.aark'); await p.waitForTimeout(700); await p.screenshot({path:ud+'-2.png'});
 for (const [i,n] of [[1,'foraar'],[2,'sommer'],[3,'efteraar']]) { if(i>1) await p.click('.aark'); await p.locator('.av').nth(i).click(); await p.waitForTimeout(3500); await p.screenshot({path:ud+'-'+n+'.png'}); console.log(await p.evaluate(()=>localStorage.getItem('slaederaes.v1').slice(0,90))); }
 await p.click('[aria-label=Valg]'); await p.waitForTimeout(600); await p.screenshot({path:ud+'-valg.png'}); await p.click('.vb[aria-label=Sommer]'); await p.waitForTimeout(300); await p.click('.vb[aria-label=Vandrutsjen]'); await p.waitForTimeout(200); await p.screenshot({path:ud+'-valg2.png'}); await p.click('.valgark .groen'); await p.waitForTimeout(2500); console.log(await p.evaluate(()=>[document.querySelector('.aark').textContent, localStorage.getItem('slaederaes.v1')].join(' ')));
 await b.close(); })();
