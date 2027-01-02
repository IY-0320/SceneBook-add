// 1.7 1단계 프리셋 대표 그림(썸네일). 인자: [png|cover|manage|many|sync|edge|history] <생성 정보가 든 PNG> <스크린샷 폴더>
// 대표 그림 파일은 테스트용 실리에 진짜로 저장하고 지웁니다. AI와 그림 서버는 st-lib가 대신합니다(AI 요청 · 안라스 0).
const {open}=require('./st-lib.cjs');
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const what=process.argv[2]||'png',src=process.argv[3],out=process.argv[4]||'.';
const check=(name,actual,expected)=>{try{assert.deepEqual(actual,expected);console.log('OK',name);}catch(e){process.exitCode=1;console.log('FAIL',name,'\n 실제',JSON.stringify(actual),'\n 기대',JSON.stringify(expected));}};
const has=(name,value)=>check(name,!!value,true);
async function start(o){
 const t=await open(o),{p,st}=t;await p.unroute('**/api/images/upload');await p.unroute('**/api/images/delete');st.image=fs.readFileSync(src);
 t.up=[];p.on('response',async r=>{if(/api\/images\/upload/.test(r.url()))t.up.push({body:r.request().postDataJSON(),path:(await r.json().catch(()=>({}))).path});});
 await p.evaluate(()=>{const c=()=>SillyTavern.getContext();window.S=()=>c().extensionSettings;S().autopic2_preset_thumbs={};S().autopic2_preset_favorites=[];S().autopic2_preset_folders={};S().autopic2_active_style='';localStorage.removeItem('autopic2_preset_view');
  const base=()=>{const {presets,...x}=structuredClone(S().autopic2);return x;};
  window.presets=(list)=>{S().autopic2.presets=list.map((n,i)=>({name:n,config:{...base(),style:`style number ${i}, soft light`,look:''}}));};
  window.thumbs=()=>S().autopic2_preset_thumbs;
  window.alive=async x=>(await fetch(x,{cache:'no-store'})).status;
  // 대표 그림을 화면 거치지 않고 미리 넣기
  window.seed=async(name,color='#c66',from='')=>{const m=await import(X+'src/addon/preset-thumbs.mjs'),k=document.createElement('canvas');k.width=480;k.height=640;const g=k.getContext('2d');g.fillStyle=color;g.fillRect(0,0,480,640);await m.savePresetThumb(name,await new Promise(r=>k.toBlob(r,'image/jpeg',.8)),{from});return thumbs()[name].path;};});
 t.studio=async(tab='home')=>{if(!await p.locator('dialog.ap2-studio').count())await p.evaluate(()=>SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook'));await p.waitForTimeout(500);await p.locator(`dialog.ap2-studio .ap2-nav-item[data-page="${tab}"]`).click();await p.waitForTimeout(400);return p.locator(`dialog.ap2-studio .ap2-page[data-page="${tab}"]`);};
 t.dlg=title=>p.locator('dialog',{has:p.locator('h2',{hasText:title})}).last();
 return t;
}
const jpeg=b64=>{const b=Buffer.from(b64,'base64');return{jpg:b[0]===0xff&&b[1]===0xd8,size:b.length,clean:!/Comment|NovelAI|prompt|parameters|Exif/i.test(b.toString('latin1'))};};
const T={
 async png(){const t=await start(),{p}=t;await p.evaluate(()=>presets(['아침 햇살']));
  await t.studio('home');await p.locator('dialog.ap2-studio').getByRole('button',{name:'이미지에서 설정 읽기'}).click();const d=t.dlg('이미지 읽기');
  const load=async n=>{await d.locator('input[type=file]').setInputFiles({name:n,mimeType:'image/png',buffer:fs.readFileSync(src)});await d.getByRole('button',{name:'프리셋 빠른 저장'}).click();await p.waitForTimeout(500);return t.dlg('프리셋 빠른 저장');};
  const cover=q=>q.getByRole('switch',{name:/썸네일로 사용/});
  let q=await load('비 오는 날.png');check('새 프리셋: 썸네일 켜짐',await cover(q).isChecked(),true);has('자리 맞추기 보임',await q.locator('.ap2-plus-crop-box').isVisible());
  await p.screenshot({path:path.join(out,'thumb-png.png')});await q.getByRole('button',{name:'예',exact:true}).click();await q.waitFor({state:'detached'});await p.waitForTimeout(500);
  check('저장 한 번',t.up.length,1);const j=jpeg(t.up[0].body.image);has('JPG',j.jpg);has('생성 정보 없음',j.clean);has(`작은 파일 ${Math.round(j.size/1024)}KB`,j.size<200*1024);
  has('내 이미지 폴더',/^\/user\/images\/scenebook-presets\/[\w-]+\.jpg$/.test(t.up[0].path));
  check('설정에는 경로만',await p.evaluate(()=>thumbs()['비 오는 날']),{path:t.up[0].path,from:''});check('파일이 열림',await p.evaluate(x=>alive(x),t.up[0].path),200);
  has('프리셋 저장됨',await p.evaluate(()=>S().autopic2.presets.some(x=>x.name==='비 오는 날')));
  q=await load('아침 햇살.png');check('덮어쓰기: 썸네일 꺼짐',await cover(q).isChecked(),false);has('자리 맞추기 숨김',await q.locator('.ap2-plus-crop').isHidden());
  await q.getByRole('button',{name:'예',exact:true}).click();await q.waitFor({state:'detached'});check('덮어쓰기: 그림은 그대로',[t.up.length,await p.evaluate(()=>!!thumbs()['아침 햇살'])],[1,false]);
  q=await load('비 오는 날.png');await cover(q).evaluate(n=>n.click());await q.getByRole('button',{name:'예',exact:true}).click();await q.waitFor({state:'detached'});await p.waitForTimeout(400);
  check('직접 켜면 교체',[t.up.length,await p.evaluate(()=>thumbs()['비 오는 날'].path)],[2,t.up[1].path]);await p.waitForTimeout(6800);check('전 파일은 지움, 새 파일은 남음',await p.evaluate(a=>Promise.all(a.map(alive)),[t.up[0].path,t.up[1].path]),[404,200]);
  await p.route('**/api/images/upload',r=>r.fulfill({status:500,body:'x'}));q=await load('밤 거리.png');await q.getByRole('button',{name:'예',exact:true}).click();await q.waitFor({state:'detached'});await p.waitForTimeout(400);
  check('그림 저장 실패: 프리셋은 저장',await p.evaluate(()=>[S().autopic2.presets.some(x=>x.name==='밤 거리'),!!thumbs()['밤 거리']]),[true,false]);has('실패 알림',await p.locator('text=대표 그림을 저장하지 못했습니다').count());
  check('AI · 그림 요청',[await p.evaluate(()=>asks.length),t.st.gens.length],[0,0]);await t.close();},
 async cover(){const t=await start(),{p}=t;await p.evaluate(async()=>{presets(['맑은 수채','로맨스 만화','차분한 밤']);S().autopic2.automatic='off';
   const made=structuredClone(S().autopic2.presets[1].config);await put('첫 문단입니다.\n\n둘째 문단입니다.',[{versions:[job(uid(1),{preset:'로맨스 만화'})]},{versions:[job(uid(2))]}]);});
  const g=await t.studio('gallery');await g.locator('.ap2-gallery-item').first().click();await p.waitForTimeout(400);
  const more=async()=>{const v=p.locator('dialog.ap2-viewer').last();await v.getByRole('button',{name:'더 보기'}).click();await p.waitForTimeout(200);await v.getByRole('button',{name:'프리셋 대표 그림으로'}).click();await p.waitForTimeout(500);return t.dlg('프리셋 대표 그림으로');};
  let title=await p.locator('dialog.ap2-viewer h2').last().textContent();let q=await more();
  const known=/로맨스/.test(title);check('갤러리: 만든 프리셋을 먼저 고름',await q.locator('.ap2-plus-chooser-name').textContent(),known?'로맨스 만화':'프리셋을 골라 주세요');
  await p.evaluate(()=>document.querySelector('dialog.ap2-studio')&&0);await q.getByRole('button',{name:'취소'}).click();check('취소하면 저장 안 함',t.up.length,0);
  await p.locator('dialog.ap2-viewer').last().getByRole('button',{name:'닫기'}).click();await p.locator('dialog.ap2-studio').getByRole('button',{name:'닫기'}).first().click();await p.waitForTimeout(300);
  // 채팅 안 그림(휴대폰은 첫 터치가 도구 보이기, 두 번째가 크게 보기)
  const big=async i=>{await p.waitForTimeout(500);for(let k=0;k<3&&!await p.locator('dialog.ap2-viewer').count();k++){await p.locator('#chat figure .ap2-image-open').nth(i).click();await p.waitForTimeout(500);}};await big(0);await p.waitForTimeout(400);q=await more();
  check('채팅: 만든 프리셋을 먼저 고름',await q.locator('.ap2-plus-chooser-name').textContent(),'로맨스 만화');
  const pos=()=>q.locator('.ap2-plus-crop-box img').evaluate(n=>[n.style.left,n.style.top,n.style.width]);const a=await pos(),box=await q.locator('.ap2-plus-crop-box').boundingBox();
  await q.locator('input[type=range]').evaluate(n=>{n.value='2';n.dispatchEvent(new Event('input',{bubbles:true}));});const z=await pos();has('확대하면 커짐',parseFloat(z[2])>parseFloat(a[2])*1.9);
  await p.mouse.move(box.x+80,box.y+80);await p.mouse.down();await p.mouse.move(box.x+110,box.y+120,{steps:4});await p.mouse.up();const m=await pos();has('끌면 옮겨짐',parseFloat(m[0])>parseFloat(z[0])&&parseFloat(m[1])>parseFloat(z[1]));
  await p.screenshot({path:path.join(out,'thumb-cover.png')});
  await q.getByRole('button',{name:'등록'}).click();await q.waitFor({state:'detached'});check('등록됨',await p.evaluate(()=>[Object.keys(thumbs()),thumbs()['로맨스 만화'].from===uid(1)]),[['로맨스 만화'],true]);
  has('그림 보기 창은 그대로',await p.locator('dialog.ap2-viewer').count()===1);
  q=await more();has('이미 있으면 알림',await q.locator('text=이미 대표 그림이 있습니다').count());await q.getByRole('button',{name:'취소'}).click();
  await p.locator('dialog.ap2-viewer').last().getByRole('button',{name:'닫기'}).click();
  // 프리셋을 모르는 그림
  await p.evaluate(()=>{for(const v of Object.values(SillyTavern.getContext().chat[0].extra.autopic2.views))v.slots[1].versions[0].config.style='something else';});
  await big(1);await p.waitForTimeout(400);q=await more();check('모르는 그림: 직접 고름',[await q.locator('.ap2-plus-chooser-name').textContent(),await q.getByRole('button',{name:'등록'}).isDisabled()],['프리셋을 골라 주세요',true]);
  await q.locator('.ap2-plus-chooser-name').click();await p.waitForTimeout(300);await t.dlg('대표 그림을 넣을 프리셋').locator('.ap2-plus-picker-main',{hasText:'차분한 밤'}).click();await p.waitForTimeout(200);
  await q.getByRole('button',{name:'등록'}).click();await q.waitFor({state:'detached'});check('고른 프리셋에 등록',await p.evaluate(()=>Object.keys(thumbs()).sort()),['로맨스 만화','차분한 밤']);
  check('프리셋 설정 안 바뀜',await p.evaluate(()=>S().autopic2.presets.map(x=>x.config.style)),['style number 0, soft light','style number 1, soft light','style number 2, soft light']);
  await p.locator('dialog.ap2-viewer').last().getByRole('button',{name:'더 보기'}).click();await p.locator('dialog.ap2-viewer').last().getByRole('button',{name:'삭제',exact:true}).click();await p.waitForTimeout(300);
  has('원본 삭제 창: 대표 그림 안내',await p.locator('dialog',{hasText:'프리셋 대표 그림(차분한 밤)은 따로 저장되어'}).count());await p.locator('dialog').last().getByRole('button',{name:/^삭제$/}).click();await p.waitForTimeout(1500);
  check('원본을 빼도 대표 그림은 남음',await p.evaluate(()=>alive(thumbs()['차분한 밤'].path)),200);check('AI · 그림 요청',[await p.evaluate(()=>asks.length),t.st.gens.length],[0,0]);await t.close();},
 async manage(){const t=await start(),{p}=t;await p.evaluate(async()=>{presets(['맑은 수채','로맨스 만화','차분한 밤','부드러운 색연필','사진 없는 것']);await seed('맑은 수채','#7ab');await seed('로맨스 만화','#d89');await seed('차분한 밤','#447');S().autopic2_preset_favorites=['로맨스 만화'];S().autopic2_preset_folders={'차분한 밤':'밤 모음'};});
  let h=await t.studio('home');const openPick=async()=>{await h.locator('.ap2-plus-chooser .ap2-icon-button').click();await p.waitForTimeout(400);return p.locator('dialog.ap2-plus-picker').last();};
  let d=await openPick();check('처음엔 목록, 사진 없음',[await d.locator('.ap2-plus-picker-row').count()>3,await d.locator('.ap2-plus-picker-list img').count()],[true,0]);await p.screenshot({path:path.join(out,'thumb-list.png')});
  await d.getByRole('radio',{name:'사진'}).click();await p.waitForTimeout(500);const card=n=>d.locator('.ap2-plus-photo-card',{hasText:n});
  await d.locator('.ap2-plus-folder-head').getByText('밤 모음').click();await p.waitForTimeout(500);
  await card('맑은 수채').scrollIntoViewIfNeeded();await p.waitForTimeout(300);has('이름이 가려지지 않음',await card('맑은 수채').evaluate(n=>n.scrollHeight<=n.clientHeight+1&&n.clientHeight>200));check('사진 카드',[await d.locator('.ap2-plus-photo-card').count(),await d.locator('.ap2-plus-photo-card img').count()],[5,3]);has('사진 없는 카드에 그림체 설명',/style number 4/.test(await card('사진 없는 것').textContent()));check('사진 없는 카드는 돋보기 대신 사진 고르기',[await card('사진 없는 것').locator('.ap2-plus-photo-zoom:not(.ap2-plus-photo-add)').count(),await card('사진 없는 것').locator('.ap2-plus-photo-add').count(),await card('맑은 수채').locator('.ap2-plus-photo-add').count()],[0,1,0]);
  await p.screenshot({path:path.join(out,'thumb-photo.png')});
  const two=await d.locator('.ap2-plus-photo-card').evaluateAll(a=>{const r=a.slice(-3).map(x=>x.getBoundingClientRect());return[r[0].top===r[1].top,r[1].left>r[0].left,r[2].top>r[0].top];});check('휴대폰 두 열',two,[true,true,true]);
  await card('맑은 수채').locator('.ap2-plus-photo-star').click();await p.waitForTimeout(300);check('★',await p.evaluate(()=>S().autopic2_preset_favorites),['로맨스 만화','맑은 수채']);
  await card('맑은 수채').locator('.ap2-plus-photo-zoom').click();await p.waitForTimeout(400);await p.screenshot({path:path.join(out,'thumb-big.png')});check('돋보기는 적용 안 함',await p.evaluate(()=>S().autopic2_active_style),'');await t.dlg('맑은 수채').getByRole('button',{name:'닫기'}).click();
  await d.locator('input[type=search]').fill('색연필');await p.waitForTimeout(400);check('검색',await d.locator('.ap2-plus-photo-card').count(),1);await d.locator('input[type=search]').fill('');await p.waitForTimeout(400);
  await card('맑은 수채').locator('.ap2-plus-photo-main').tap();await p.waitForTimeout(700);check('카드를 누르면 적용하고 닫힘',[await p.evaluate(()=>S().autopic2_active_style),await p.locator('dialog.ap2-plus-picker').count()],['맑은 수채',0]);
  h=await t.studio('home');check('시작 탭은 이름만',[await h.locator('.ap2-plus-chooser-name').textContent(),await h.locator('.ap2-plus-chooser img').count()],['맑은 수채',0]);await p.screenshot({path:path.join(out,'thumb-home.png')});
  d=await openPick();check('보기를 기억 · 적용 중 표시',[await d.locator('.ap2-plus-photo-card').count()>0,await card('맑은 수채').locator('b').textContent()],[true,'적용 중']);
  await card('맑은 수채').locator('.ap2-plus-photo-zoom').click();await p.waitForTimeout(300);const one=await p.evaluate(()=>thumbs()['맑은 수채'].path);await t.dlg('맑은 수채').getByRole('button',{name:'썸네일 삭제'}).click();await p.waitForTimeout(300);await p.locator('dialog').last().getByRole('button',{name:'삭제',exact:true}).click();await p.waitForTimeout(500);
  check('빼기: 카드에서 바로 빠짐',await card('맑은 수채').locator('img').count(),0);await d.getByRole('button',{name:'닫기'}).click();
  // 이름 바꾸기 · 실패 되돌리기 · 삭제
  const r=await p.evaluate(async()=>{const m=await import(X+'src/addon/preset-picker.mjs'),a=thumbs()['로맨스 만화'].path;m.renamePresetFavorite('로맨스 만화','순정');const b=thumbs()['순정']?.path===a&&!thumbs()['로맨스 만화'];let c;try{m.keepPresetRecords(()=>{m.renamePresetFavorite('순정','X');throw new Error('no');});}catch{}c=thumbs()['순정']?.path===a&&!thumbs().X;const n=thumbs()['차분한 밤'].path;m.dropPresetFavorites(['차분한 밤']);const e=!thumbs()['차분한 밤'];await w(6800);return{b,c,e,left:await alive(a),gone:await alive(n)};});
  check('이름 바꾸기 · 되돌리기 · 삭제',r,{b:true,c:true,e:true,left:200,gone:404});check('뺀 그림 파일도 지움',await p.evaluate(x=>alive(x),one),404);
  check('내보내기 파일에 사진 경로 없음',await p.evaluate(async()=>{const m=await import(X+'src/addon/backup.mjs');return/scenebook-presets|thumbs/.test(JSON.stringify(m.addonBackup()));}),false);
  // 파일이 없어진 기록
  await p.evaluate(()=>{thumbs()['부드러운 색연필']={path:'/user/images/scenebook-presets/none.jpg',from:''};});d=await openPick();await card('부드러운 색연필').scrollIntoViewIfNeeded();await p.waitForTimeout(800);check('없어진 파일은 글로 보임',[await card('부드러운 색연필').locator('img').count(),await card('부드러운 색연필').locator('.ap2-plus-photo-none').count()],[0,1]);
  await p.evaluate(()=>{thumbs()['부드러운 색연필']={path:'https://x.y/a.jpg'};});check('이상한 주소는 무시',await p.evaluate(async()=>(await import(X+'src/addon/preset-thumbs.mjs')).presetThumbs().has('부드러운 색연필')),false);
  await d.getByRole('button',{name:'여러 개 폴더로'}).click();await p.waitForTimeout(300);check('여러 개 고르기는 목록',await p.locator('dialog.ap2-plus-picker').last().locator('.ap2-plus-photo-card').count(),0);await t.close();},
 async many(){const t=await start(),{p}=t;const loads=[];p.on('request',r=>{if(/scenebook-presets/.test(r.url())&&r.method()==='GET')loads.push(r.url());});
  const url=await p.evaluate(async()=>{presets(Array.from({length:300},(_,i)=>`그림체 ${String(i).padStart(3,'0')}`));const a=await seed('그림체 000');for(const x of S().autopic2.presets)thumbs()[x.name]={path:a,from:''};return a;});
  await p.route('**/user/images/scenebook-presets/**',async r=>r.fulfill({contentType:'image/jpeg',body:await(async()=>fs.readFileSync(src))()}));
  await p.evaluate(()=>{let i=0;for(const k of Object.keys(thumbs()))thumbs()[k]={path:`/user/images/scenebook-presets/t${i++}.jpg`,from:''};});
  const h=await t.studio('home');await h.locator('.ap2-plus-chooser .ap2-icon-button').click();await p.waitForTimeout(300);const d=p.locator('dialog.ap2-plus-picker').last();check('목록 보기에서는 사진을 안 읽음',loads.length,0);
  const ms=await d.evaluate(async n=>{const b=[...n.querySelectorAll('[role=radio]')].find(x=>x.textContent==='사진'),s=performance.now();b.click();n.querySelector('.ap2-plus-picker-list').getBoundingClientRect();return Math.round(performance.now()-s);});
  await p.waitForTimeout(1500);const first=new Set(loads).size;has(`300개 그리기 ${ms}ms`,ms<400);has(`처음 읽은 사진 ${first}장 / 300`,first>0&&first<80);
  const list=d.locator('.ap2-plus-picker-list');await list.evaluate(n=>{n.scrollTop=6000;});await p.waitForTimeout(800);has('내리면 이어서 읽음',new Set(loads).size>first);
  const top=await list.evaluate(n=>n.scrollTop);await list.evaluate(n=>{const r=n.getBoundingClientRect(),c=[...n.querySelectorAll('.ap2-plus-photo-card')].find(x=>x.getBoundingClientRect().top>r.top+20);c.querySelector('.ap2-plus-photo-star').click();});await p.waitForTimeout(300);const after=await list.evaluate(n=>n.scrollTop);check('★을 눌러도 보던 자리',[top>5000,Math.abs(after-top)<5],[true,true]);await t.close();},
 // 검토에서 나온 것들: 긴 파일 이름 · 올리는 중 취소 · '선택됨' 표시 · 그림체가 같은 프리셋 · 긴 그림 시작 자리 · 가로 화면 · 흰 바탕 · 테두리
 async edge(){const t=await start({w:740,h:360}),{p}=t;await p.evaluate(async()=>{presets(['가 A','가 A 고화질','다 C']);const a=S().autopic2.presets;a[1].config={...structuredClone(a[0].config),scale:4};a[0].config.scale=5;S().autopic2_active_style='다 C';await seed('가 A 고화질','#a55');
   window.openCover=async o=>(await import(X+'src/addon/preset-cover.mjs')).plusCoverItem(job(uid(5),o)).run();window.cfg=structuredClone(a[1].config);});
  await p.evaluate(()=>openCover({config:cfg}));await p.waitForTimeout(500);let q=t.dlg('프리셋 대표 그림으로');check('Guidance까지 같은 프리셋을 고름',await q.locator('.ap2-plus-chooser-name').textContent(),'가 A 고화질');
  check('가로 화면: 네모가 창 안에 들어감',await q.evaluate(d=>d.querySelector('.ap2-plus-crop-box').offsetHeight<=d.querySelector('.ap2-body').clientHeight),true);await p.screenshot({path:path.join(out,'thumb-land.png')});
  await q.locator('.ap2-plus-chooser .ap2-icon-button').click();await p.waitForTimeout(300);const d=p.locator('dialog.ap2-plus-picker').last();has('목록: 선택됨',/선택됨/.test(await d.textContent())&&!/적용 중/.test(await d.textContent()));await d.getByRole('radio',{name:'사진'}).click();await p.waitForTimeout(300);has('사진: 선택됨',/선택됨 · 가 A 고화질/.test(await d.textContent())&&!/적용 중/.test(await d.textContent()));
  check('테두리가 사진 위에',await d.locator('.ap2-plus-photo-card[data-current=true]').evaluate(n=>getComputedStyle(n,'::after').borderTopWidth),'2px');await d.getByRole('button',{name:'닫기'}).click();
  const old=await p.evaluate(()=>thumbs()['가 A 고화질'].path);await p.route('**/api/images/upload',async r=>{await new Promise(x=>setTimeout(x,1500));await r.continue();});
  await q.getByRole('button',{name:'등록'}).click();await p.waitForTimeout(300);await q.getByRole('button',{name:'취소'}).click();await p.waitForTimeout(2500);check('올리는 중 취소: 전 그림 그대로, 새 파일은 지움',await p.evaluate(async([a,b])=>[thumbs()['가 A 고화질'].path===a,await alive(a),await alive(b)],[old,t.up.at(-1).path]),[true,200,404]);check('취소 뒤 오류 알림 없음',await p.evaluate(()=>toasts.filter(x=>/^error/.test(x)).length),0);await p.unroute('**/api/images/upload');
  const crop=await p.evaluate(async()=>{const m=await import(X+'src/addon/preset-thumbs.mjs'),k=document.createElement('canvas');k.width=704;k.height=4096;const c=m.cropFrame(k.toDataURL());document.body.append(c.wrap);await c.ready;const i=c.wrap.querySelector('img'),r=[parseFloat(i.style.top)>-6,getComputedStyle(i).backgroundColor];const b=await createImageBitmap(await c.read()),q=document.createElement('canvas');q.width=b.width;q.height=b.height;q.getContext('2d').drawImage(b,0,0);r.push([...q.getContext('2d').getImageData(50,50,1,1).data].slice(0,3).every(v=>v>250));c.wrap.remove();return r;});check('긴 그림은 위쪽부터 · 투명한 곳은 보이는 대로 흰색',crop,[true,'rgb(255, 255, 255)',true]);
  await p.setViewportSize({width:400,height:850});await t.studio('home');await p.locator('dialog.ap2-studio').getByRole('button',{name:'이미지에서 설정 읽기'}).click();const im=t.dlg('이미지 읽기'),long='a'.repeat(99)+' tail-1234.png';
  await im.locator('input[type=file]').setInputFiles({name:long,mimeType:'image/png',buffer:fs.readFileSync(src)});await im.getByRole('button',{name:'프리셋 빠른 저장'}).click();await p.waitForTimeout(400);await t.dlg('프리셋 빠른 저장').getByRole('button',{name:'예',exact:true}).click();await p.waitForTimeout(1500);
  check('긴 파일 이름도 썸네일이 붙음',await p.evaluate(()=>[!!thumbs()['a'.repeat(99)],toasts.filter(x=>/^error/.test(x))]),[true,[]]);await t.close();},
 // 이름을 바꾼 뒤 이전 설정 복구 · 설정 가져오기: ★ · 폴더 · 대표 그림 · 적용 중이 이름을 따라오는지
 async history(){const t=await start(),{p}=t;const snap=()=>p.evaluate(()=>({이름:S().autopic2.presets.map(x=>x.name),별:S().autopic2_preset_favorites,폴더:S().autopic2_preset_folders,그림:Object.keys(thumbs()),적용:S().autopic2_active_style}));
  const state=(a,on=a)=>({이름:[a,'만화','밤'],별:[a],폴더:{[a]:'좋아함','만화':'다른 것'},그림:['만화',a].sort(),적용:on});const norm=x=>({...x,그림:[...x.그림].sort()});
  await p.evaluate(async()=>{presets(['수채','만화','밤']);S().scenebookSettingsHistory=[];await seed('수채','#a66');await seed('만화','#66a');S().autopic2_preset_favorites=['수채'];S().autopic2_preset_folders={'수채':'좋아함','만화':'다른 것'};S().autopic2_active_style='수채';S().autopic2_preset_renames=[];Object.assign(S().autopic2,{style:S().autopic2.presets[0].config.style,look:''});window.first=thumbs()['수채'].path;});
  const rename=async name=>{const g=await t.studio('prompt');await g.getByRole('button',{name:'이름 바꾸기'}).click();await p.waitForTimeout(300);const d=p.locator('dialog').last();await d.locator('input').first().fill(name);await d.locator('button.ap2-primary').last().click();await p.waitForTimeout(600);};
  const old=()=>p.evaluate(()=>{for(const e of S().scenebookSettingsHistory)e.time-=120000;}); // 1분 안의 변경은 한 칸으로 묶이므로 시간을 당김
  const back=async n=>{await p.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));const g=await t.studio('image');await g.locator('details.ap2-group',{has:p.locator('.ap2-plus-backup-top')}).evaluate(n=>{n.open=true;});await p.waitForTimeout(200);await g.locator('.ap2-plus-backup-top .ap2-menu-trigger').click();await p.waitForTimeout(200);await g.getByRole('button',{name:'이전 설정'}).last().click();await p.waitForTimeout(400);await t.dlg('이전 설정').getByRole('button',{name:'복구'}).nth(n).click();await p.waitForTimeout(700);};
  await rename('맑은 수채');check('이름 바꾸기',norm(await snap()),state('맑은 수채'));await old();await rename('투명 수채');check('두 번 바꾸기',norm(await snap()),state('투명 수채'));await old();
  await back(1);check('두 번 전으로 복구: 모두 따라옴',norm(await snap()),state('수채'));
  await back(0);check('복구 전으로 다시: 모두 따라옴',norm(await snap()),state('투명 수채'));
  check('사진 파일 그대로',await p.evaluate(async()=>{await w(6500);return[thumbs()['투명 수채'].path===first,await alive(first)];}),[true,200]);
  // 이름 기록이 없던 때에 바꾼 것 · 겹치는 경우
  const r=await p.evaluate(async()=>{const m=await import(X+'src/addon/preset-picker.mjs'),out={},P=(name,style)=>({name,config:{style}});const set=(fav,th)=>{S().autopic2_preset_renames=[];S().autopic2_preset_favorites=fav;S().autopic2_preset_folders={};S().autopic2_preset_thumbs=Object.fromEntries(th.map(n=>[n,{path:first,from:''}]));};
   set(['B'],['B']);m.followPresetNames([P('B','x'),P('C','y')],[P('A','x'),P('C','y')]);out.same=[S().autopic2_preset_favorites,Object.keys(thumbs())];
   set(['B'],['B']);m.followPresetNames([P('B','x')],[P('A','z')]);out.other=[S().autopic2_preset_favorites,Object.keys(thumbs())];
   set(['B'],['B']);m.followPresetNames([P('B','x')],[P('A','x'),P('D','x')]);out.twins=Object.keys(thumbs());
   set(['A'],['A']);m.followPresetNames([P('A','x')],[P('A','z'),P('N','x')]);out.stay=Object.keys(thumbs());
   set(['B'],[]);S().autopic2_preset_renames=[['A','B']];m.followPresetNames([P('A','q'),P('B','x')],[P('A','x')]);out.both=S().autopic2_preset_favorites;
   m.followPresetNames(undefined,undefined);S().autopic2_preset_renames='깨짐';m.renamePresetFavorite('x','y');out.log=S().autopic2_preset_renames;return out;});
  check('기록이 없을 때와 겹칠 때',r,{same:[['A'],['A']],other:[['B'],['B']],twins:['B'],stay:['A'],both:['B'],log:[['x','y']]});
  // 설정 파일 가져오기(지금 것 유지)
  await p.evaluate(async()=>{const {presets:_,...b}=S().autopic2;S().autopic2.presets=[{name:'새 이름',config:{style:'k'}},{name:'만화',config:{style:'m'}}];S().autopic2_preset_renames=[['옛 이름','새 이름']];S().autopic2_preset_favorites=['새 이름'];S().autopic2_preset_folders={'새 이름':'F'};S().autopic2_preset_thumbs={'새 이름':{path:first,from:''}};window.file=JSON.stringify({schema:1,settings:{...b,presets:[{name:'옛 이름',config:{style:'old'}},{name:'만화',config:{style:'m'}}]}});});
  await p.locator('dialog.ap2-studio .ap2-page[data-page="image"] input[type=file][accept=".json"]').setInputFiles({name:'a.json',mimeType:'application/json',buffer:Buffer.from(await p.evaluate(()=>file))});await p.waitForTimeout(500);await p.locator('dialog[open]').last().getByRole('button',{name:'전부',exact:true}).click();/* 66차: 전부 든 파일은 무엇을 가져올지 물음 */await p.waitForTimeout(900);const im=await snap();
  check('가져오기도 따라옴',[im.이름,im.별,im.폴더,im.그림],[['옛 이름','만화'],['옛 이름'],{'옛 이름':'F'},['옛 이름']]);check('오류 알림 없음',await p.evaluate(()=>toasts.filter(x=>/^error/.test(x))),[]);await t.close();},
 async sync(){const t=await start(),{p}=t;await p.evaluate(async()=>{presets(['같이 보기']);await seed('같이 보기','#5a8');await SillyTavern.getContext().saveSettingsDebounced();});await p.waitForTimeout(3000);
  const ctx=await p.context().browser().newContext({viewport:{width:1280,height:900}}),q=await ctx.newPage();await q.route('**/api/plugins/autopic2/**',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true,jobs:[]}}));await q.goto(p.url());await q.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await q.waitForTimeout(1500);
  await q.evaluate(()=>SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook'));await q.waitForTimeout(700);await q.locator('dialog.ap2-studio .ap2-page[data-page="home"] .ap2-plus-chooser .ap2-icon-button').click();await q.waitForTimeout(300);await q.getByRole('radio',{name:'사진'}).click();await q.waitForTimeout(900);
  check('다른 기기에서도 사진이 보임',await q.locator('.ap2-plus-photo-card img').evaluateAll(a=>a.map(x=>x.complete&&x.naturalWidth)),[480]);await q.screenshot({path:path.join(out,'thumb-pc.png')});await t.close();},
};
T[what]().catch(e=>{process.exitCode=1;console.log('ERR',e.message.slice(0,700));process.exit(1);});
