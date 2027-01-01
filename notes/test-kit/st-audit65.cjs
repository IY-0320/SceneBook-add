// 65차 점검. node st-audit65.cjs [bubbles-on|bubbles-off|bubbles-old|setting] <폴더> [pc]  (가짜 AI · 가짜 그림, 안라스 0)
// bubbles-*: 말풍선을 막는 글이 만화의 어느 길로도 NovelAI에 안 가는지(첫 생성 · 자동 · 컷 · 답변 전체 · 재생성 · 연필 · 형식 변경 · 손보기 · 실패 뒤 · 예전 그림)
// setting: 답변 전체 그리기의 말풍선 값이 그림 설정을 따르는지
const {open}=require('./st-lib.cjs');const part=process.argv[2]??'bubbles-off',out=process.argv[3]??'.',pc=process.argv[4]==='pc';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
const MES='서연이 도서관 문을 열고 들어왔다.\n\n민준이 창가에서 손을 흔들었다.\n\n"이 책 찾았어?" 민준이 물었다.\n\n서연은 웃으며 맞은편에 앉았다.';
const DIRTY='soft, no text, textless, -1::speech bubble, logo::',UC='lowres, 1.3::text, logo::, {{speech bubble}}, watermark, signature';
const panel=(b,line='')=>({text:`medium shot, moment ${b}, no text`,blocks:[b],quote:'',height:'medium',characters:[{name:'서연',action:`girl, smiling, no speech bubbles${line?`, speech bubble, Text: ${line}`:''}`,negative:'text, speech bubble',x:.5,y:.5}]});
const SCENES=[{prompt:'library, no text',after:1,from:1,to:2,characters:[],panels:[panel(1),panel(2)]},{prompt:'library, no text',after:3,from:3,to:4,characters:[],panels:[panel(3,'이 책 찾았어?'),panel(4)]}],PLAN=JSON.stringify({scenes:SCENES});
const LINES=`<!--scenebook\nscene\nprompt: library, no text\npanel: medium shot, a, no text\nheight: medium\nchar: 서연\naction: girl, smiling, no text\npos: 0.5, 0.5\npanel: close-up, b\nheight: tall\nchar: 서연\naction: girl, smiling, speech bubble, Text: 안녕\npos: 0.5, 0.5\n-->`;
const POS=/\bno (?:text|speech bubbles?|dialogue|captions?)\b|\btextless\b|-[\d.]+::[^:]*\b(?:text|speech bubble)\b/i,NEG=/\b(?:speech bubbles?|texts?|dialogue|lettering|sound effects?|captions?)\b/i;
const dirt=x=>{const s=x?.scene;if(!s)return'요청 없음';const cut=t=>String(t??'').replace(/Text:.*$/i,'');return[POS.exec(s.prompt)?.[0],NEG.exec(s.negative)?.[0],...(s.characters??[]).flatMap(c=>[POS.exec(cut(c.prompt))?.[0],NEG.exec(c.negative)?.[0]])].filter(Boolean).join(' | ');};
const isPage=x=>/^a (?:\S+-panel|vertical webtoon)/.test(x?.scene?.prompt??'');
(async()=>{
 const S=await open(pc?{w:1280,h:860,touch:false}:{}),{p,st}=S,errors=[];p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t),top=()=>p.locator('dialog[open]').last(),btn=t=>top().locator('button',{hasText:t}).first(),shot=n=>p.screenshot({path:`${out}/a65-${n}${pc?'-pc':''}.png`});
 const set=o=>p.evaluate(async x=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),...x});},o),setAi=v=>p.evaluate(x=>{window.aiReply=x;},v),shut=()=>p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.getElementById('toast-container')?.remove();});
 const LIB=[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',negative:'text',player:false,profiles:[]}];
 const wand=async()=>{await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('dialog.ap2-manual footer');};
 const whole=async()=>{await wand();await p.locator('.ap2-plus-whole').click();await wait(500);};
 const grab=async(name,run,{pages=true,min=1,quiet=0}={})=>{const n=st.gens.length;await run();for(let i=0;i<20&&st.gens.length<n+min;i++)await wait(250);await wait(quiet||700);const now=st.gens.slice(n);ok(`${name}: 막는 글 없음`,now.length>=min&&now.every(x=>!dirt(x)),now.length?now.map(dirt).filter(Boolean).join(' / '):'요청 없음');if(pages)ok(`${name}: 만화로 감`,now.length>0&&now.every(isPage),now.map(x=>x.scene.prompt.slice(0,50)));return now;};
 const view=async k=>{for(let i=0;i<3&&!await p.locator('dialog.ap2-viewer[open]').count();i++){await p.evaluate(x=>[...document.querySelectorAll('#chat .ap2-figure .ap2-image-open')].at(x).click(),k);await wait(600);}};
 const regen=(i=0)=>p.evaluate(k=>[...document.querySelectorAll('#chat .ap2-figure')].at(k).querySelector('button[title="같은 프롬프트, 새 시드로 다시 그리기"]').click(),i);
 await set({style:DIRTY,negative:UC,maxScenes:2,library:LIB,pageFormat:'manga',speechBubbles:false,bubbleLettering:false});await p.evaluate(m=>put(m,[]),MES);await wait(300);await setAi(PLAN);

 if(/^bubbles-o(n|ff)$/.test(part)){
  {const bubbles=part==='bubbles-on';
   await set({speechBubbles:bubbles,pageFormat:'manga',automatic:'off'});await p.evaluate(m=>put(m,[]),MES);await wait(300);const on=bubbles?'말풍선 켬 · ':'말풍선 끔 · ';
   const first=await grab(on+'수동 첫 생성',async()=>{await wand();await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'AI가 장면 쓰기'}).click();await p.locator('dialog.ap2-manual footer button',{hasText:'생성'}).click();},{min:2});
   ok(on+'대사는 그대로',/speech bubble, Text: 이 책 찾았어\?$/.test(first[1]?.scene.characters[0].prompt??''),first[1]?.scene.characters[0].prompt);ok(on+'워터마크 · 로고 · 서명 유지',/watermark/.test(first[0]?.scene.negative)&&/logo/.test(first[0]?.scene.negative)&&/signature/.test(first[0]?.scene.negative));
   await shut();await grab(on+'재생성',()=>regen(0));
   await grab(on+'연필 → 다시 그리기',async()=>{await p.evaluate(()=>[...document.querySelectorAll('#chat .ap2-figure')][0].querySelector('button[aria-label="수정"]').click());await wait(700);await top().locator('footer button').last().click();});
   await shut();
   // 손보기
   await grab(on+'손보기',async()=>{await view(0);await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'손보기'}).first().click();await wait(900);await p.locator('dialog.ap2-retouch footer button',{hasText:'손보기'}).click();});await shut();
   // 실패 뒤 다시
   st.mode={status:500,json:{error:{code:'NAI_500',message:'가짜 오류'}}};await regen(1);await wait(1500);st.mode='ok';await grab(on+'실패 뒤 다시',async()=>{await p.evaluate(()=>[...document.querySelectorAll('#chat figure button')].find(x=>/다시 그리기/.test(x.textContent+x.title)&&x.closest('.ap2-failed'))?.click());});
   // 형식 변경
   await set({pageFormat:'webtoon'});await setAi(JSON.stringify({scenes:[SCENES[0]]}));await p.evaluate(()=>{window.toasts=[];});const web=await grab(on+'형식 변경(세로 웹툰)',()=>regen(0));ok(on+'세로 웹툰 모양',/^a vertical webtoon strip/.test(web[0]?.scene.prompt),await p.evaluate(()=>window.toasts));
   await shut();await setAi(PLAN);
   // 자동
   await set({automatic:'generate'});await grab(on+'자동 세로 웹툰',()=>p.evaluate(m=>reply(m),`서연이 걸었다.\n\n${LINES}`));await set({pageFormat:'cuts'});await grab(on+'자동 웹툰 컷',()=>p.evaluate(m=>reply(m),`서연이 뛰었다.\n\n${LINES}`));
   // 답변 전체
   await set({automatic:'off',pageFormat:'single'});await p.evaluate(m=>put(m,[]),MES);await wait(300);await whole();await btn('AI로 컷 나누기').click();await wait(1500);await p.locator('.ap2-plus-ep-page summary').first().click();await p.getByText('NovelAI에 보낼 내용 보기').first().click();await wait(300);const seen=await p.locator('.ap2-plus-ep-sent').first().innerText();
   const ep=await grab(on+'답변 전체',()=>btn('2장 생성').click(),{min:2});const s=ep[0]?.scene,want=s?[`[프롬프트] ${s.prompt}`,...s.characters.map((x,i)=>`[인물 ${i+1}] ${x.prompt}`),`[UC] ${s.negative}`].join('\n\n'):'';ok(on+'미리보기 = 실제로 보낸 글',seen.replace(/\s+/g,' ')===want.replace(/\s+/g,' '),seen===want?'':[seen.slice(0,200),want.slice(0,200)]);
   await shut();await whole();await p.locator('.ap2-plus-ep-page summary').first().click();await grab(on+'답변 전체 한 장 다시',()=>btn('이 장만 다시 생성').click());await shut();
  }
 }
 if(part==='bubbles-old'){
  // 예전에 그린 만화: 칸 정보 없이 완성된 글만 / 칸 정보가 있는 것
  const OLD={title:'',prompt:'a two-panel black and white manga page, soft, no text, two full-width panels, First panel: a. Second panel: b, very aesthetic, masterpiece, no text',negative:'lowres, watermark, speech bubble, text, sound effects, logo',camera:'',evidence:'',after:1,finalPrompt:true,characters:[{name:'서연',prompt:'girl, smiling',negative:'',x:.5,y:.5}]};
  await set({speechBubbles:false,pageFormat:'single'});await p.evaluate(async([m,o])=>{const a=job(uid(1)),b=job(uid(2));a.scene=o;a.config={...a.config,style:'soft, no text',negative:'lowres'};delete a.plainScene;b.scene=structuredClone(o);delete b.plainScene;b.pageScene={title:'',prompt:'library',negative:'',characters:[],after:2,pageFormat:'manga',bubbles:false,letter:false,page:{local:true,layout:'',panels:[{text:'a',characters:[]},{text:'b',characters:[]}]}};await put(m,[{id:'s1',anchor:{index:1},versions:[a],selected:0},{id:'s2',anchor:{index:2},versions:[b],selected:0}]);},[MES,OLD]);await wait(500);
  const old=await grab('예전 만화 재생성',()=>regen(0),{pages:false}).catch(e=>ok('예전 만화',false,e.message));
  for(const k of [0,1]){await shut();const n=st.gens.length;await view(k);await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'손보기'}).first().click();await wait(900);const box=p.locator('dialog.ap2-retouch textarea').first();const shown=await box.inputValue();
   if(k)await box.fill(`${shown}, no text`);await p.locator('dialog.ap2-retouch footer button',{hasText:'손보기'}).click();await wait(1500);const g=st.gens.slice(n)[0];ok(`예전 만화 손보기 ${k+1}: 창에 막는 글 없음`,k?!/no text/.test(shown):!/masterpiece, no text/.test(shown),shown.slice(-60));ok(`예전 만화 손보기 ${k+1}: UC`,!!g&&!NEG.test(g.scene.negative)&&/watermark/.test(g.scene.negative),g?.scene.negative);if(k){ok('사람이 직접 쓴 no text는 존중',/no text$/.test(g?.scene.prompt??''));
    await shut();await view(1);await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'손보기'}).first().click();await wait(900);ok('다시 손봐도 직접 쓴 말은 남음',/no text$/.test(await p.locator('dialog.ap2-retouch textarea').first().inputValue()));}}
  // 보통 삽화는 그대로
  await shut();await p.evaluate(m=>put(m,[]),MES);await setAi(JSON.stringify({scenes:[{prompt:'1girl, library',after:1,characters:[]}]}));const n=st.gens.length;await wand();await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'AI가 장면 쓰기'}).click();await p.locator('dialog.ap2-manual footer button',{hasText:'생성'}).click();await wait(1800);const g=st.gens[n];ok('보통 삽화의 no text · UC는 그대로',/textless/.test(g?.scene.prompt)&&/1\.3::text, logo::/.test(g?.scene.negative),g?.scene.prompt);
 }
 if(part==='setting'){
  for(const v of [true,false]){await set({speechBubbles:v,bubbleLettering:!v});await shut();await p.evaluate(m=>put(m,[]),MES);await wait(200);await whole();const input=top().locator('label,div').filter({hasText:'말풍선에 대사 넣기'}).locator('input[type=checkbox]').last();ok(`그림 설정 ${v?'켬':'끔'}을 따름`,await input.isChecked()===v);ok('써넣기 상태를 보여 줌',new RegExp(`써넣기: ${v?'꺼짐':'켜짐'}`).test(await top().innerText()));if(v)await shot('bubble-setting');
   ok('구성 창이 가로로 안 넘침',await top().evaluate(x=>x.scrollWidth<=x.clientWidth+1));await input.evaluate(x=>x.click());await btn('AI로 컷 나누기').click();await wait(1500);const plan=await p.evaluate(()=>Object.values(SillyTavern.getContext().chat.at(-1).extra.autopic2.views).at(-1).plusEpisode.bubbles);ok('바꾼 값은 이 한 편에',plan===!v);ok('그림 설정은 그대로',await p.evaluate(async()=>(await import(X+'src/addon/host.mjs')).host.settings().speechBubbles)===v);ok('마지막 구성에 말풍선은 안 남음',await p.evaluate(()=>!('bubbles' in SillyTavern.getContext().extensionSettings.autopic2_episode)));
   await btn('구성 변경').click();await wait(500);ok('저장된 콘티는 제 값',await top().locator('label,div').filter({hasText:'말풍선에 대사 넣기'}).locator('input[type=checkbox]').last().isChecked()===!v);}
 }
 ok('페이지 오류 없음',!errors.length,errors);await S.close();console.log(bad?`실패 ${bad}`:'통과');
})().catch(e=>{console.log('ERR',e.stack);process.exit(1);});
