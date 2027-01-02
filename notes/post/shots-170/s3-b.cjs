(async()=>{const S=await require('./lib.cjs').open(3);const{p,st}=S,wait=t=>p.waitForTimeout(t);
await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');window.setHost=x=>m.host.saveSettings({...m.host.settings(),...x});});
// count.png
await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());await p.waitForSelector('dialog[open] .ap2-nav-item');await p.locator('dialog[open] .ap2-nav-item[data-page=image]').click();await wait(700);
const B=p.locator('dialog[open] .ap2-plus-count');await B.locator('.ap2-segment',{hasText:'3장'}).click();await wait(500);
await B.evaluate(x=>{const s=x.closest('.ap2-section'),g=x.closest('.ap2-pages');g.scrollTop+=s.getBoundingClientRect().top-g.getBoundingClientRect().top-6;});await wait(300);
const r=await B.evaluate(x=>x.closest('.ap2-section').getBoundingClientRect().bottom);await S.shot('count',{x:0,y:0,width:412,height:Math.ceil(r)+10});
await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
// short window, automatic
const M='"다녀왔어." 하준이 젖은 우산을 접었다.';
await p.evaluate(()=>setHost({fixedScenes:6,maxScenes:2,automatic:'generate',placement:'inline'}));await p.evaluate(()=>put('비가 내리는 저녁이었다.',[]));
await p.evaluate(m=>reply(m),`${M}\n\n<!--scenebook\nscene\ncamera: from side, upper body\nsize: portrait\nprompt: entrance hall, rainy evening\nquote: 하준이 젖은 우산을\nchar: 하준\naction: boy, folding umbrella\npos: 0.5, 0.5\n-->`);await wait(1500);
console.log('toasts',await p.evaluate(()=>window.toasts.slice(-3)),'gens',st.gens.length);
await p.locator('#toast-container .toast-warning').last().click();await wait(500);
const D=p.locator('dialog[open]').last();console.log(await D.innerText());await p.evaluate(()=>toastr.clear());await wait(900);
const bb=await D.boundingBox();console.log(bb);await S.shot('count-short',{x:0,y:bb.y,width:412,height:bb.height});
// draw only
await D.locator('button',{hasText:'1장만 그리기'}).click();await wait(1500);console.log('after 1장만',st.gens.length);
await S.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
