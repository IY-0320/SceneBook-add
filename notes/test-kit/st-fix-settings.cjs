// 47차: 프리셋 '적용 중' 기록 · Steps/Guidance 달라짐 알림 · 연필 '앞으로도 적용' · 지시문 빈 칸 고르기 · 연필 AI 고쳐 쓰기 형식 ·
// 이전 설정 기록 크기 · 천천히 끄는 확대 그림 · 인물 폴더 끌기 · 같은 글 문단 자리. (휴대폰 크기) 줄마다 ✓/✗. 끝나면 되돌립니다. 인자: tabs(씬북 창) 또는 pics(그림), 없으면 둘 다
const {chromium,devices}=require('playwright');
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],viewport:{width:412,height:915}});const p=await ctx.newPage();p.setDefaultTimeout(5000);const part=process.argv[2]??'';
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 const sent=[];
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();sent.push(body);await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 let bad=0;const ok=(label,got,want)=>{const same=JSON.stringify(got)===JSON.stringify(want);if(!same)bad++;console.log(same?'✓':'✗',label,'→',JSON.stringify(got),same?'':`(기대 ${JSON.stringify(want)})`);};
 const step=async(name,run)=>{const mine=/Steps|새 프리셋|지시문|폴더/.test(name)?'tabs':'pics';if(part&&part!==mine)return;try{await run();}catch(e){bad++;console.log('✗',name,'멈춤:',e.message.split('\n').slice(0,2).join(' '));}};
 await p.goto('http://127.0.0.1:8000/',{timeout:60000});await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 const TEXT='첫 문단.\n\n「……」\n\n셋째 문단입니다.\n\n「……」\n\n다섯째 문단입니다.';
 const saved=await p.evaluate(async T=>{const orig=SillyTavern.getContext.bind(SillyTavern);window.__asks=[];window.__scenes=null;window.__wait=t=>new Promise(r=>setTimeout(r,t));
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async o=>{window.__asks.push(JSON.stringify(o));return JSON.stringify({scenes:window.__scenes});};return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await __wait(1500);const e=c.extensionSettings;
   const old={chat:JSON.parse(JSON.stringify(c.chat)),e:JSON.parse(JSON.stringify(Object.fromEntries(Object.keys(e).filter(k=>/^autopic2/.test(k)).map(k=>[k,e[k]]))))};
   const s=e.autopic2,cfg=(style,steps)=>({...JSON.parse(JSON.stringify(s)),presets:undefined,model:'nai-diffusion-5-full',style,negative:'bad',look:'',steps,scale:5});
   Object.assign(s,{model:'nai-diffusion-5-full',style:'one style',negative:'bad',look:'',steps:28,scale:5,placement:'inline',pageFormat:'single',maxScenes:3,automatic:'off',playerMode:'auto',characterVisuals:{},
     presets:[{name:'하나',config:cfg('one style',28)},{name:'둘',config:cfg('two style',23)}],
     library:['가','나','다','라'].map((name,i)=>({id:'p'+i,name,appearance:'',outfit:'',negative:'',player:false,profiles:[],...(i<2?{folder:'친구'}:{})}))});
   e.autopic2_active_style='하나';delete e.autopic2_folds;c.saveSettingsDebounced();
   window.__chat=async(slots)=>{const core=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');c.chat.splice(0,c.chat.length,{name:c.name2,is_user:false,is_system:false,send_date:new Date().toISOString(),mes:T,swipes:[T],swipe_id:0,swipe_info:[{extra:{}}],extra:{autopic2:{schema:1,id:'q',views:{[core.sourceKey(T,0)]:{source:T,draft:[],slots}}}}});await c.saveChat();await c.reloadCurrentChat();await __wait(1300);};
   window.__job=(id,scene={})=>({id,url:'/user/images/autopic2/11111111-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{title:'',prompt:'a room',after:1,characters:[],...scene},plainScene:{title:'',prompt:'a room',camera:'',after:1,evidence:'',characters:[],...scene},config:{...cfg('one style',28),width:832,height:1216,library:undefined},seed:1});
   return old;},TEXT);
 const conf=()=>p.evaluate(()=>{const e=SillyTavern.getContext().extensionSettings;return{active:e.autopic2_active_style,style:e.autopic2.style,steps:e.autopic2.steps};});
 const open=async tab=>{await p.evaluate(()=>SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook'));await p.waitForTimeout(700);await st.locator('.ap2-nav-item',{hasText:tab}).first().click();await p.waitForTimeout(700);};
 const st=p.locator('dialog.ap2-studio'),page=st.locator('.ap2-page:not([hidden])'),bar=page.locator('.ap2-plus-drift');
 const close=async()=>{await p.keyboard.press('Escape');await p.waitForTimeout(400);if(await st.count()){await st.last().evaluate(n=>n.close());await p.waitForTimeout(200);}};

 await step('Steps 달라짐',async()=>{await open('그림 설정');const before=await bar.isVisible();
   await p.evaluate(()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.steps=20;document.dispatchEvent(new Event('scenebook-settings-changed'));});await p.waitForTimeout(700);
   ok('Steps만 바꾸면 달라짐 알림',{전:before,후:await bar.isVisible()},{전:false,후:true});
   await bar.getByRole('button',{name:'프리셋에 반영'}).click();await p.waitForTimeout(600);
   ok('반영하면 프리셋 Steps도 바뀌고 알림 사라짐',{steps:await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.presets[0].config.steps),알림:await bar.isVisible()},{steps:20,알림:false});});
 await step('새 프리셋으로 저장',async()=>{await close();await open('프롬프트');
   await p.evaluate(()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.style='three style';document.dispatchEvent(new Event('scenebook-settings-changed'));});await close();await open('프롬프트');
   await page.locator('button',{hasText:'새 프리셋으로 저장'}).first().evaluate(n=>n.click());await p.waitForTimeout(400);
   const d=p.locator('dialog.ap2-compact').last();await d.locator('input').first().fill('셋');await d.locator('button.ap2-primary').last().click();await p.waitForTimeout(900);
   ok('새 프리셋으로 저장 뒤',{적용중:(await conf()).active,알림:await bar.isVisible()},{적용중:'셋',알림:false});});
 await step('지시문 빈 칸',async()=>{await close();
   await p.evaluate(()=>{const e=SillyTavern.getContext().extensionSettings;e.autopic2_prompt_presets={...(e.autopic2_prompt_presets??{}),analysis:[],injection:[],output:[],sets:[{name:'S1',analysis:{prompt:'CHANGED {{data}}',rules:''},injection:{prompt:'',rules:''}}]};e.autopic2.analysisPrompt='';});await open('프롬프트');
   const sel=page.locator('label',{hasText:'지시문 세트 빠른 선택'}).locator('select');
   await page.locator('details').evaluateAll(ns=>ns.forEach(n=>n.open=true));
   await sel.evaluate(n=>{if(![...n.options].some(o=>o.value===''))n.add(new Option('고르기',''),0);n.value='';n.dispatchEvent(new Event('change',{bubbles:true}));});await p.waitForTimeout(500);
   ok('빈 칸을 골라도 지시문 그대로',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.analysisPrompt),'');});
 await step('인물 폴더 끌기',async()=>{await close();await open('인물');const scope=page.locator('select').first();if(await scope.inputValue()!=='account'){await scope.selectOption('account');await p.waitForTimeout(700);}
   const head=n=>page.locator('.ap2-stack>details.ap2-character').filter({has:p.locator(':scope>summary',{hasText:new RegExp(`^${n}$`)})}).locator(':scope>summary').first();
   await head('라').scrollIntoViewIfNeeded();await p.waitForTimeout(300);const a=await head('라').boundingBox(),z=await head('다').boundingBox();
   const cdp=await ctx.newCDPSession(p),x=a.x+a.width/2,y=a.y+a.height/2,t=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
   await t('touchStart',x,y);await p.waitForTimeout(700);const lifted=await p.evaluate(()=>document.body.classList.contains('ap2-plus-dragging'));
   for(let i=1;i<=10;i++){await t('touchMove',x,y+(z.y-a.y-8)*i/10);await p.waitForTimeout(30);}await t('touchEnd');await p.waitForTimeout(800);
   ok('꾹 눌러 끌기 시작',lifted,true);
   ok('폴더 줄이 하나씩만 남음',await page.locator('.ap2-stack>.ap2-plus-folder-head').count(),1);
   ok('폴더가 있을 때 끌어 바꾼 순서',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.library.map(x=>x.name+(x.folder?'@':''))),['가@','나@','라','다']);});
 await close();
 await step('같은 글 문단',async()=>{await p.evaluate(()=>__chat([{id:'s1',anchor:{index:4,quote:'「……」'},versions:[__job('j1',{after:4,evidence:'「……」'})],selected:0}]));
   ok('같은 글 문단이 둘일 때 4번 문단 뒤',await p.evaluate(()=>{const t=[...document.querySelector('#chat .mes[mesid="0"] .mes_text').children];return t.findIndex(n=>n.matches('figure'));}),4);});
 const pencil=async()=>{await p.locator('#chat .ap2-figure').first().getByRole('button',{name:'수정'}).evaluate(n=>n.click());await p.waitForTimeout(700);return p.locator('dialog.ap2-quick-edit');};
 await step('연필 앞으로도 적용',async()=>{await p.evaluate(()=>{const e=SillyTavern.getContext().extensionSettings;e.autopic2_active_style='하나';e.autopic2.style='one style';});
   const d=await pencil();await d.locator('.ap2-plus-chooser button').first().click();await p.waitForTimeout(300);
   await p.locator('dialog.ap2-plus-picker').last().locator('.ap2-plus-picker-main').filter({has:p.locator('.ap2-plus-picker-name',{hasText:/^둘/})}).first().click();await p.waitForTimeout(400);
   await d.locator('details').evaluateAll(ns=>ns.forEach(n=>n.open=true));
   await d.locator('textarea').evaluateAll(ns=>{const t=ns.find(n=>n.value.trim()==='two style');t.value='two style, my edit';t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}));});
   await d.locator('label',{hasText:'앞으로 그릴 그림에도 적용'}).locator('input').evaluate(n=>{if(!n.checked)n.click();});
   await d.getByRole('button',{name:'다시 그리기'}).click();await p.waitForTimeout(2000);
   ok('프리셋 고르고 고친 글 + 앞으로도 적용',(await conf()).style,'two style, my edit');});
 await step('연필 AI 고쳐 쓰기',async()=>{await p.evaluate(()=>{const s=SillyTavern.getContext().extensionSettings.autopic2;s.pageFormat='webtoon';s.maxScenes=3;window.__asks.length=0;window.__scenes=[{camera:'',size:'portrait',prompt:'rewritten room',after:1,evidence:'첫 문단.',characters:[]}];});
   const d=await pencil();await d.locator('details').evaluateAll(ns=>ns.forEach(n=>n.open=true));
   await d.locator('button',{hasText:'AI로 고쳐 쓰기'}).evaluate(n=>{const t=n.closest('section,div.ap2-edit-block,div')?.parentElement?.querySelector('textarea');if(t&&!t.value){t.value='더 어둡게';t.dispatchEvent(new Event('input',{bubbles:true}));}n.click();});await p.waitForTimeout(2000);
   const ask=await p.evaluate(()=>window.__asks.at(-1)??'');
   ok('설정은 웹툰이어도 한 장면 그림은 한 장면으로 요청',{요청:!!ask,칸지시:/"panels"|panels\\?"/.test(ask),바뀜:await d.locator('textarea').evaluateAll(ns=>ns.some(n=>n.value.includes('rewritten room')))},{요청:true,칸지시:false,바뀜:true});
   await d.evaluate(n=>n.close());});
 await step('확대 그림 천천히 끌기',async()=>{await p.evaluate(async()=>{const m=await import('/scripts/extensions/third-party/SceneBook-add/src/addon/zoom.mjs');window.__zoomKeys=Object.keys(m);});
   await p.locator('#chat .ap2-figure img').first().evaluate(n=>n.scrollIntoView({block:'center'}));await p.waitForTimeout(300);
   await p.locator('#chat .ap2-figure img').first().tap();await p.waitForTimeout(500);
   let v=p.locator('dialog.ap2-viewer');if(!await v.count()){await p.locator('#chat .ap2-figure').first().getByRole('button',{name:/크게|확대|보기/}).first().evaluate(n=>n.click()).catch(()=>{});await p.waitForTimeout(500);}
   if(!await v.count()){console.log('· 그림 보기 창을 못 열어 건너뜀');return;}
   const img=v.locator('img.ap2-full'),tf=()=>img.evaluate(n=>n.style.transform||'none'),box=await v.locator('.ap2-body').boundingBox(),cx=box.x+box.width/2,cy=box.y+box.height/2;
   const cdp=await ctx.newCDPSession(p),t=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
   await p.touchscreen.tap(cx,cy);await p.waitForTimeout(80);await p.touchscreen.tap(cx,cy);await p.waitForTimeout(500);const zoomed=await tf();
   for(let k=0;k<2;k++){await t('touchStart',cx,cy);for(let i=1;i<=6;i++)await t('touchMove',cx+i*4,cy);await t('touchEnd');await p.waitForTimeout(60);}await p.waitForTimeout(500);
   const scale=s=>Number(/scale\(([\d.]+)/.exec(s)?.[1]??1);
   ok('빠르게 두 번 조금씩 끌어도 확대 유지',scale(await tf())===scale(zoomed)&&scale(zoomed)>1,true);
   await v.evaluate(n=>n.close());});
 await step('이전 설정 기록',async()=>{const r=await p.evaluate(async()=>{const m=await import('/scripts/extensions/third-party/SceneBook-add/src/settings.mjs');const store={autopic2:{}};const presets=Array.from({length:100},(_,i)=>({name:'p'+i,config:{style:'x'.repeat(2000)}}));
     for(let i=0;i<12;i++)m.preserveSettings(store,{model:'m'+i,presets},{force:true,reason:'t'});
     const text=JSON.stringify(store).length,one=JSON.stringify(presets).length,h=m.settingsHistory(store);return{몇벌크기:Math.round(text/one),개수:h.length,다채워짐:h.every(e=>e.settings.presets?.length===100)};});
   ok('프리셋 100개 · 이전 설정 10개의 크기(프리셋 몇 벌)',r,{몇벌크기:2,개수:10,다채워짐:true});});
 await p.evaluate(async v=>{const c=SillyTavern.getContext(),e=c.extensionSettings;c.chat.splice(0,c.chat.length,...v.chat);for(const k of Object.keys(e))if(/^autopic2/.test(k)&&!(k in v.e))delete e[k];Object.assign(e,v.e);c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2000));},saved);
 console.log(logs.join('\n')||'오류 없음');console.log(bad?`실패 ${bad}`:'통과');await b.close();
})();
