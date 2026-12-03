// 깡통 본문 사진 찍기 (테스트 실리, 밝은 테마 Paper Light(테스트 실리 themes에 만든 흰 테마), 휴대폰 412px · PC 1100px)
// 사용: node notes/post/shots.cjs <저장 폴더>   → png를 찍고, 같은 이름 .webp도 만듦(python PIL)
// 예시 그림은 user/images/autopic2/aaaaaaa1-…-00000000000{1..4}.png (단순 풍경 그림)
const {chromium}=require('playwright');const path=require('path');const {execSync}=require('child_process');
const out=process.argv[2]||'.';
const ART=i=>`/user/images/autopic2/aaaaaaa1-0000-4000-8000-00000000000${i}.png`;
const PRESETS=['수채화','셀 애니','연필 스케치','파스텔 동화','도트 그림','흑백 만화','유화 풍경','시네마틱','소프트 일러스트','레트로 애니','펜 드로잉','네온 밤거리'];
const LIB=['하린','도윤','서아','이안'];
(async()=>{const b=await chromium.launch();
 const phone=await b.newContext({viewport:{width:412,height:860},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'});
 const p=await phone.newPage();
 const jobs=[1,2,3,4,1,3].map((n,i)=>({id:`art${i}`,url:ART(n),status:'done',created:new Date(Date.now()-i*60000).toISOString(),scene:{title:'',prompt:'scenery',after:1,characters:[{name:LIB[i%4],prompt:'girl'}]},config:{model:'nai-diffusion-4-5-full',width:832,height:1216,steps:28,scale:5,style:'',negative:''},seed:i+1}));
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs}}));
 const ready=async()=>{await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);};
 await p.goto('http://127.0.0.1:8000/');await ready();
 const backup=await p.evaluate(async({PRESETS,LIB,ART1,ART2})=>{
   const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2;
   const keep=JSON.stringify({presets:s.presets,library:s.library,fav:c.extensionSettings.autopic2_preset_favorites,active:c.extensionSettings.autopic2_active_style,folds:c.extensionSettings.autopic2_folds,look:s.look,placement:s.placement,hidden:c.extensionSettings.autopic2_hidden_jobs,theme:c.powerUserSettings?.theme});
   s.presets=PRESETS.map((name,i)=>({name,config:{model:'nai-diffusion-4-5-full',steps:28,style:`${name} style, soft light`,negative:'lowres',look:''}}));
   s.library=LIB.map((name,i)=>({id:`l${i}`,name,appearance:i%2?'boy, short black hair':'girl, long hair',outfit:'',negative:'',player:false,profiles:[]}));
   Object.assign(s,{transparent:false,model:'nai-diffusion-4-5-full',steps:28,style:'수채화 style, soft light',negative:'lowres',look:''});c.extensionSettings.autopic2_preset_favorites=['수채화','셀 애니'];c.extensionSettings.autopic2_active_style='수채화';
   c.extensionSettings.autopic2_folds={open:['자동 삽화']};c.extensionSettings.autopic2_hidden_jobs=[];delete c.extensionSettings.autopic2_tab_order;s.placement='auto';s.automatic='off';
   await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];m.mes='창밖으로 노을이 번지고 있었다. 언덕 너머로 보랏빛 그림자가 길게 늘어졌다.\n\n"오늘은 여기까지 걷자." 하린이 조용히 말했다.\n\n둘은 언덕 위 벤치에 나란히 앉아 해가 지는 것을 바라보았다.';
   const job=(id,url,seed)=>({id,url,status:'done',created:new Date(Date.now()-seed*1000).toISOString(),scene:{title:'',prompt:'sunset hills',after:1,characters:[{name:'하린',prompt:'girl'}]},plainScene:{title:'',prompt:'sunset hills',camera:'wide shot',after:1,evidence:'',characters:[{name:'하린',prompt:'girl, sitting'}]},config:{model:'nai-diffusion-4-5-full',width:832,height:1216,steps:28,scale:5,style:'수채화 style, soft light',negative:'lowres'},seed});
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:1,quote:'',source:m.mes},versions:[job('c1',ART1,1),job('c2',ART2,2)],selected:0}]}}}};
   c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,2500));return keep;
 },{PRESETS,LIB,ART1:ART(1),ART2:ART(2)});
 // 밝은 테마
 await p.evaluate(async()=>{const sel=document.querySelector('#themes');if(sel){sel.value='Paper Light';sel.dispatchEvent(new Event('change',{bubbles:true}));window.jQuery?.(sel).trigger('change');}SillyTavern.getContext().saveSettingsDebounced();await new Promise(r=>setTimeout(r,3000));});
 await p.reload();await ready();
 await p.evaluate(async()=>{await SillyTavern.getContext().selectCharacterById(0);await new Promise(r=>setTimeout(r,2500));});
 const shot=async(name,clip)=>{await p.waitForTimeout(400);await p.screenshot({path:path.join(out,`${name}.png`),...(clip?{clip}:{})});console.log('찍음',name);};
 const cdp=await phone.newCDPSession(p);const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 // 1) 채팅 삽화
 await p.locator('#chat .ap2-figure').first().scrollIntoViewIfNeeded();await p.evaluate(()=>{const f=document.querySelector('#chat .ap2-figure');f.scrollIntoView({block:'center'});});await shot('chat');
 // 2) 큰 그림 보기
 await p.locator('#chat .ap2-image-open').first().tap();await p.waitForTimeout(400);await p.locator('#chat .ap2-image-open').first().tap();await p.waitForTimeout(900);
 if(!await p.locator('dialog.ap2-viewer').count()){await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(900);}
 await shot('viewer');
 // 3) 연필 그림 형식
 await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'수정'}).tap();await p.waitForTimeout(1000);
 const qe=p.locator('dialog',{hasText:'다시 그리기'}).last();
 await qe.locator('section',{hasText:'그림 형식'}).first().scrollIntoViewIfNeeded();await shot('pencil-format');
 await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.keyboard.press('Escape');await p.waitForTimeout(300);
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 // 확장 칸
 await p.locator('#extensions-settings-button').first().click();await p.waitForTimeout(700);await p.locator('#ap2-settings > .inline-drawer-header').click();await p.waitForTimeout(1000);
 const host=p.locator('#ap2-settings'),nav=host.locator('.ap2-nav'),page=host.locator('.ap2-page:not([hidden])');
 const top=async()=>{await host.locator('.ap2-hostbar').evaluate(n=>n.scrollIntoView({block:'start'}));await p.waitForTimeout(300);};
 // 4) 시작 탭 구역 접기
 await top();const hd=await host.locator('> .inline-drawer-header').boundingBox();const sb=await host.locator('.ap2-settings').first().boundingBox();const y0=Math.max(0,hd.y-4);await shot('fold',{x:0,y:y0,width:412,height:Math.min(860,sb.y+sb.height+6)-y0});
 // 5) 프리셋 고르기 창
 const qs=page.locator('section.ap2-section',{has:p.locator('h3',{hasText:'프리셋 빠른 선택'})});if(await qs.getAttribute('data-plus-fold')==='closed'){await qs.locator('.ap2-section-head').tap();await p.waitForTimeout(400);}
 await page.locator('.ap2-plus-chooser-name:visible').first().tap();await p.waitForTimeout(700);await shot('picker');
 await p.evaluate(()=>document.querySelectorAll('dialog.ap2-plus-picker[open]').forEach(d=>d.close()));await p.waitForTimeout(300);
 // 6) 탭 꾹 눌러 끌기 (갤러리 탭을 앞으로 끄는 중)
 await nav.locator('.ap2-nav-item',{hasText:'갤러리'}).scrollIntoViewIfNeeded();await top();
 const g=await nav.locator('.ap2-nav-item',{hasText:'갤러리'}).boundingBox(),nb=await nav.boundingBox();
 await touch('touchStart',g.x+g.width/2,g.y+g.height/2);await p.waitForTimeout(650);
 for(let i=1;i<=8;i++){await touch('touchMove',g.x+g.width/2+(nb.x+120-g.x-g.width/2)*i/8,g.y+g.height/2);await p.waitForTimeout(30);}
 await p.waitForTimeout(200);const hb=await host.locator('.ap2-hostbar').boundingBox();await shot('drag-tab',{x:0,y:Math.max(0,hb.y-60),width:412,height:hb.height+120});
 await touch('touchEnd');await p.waitForTimeout(500);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();delete c.extensionSettings.autopic2_tab_order;c.saveSettingsDebounced();});
 // 7) 인물 카드 끌기
 await nav.locator('.ap2-nav-item',{hasText:'인물'}).tap();await p.waitForTimeout(1000);
 const cards=page.locator('.ap2-stack > details.ap2-character');await cards.nth(0).scrollIntoViewIfNeeded();await p.evaluate(()=>window.scrollBy(0,0));
 await cards.nth(1).evaluate(n=>n.scrollIntoView({block:'center'}));await p.waitForTimeout(300);
 const c3=await cards.nth(2).locator(':scope > summary').boundingBox(),c1=await cards.nth(0).locator(':scope > summary').boundingBox();
 await touch('touchStart',c3.x+80,c3.y+c3.height/2);await p.waitForTimeout(650);
 for(let i=1;i<=8;i++){await touch('touchMove',c3.x+80,c3.y+c3.height/2+(c1.y-10-c3.y)*i/8);await p.waitForTimeout(30);}
 await p.waitForTimeout(200);await shot('drag-people');await touch('touchCancel'===''?'touchEnd':'touchEnd');await p.waitForTimeout(400);
 // 인물 순서 되돌림(되돌리기 버튼)
 const undo=page.getByRole('button',{name:'되돌리기'});if(await undo.isEnabled().catch(()=>false)){await undo.tap();await p.waitForTimeout(600);}
 // 8) 그림 설정 탭 프리셋 · 백업
 await nav.locator('.ap2-nav-item',{hasText:'그림 설정'}).tap();await p.waitForTimeout(1000);
 const fold=page.locator('details.ap2-group',{has:p.locator('summary',{hasText:'프리셋 · 백업'})});
 if(!await fold.evaluate(d=>d.open))await fold.locator('summary').tap();await p.waitForTimeout(500);
 await fold.evaluate(n=>n.scrollIntoView({block:'start'}));await p.evaluate(()=>window.scrollBy(0,-20));await shot('backup');
 // 9) 표시 탭 선택창
 await top();await nav.locator('.ap2-nav-item',{hasText:'표시'}).tap();await p.waitForTimeout(900);
 const sec=page.locator('section.ap2-section',{has:p.locator('select')}).first();if(await sec.getAttribute('data-plus-fold')==='closed'){await sec.locator('.ap2-section-head').tap();await p.waitForTimeout(400);}
 const sel=page.locator('select:visible').first();await sel.evaluate(n=>n.scrollIntoView({block:'center'}));await sel.tap();await p.waitForTimeout(700);await shot('select-sheet');
 await p.evaluate(()=>document.querySelectorAll('dialog.ap2-plus-select-sheet[open]').forEach(d=>d.close()));await p.waitForTimeout(300);
 // 10) 갤러리
 await top();await nav.locator('.ap2-nav-item',{hasText:'갤러리'}).tap();await p.waitForTimeout(1500);
 await top();await shot('gallery');
 // PC 큰 창
 const pc=await b.newContext({viewport:{width:1100,height:760},deviceScaleFactor:2});const q=await pc.newPage();
 await q.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));await q.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs}}));
 await q.goto('http://127.0.0.1:8000/');await q.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await q.waitForTimeout(1500);
 await q.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await q.waitForTimeout(1200);
 await q.screenshot({path:path.join(out,'pc-studio.png')});console.log('찍음 pc-studio');
 await q.locator('dialog.ap2-studio .ap2-nav-item',{hasText:'프롬프트'}).click();await q.waitForTimeout(900);await q.screenshot({path:path.join(out,'pc-prompt.png')});console.log('찍음 pc-prompt');
 // 되돌림
 await p.evaluate(async keep=>{const k=JSON.parse(keep),c=SillyTavern.getContext(),s=c.extensionSettings.autopic2;s.presets=k.presets;s.library=k.library;s.look=k.look;s.placement=k.placement;
   c.extensionSettings.autopic2_preset_favorites=k.fav;c.extensionSettings.autopic2_active_style=k.active;c.extensionSettings.autopic2_folds={all:true};c.extensionSettings.autopic2_hidden_jobs=k.hidden??[];delete c.extensionSettings.autopic2_tab_order;
   const sel=document.querySelector('#themes');if(sel&&k.theme){sel.value=k.theme;sel.dispatchEvent(new Event('change',{bubbles:true}));}
   c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));},backup);
 await b.close();
 execSync(`python3 -c "import glob,os\nfrom PIL import Image\nfor f in glob.glob(os.path.join('${out}','*.png')):\n  im=Image.open(f).convert('RGB');w=im.width//2 if im.width>1200 else im.width;im=im.resize((w,round(im.height*w/im.width)));im.save(f[:-4]+'.webp',quality=82)"`);
 console.log('webp 완료');
})();
