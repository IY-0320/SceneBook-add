(async()=>{const S=await require('./lib.cjs').open(3);const{p}=S,wait=t=>p.waitForTimeout(t);
await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());await p.waitForSelector('dialog[open] .ap2-nav-item');
console.log(await p.evaluate(()=>[...document.querySelectorAll('#ap2-wand .list-group-item')].map(x=>x.innerText)+' | '+[...document.querySelectorAll('dialog[open] .ap2-nav-item')].map(x=>x.innerText)));
await p.locator('dialog[open] .ap2-nav-item[data-page=image]').click();await wait(700);
const B=p.locator('dialog[open] .ap2-plus-count');console.log(await B.innerText());
await B.locator('.ap2-segment',{hasText:'3장'}).click();await wait(600);console.log(await B.innerText());
await B.evaluate(x=>x.scrollIntoView({block:'center'}));await S.shot('t3-count-full');
console.log(await B.evaluate(x=>{let r=[];for(let n=x;n&&n.tagName!=='DIALOG';n=n.parentElement)r.push(n.tagName+'.'+n.className+' '+JSON.stringify(n.getBoundingClientRect()));return r.join('\n')}));
await S.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
