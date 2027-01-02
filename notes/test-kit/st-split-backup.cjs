// 66차 프리셋 · 인물 따로 백업, 인물 추가 칸은 맨 위. node st-split-backup.cjs [backup|add] <폴더> [pc]  (AI · 그림 요청 0)
const fs=require('fs');const {open}=require('./st-lib.cjs');const part=process.argv[2]??'backup',out=process.argv[3]??'.',pc=process.argv[4]==='pc';fs.mkdirSync(out,{recursive:true});
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${!pass&&more!==''?` · ${JSON.stringify(more)}`:''}`);};const eq=(name,a,b)=>ok(name,JSON.stringify(a)===JSON.stringify(b),[a,b]);
(async()=>{
 const S=await open(pc?{w:1280,h:900,touch:false}:{}),{p,st}=S,errors=[],tag=pc?'pc':'phone';p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t);
 const top=()=>p.locator('dialog[open]').last(),studio=p.locator('dialog.ap2-studio'),page=()=>studio.locator('.ap2-page:not([hidden])');
 const set=v=>p.evaluate(v=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2;
  const cfg=style=>({model:s.model,width:832,height:1216,steps:23,scale:7,sampler:s.sampler,scheduler:s.scheduler,cfgRescale:0,style,negative:'',quality:false,references:[],useCoords:true,useOrder:true});
  const mk=(name,look,x={})=>({id:crypto.randomUUID(),name,appearance:look,outfit:'',negative:'',player:false,profiles:[],...x});window.cfg=cfg;window.mk=mk;
  Object.assign(s,{presets:v.presets.map(([n,t])=>({name:n,config:cfg(t)})),library:v.library.map(x=>mk(...x)),characterVisuals:Object.fromEntries(Object.entries(v.visuals??{}).map(([k,x])=>[k,{...x,library:x.library.map(y=>mk(...y))}])),world:v.world??'',direction:'',automatic:v.automatic??'off',style:v.style??'now'});
  Object.assign(c.extensionSettings,{autopic2_preset_folders:v.folders??{},autopic2_preset_favorites:v.stars??[],autopic2_preset_folder_favorites:v.folderStars??[],autopic2_folds:{all:true}});c.saveSettingsDebounced();document.dispatchEvent(new Event('scenebook-plus-imported'));},v);
 const now=()=>p.evaluate(()=>{const e=SillyTavern.getContext().extensionSettings,s=e.autopic2,l=x=>x.map(y=>[y.name,y.appearance,y.folder??'']);return{presets:s.presets.map(x=>[x.name,x.config.style]),library:l(s.library),visuals:Object.fromEntries(Object.entries(s.characterVisuals).map(([k,x])=>[k,l(x.library)])),world:s.world,automatic:s.automatic,style:s.style,folders:e.autopic2_preset_folders,stars:e.autopic2_preset_favorites,folderStars:e.autopic2_preset_folder_favorites};});
 const show=async()=>{if(!await studio.count())await p.evaluate(()=>SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook'));await wait(700);};
 const tab=async name=>{await p.evaluate(()=>{toastr.options.hideDuration=0;toastr.clear();document.querySelector('#toast-container')?.remove();});await studio.locator('.ap2-nav-item',{hasText:name}).first().click();await wait(600);};
 if(part==='backup'){
  const AV=await p.evaluate(()=>SillyTavern.getContext().characters[0].avatar);
  const full={presets:[['수채화','water'],['펜','pen'],['유화','oil']],library:[['서연','girl, black hair',{folder:'친구',profiles:[{id:'x1',name:'잠옷',appearance:'',outfit:'pajamas',condition:''}]}],['지호','boy']],visuals:{[AV]:{world:'school',direction:'',playerMode:'auto',library:[['美咲','girl, brown hair']]},'other.png':{world:'',direction:'',playerMode:'pov',library:[['하나','girl']]}},world:'seoul',folders:{'펜':'흑백'},stars:['수채화'],folderStars:['흑백'],automatic:'generate'};
  const menu=async label=>{const sec=page().locator('details',{has:p.locator('summary',{hasText:'프리셋 · 백업'})}).first();if(!await sec.evaluate(d=>d.open)){await sec.locator(':scope>summary').click();await wait(300);}await sec.locator('.ap2-plus-backup-top .ap2-menu-trigger').click();await wait(300);const b=p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:label,exact:true});return b;};
  const save=async(how,shot)=>{await (await menu('내보내기')).click();await wait(400);if(shot){await p.screenshot({path:`${out}/${shot}-${tag}.png`});ok('내보내기 창이 화면 안',await top().evaluate(d=>{const r=d.getBoundingClientRect();return d.scrollWidth<=d.clientWidth+1&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;}));}const [d]=await Promise.all([p.waitForEvent('download'),top().getByRole('button',{name:how,exact:true}).click()]);const f=`${out}/${tag}-${d.suggestedFilename()}`;await d.saveAs(f);await wait(200);return f;};
  const load=async f=>{const b=await menu('가져오기');const [c]=await Promise.all([p.waitForEvent('filechooser'),b.click()]);await c.setFiles(f);await wait(700);};
  const answer=async t=>{await top().getByRole('button',{name:t,exact:true}).click();await wait(900);};
  const toast=()=>p.evaluate(()=>window.toasts.at(-1)??'');
  await set(full);await show();await tab('그림 설정');
  const fp=await save('프리셋만','split-export'),fa=await save('전부'),fc=await save('인물만'),R=f=>JSON.parse(fs.readFileSync(f));
  eq('프리셋 파일에는 프리셋만',Object.keys(R(fp)).sort(),['addon','kind','presets','schema']);ok('프리셋 파일에 인물 없음',!/서연|美咲|seoul/.test(fs.readFileSync(fp,'utf8')));
  ok('인물 파일에 프리셋 없음',!/수채화|water/.test(fs.readFileSync(fc,'utf8')));eq('인물 파일에 캐릭터별 인물',Object.keys(R(fc).people.characters).sort(),[AV,'other.png'].sort());ok('전부 파일은 전과 같은 모양',R(fa).schema===1&&R(fa).settings.presets.length===3&&!!R(fa).addon&&!R(fa).kind);
  // 프리셋만: 더하기 + 같은 이름 지키기
  const mine={presets:[['펜','my pen'],['만화','manga']],library:[['서연','my look'],['민지','girl, red hair']],visuals:{[AV]:{world:'',direction:'',playerMode:'visible',library:[['ケン','boy']]}},world:'mars',folders:{'펜':'내 폴더'},stars:['만화'],automatic:'review',style:'mine'};
  await set(mine);await wait(500);let was=await now();await load(fp);ok('같은 이름 물음',/펜/.test(await top().innerText())&&/1개/.test(await top().innerText()),await top().innerText());await p.screenshot({path:`${out}/split-clash-${tag}.png`});await answer('지금 것 유지');
  let r=await now();eq('내 프리셋은 그대로, 나머지는 더해짐',r.presets,[['펜','my pen'],['만화','manga'],['수채화','water'],['유화','oil']]);eq('내 폴더 · ★는 그대로, 새 것의 ★는 더해짐',[r.folders,r.stars],[{'펜':'내 폴더'},['만화','수채화']]);
  eq('다른 설정 · 인물은 그대로',[r.library,r.visuals,r.world,r.automatic,r.style],[was.library,was.visuals,was.world,'review','mine']);ok('결과 알림',/더함 2개 · 그대로 둠 1개/.test(await toast()),await toast());
  await load(fp);await answer('파일 것으로 바꾸기');eq('바꾸기',(await now()).presets[0],['펜','pen']);await load(fp);ok('모두 같으면 안 묻고 알림만',/모두 같습니다/.test(await toast()),await toast());
  await set(mine);await wait(400);was=await now();await load(fp);await answer('취소');eq('취소하면 그대로',await now(),was);
  // 인물만
  await load(fc);ok('같은 인물 물음',/서연/.test(await top().innerText()));await answer('지금 것 유지');r=await now();
  eq('인물 더하기',r.library,[['서연','my look',''],['민지','girl, red hair',''],['지호','boy','']]);eq('캐릭터별로 제자리에',r.visuals,{[AV]:[['ケン','boy',''],['美咲','girl, brown hair','']],'other.png':[['하나','girl','']]});
  eq('프리셋 · 자동 삽화 · 적힌 세계관은 그대로',[r.presets,r.automatic,r.world],[was.presets,'review','mars']);eq('빈 세계관만 채움, 플레이어는 그대로',await p.evaluate(a=>{const v=SillyTavern.getContext().extensionSettings.autopic2.characterVisuals;return[v[a].world,v[a].playerMode,v['other.png'].playerMode];},AV),['school','visible','pov']);
  await load(fc);await answer('파일 것으로 바꾸기');eq('바꾸면 폴더 · 다른 외형도',await p.evaluate(()=>{const x=SillyTavern.getContext().extensionSettings.autopic2.library[0];return[x.appearance,x.folder,x.profiles.map(y=>y.outfit)];}),['girl, black hair','친구',['pajamas']]);
  // 전부 든 파일(예전 백업도 같은 모양)
  await set(mine);await wait(400);was=await now();await load(fa);await p.screenshot({path:`${out}/split-import-${tag}.png`});await answer('인물만');await answer('지금 것 유지');r=await now();ok('전부 파일에서 인물만',r.library.length===3&&JSON.stringify(r.presets)===JSON.stringify(was.presets)&&r.automatic==='review');
  const old=`${out}/${tag}-old.json`,o=R(fa);delete o.addon;fs.writeFileSync(old,JSON.stringify(o));await load(old);await answer('전부');r=await now();eq('예전 파일 전부 가져오기는 전과 같음',[r.presets,r.library.map(x=>x[0]),r.world,r.automatic],[full.presets,['서연','지호'],'seoul','off']);
  await set(mine);await wait(400);was=await now();const broke=`${out}/${tag}-bad.json`;fs.writeFileSync(broke,JSON.stringify({schema:1,kind:'people',people:{account:{library:Array.from({length:120},(_,i)=>({name:'P'+i}))}}}));await load(broke);ok('100명이 넘으면 안 바꾸고 알림',/100명/.test(await toast()),await toast());eq('그대로',await now(),was);
  fs.writeFileSync(broke,'{"schema":1}');await load(broke);ok('엉뚱한 파일은 오류만',/설정 파일이 아닙니다/.test(await toast()),await toast());eq('그대로 2',await now(),was);
  // 재검토에서 나온 것: 빈 캐릭터 목록 · 그림체만 다른 프리셋 · 적용 중 프리셋 · 적다 만 인물 칸
  const put=x=>{const f=`${out}/${tag}-made.json`;fs.writeFileSync(f,JSON.stringify(x));return load(f);};
  await set({...mine,visuals:{}});await wait(400);await put({schema:1,kind:'people',people:{account:{library:[{name:'민지',appearance:'girl, red hair'}]},characters:{[AV]:{library:[],world:'',direction:'',playerMode:'auto'}}}});eq('빈 캐릭터 목록이 계정 인물을 가리지 않음',(await now()).visuals,{});
  await p.evaluate(()=>{const s=SillyTavern.getContext().extensionSettings.autopic2;delete s.presets[0].config.look;});await put({schema:1,kind:'presets',presets:[{name:'펜',config:{...R(fp).presets[1].config,style:'my pen',look:'manga'}}]});ok('그림체만 달라도 물음',/펜/.test(await top().innerText()),await top().innerText());await answer('파일 것으로 바꾸기');eq('그림체 들어옴',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.presets[0].config.look),'manga');
  await set(mine);await wait(400);await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs'),s=m.host.settings();m.host.saveSettings({...s,...s.presets[0].config});(await import(X+'src/addon/style-presets.mjs')).writeActiveStyle('펜');});await wait(600);const drift=()=>p.evaluate(async()=>!!(await import(X+'src/addon/style-presets.mjs')).driftedPreset());ok('적용 중이고 같음',!await drift());
  await load(fp);await answer('파일 것으로 바꾸기');ok('적용 중 프리셋을 바꿔도 되덮는 물음이 안 뜸',!await drift()&&await page().locator('.ap2-plus-drift:not([hidden])').count()===0);ok('다시 적용하라고 알림',/다시 적용해 주세요/.test(await toast()),await toast());eq('그리는 설정은 그대로',(await now()).style,'my pen');
  await set({...mine,visuals:{}});await wait(400);await tab('인물');const P=()=>page().locator('.ap2-stack>details.ap2-character');await page().getByRole('button',{name:'인물 추가'}).click();await wait(300);await P().first().locator('textarea').first().fill('girl, silver hair');await wait(900);
  for(const [what,f] of [['프리셋',fp],['인물',fc]]){await tab('그림 설정');await load(f);await answer('지금 것 유지');await tab('인물');ok(`${what}만 가져와도 적다 만 칸이 남음`,await P().first().locator('textarea').first().inputValue()==='girl, silver hair',await P().locator('summary').allInnerTexts());}
  await P().first().locator('input').first().fill('유나');await wait(1000);r=await now();ok('이름을 적으면 모두 함께 저장',['유나','서연','민지'].every(x=>JSON.stringify([r.library,r.visuals]).includes(x)),[r.library,r.visuals]);await tab('그림 설정');await set(mine);await wait(400);
  // 가져온 뒤 인물 탭에 보임 · 새로고침 뒤에도 남음
  await load(fc);await answer('지금 것 유지');await tab('인물');ok('인물 탭에 보임',/美咲|지호/.test(await page().innerText()));
  await p.evaluate(()=>SillyTavern.getContext().saveSettingsDebounced?.());await wait(1800);const keep=await now();await p.reload();await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await wait(800);eq('새로고침 뒤에도 남음',(({automatic,...x})=>x)(await now()),(({automatic,...x})=>x)(keep));
 }
 if(part==='add'){
  const names=()=>page().locator('.ap2-stack>details.ap2-character>summary').allInnerTexts().then(x=>x.map(t=>t.trim())),saved=()=>now().then(x=>x.library.map(y=>y[0]));
  const scope=async()=>{const s=page().locator('select').first();if(await s.inputValue()!=='account'){await s.selectOption('account');await wait(700);}};
  const first=()=>page().locator('.ap2-stack>details.ap2-character').first();
  for(const folder of [false,true]){
   const t=folder?'폴더 있음':'폴더 없음';await set({presets:[],library:[['가','girl',folder?{folder:'친구'}:{}],['나','girl',folder?{folder:'친구'}:{}],['다','boy'],['라','boy']]});await show();await tab('인물');await scope();
   await page().getByRole('button',{name:'인물 추가'}).click();await wait(400);let n=await names();ok(`${t}: 새 칸이 맨 위`,/새 인물/.test(n[0])&&n.length===5,n);
   ok(`${t}: 버튼 바로 아래 첫 자리`,await page().evaluate(x=>x.querySelector('.ap2-stack').firstElementChild.matches('details.ap2-character')));ok(`${t}: 펼쳐져 있고 화면에 보임`,await first().evaluate(d=>{const r=d.querySelector('input').getBoundingClientRect();return d.open&&r.top>=0&&r.bottom<=innerHeight;}));
   await p.screenshot({path:`${out}/add-top${folder?'-folder':''}-${tag}.png`});
   await first().locator('input').first().fill('마루');await first().locator('textarea').first().fill('girl, pink hair');await wait(1200);n=await names();ok(`${t}: 적는 동안 자리가 안 바뀜`,n[0]==='마루',n);ok(`${t}: 저장됨`,(await saved()).includes('마루'),await saved());
   await page().getByRole('button',{name:'인물 추가'}).click();await wait(400);n=await names();eq(`${t}: 또 추가하면 앞서 적은 인물은 제자리로`,[/새 인물/.test(n[0]),...n.slice(1)],folder?[true,'가','나','마루','다','라']:[true,'마루','가','나','다','라']);
   await first().locator('input').first().fill('바다');await wait(1200);eq(`${t}: 다른 인물은 그대로`,(await names()).filter(x=>!/마루|바다/.test(x)),['가','나','다','라']);
   if(folder){const g=await page().locator('.ap2-plus-cgroup').allInnerTexts();eq('폴더 없음 줄은 하나',g,['폴더 없음 · 3']);}
   await tab('시작');await tab('인물');await wait(300);n=await names();ok(`${t}: 탭을 다녀와도 모두 있음`,['가','나','다','라','마루','바다'].every(x=>n.includes(x))&&n.length===6,n);
   await page().getByRole('button',{name:'되돌리기'}).first().isDisabled().catch(()=>{});
   await studio.evaluate(d=>d.close());await wait(500);await show();await tab('인물');await scope();n=await names();eq(`${t}: 창을 다시 연 뒤`,n,folder?['가','나','바다','마루','다','라']:['바다','마루','가','나','다','라']);
   await page().getByRole('button',{name:'인물 추가'}).click();await wait(300);await first().locator('input').first().fill('사라');await wait(900);await first().getByRole('button',{name:'아래로'}).click();await wait(900);n=await names();ok(`${t}: 아래로 누르면 내려감`,n[0]!=='사라'&&n.includes('사라'),n);
   await page().getByRole('button',{name:'되돌리기'}).first().click();await wait(600);ok(`${t}: 되돌리면 다시 맨 위`,(await names())[0]==='사라',await names());
   // 새 인물 여럿의 순서 바꾸기
   const at=x=>page().locator('.ap2-stack>details.ap2-character').filter({has:p.locator(':scope>summary',{hasText:new RegExp(`^\\s*${x}\\s*$`)})}).first(),go=async(x,way)=>{if(!await at(x).evaluate(d=>d.open))await at(x).locator(':scope>summary').click();await at(x).getByRole('button',{name:way}).click();await wait(800);return names();};
   await page().getByRole('button',{name:'인물 추가'}).click();await wait(300);await first().locator('input').first().fill('세나');await wait(900);n=await go('세나','아래로');if(!folder){eq(`${t}: 한 칸만 내려감`,n.slice(0,2),['사라','세나']);n=await go('세나','위로');eq(`${t}: 다시 올라감`,n.slice(0,2),['세나','사라']);}else eq(`${t}: 폴더 아래로 내려감`,n.slice(0,4),['가','나','세나','사라']);
   if(!folder){const third=n[2];n=await go(third,'위로');eq(`${t}: 원래 있던 인물도 새 인물 위로`,n.slice(0,3),['세나',third,'사라']);await page().evaluate(x=>x.querySelector('.ap2-stack')._plusMove(3,0));await wait(800);const m=await names();ok(`${t}: 끌어서 맨 위로`,m[0]===n[3],[n,m]);eq(`${t}: 저장된 순서도 같음`,await saved(),m);}
await studio.evaluate(d=>d.close());await wait(400);
  }
 }
 ok('AI · 그림 요청 0',st.gens.length===0&&await p.evaluate(()=>(window.asks??[]).length)===0);ok('오류 없음',!errors.filter(e=>!/Internal S/.test(e)).length,errors);
 await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
})().catch(e=>{console.log('FAIL 시험 중단',e.message.slice(0,600));process.exit(1);});
