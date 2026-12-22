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
 console.log(errs.join('\n')||'오류 없음');await b.close();})().catch(e=>{console.log(String(e).slice(0,500));process.exit(1);});
