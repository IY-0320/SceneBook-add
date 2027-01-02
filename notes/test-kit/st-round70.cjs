// 70차: 드래그한 문단 뒤에 붙이기 · 외형 저장 전에 묻기 · 이전 설정 기록 줄이기 · 말풍선 찾기를 쓸 때만 켜기.
// node st-round70.cjs [drag|look|history|detect] <폴더> [pc]  (가짜 AI · 가짜 NovelAI, 안라스 0)
const fs=require('fs');const {open}=require('./st-lib.cjs');const part=process.argv[2]??'drag',out=process.argv[3]??'.',pc=process.argv[4]==='pc';fs.mkdirSync(out,{recursive:true});
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${!pass&&more!==''?` · ${JSON.stringify(more)?.slice(0,700)}`:''}`);};const eq=(name,a,b)=>ok(name,JSON.stringify(a)===JSON.stringify(b),[a,b]);
(async()=>{
 const S=await open(pc?{w:1280,h:900,touch:false}:{w:390,h:800}),{p,st}=S,errors=[],tag=pc?'pc':'phone';p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t),shot=n=>p.screenshot({path:`${out}/r70-${n}-${tag}.png`});
 const conf=x=>p.evaluate(async x=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),...x});await w(150);},x);

 if(part==='drag'){
  const JA=['地下室の空気は冷たかった。','「……」','少年は黙って頷いた。','「……」','階段の上から足音が近づいてくる。','「誰だ？」'],TEXT=JA.join('\n\n');
  const layout=()=>p.evaluate(()=>{const t=document.querySelector('#chat .mes[mesid="0"] .mes_text');return[...t.querySelectorAll('p,figure')].filter(n=>!n.parentElement.closest('figure')).map(n=>n.tagName==='FIGURE'?'그림':'글').join('');});
  const slots=()=>p.evaluate(()=>Object.values(SillyTavern.getContext().chat[0].extra?.autopic2?.views??{}).at(-1)?.slots.map(s=>({i:s.anchor.index,spot:!!s.plusSpot,at:s.placement??null,n:s.versions.length}))??[]);
  const scene=(after,more={})=>p.evaluate(([after,more])=>{window.aiReply=JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'dark basement',after,evidence:'',characters:[],...more}]});},[after,more]);
  const select=k=>p.evaluate(k=>{const q=[...document.querySelectorAll('#chat .mes[mesid="0"] .mes_text p')].filter(x=>!x.closest('figure'))[k],r=document.createRange();r.selectNodeContents(q);q.scrollIntoView({block:'center'});const s=getSelection();s.removeAllRanges();s.addRange(r);},k);
  const go=async(format='')=>{const n=st.gens.length;await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'AI가 장면 쓰기'}).click();if(format)await p.locator('dialog.ap2-manual').getByText(format,{exact:true}).first().click();await p.locator('dialog.ap2-manual footer button',{hasText:'생성'}).click();for(let i=0;i<60&&st.gens.length===n;i++)await wait(100);await wait(1100);return st.gens.length-n;};
  const drag=async(k,format)=>{await select(k);await p.locator('.ap2-plus-seldraw').waitFor();await wait(250);await p.locator('.ap2-plus-seldraw').click();await p.locator('dialog.ap2-manual footer').waitFor();await wait(250);return go(format);};
  await conf({placement:'end'});await p.evaluate(t=>put(t),TEXT);await scene(1);
  await select(2);await p.locator('.ap2-plus-seldraw').waitFor();await wait(250);await p.locator('.ap2-plus-seldraw').click();await wait(400);ok('창 안내 글',/그 문단 뒤에/.test(await p.locator('dialog.ap2-manual').innerText()));
  st.slow=1500;await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'AI가 장면 쓰기'}).click();await p.locator('dialog.ap2-manual footer button',{hasText:'생성'}).click();await wait(1100);const while_=await layout();await wait(2400);st.slow=0;
  eq('답변 아래 설정: 드래그한 셋째 문단 뒤',[await layout(),await slots()],['글글글그림글글글',[{i:3,spot:true,at:'auto',n:1}]]);eq('기다리는 자리도 같은 곳',while_,'글글글그림글글글');await shot('drag');
  eq('같은 말이 두 번 나오면 고른 쪽(넷째) 뒤',[await drag(3),await layout()],[1,'글글글그림글그림글글']);
  // 보통 수동 생성은 설정대로 맨 아래
  await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('dialog.ap2-manual footer');eq('드래그하지 않은 그림은 설정대로 맨 아래',[await go(),await layout()],[1,'글글글그림글그림글글그림']);
  // 새로고침 · 글 고치기 · 내보내기 · 위치 설정 바꾸기 · 재생성
  await p.evaluate(async()=>{await SillyTavern.getContext().reloadCurrentChat();await w(1000);});eq('다시 열어도 그대로',await layout(),'글글글그림글그림글글그림');
  const body=await p.evaluate(async()=>{const m=await import(X+'src/export.mjs'),msgs=m.exportMessages(SillyTavern.getContext().chat,'end');return msgs[0].images.map(i=>i.anchor?.index??null);});eq('내보내기도 같은 자리',body,[3,4,null]);
  await conf({placement:'auto'});await wait(500);eq('문단 뒤(자동)로 바꿔도 드래그 그림은 그대로',(await layout()).slice(0,9),'글글글그림글그림글');await conf({placement:'end'});await wait(500);
  await p.evaluate(async t=>{const c=SillyTavern.getContext(),m=c.chat[0];m.mes='新しい一行。\n\n'+t;m.swipes=[m.mes];await c.eventSource.emit(c.eventTypes.MESSAGE_EDITED,0);c.updateMessageBlock(0,m);await c.eventSource.emit(c.eventTypes.MESSAGE_UPDATED,0);await w(1200);},TEXT);eq('앞에 글을 끼워 넣어도 그 문단을 따라감',await layout(),'글글글글그림글그림글글그림');
  const n=st.gens.length;await p.evaluate(()=>{const f=document.querySelector('#chat .ap2-figure');f.querySelector('.ap2-image-open').click();});await wait(700);if(!await p.locator('dialog.ap2-viewer').count()){await p.locator('#chat .ap2-image-open').first().click();await wait(700);}await p.locator('dialog.ap2-viewer .ap2-viewer-footer').getByText('재생성',{exact:true}).click();await wait(2500);eq('재생성해도 그 자리에 버전으로',[st.gens.length-n,(await slots())[0].n,await layout()],[1,2,'글글글글그림글그림글글그림']);
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  // 다시 그리다 실패하면 알림 칸이 그 그림 바로 아래에 (전에는 답변 맨 아래). 닫으면 처음 모습
  st.mode={status:500,json:{error:'x'}};await p.evaluate(()=>document.querySelector('#chat .ap2-figure [aria-label="재생성"]').click());await wait(1800);st.mode='ok';eq('재생성이 실패한 칸은 그 그림 바로 아래',await layout(),'글글글글그림그림글그림글글그림');
  await p.locator('#chat .mes[mesid="0"]').getByText('다시 그리기').first().click();await wait(1800);eq('거기서 다시 그리면 버전으로',[(await slots())[0].n,await layout()],[3,'글글글글그림글그림글글그림']);
  // 웹툰 컷(컷 배치: 답변 아래) · 그림 위치 '문단 뒤'
  await conf({placement:'end',cutLayout:'stack'});await p.evaluate(t=>put(t),TEXT);await scene(1,{blocks:[3],panels:[{text:'basement',characters:[]},{text:'boy nods',characters:[]}]});eq('웹툰 컷도 드래그한 문단 뒤',[await drag(2,'웹툰 컷'),await layout()],[1,'글글글그림글글글']);ok('웹툰 컷으로 그려짐',(await p.evaluate(()=>Object.values(SillyTavern.getContext().chat[0].extra.autopic2.views).at(-1).slots[0].cut))===true);
  await conf({placement:'inline',cutLayout:'story'});await p.evaluate(t=>put(t),TEXT);await scene(1);eq("'문단 뒤' 설정에서 같은 말이 겹쳐도 고른 쪽",[await drag(3),await layout()],[1,'글글글글그림글글']);
  // 실패 뒤 다시 그리기 · 다른 채팅에 다녀오기
  await conf({placement:'end'});await p.evaluate(t=>put(t),TEXT);st.mode={status:500,json:{error:'x'}};await drag(4);st.mode='ok';await wait(500);const again=p.locator('#chat .mes[mesid="0"]').getByText('다시 그리기').first();eq('실패한 자리도 그 문단 뒤',(await layout()).replace('그림','□'),'글글글글글□글');await again.click();await wait(1800);eq('다시 그리기도 그 자리',[await layout(),(await slots())[0]],['글글글글글그림글',{i:5,spot:true,at:'auto',n:1}]);
 }

 if(part==='look'){
  const D='dialog.ap2-plus-person',person=(id,name)=>({id,name,appearance:'girl, black hair',outfit:'grey coat',negative:'',player:false,profiles:[]});
  const lib=where=>p.evaluate(async where=>{const m=await import(X+'src/addon/host.mjs'),a=m.host.api;return{own:where==='account'||a.hasVisualOverride(where),people:(a.visualSettings(where).library??[]).map(x=>`${x.name}:${x.profiles.map(y=>y.name).join('+')}`)};},where);
  const reset=(list,o={})=>p.evaluate(async([list,o])=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const m=await import(X+'src/addon/host.mjs'),c=SillyTavern.getContext();m.host.saveSettings({...m.host.settings(),library:list,characterVisuals:{}});for(const k of Object.keys(c.chatMetadata))if(/autopic2/i.test(k))delete c.chatMetadata[k];if(o.character)await m.host.api.saveVisual({...m.host.api.visualSettings('character'),library:o.character},'character',m.host.api.contextKey());window.toasts.length=0;await w(200);},[list,o]);
  const openLook=async(where,title)=>{await p.evaluate(async()=>{const m=await import(X+'src/addon/save-person.mjs');m.openSavePerson({id:'j',config:{},plainScene:{prompt:'x',characters:[{name:'하나',prompt:'girl, black hair, red dress',negative:'',plusLook:{look:'girl, black hair',outfit:'red dress'}}]}});});await wait(250);if(where)await p.locator(`${D} .ap2-segment`,{hasText:where}).click();await wait(150);await p.fill(`${D} [data-key=title]`,title);await p.locator(`${D} footer button`,{hasText:'다른 외형으로 추가'}).click();await wait(450);};
  const ask=()=>p.locator('dialog[open]:not(.ap2-plus-person)').last(),buttons=()=>ask().locator('footer button').allInnerTexts(),press=async t=>{await ask().locator('footer button',{hasText:t}).click();await wait(600);},told=()=>p.evaluate(()=>window.toasts.join());
  const three=[person('1','하나'),person('2','둘'),person('3','셋')],same=['하나:','둘:','셋:'];
  await reset(three);await openLook('','교복');ok('전용 목록이 없으면 먼저 물어봄',/“하나”은\(는\) 계정 전체 목록에 있습니다/.test(await ask().innerText()),await ask().innerText());eq('고를 것',(await buttons()).map(x=>x.trim()),['취소','전용 목록: “하나”만','전용 목록: 3명 모두','계정 전체에 추가']);await shot('look');ok('단추가 안 잘림',await ask().locator('footer button').evaluateAll(l=>l.every(b=>b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().right<=innerWidth)));
  await press('취소');eq('취소하면 아무것도 안 바뀌고 창은 남음',[await lib('character'),await lib('account'),await p.locator(D).count()],[{own:false,people:same},{own:true,people:same},1]);
  await p.locator(`${D} footer button`,{hasText:'다른 외형으로 추가'}).click();await wait(400);await press('계정 전체에 추가');eq('계정 전체에 추가: 전용 목록을 안 만듦',[await lib('account'),(await lib('character')).own],[{own:true,people:['하나:교복','둘:','셋:']},false]);ok('어디에 저장했는지 알려 줌',/“하나”에 외형 “교복”을 추가했습니다\. · 계정 전체/.test(await told()),await told());
  await reset(three);await openLook('','교복');await press('“하나”만');eq('전용 목록: 그 인물만',[await lib('character'),await lib('account')],[{own:true,people:['하나:교복']},{own:true,people:same}]);
  await reset(three);await openLook('','교복');await press('3명 모두');eq('전용 목록: 모두',[await lib('character'),await lib('account')],[{own:true,people:['하나:교복','둘:','셋:']},{own:true,people:same}]);
  await openLook('','잠옷');eq('전용 목록이 있으면 묻지 않음',[await p.locator('dialog[open]:not(.ap2-plus-person)').count(),(await lib('character')).people[0]],[0,'하나:교복+잠옷']);
  await openLook('현재 채팅','수영복');ok('채팅에 저장할 때는 캐릭터 목록에 있다고 알려 줌',/현재 캐릭터 목록에 있습니다/.test(await ask().innerText()),await ask().innerText());await press('현재 캐릭터에 추가');eq('캐릭터 목록에 추가',[(await lib('character')).people[0],(await lib('chat')).own],['하나:교복+잠옷+수영복',false]);
  await reset(three);await openLook('계정 전체','드레스');eq('계정 전체를 고르면 바로 저장',[await p.locator('dialog[open]:not(.ap2-plus-person)').count(),(await lib('account')).people[0]],[0,'하나:드레스']);
  await reset([person('1','하나')]);await openLook('','교복');eq('한 명뿐이면 단추 둘',(await buttons()).map(x=>x.trim()),['취소','전용 목록: “하나”만','계정 전체에 추가']);await press('취소');
 }

 if(part==='history'){
  const size=()=>p.evaluate(()=>{const e=SillyTavern.getContext().extensionSettings;return[JSON.stringify(e.autopic2).length,JSON.stringify(e.scenebookSettingsHistory??[]).length];});
  await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs'),c=SillyTavern.getContext(),list=(n,k)=>Array.from({length:n},(_,i)=>({id:k+i,name:'인물'+i,appearance:'girl, black hair, blue eyes, '.repeat(6),outfit:'school uniform, '.repeat(6),negative:'',player:false,profiles:[]})),real=Date.now;let t=0;Date.now=()=>real()+t;c.extensionSettings.scenebookSettingsHistory=[];
   const base={library:list(40,'a'),characterVisuals:Object.fromEntries(Array.from({length:8},(_,b)=>['bot'+b+'.png',{library:list(41,'b'+b),world:'',direction:'',playerMode:'auto'}]))};
   m.host.saveSettings({...m.host.settings(),...base});for(let i=0;i<11;i++){t+=61000;const s=m.host.settings();m.host.saveSettings({...s,steps:10+i,...(i===5?{library:s.library.slice(1)}:{}),...(i===7?{characterVisuals:{...s.characterVisuals,'bot3.png':{library:list(2,'z'),world:'',direction:'',playerMode:'auto'}}}:{})});}Date.now=real;await w(200);});
  const [now,all]=await size();console.log(`  지금 설정 ${(now/1e3).toFixed(0)}KB, 기록 10개 ${(all/1e3).toFixed(0)}KB`);ok('기록이 지금 설정의 1.6배 안',all<now*1.6,[now,all]);
  const view=()=>p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs'),s=m.host.settings();return[s.steps,s.library.length,Object.keys(s.characterVisuals).length,s.characterVisuals['bot3.png'].library.length];});eq('지금',await view(),[20,39,8,2]);
  await p.evaluate(()=>SillyTavern.getContext().saveSettings?.());await wait(1500);await p.reload();await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await wait(1500);await p.evaluate(()=>{window.X='/scripts/extensions/third-party/SceneBook-add/';window.w=t=>new Promise(r=>setTimeout(r,t));});
  eq('새로고침 뒤에도 크기 그대로',(await size())[1]<now*1.6,true);
  // 실제 화면에서 복구
  const restore=async k=>{await p.evaluate(()=>SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook'));await wait(700);await p.locator('dialog.ap2-studio .ap2-nav-item',{hasText:'그림 설정'}).first().click();await wait(600);const details=p.locator('dialog.ap2-studio .ap2-page:not([hidden])');await details.evaluate(d=>d.querySelectorAll('details').forEach(x=>x.open=true));await p.evaluate(()=>{[...document.querySelectorAll('dialog.ap2-studio button')].find(b=>b.textContent.trim()==='이전 설정').click();});await wait(500);const rows=p.locator('dialog[open]').last().locator('.ap2-card');const n=await rows.count();await rows.nth(k).locator('button',{hasText:'복구'}).click();await wait(600);const sure=p.locator('dialog[open]').last().getByRole('button',{name:/^복구/});if(await sure.count()===1&&!await rows.count())await sure.click().catch(()=>{});await wait(500);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));return n;};
  eq('기록 10개가 보임',await restore(9),10);eq('가장 오래된 것 복구: 인물 · 봇별 목록까지',await view(),[10,40,8,41]);
 }

 if(part==='detect'){
  await p.evaluate(()=>{const W=Worker;window.made=[];window.Worker=class extends W{constructor(...a){if(window.noWorker&&/detector-worker/.test(a[0]))throw new Error('blocked');super(...a);this.src=String(a[0]);made.push(this);}terminate(){this.dead=true;super.terminate();}};const T=setTimeout;window.setTimeout=(f,t,...a)=>T(f,t===60000&&window.fast?400:t,...a);
   window.page=()=>{const k=document.createElement('canvas');k.width=832;k.height=1216;const g=k.getContext('2d');g.fillStyle='#8aa0b8';g.fillRect(0,0,832,1216);g.fillStyle='#fff';g.fillRect(0,590,832,24);for(const [x,y,rx,ry]of [[560,180,110,120],[240,420,120,100],[300,860,130,140],[640,1020,90,110]]){g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=4;g.strokeStyle='#111';g.stroke();g.fillStyle='#111';g.font='26px sans-serif';g.textAlign='center';['HELLO','THERE','FRIEND'].forEach((t,i)=>g.fillText(t,x,y-24+i*30));}return k;};
   window.find=async()=>{const m=await import(X+'src/lettering.mjs'),t=performance.now(),r=await m.findLettering(page());return{ms:Math.round(performance.now()-t),text:JSON.stringify(r),n:r.bubbles.length};};window.live=()=>made.filter(x=>/detector-worker/.test(x.src)&&!x.dead).length;window.hide=on=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>on});document.dispatchEvent(new Event('visibilitychange'));};});
  const find=()=>p.evaluate(()=>find()),live=()=>p.evaluate(()=>live());
  const a=await find();ok(`말풍선을 찾음(${a.n}개, 처음 ${a.ms}ms)`,a.n>=3,a);const b=await find();eq('두 번째도 같은 결과',b.text,a.text);console.log('  켜진 채 다시',b.ms,'ms');eq('일꾼은 하나',[await live(),await p.evaluate(()=>made.length)],[1,1]);
  const two=await p.evaluate(()=>Promise.all([find(),find(),find()]));ok('한꺼번에 불러도 같은 결과',two.every(x=>x.text===a.text)&&await live()===1);
  await p.evaluate(()=>hide(true));eq('안 쓰는 중에 다른 앱으로 가면 끔',await live(),0);await p.evaluate(()=>hide(false));const c=await find();eq('돌아와서 다시 쓰면 저절로 켜짐',[c.text===a.text,await live()],[true,1]);console.log('  다시 켤 때',c.ms,'ms');
  const mid=await p.evaluate(async()=>{const go=find();await w(30);hide(true);const alive=live(),r=await go;return[alive,r.text,live()];});eq('찾는 중에 넘어가면 끝까지 찾고 끔',mid,[1,a.text,0]);await p.evaluate(()=>hide(false));
  await p.evaluate(()=>{window.fast=true;});await find();eq('쓴 직후에는 켜 둠',await live(),1);await wait(200);await find();await wait(250);eq('다시 쓰면 시간을 새로 잼',await live(),1);await wait(500);eq('한동안 안 쓰면 끔',await live(),0);await p.evaluate(()=>{window.fast=false;});
  const crash=await p.evaluate(async()=>{const go=find().then(()=>'됨',e=>'오류');await w(400);made.at(-1).dispatchEvent(new ErrorEvent('error',{message:'out of memory'}));const first=await go;return[first,(await find()).text];});eq('도중에 죽어도 멈추지 않고, 다음에 다시 됨',crash,['오류',a.text]);
  await p.evaluate(()=>hide(true));await p.evaluate(()=>hide(false));let lose=true;await p.context().route('**/detector.onnx',r=>lose?r.fulfill({status:404,body:''}):r.continue());const lost=await p.evaluate(()=>find().then(()=>'됨',e=>'오류'));lose=false;eq('모델을 못 받으면 알리고, 다음에 다시 됨',[lost,(await find()).text],['오류',a.text]);
  await p.evaluate(()=>{hide(true);hide(false);window.noWorker=true;});const old=await find();eq('일꾼을 못 쓰는 브라우저는 원래 방식, 결과 같음',old.text,a.text);
 }
 eq('화면 오류 없음',errors.filter(e=>!/Internal S/.test(e)),[]);console.log(bad?`실패 ${bad}`:'통과');await S.b.close();process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,900));process.exit(1);});
