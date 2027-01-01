// 인원수 태그: AI가 남자 둘 장면 공통 칸에 1girl, 1boy를 적어도 2boys로 바로잡는지(수동 생성 → AI가 장면 쓰기). 남녀 장면은 그대로인지.
// 세로 웹툰(페이지) 형식에서 칸마다 칸 글의 인원수도 그 칸 인물로 바로잡는지. 끝나면 첫 메시지와 설정을 되돌립니다. 인자: 없음
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true});const p=await ctx.newPage();
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 const sent=[];await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();sent.push(body.scene);await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const saved=await p.evaluate(async()=>{const orig=SillyTavern.getContext.bind(SillyTavern);window.__chars=null;
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async()=>JSON.stringify({scenes:[{camera:'',size:'portrait',prompt:'1girl, 1boy, indoors, sofa, night',after:1,evidence:'二人はソファで',characters:window.__chars,...(window.__panels?{panels:window.__panels}:{})}]});return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const s=c.extensionSettings.autopic2,keys=['placement','pageFormat','maxScenes','automatic','model','library'];
   const old={mes:c.chat[0].mes,extra:JSON.parse(JSON.stringify(c.chat[0].extra??{})),s:JSON.parse(JSON.stringify(Object.fromEntries(keys.map(k=>[k,s[k]]))))};
   const m=c.chat[0];m.mes='二人はソファで寄り添っていた。\n\n夜は静かだった。';delete m.extra?.autopic2;if(m.extra)delete m.extra.display_text;
   Object.assign(s,{placement:'end',pageFormat:'single',maxScenes:3,automatic:'off',model:'nai-diffusion-5-full',library:[{id:'h',name:'하준',appearance:'boy, black hair'},{id:'s',name:'서윤',appearance:'boy, brown hair'},{id:'y',name:'서연',appearance:'girl, long hair'}]});c.saveSettingsDebounced();
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));return old;});
 const run=async chars=>{await p.evaluate(ch=>{window.__chars=ch;},chars);
   await p.evaluate(()=>document.querySelector('#chat .mes[mesid="0"] .ap2-mes-button.fa-wand-magic-sparkles').click());await p.waitForTimeout(700);
   const d=p.locator('dialog.ap2-manual');await d.getByRole('radio',{name:'AI가 장면 쓰기'}).click().catch(()=>{});await d.getByRole('button',{name:'생성'}).click();await p.waitForTimeout(4500);
   const sc=sent.at(-1);return `${sc?.prompt} | 인물: ${(sc?.characters??[]).map(c=>c.prompt.split(',')[0]).join(' · ')}`;};
 console.log('남자 둘 →',await run([{name:'하준',action:'sitting, leaning on another'},{name:'서윤',action:'sitting, smile'}]));
 console.log('남녀 →',await run([{name:'하준',action:'sitting'},{name:'서연',action:'sitting, smile'}]));
 await p.evaluate(()=>{window.__panels=[{text:'1girl, 1boy, sofa, leaning',characters:[{name:'하준',action:'sitting'},{name:'서윤',action:'sitting'}]},{text:'1girl, 1boy, close-up, face',characters:[{name:'하준',action:'blush'}]},{text:'window, night, rain',characters:[]}];const s=SillyTavern.getContext().extensionSettings.autopic2;s.pageFormat='webtoon';});
 { const r=await run([]);const sc=sent.at(-1);
   console.log('웹툰 칸 →',sc?.prompt?.match(/(first|second|third) panel[^.]*/gi)?.join(' / ')??r);
   const common=sc?.prompt?.split('panels of different heights')[0]??'';
   console.log('모든 칸에 공통(인물 목록 비움) →',common);
   if(!/\b2boys\b/.test(common)||/\b1girl\b/.test(common)){console.log('FAIL 공통 인원수');process.exitCode=1;}
   console.log('칸 글에 1girl 남음',/panel[^.]*1girl/i.test(sc?.prompt??''),'| 첫 칸 2boys',/first panel[^.]*2boys/i.test(sc?.prompt??''),'| 둘째 칸 1boy',/second panel[^.]*\b1boy/i.test(sc?.prompt??'')); }
 await p.evaluate(()=>{window.__panels=null;});
 await p.evaluate(async v=>{const c=SillyTavern.getContext();const m=c.chat[0];m.mes=v.mes;m.extra=v.extra;Object.assign(c.extensionSettings.autopic2,v.s);c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
