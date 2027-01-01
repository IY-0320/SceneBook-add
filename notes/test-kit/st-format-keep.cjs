// 65차 후속: 연필에서 바꿔 그린 그림 형식이 다음 답변의 형식이 되는지. node st-format-keep.cjs [pick|cancel|other] <폴더> [pc]  (가짜 AI · 가짜 그림, 안라스 0)
const {open}=require('./st-lib.cjs');const [part='pick',out='.',size='']=process.argv.slice(2),pc=size==='pc';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''&&!pass?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
(async()=>{
 const S=await open(pc?{w:1280,h:860,touch:false}:{}),{p,st}=S,wait=t=>p.waitForTimeout(t),close=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())),asks=()=>p.evaluate(()=>window.asks.length);
 await p.evaluate(async()=>{window.setHost=async x=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),...x});};await setHost({automatic:'generate',maxScenes:1,cutLayout:'story'});
  window.inject=[];const C=SillyTavern.getContext.bind(SillyTavern);SillyTavern.getContext=()=>{const c=C(),f=c.setExtensionPrompt;c.setExtensionPrompt=(k,v,...a)=>{if(v&&/image_generation|scenebook/.test(v))window.inject.push(v);return f(k,v,...a);};return c;};
  window.panels=[{text:'she smiles',blocks:[1],characters:[{name:'Alice',action:'girl, smiling',x:.5,y:.5}]},{text:'she waves',blocks:[1],characters:[{name:'Alice',action:'girl, waving',x:.5,y:.5}]}];
  // 진짜 AI처럼 요청이 칸을 바라면 칸을, 아니면 삽화를 씀
  window.aiReply=o=>{const t=JSON.stringify(o.prompt),wants=/PANELS ARE REQUIRED|PAGE MODE|"panels"/.test(t)&&!/SINGLE PICTURE: this scene is one picture/.test(t);return JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'1girl, kitchen',after:1,evidence:'',characters:wants?[]:[{name:'Alice',action:'girl, smiling',x:.5,y:.5}],...(wants?{panels}:{})}]});};
  window.made=(id,format)=>{const paged=format!=='single',ps={title:'',prompt:'1girl, kitchen',camera:'',negative:'',after:1,evidence:'',characters:[],pageFormat:format==='cuts'?'webtoon':format,page:{panels:panels.map(x=>({text:x.text,characters:x.characters.map(c=>({name:c.name,prompt:c.action,x:.5,y:.5}))}))}};return job(id,{created:Date.now()-60000,...(paged?{pageScene:ps,plainScene:undefined,...(format==='cuts'?{cut:true}:{})}:{})});};
  window.formats=i=>{const c=SillyTavern.getContext(),m=c.chat.at(i),v=m.extra.autopic2.views[core.sourceKey(m.mes,m.swipe_id??0)];return(v?.slots??[]).map(s=>{const j=s.versions[s.selected];return j.cut?'cuts':j.pageScene?.pageFormat??'single';});};});
 const setting=()=>p.evaluate(async()=>(await import(X+'src/addon/host.mjs')).host.settings().pageFormat);
 const pencil=async()=>{await close();await p.evaluate(()=>document.querySelector('#chat .ap2-image-open').scrollIntoView({block:'center'}));for(let k=0;k<2&&!await p.locator('dialog.ap2-viewer[open]').count();k++){await p.locator('#chat .ap2-image-open').first().click();await wait(600);}await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'수정'}).click();await p.waitForSelector('dialog.ap2-quick-edit[open]');await wait(300);return()=>p.locator('dialog.ap2-quick-edit[open]').last();};
 const choose=async(qe,f)=>{await qe().locator('section',{hasText:'그림 형식'}).locator('select').selectOption(f);await wait(400);},redraw=async qe=>{const n=st.gens.length;await qe().getByRole('button',{name:'다시 그리기'}).click();for(let i=0;i<60&&st.gens.length===n;i++)await wait(100);await wait(900);return st.gens.length-n;};
 const start=async(format)=>{await p.evaluate(async f=>{await setHost({pageFormat:f});await put('Alice smiles in the kitchen.\n\nShe waves.',[{versions:[made(uid(1),f)]}]);},format);await wait(300);};
 // 다음 답변: 씬북이 시킨 형식대로 쓴 답(삽화면 장면, 아니면 칸)
 const next=async()=>{await close();const before=st.gens.length;const info=await p.evaluate(async()=>{const c=SillyTavern.getContext(),E=c.eventTypes;window.inject.length=0;await c.eventSource.emit(E.GENERATION_STARTED,'normal',{},false);return window.inject.at(-1)??'';});const paged=/panel:/i.test(info);
  await p.evaluate(x=>reply(x),`Alice smiles again.\n\n<!--scenebook\nscene\ncamera: from side\nprompt: 1girl, kitchen\n${paged?'panel: she smiles\nchar: Alice\naction: girl, smiling\npanel: she waves\nchar: Alice\naction: girl, waving\n':'char: Alice\naction: girl, smiling\npos: 0.5, 0.5\n'}-->`);for(let i=0;i<40&&st.gens.length===before;i++)await wait(100);await wait(800);return(await p.evaluate(()=>formats(-1))).join();};
 if(part==='pick')for(const [from,to] of [['cuts','single'],['single','cuts'],['manga','webtoon'],['webtoon','comic'],['comic','single']]){
  await start(from);const a=await asks(),qe=await pencil();await choose(qe,to);const n=await redraw(qe);ok(`${from} → ${to}: 그림 1장 · AI 최대 1번`,n===1&&await asks()-a<=1,[n,await asks()-a]);ok(`${from} → ${to}: 이 그림`,(await p.evaluate(()=>formats(0))).join()===to,await p.evaluate(()=>formats(0)));
  ok(`${from} → ${to}: 그림 설정`,await setting()===to,await setting());const got=await next();ok(`${from} → ${to}: 다음 답변`,got===to,got);
 }
 if(part==='cancel'){
  await start('cuts');let qe=await pencil();await choose(qe,'single');await qe().getByRole('button',{name:/취소|닫기/}).first().click();await wait(300);ok('취소하면 설정 그대로',await setting()==='cuts',await setting());
  qe=await pencil();await qe().locator('textarea').first().fill('1girl, kitchen, sunny');await redraw(qe);ok('태그만 고치면 설정 그대로',await setting()==='cuts',await setting());
  // 형식을 바꿨다가 되돌리고 그림
  qe=await pencil();await choose(qe,'single');await choose(qe,'cuts');await redraw(qe);ok('형식을 되돌리고 그리면 설정 그대로',await setting()==='cuts',await setting());
  // 형식이 다른 예전 그림을 그냥 재생성
  await start('cuts');await p.evaluate(()=>setHost({pageFormat:'single'}));await p.evaluate(()=>{const s=Object.values(SillyTavern.getContext().chat[0].extra.autopic2.views)[0].slots[0];s.plusFormat='cuts';});const n=st.gens.length;await p.evaluate(()=>[...document.querySelectorAll('#chat .ap2-figure button')].find(x=>x.title==='같은 프롬프트, 새 시드로 다시 그리기').click());for(let i=0;i<50&&st.gens.length===n;i++)await wait(100);await wait(700);ok('예전 그림 재생성은 설정을 안 바꿈',await setting()==='single'&&(await p.evaluate(()=>formats(0))).join()==='cuts',[await setting(),await p.evaluate(()=>formats(0))]);
  // 연필 → 인물 배치 · 설정 → 생성도 같음. 생성하지 않고 닫으면 그대로
  await start('single');qe=await pencil();await choose(qe,'comic');await qe().getByRole('button',{name:'인물 배치 · 설정'}).click();await wait(1500);ok('인물 배치 창만 열면 설정 그대로',await setting()==='single',await setting());{const n=st.gens.length;await p.locator('dialog.ap2-editor').last().getByRole('button',{name:'생성',exact:true}).click();for(let i=0;i<50&&st.gens.length===n;i++)await wait(100);await wait(600);ok('인물 배치 창에서 생성하면 다음 답변도',await setting()==='comic'&&st.gens.length===n+1,await setting());}
  // AI가 실패하면 그리지 않았으니 그대로
  await start('single');await p.evaluate(()=>{window.keepAi=window.aiReply;window.aiReply='죄송합니다.';});qe=await pencil();await choose(qe,'comic');const m=st.gens.length;await qe().getByRole('button',{name:'다시 그리기'}).click();await wait(1800);ok('AI가 실패해 못 그리면 설정 그대로',st.gens.length===m&&await setting()==='single',[st.gens.length-m,await setting()]);
 }
 if(part==='other'){
  // 다른 예전 그림은 원래 형식으로 재생성 · 새로고침 · 설정 화면 · 답변 전체 그리기
  await p.evaluate(async()=>{await setHost({pageFormat:'cuts'});await put('Alice smiles in the kitchen.\n\nShe waves.',[{versions:[made(uid(1),'cuts')]},{versions:[made(uid(2),'cuts')]}]);});await wait(300);
  let qe=await pencil();await choose(qe,'single');await redraw(qe);ok('설정이 삽화로',await setting()==='single',await setting());const a=await asks();let n=st.gens.length;
  await p.evaluate(()=>[...document.querySelectorAll('#chat .ap2-figure')].at(-1).querySelectorAll('button').forEach(x=>{if(x.title==='같은 프롬프트, 새 시드로 다시 그리기')x.click();}));for(let i=0;i<50&&st.gens.length===n;i++)await wait(100);await wait(700);const f=await p.evaluate(()=>formats(0));ok('다른 예전 웹툰 컷은 재생성해도 웹툰 컷 · AI 요청 0',f.join()==='single,cuts'&&await asks()===a,[f,await asks()-a]);
  // 재생성을 거듭해도 원래 형식(전에는 두 번째부터 삽화로 바뀌며 AI 요청이 나감)
  for(let k=2;k<=3;k++){n=st.gens.length;await p.evaluate(()=>[...document.querySelectorAll('#chat .ap2-figure')].at(-1).querySelectorAll('button').forEach(x=>{if(x.title==='같은 프롬프트, 새 시드로 다시 그리기')x.click();}));for(let i=0;i<50&&st.gens.length===n;i++)await wait(100);await wait(700);const f=await p.evaluate(()=>formats(0));ok(`예전 웹툰 컷 재생성 ${k}번째도 웹툰 컷 · AI 요청 0`,f.join()==='single,cuts'&&await asks()===a&&st.gens.length===n+1,[f,await asks()-a]);}
  await p.evaluate(async()=>{const c=SillyTavern.getContext();c.saveSettingsDebounced();await w(1500);});
  const shown=async page=>{await page.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());const d=page.locator('dialog.ap2-studio');await d.locator('.ap2-nav-item',{hasText:'그림 설정'}).click();await page.waitForTimeout(900);const t=await d.locator('.ap2-page:not([hidden]) [aria-label="그림 형식"] [aria-checked=true]').first().getAttribute('data-value');return t;};
  ok('그림 설정 화면도 삽화',await shown(p)==='single',await shown(p));await p.screenshot({path:`${out}/format-keep${pc?'-pc':''}.png`});
  // 설정 화면을 열어 둔 적이 있어도 다음 변경이 보임
  await close();qe=await pencil();await choose(qe,'comic');await redraw(qe);await close();ok('열어 봤던 설정 화면에도 반영',await shown(p)==='comic');
  await p.locator('dialog.ap2-studio .ap2-page:not([hidden]) [aria-label="그림 형식"] [data-value=webtoon]').first().click();await wait(900);ok('나중에 설정에서 고른 것이 우선',await setting()==='webtoon',await setting());await close();
  // 설정에서 직접 바꾼 뒤에는 예전 그림 재생성이 설정을 따름(전과 같음)
  n=st.gens.length;await p.evaluate(()=>[...document.querySelectorAll('#chat .ap2-figure')].at(-1).querySelectorAll('button').forEach(x=>{if(x.title==='같은 프롬프트, 새 시드로 다시 그리기')x.click();}));for(let i=0;i<50&&st.gens.length===n;i++)await wait(100);await wait(700);ok('설정을 직접 바꾸면 재생성은 설정을 따름',(await p.evaluate(()=>formats(0)))[1]==='webtoon',await p.evaluate(()=>formats(0)));
  await p.evaluate(async()=>{await setHost({pageFormat:'cuts'});});qe=await pencil();await choose(qe,'single');await redraw(qe);await p.evaluate(()=>w(2500));
  const q=await p.context().newPage();await q.goto(p.url());await q.waitForFunction(()=>window.SillyTavern?.getContext?.()?.extensionSettings?.autopic2,null,{timeout:60000});await q.waitForTimeout(800);ok('새로고침해도 삽화',await q.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.pageFormat)==='single');
  ok('답변 전체 그리기의 형식은 따로',await p.evaluate(async()=>{const m=await import(X+'src/addon/episode-ui.mjs');return m.cleanEpisodeChoice(SillyTavern.getContext().extensionSettings.autopic2_episode).format;})==='webtoon');
 }
 console.log(bad?`실패 ${bad}`:'모두 통과');await S.close();process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message);process.exit(1);});
