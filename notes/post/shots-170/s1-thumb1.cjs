(async()=>{const S=await require('./s1-common.cjs').start();const{p,wait}=S;
 let h=await S.studio('home');console.log('HOME',await S.labels(h));console.log(await S.text(h));
 await h.locator('.ap2-plus-chooser .ap2-icon-button').click();await wait(400);let d=S.top();console.log('PICK',await S.text(d));await S.shot('t-list');
 await d.getByRole('radio',{name:'사진'}).click();await wait(400);await S.shot('t-empty');
 const card=n=>d.locator('.ap2-plus-photo-card',{hasText:n});
 console.log('card buttons',await card('색연필').locator('button').evaluateAll(a=>a.map(b=>b.title+'/'+b.getAttribute('aria-label'))));
 const [c]=await Promise.all([p.waitForEvent('filechooser'),card('수채화').locator('.ap2-plus-photo-add').click()]);await c.setFiles(__dirname+'/art/art4.png');await wait(700);
 d=S.top();console.log('OWN',await S.text(d),await S.labels(d));await S.shot('t-own');await d.getByRole('button',{name:'등록'}).click();await wait(600);
 console.log(await S.toasts(),[...S.up].map(([k,b])=>[k.length,b.length]));
 d=p.locator('dialog.ap2-plus-picker').last();await S.shot('t-after');
 await card('수채화').locator('.ap2-plus-photo-zoom').click();await wait(500);d=S.top();console.log('BIG',await S.text(d),await S.labels(d));await S.shot('t-big');
 const [c2]=await Promise.all([p.waitForEvent('filechooser'),d.getByRole('button',{name:'사진 바꾸기'}).click()]);await c2.setFiles(__dirname+'/art/art1.png');await wait(700);d=S.top();console.log('CHANGE',await S.text(d));await d.getByRole('button',{name:'등록'}).click();await wait(600);
 console.log('after change top',await S.text(S.top()),S.up.size);
 d=p.locator('dialog.ap2-plus-picker').last();await card('수채화').locator('.ap2-plus-photo-zoom').click();await wait(400);await S.top().getByRole('button',{name:'썸네일 삭제'}).click();await wait(400);console.log('DEL',await S.text(S.top()),await S.labels(S.top()));await S.top().getByRole('button',{name:'삭제',exact:true}).click();await wait(500);
 console.log(await S.toasts(),'img left',await card('수채화').locator('img').count(),'presets',await p.evaluate(()=>E().autopic2.presets.length));
 // 카드 누르면 적용
 await p.evaluate(()=>{E().autopic2.automatic='generate';});await card('유화').locator('.ap2-plus-photo-main').click();await wait(900);console.log('APPLY',await p.evaluate(()=>[E().autopic2_active_style,E().autopic2.style,E().autopic2.automatic]),(await S.toasts()).slice(-2));
 console.log('asks',await p.evaluate(()=>asks.length),'gens',S.st.gens.length,S.log);await S.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
