// 사용법에 씬북+ 새 기능 글이 맨 위에 보이는지, 글에 적은 이름이 실제 화면에 있는지. 사용: node st-guide.cjs [pc]
const pc=process.argv.includes('pc');let bad=0;const ok=(n,v)=>{if(!v)bad++;console.log(v?'OK  ':'FAIL',n);};
(async()=>{const S=await require('./st-lib.cjs').open(pc?{w:1100,h:760,touch:false}:{});const{p}=S;
 await p.evaluate(()=>{const s=SillyTavern.getContext().extensionSettings.autopic2;s.presets=[{name:'수채화',config:{style:'watercolor'}}];}); /* 프리셋이 있어야 '프리셋 빠른 선택'이 보임 */
 const wand=await p.evaluate(()=>[...document.querySelectorAll('#ap2-wand .list-group-item')].map(x=>x.innerText.trim()));ok('마법봉 메뉴: '+wand.join(' / '),wand.some(x=>/수동 생성/.test(x)));
 await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());await p.waitForSelector('dialog.ap2-studio .ap2-nav-item');
 const nav=await p.evaluate(()=>[...document.querySelectorAll('dialog.ap2-studio .ap2-nav-item')].map(x=>x.innerText.trim()));
 const page=async k=>{await p.locator(`dialog.ap2-studio .ap2-nav-item[data-page=${k}]`).click();await p.waitForTimeout(500);return p.evaluate(k=>document.querySelector(`dialog.ap2-studio .ap2-page[data-page=${k}]`).textContent,k);};
 for(const t of['시작','그림 설정','인물'])ok('탭 '+t,nav.includes(t));
 const h=await page('home'),i=await page('image'),c=await page('characters');
 ok('시작 · 프리셋 빠른 선택',h.includes('프리셋 빠른 선택'));
 for(const t of['그림 형식','그릴 장수','프리셋 · 백업','한국어 번역본 생성하기'])ok('그림 설정 · '+t,i.includes(t));
 for(const t of['월드인포에서 가져오기','인물 불러오기','등록 전 확인'])ok('인물 · '+t,c.includes(t));
 await p.locator('dialog.ap2-studio button',{hasText:'사용법'}).first().click();await p.waitForTimeout(500);
 const d=p.locator('dialog[open]').last();const titles=await d.locator('.ap2-guide-topic summary').allInnerTexts();ok('맨 위 9개가 새 기능',titles[0].startsWith('답변 전체 그리기')&&titles[8].startsWith('프리셋만'));
 await d.locator('.ap2-guide-topic summary').nth(3).click();ok('누르면 여는 곳이 보임',(await d.locator('.ap2-guide-topic p').nth(3).innerText()).startsWith('여는 곳:'));
 for(const[q,t]of[['인물로 저장','그림 속 인물을 저장'],['봇카드','봇카드에 외형 태그 넣기'],['월드인포','월드인포에서 인물 가져오기'],['썸네일','프리셋 사진 보기'],['안라스','안라스 · V5 잔여량']]){await d.locator('input[type=search]').fill(q);await p.waitForTimeout(150);ok(`'${q}' 찾기`,(await d.locator('.ap2-guide-topic summary').allInnerTexts()).includes(t));}
 ok('이어 그리기는 안 나옴',!(await d.innerText()).includes('이어 그리기'));
 ok('옆으로 안 넘침',await d.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
 await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
