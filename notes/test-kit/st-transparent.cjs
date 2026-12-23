// 투명 배경(23차): ① 프리셋 적용 뒤 투명 배경 스위치만 바꿔도 "프리셋과 달라졌습니다" 칸이 뜨는지,
// [그대로 두기] → 다른 프리셋 → 다시 그 프리셋이면 프리셋 값(켬)으로, [프리셋에 반영] → 꺼진 채 유지.
// ② 투명 배경으로 그린 그림을 스위치를 끈 뒤 재생성하면 서버로 가는 요청이 꺼진 값인지(generate 요청을 가로챔).
// 휴대폰(Pixel 7). 끝나면 설정 · 첫 메시지 되돌림. 인자: 스크린샷 폴더(선택)
const {chromium,devices}=require('playwright');const path=require('path');const out=process.argv[2];
const ART='/user/images/autopic2/aaaaaaa1-0000-4000-8000-000000000001.png',V5='nai-diffusion-5-full';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 const sent=[];
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();sent.push(body.config);await r.fulfill({json:{id:body.id,url:ART,status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:9}});});
 const ready=async()=>{await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);};
 await p.goto('http://127.0.0.1:8000/');await ready();
 const saved=await p.evaluate(async({ART,V5})=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2;await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const m=c.chat[0],old=JSON.stringify({s,a:c.extensionSettings.autopic2_active_style,f:c.extensionSettings.autopic2_folds,mes:m.mes,extra:m.extra??{}});
   Object.assign(s,{pageFormat:'single',model:V5,scheduler:'karras',style:'flat color, white background',transparent:true});
   s.presets=[{name:'투명',config:{...s,presets:undefined}},{name:'배경',config:{...s,style:'scenery',transparent:false,presets:undefined}}];
   c.extensionSettings.autopic2_active_style='투명';c.extensionSettings.autopic2_folds={all:true};
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   m.mes='하린이 손을 흔들었다.\n\n"다녀올게."';
   const job={id:'tp1',url:ART,status:'done',created:new Date().toISOString(),scene:{title:'',prompt:'girl waving',after:1,characters:[]},plainScene:{title:'',prompt:'girl waving',camera:'',after:1,evidence:'',characters:[]},
     config:{model:V5,width:832,height:1216,steps:28,scale:5,sampler:'k_euler_ancestral',scheduler:'karras',cfgRescale:0,style:'flat color, white background',negative:'',quality:false,budgetGuard:true,transparent:true,references:[],useCoords:true,useOrder:true},seed:3};
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'t1',anchor:{index:1,quote:'',source:m.mes},versions:[job],selected:0}]}}}};
   c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2500));return old;},{ART,V5});
 await p.reload();await ready();await p.evaluate(async()=>{await SillyTavern.getContext().selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));});
 await p.locator('#extensions-settings-button').first().click();await p.waitForTimeout(700);await p.locator('#ap2-settings > .inline-drawer-header').click();await p.waitForTimeout(1200);
 const host=p.locator('#ap2-settings'),page=host.locator('.ap2-page:not([hidden])');
 await host.locator('.ap2-nav-item',{hasText:'그림 설정'}).tap();await p.waitForTimeout(1200);
 const bar=page.locator('.ap2-plus-drift');
 const toggle=async()=>{const box=page.locator('label,.ap2-field',{hasText:'투명 배경'}).locator('input[type=checkbox]').first();
   await box.evaluate(n=>{const sec=n.closest('section.ap2-section');if(sec?.dataset.plusFold==='closed')sec.querySelector('.ap2-section-head')?.click();});await p.waitForTimeout(300);
   await box.evaluate(n=>n.scrollIntoView({block:'center'}));await box.evaluate(n=>n.click());await p.waitForTimeout(1500);};
 const setting=()=>p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.transparent);
 const presetVal=()=>p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.presets[0].config.transparent);
 const apply=name=>p.evaluate(async name=>{const m=await import('/scripts/extensions/third-party/SceneBook-add/src/addon/style-presets.mjs');const i=SillyTavern.getContext().extensionSettings.autopic2.presets.findIndex(x=>x.name===name);m.applyStylePreset(i);await new Promise(r=>setTimeout(r,600));},name);
 let ok=true;const want=(label,got,exp)=>{console.log(label,got,got===exp?'✓':`✗ (기대 ${exp})`);if(got!==exp)ok=false;};
 want('처음 설정 투명 배경',await setting(),true);
 await toggle();want('스위치 끈 뒤 설정',await setting(),false);want('묻는 칸 보임',await bar.isVisible(),true);
 if(await bar.isVisible()){console.log('  칸 위 구역:',await bar.evaluate(b=>b.previousElementSibling?.querySelector('h3,summary')?.textContent?.trim()));if(out){await bar.evaluate(n=>{const sec=n.previousElementSibling;if(sec?.dataset?.plusFold==='closed')sec.querySelector('.ap2-section-head')?.click();});await p.waitForTimeout(400);await bar.evaluate(n=>n.scrollIntoView({block:'end'}));await p.waitForTimeout(300);await p.screenshot({path:path.join(out,'transparent-bar.png')});}}
 await bar.getByRole('button',{name:'그대로 두기'}).tap({timeout:3000}).catch(()=>{});await p.waitForTimeout(600);
 await apply('배경');await apply('투명');want('그대로 두기 → 배경 → 투명 다시 적용',await setting(),true);
 await toggle();want('다시 끈 뒤 묻는 칸',await bar.isVisible(),true);
 await bar.getByRole('button',{name:'프리셋에 반영'}).tap({timeout:3000}).catch(()=>{});await p.waitForTimeout(1500);
 want('반영 뒤 프리셋 값',await presetVal(),false);
 await apply('배경');await apply('투명');want('반영 → 배경 → 투명 다시 적용',await setting(),false);
 // 재생성: 꺼진 값으로 요청이 가는지
 await p.locator('#extensions-settings-button').first().click().catch(()=>{});await p.waitForTimeout(500);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#chat .mes[mesid="0"] .ap2-image-actions button')].find(x=>x.getAttribute('aria-label')==='재생성');b?.click();});
 for(let i=0;i<40&&!sent.length;i++)await p.waitForTimeout(250);
 want('재생성 요청 투명 배경',sent[0]?.transparent,false);
 await p.evaluate(async o=>{o=JSON.parse(o);const c=SillyTavern.getContext();c.extensionSettings.autopic2=o.s;c.extensionSettings.autopic2_active_style=o.a;c.extensionSettings.autopic2_folds=o.f;const m=c.chat[0];m.mes=o.mes;m.extra=o.extra;c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log('errors',errs);console.log(ok?'통과':'실패');await b.close();process.exit(ok?0:1);})();
