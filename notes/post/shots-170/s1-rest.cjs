(async()=>{const S=await require('./s1-common.cjs').start();const{p,wait,acc}=S;const closeAll=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 await p.evaluate(()=>put('창밖으로 노을이 번지고 있었다.\n\n"오늘은 여기까지 걷자." 서연이 조용히 말했다.',[{versions:[{...job(ID(905)),url:ART(5),scene:{...job('x').scene,prompt:'blue hills'}}]}]));
 // 메뉴 그림
 const g=await S.studio('image');const sec=g.locator('details',{has:p.locator('summary',{hasText:'프리셋 · 백업'})}).first();await sec.locator(':scope>summary').click();await wait(500);await sec.evaluate(n=>n.scrollIntoView({block:'start'}));await sec.locator('.ap2-plus-backup-top .ap2-menu-trigger').click();await wait(400);await S.clean();await p.addStyleTag({content:'.ap2-plus-version,.ap2-version{visibility:hidden!important}'});await S.shot('backup-menu');
 await p.keyboard.press('Escape');await closeAll();
 // 인물 0명
 console.log('thumb keys');
 // 이름 바꾸기 · 삭제 따라감
 await p.evaluate(async()=>{await seed('수채화',4);await seed('유화',1);});
 {const h0=await S.studio('home');await h0.locator('.ap2-plus-chooser .ap2-icon-button').click();await wait(400);await S.top().locator('.ap2-plus-picker-main',{hasText:'수채화'}).click();await wait(900);}
 const pr=await S.studio('prompt');console.log('PROMPT',(await S.labels(pr)).slice(0,8));await pr.getByRole('button',{name:'이름 바꾸기'}).click();await wait(300);await S.top().locator('input').first().fill('맑은 수채화');await S.top().locator('button.ap2-primary').last().click();await wait(600);console.log('rename',await p.evaluate(()=>Object.keys(E().autopic2_preset_thumbs)));await closeAll();
 // 그림 고치기 창의 프리셋 고르기
 await p.evaluate(()=>[...document.querySelectorAll('#chat figure button')].find(b=>/고쳐서/.test(b.title)).click());await wait(900);await S.top().locator('.ap2-plus-chooser .ap2-icon-button').click();await wait(400);console.log('QE PICK',(await S.text(S.top())).slice(0,110));await S.top().getByRole('radio',{name:'사진'}).click();await wait(300);console.log('사진 카드',await S.top().locator('.ap2-plus-photo-card img').count());await closeAll();
 // 이미지에서 설정 읽기
 const h=await S.studio('home');await h.getByRole('button',{name:'이미지에서 설정 읽기'}).click();await wait(400);console.log('IMPORT',(await S.text(S.top())).slice(0,200));await closeAll();
 // 내보내기: 프리셋만 있을 때
 const g2=await S.studio('image');const s2=g2.locator('details',{has:p.locator('summary',{hasText:'프리셋 · 백업'})}).first();if(!await s2.evaluate(d=>d.open))await s2.locator(':scope>summary').click();await s2.locator('.ap2-plus-backup-top .ap2-menu-trigger').click();await wait(300);await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:'내보내기'}).click();await wait(400);console.log('인물 0명',await S.labels(S.top()));await closeAll();
 // 답변 전체 그리기 · 장수
 await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await wait(800);await S.top().getByText('답변 전체 그리기').click();await wait(800);console.log('EPISODE',await S.top().locator('h2').first().innerText(),await S.top().locator('.ap2-plus-account-line').count()?await S.text(S.top().locator('.ap2-plus-account-line').first()):'없음');await closeAll();
 // 확장 칸
 await p.evaluate(()=>document.querySelector('#extensions-settings-button .drawer-toggle')?.click());await wait(600);await p.evaluate(()=>document.querySelector('#ap2-settings .inline-drawer-header').click());await wait(900);console.log('확장 칸',await p.locator('#ap2-settings .ap2-plus-account-text').first().innerText());
 acc.status=401;acc.reply={error:'NovelAI 키를 먼저 저장하세요.'};await p.locator('#ap2-settings .ap2-plus-account-again').first().click();await wait(500);console.log('키 없음(값 있던 상태)',await p.locator('#ap2-settings .ap2-plus-account-text').first().innerText());
 console.log('asks',await p.evaluate(()=>asks.length),'gens',S.st.gens.length,S.log);await p.evaluate(()=>put('창밖으로 노을이 번지고 있었다.',[]));await S.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
