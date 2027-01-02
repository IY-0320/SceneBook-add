const{ring,off,hideVer}=require('./ring.cjs');
(async()=>{const S=await require('./s1-common.cjs').start();const{p,wait}=S;await hideVer(p);
 /* 전에 저장된 채팅이 같은 주소를 먼저 불러오면 초록 그림이 남으므로, 찍을 때마다 새 주소 */const U=String(Date.now()).slice(-8);await p.evaluate(async U=>{window.UID=k=>`33333333-3333-4333-8333-0${U}90${k}`;window.ART=k=>`/user/images/autopic2/${UID(k)}.png`;for(const[n,k]of[['수채화',4],['셀 애니',3],['연필 스케치',6],['유화',1],['밤 풍경',2]])await seed(n,k);await put('창밖으로 노을이 번지고 있었다.\n\n"오늘은 여기까지 걷자." 서연이 조용히 말했다.',[{versions:[{...job(UID(4)),url:ART(4)}]}]);},U);
 // 마법봉 메뉴
 await p.locator('#extensionsMenuButton').click();await wait(1200);await p.addStyleTag({content:'#extensionsMenu,#extensionsMenu *{opacity:1!important}'});const it=p.locator('#ap2-wand .list-group-item').nth(1);await ring(it,-4);await S.clean();await S.shot('at-wand');await off(p);await p.keyboard.press('Escape');await p.evaluate(()=>{document.querySelector('#extensionsMenu').style.display='none'});
 // 시작 탭 프리셋
 const h=await S.studio('home');const ic=h.locator('.ap2-plus-chooser .ap2-icon-button').first();await ic.evaluate(n=>n.scrollIntoView({block:'center'}));await ring(ic);await S.clean();await S.shot('at-thumb');await off(p);
 await ic.click();await wait(400);let d=S.top();await d.getByRole('radio',{name:'사진'}).click();await wait(700);await ring(d.locator('.ap2-plus-photo-zoom:not(.ap2-plus-photo-add)').first(),1);await ring(d.getByRole('radio',{name:'사진'}).locator('xpath=ancestor-or-self::*[self::label or self::button][1]'),1).catch(e=>console.log(e.message));await S.clean();await S.shot('at-thumb-grid',d);await off(p);await d.getByRole('button',{name:'닫기'}).click();await wait(300);
 // 안라스 줄
 const line=h.locator('button',{hasText:'안라스'}).first();await line.evaluate(n=>{n.closest('.ap2-pages').scrollTop=0;});await ring(line);await S.shot('at-anlas',{x:0,y:0,width:412,height:330});await off(p);
 // 백업
 const g=await S.studio('image');const sec=g.locator('details',{has:p.locator('summary',{hasText:'프리셋 · 백업'})}).first();if(!await sec.evaluate(x=>x.open))await sec.locator(':scope>summary').click();await wait(400);
 await sec.evaluate(n=>{const q=n.closest('.ap2-pages');q.scrollTop+=n.getBoundingClientRect().top-q.getBoundingClientRect().top-6;});await wait(300);
 const t=sec.locator('.ap2-plus-backup-top .ap2-menu-trigger');await ring(t,1);await S.clean();await S.shot('at-backup');
 await S.close();})().catch(e=>{console.log('ERR',e.message.slice(0,500));process.exit(1)});
