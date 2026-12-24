// 마지막에 테마 CSS가 버튼 위치를 바꿔도 화살표 · 이름을 누르면 확장 칸이 열리는지 봅니다(1.6.2에서 겪은 문제).
// 버전 글자 누르기: 확장 칸 · 큰 창 두 곳에서 '이번 업데이트' 창이 열리고, 확장 칸은 접히거나 펴지지 않는지 봅니다. 인자: 사진 폴더
const {chromium}=require('playwright');
(async()=>{const out=process.argv[2];const b=await chromium.launch();const x=await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await x.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message);});
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 const news=p.locator('dialog.ap2-plus-news');
 // 확장 칸
 await p.locator('#extensions-settings-button .drawer-toggle').click();await p.waitForTimeout(700);
 const badge=p.locator('.ap2-drawer-title .ap2-plus-version');await badge.scrollIntoViewIfNeeded();
 const open=()=>p.evaluate(()=>getComputedStyle(document.querySelector('#ap2-settings-content')).display);
 const before=await open();await p.screenshot({path:out+'/news-badge.png'});await badge.tap();await p.waitForTimeout(700);
 console.log('확장 칸: 창',await news.count(),'| 칸 상태 그대로',before===await open(),'|',(await badge.boundingBox()).height,'px 높이');
 console.log((await news.innerText()).replace(/\n+/g,' / '));await p.screenshot({path:out+'/news-dialog.png'});
 await news.locator('.ap2-close').click();await p.waitForTimeout(300);console.log('닫힘',await news.count()===0,'| 확장 칸 그대로 열림',await badge.isVisible());
 await p.locator('.ap2-drawer-title').click({position:{x:5,y:10}});await p.waitForTimeout(600);console.log('이름을 누르면 전처럼 펴짐',before!==await open());
 // 큰 창
 await p.evaluate(()=>SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook'));await p.waitForTimeout(900);
 await p.locator('dialog.ap2-studio .ap2-plus-version').tap();await p.waitForTimeout(400);console.log('큰 창: 창',await news.count());await p.screenshot({path:out+'/news-big.png'});
 await news.locator('.ap2-close').click();await p.waitForTimeout(300);console.log('큰 창 남아 있음',await p.locator('dialog.ap2-studio[open]').count());
 await p.locator('dialog.ap2-studio .ap2-plus-version').scrollIntoViewIfNeeded();await p.screenshot({path:out+'/news-studio.png'});
 await p.evaluate(()=>{const r=document.documentElement.style;r.setProperty('--SmartThemeBodyColor','rgb(220,220,210)');r.setProperty('--SmartThemeBlurTintColor','rgb(23,23,23)');});
 await p.locator('dialog.ap2-studio .ap2-plus-version').tap();await p.waitForTimeout(400);await p.screenshot({path:out+'/news-dark.png'});
 // 테마가 버튼을 건드린 경우: 줄 어디를 눌러도 칸이 열리고, 버튼을 누를 때만 업데이트 창
 await news.locator('.ap2-close').click();await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(300);
 const H='.inline-drawer-header',base=`${H}{position:relative!important}${H} .inline-drawer-icon{opacity:1!important;filter:none!important}`,spot={화살표:.955,이름:.05,빈곳:.75};
 for(const [name,css]of Object.entries({'위치 기준 풀림':`${base}${H} button{position:static!important}`,'> 왼쪽으로 뺌':`${base}${H} button{position:static!important}${H} i{position:absolute!important;left:14px}`,'아이콘을 왼쪽 자리로(사용자 폰 모양)':`${base}${H}:has(b i,b .fa-solid){padding-left:54px!important}${H} button{position:static}${H} b i,${H} b .fa-solid{position:absolute;left:18px;top:50%;transform:translateY(-50%);width:28px;font-size:14px!important}`,'버튼 상자 없앰':`${base}${H} button{display:contents!important}`,'누르는 여유를 크게':`${base}${H} button::after{position:fixed!important;inset:0!important}`})){
  await p.evaluate(css=>{let s=document.getElementById('plus-theme');if(!s){s=document.createElement('style');s.id='plus-theme';document.head.append(s);}s.textContent=css;},css);
  const head=p.locator('#ap2-settings > '+H),r={};await head.scrollIntoViewIfNeeded();
  for(const [where,at]of Object.entries(spot)){const q=await head.boundingBox(),was=await open();await p.touchscreen.tap(q.x+q.width*at,q.y+q.height/2);await p.waitForTimeout(600);const n=await news.count();r[where]=n?'업데이트 창':was!==await open()?'칸 열림/닫힘':'아무 일 없음';if(n)await news.locator('.ap2-close').click();await p.waitForTimeout(150);}
  const v=await p.locator('.ap2-drawer-title .ap2-plus-version > span').first().boundingBox();await p.touchscreen.tap(v.x+v.width/2,v.y+v.height/2);await p.waitForTimeout(500);r.버전=await news.count()?'업데이트 창':'안 열림';if(await news.count())await news.locator('.ap2-close').click();await p.waitForTimeout(150);
  const w=await p.evaluate(()=>{const a=document.querySelector('.ap2-drawer-title .ap2-plus-version').getBoundingClientRect(),c=document.querySelector('.ap2-drawer-title .ap2-plus-version-arrow').getBoundingClientRect();return a.width?c.left>a.left&&c.right<a.right&&c.top>a.top&&c.bottom<a.bottom:null;});r['> 버튼 안']=w;const good=w!==false&&Object.keys(spot).every(k=>r[k]==='칸 열림/닫힘');console.log(good?'✓':'✗','테마:',name,JSON.stringify(r));if(name.startsWith('>'))await p.screenshot({path:out+'/news-theme.png'});}
 console.log(errs.join('\n')||'오류 없음');await b.close();})().catch(e=>{console.log(String(e).slice(0,500));process.exit(1);});
