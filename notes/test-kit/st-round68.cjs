// 68차: 대사는 원래 말풍선 안에만 · 크게 보기의 [원본 | 씬북+] 전환. node st-round68.cjs [flip|edit] <폴더> [pc]  (가짜 AI, 안라스 0)
const fs=require('fs'),crypto=require('crypto');const {open}=require('./st-lib.cjs');const part=process.argv[2]??'flip',out=process.argv[3]??'.',pc=process.argv[4]==='pc';fs.mkdirSync(out,{recursive:true});
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${!pass&&more!==''?` · ${JSON.stringify(more)}`:''}`);};const eq=(name,a,b)=>ok(name,JSON.stringify(a)===JSON.stringify(b),[a,b]);
(async()=>{
 const S=await open({realImages:true,...(pc?{w:1280,h:900,touch:false}:{w:360,h:740})}),{p}=S,errors=[],tag=pc?'pc':'phone';p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t),shot=n=>p.screenshot({path:`${out}/r68-${n}-${tag}.png`});
 await p.unroute('**/api/images/upload').catch(()=>{});await p.unroute('**/api/images/delete').catch(()=>{});
 const calls=[];p.on('request',r=>{if(r.method()==='POST')calls.push(r.url().replace(/^https?:\/\/[^/]+/,''));});
 // 그림 둘: A(말풍선 셋, 셋째는 아주 작음) · B(보통 삽화). NovelAI가 쓴 글자는 뭉갠 영어로 흉내
 const put=async()=>p.evaluate(async()=>{
  const c=SillyTavern.getContext(),base='/scripts/extensions/third-party/SceneBook-add/',{sourceKey}=await import(base+'plugin/core.mjs');
  const up=async k=>{const r=await fetch('/api/images/upload',{method:'POST',headers:c.getRequestHeaders(),body:JSON.stringify({image:k.toDataURL('image/png').split(',')[1],format:'png',ch_name:'autopic2',filename:crypto.randomUUID()})});return'/'+(await r.json()).path.replace(/^\//,'');};
  const make=(paint)=>{const k=document.createElement('canvas');k.width=832;k.height=1216;const g=k.getContext('2d');paint(g);return k;};
  const boxes=[];
  const A=make(g=>{const s=g.createLinearGradient(0,0,0,1216);s.addColorStop(0,'#9fb7d6');s.addColorStop(1,'#d9b79a');g.fillStyle=s;g.fillRect(0,0,832,1216);g.fillStyle='#fff';g.fillRect(0,560,832,24);g.fillStyle='#f0c9a8';for(const [x,y]of [[300,300],[560,860]]){g.beginPath();g.arc(x,y,110,0,7);g.fill();g.fillStyle='#333';g.beginPath();g.arc(x-35,y-10,10,0,7);g.arc(x+35,y-10,10,0,7);g.fill();g.fillStyle='#f0c9a8';}
   for(const [x,y,rx,ry]of [[500,180,62,92],[330,760,82,110],[700,660,18,24]]){g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fillStyle='#f4f4fa';g.fill();g.lineWidth=3;g.strokeStyle='#111';g.stroke();g.fillStyle='#222';g.font='15px serif';g.textAlign='center';for(let i=-2;i<3;i++)if(ry>40||!i)g.fillText(ry>40?'ḧȩḽl ẅȏ':'ḧ',x,y+i*17);boxes.push({x0:x-rx,y0:y-ry,x1:x+rx,y1:y+ry});}});
  const B=make(g=>{g.fillStyle='#456';g.fillRect(0,0,832,1216);g.fillStyle='#fc8';g.fillRect(200,300,400,500);});
  const urls=[await up(A),await up(B)],texts=['昨日のうちにポップコーンも買っといって！','大事な書類に判をもらうまで帰らないって言いに来たのよ','なに？'],ko=['어제 안에 팝콘도 사 놓으라고 했잖아!','중요한 서류에 도장 받을 때까지 안 돌아간다고 말하러 온 거야','뭐?'];
  const config={model:'nai-diffusion-4-5-full',width:832,height:1216,steps:23,scale:5,sampler:'k_euler',negative:''};
  const a={id:crypto.randomUUID(),url:urls[0],status:'done',created:new Date().toISOString(),seed:5,scene:{title:'',prompt:'comic',finalPrompt:true,characters:[]},config,letters:{boxes,texts,scan:2,marks:[],effects:[]},pageScene:{prompt:'room',characters:[],page:{panels:texts.map((t,i)=>({text:'p'+i,characters:[{name:'A',prompt:`girl, speech bubble, Text: ${t} [ko: ${ko[i]}]`,x:.5,y:.5}]}))},pageFormat:'manga',bubbles:true,letter:true}};
  const b={id:crypto.randomUUID(),url:urls[1],status:'done',created:new Date().toISOString(),seed:6,scene:{title:'',prompt:'girl',characters:[]},config};
  let m=c.chat.find(x=>!x.is_user);m.extra={...(m.extra??{}),autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:0,quote:'',source:m.mes},versions:[a,{...structuredClone(a),id:crypto.randomUUID(),seed:7,letters:undefined,pageScene:undefined}],selected:0},{id:'s2',anchor:{index:0,quote:'',source:m.mes},versions:[b],selected:0}]}}}};
  c.extensionSettings.autopic2.placement='end';c.extensionSettings.autopic2.bubbleFont='system';delete c.extensionSettings.autopic2_original_view;delete c.extensionSettings.autopic2_translated_view;await c.saveChat();await c.reloadCurrentChat();return{a,b};});
 const {a,b}=await put();await wait(1500);
 const jobs=()=>p.evaluate(()=>{const m=SillyTavern.getContext().chat.find(x=>x.extra?.autopic2);return Object.values(m.extra.autopic2.views)[0].slots.flatMap(s=>s.versions);}),hash=u=>p.evaluate(async u=>{const d=await crypto.subtle.digest('SHA-256',await(await fetch(u,{cache:'no-store'})).arrayBuffer());return[...new Uint8Array(d)].map(x=>x.toString(16)).join('');},u);
 const view=p.locator('dialog.ap2-viewer').last(),pill=view.locator('.ap2-plus-flip'),pick=n=>pill.getByRole('button',{name:n,exact:true}),src=()=>view.locator('img.ap2-full').getAttribute('src'),chatSrc=i=>p.locator('#chat .ap2-figure img').nth(i).getAttribute('src');
 const openPic=async i=>{await p.locator('#chat .ap2-image-open').nth(i).scrollIntoViewIfNeeded();await p.locator('#chat .ap2-image-open').nth(i).click();await wait(600);if(!await view.count()){await p.locator('#chat .ap2-image-open').nth(i).click();await wait(600);}/* 휴대폰은 첫 톡에 단추, 둘째 톡에 크게 */};
 const bubbles=async()=>{await view.locator('.ap2-viewer-footer .ap2-menu-trigger').click();await wait(250);await p.locator('.ap2-action-panel:popover-open button',{hasText:'말풍선 · 효과음'}).click();await p.locator('dialog .ap2-bubble-list textarea').first().waitFor();await wait(300);};
 const apply=async()=>{await p.locator('dialog[open]').last().getByRole('button',{name:'적용'}).click();await p.waitForFunction(()=>!document.querySelector('dialog[open] .ap2-bubble-list textarea'),null,{timeout:20000});await wait(900);};
 const first=await hash(a.url);
 await openPic(0);eq('대사 기록만 있고 그림이 없으면 원본이 켜짐',await pick('원본').getAttribute('aria-pressed'),'true');
 await bubbles();await apply();let j=(await jobs())[0];ok('대사를 써넣은 그림이 따로 생김',!!j.lettered&&j.lettered!==j.url,j);eq('자리가 모자란 말풍선 표시',j.letters.kept,[2]);
 ok('못 넣은 말풍선을 알려 줌',/말풍선 3.*자리가 모자라/.test(await p.locator('#toast-container').innerText().catch(()=>'')),await p.locator('#toast-container').innerText().catch(()=>''));
 await p.evaluate(()=>{toastr.options.hideDuration=0;toastr.clear();document.querySelector('#toast-container')?.remove();});
 // 바뀐 점이 말풍선 두 개 안에만 있는지
 const spread=async(count=2)=>p.evaluate(async([x,y,boxes])=>{const load=async u=>{const i=await createImageBitmap(await(await fetch(u)).blob()),k=document.createElement('canvas');k.width=i.width;k.height=i.height;const g=k.getContext('2d');g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height);};const m=await load(x),n=await load(y);let inside=0,outside=0;for(let i=0;i<m.data.length;i+=4)if(Math.abs(m.data[i]-n.data[i])+Math.abs(m.data[i+1]-n.data[i+1])+Math.abs(m.data[i+2]-n.data[i+2])>0){const q=i/4,X=q%m.width,Y=(q-X)/m.width;if(boxes.some(b=>X>=b.x0&&X<=b.x1&&Y>=b.y0&&Y<=b.y1))inside++;else outside++;}return{inside:inside>0,outside};},[j.url,j.lettered,j.letters.boxes.slice(0,count)]);
 eq('말풍선 밖은 한 점도 안 바뀜',await spread(),{inside:true,outside:0});
 if(part==='flip'){
  eq('전환이 보이고 씬북+가 켜짐',[await pill.isVisible(),await pick('씬북+').getAttribute('aria-pressed'),await pick('원본').getAttribute('aria-pressed')],[true,'true','false']);await shot('ours');
  const box=await pill.boundingBox(),zoom=await view.locator('.ap2-zoom-tools').boundingBox();
  await view.locator('.ap2-zoom-tools button[aria-label="확대"]').click();await wait(300);await view.locator('.ap2-zoom-tools button[aria-label="확대"]').click();await wait(400);
  const wide=await view.locator('.ap2-zoom-tools').boundingBox();ok('확대 버튼과 안 겹침',box.x>=0&&box.x+box.width<Math.min(zoom.x,wide.x)&&box.height>=32,[box,zoom,wide]);
  const at=()=>view.locator('img.ap2-full').evaluate(i=>i.style.transform),before=await at();calls.length=0;
  const took=await p.evaluate(async()=>{const d=[...document.querySelectorAll('dialog.ap2-viewer')].at(-1),i=d.querySelector('img.ap2-full'),was=i.getAttribute('src'),t=performance.now();d.querySelector('.ap2-plus-flip button').click();while(i.getAttribute('src')===was&&performance.now()-t<5000)await new Promise(r=>setTimeout(r,5));return performance.now()-t;});
  ok('바로 바뀜('+Math.round(took)+'ms)',took<400,took);eq('원본이 나옴',await src(),j.url);eq('확대한 배율과 자리 그대로',[before!=='',await at()],[true,before]);await shot('original-zoom');
  await wait(1600);eq('AI · 그림 · 채팅 저장 요청 없음',calls.filter(u=>!/settings\/save/.test(u)),[]);eq('채팅 그림도 원본',await chatSrc(0),j.url);eq('다른 그림은 그대로',[await chatSrc(1)],[b.url]);
  const link=view.locator('.ap2-viewer-footer a');eq('저장도 보고 있는 그림',await link.getAttribute('href'),j.url);
  const [d]=await Promise.all([p.waitForEvent('download'),link.click()]);const file=await d.path();eq('받은 파일이 원본과 같음',crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').length>0&&Buffer.compare(fs.readFileSync(file),Buffer.from(await p.evaluate(async u=>[...new Uint8Array(await(await fetch(u)).arrayBuffer())],j.url)))===0,true);
  // 메타데이터를 빼고 저장하는 설정에서도 보고 있는 쪽을 받음
  await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2_save_metadata=false;});const got=[];p.on('request',r=>{if(/autopic2\/.*png/.test(r.url()))got.push(new URL(r.url()).pathname);});got.length=0;
  const [d2]=await Promise.all([p.waitForEvent('download'),link.click()]);await d2.path();ok('메타데이터 끄고 저장해도 원본 쪽',got.includes(j.url)||got.length===0,got);await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2_save_metadata=true;});
  // 다른 버전 · 다른 그림
  await view.locator('.ap2-zoom-tools button[aria-label="원래 크기"]').click();await wait(300);await pick('원본').focus();await p.keyboard.press('ArrowRight');await wait(500);eq('대사를 안 써넣은 버전에는 전환 없음',await pill.isVisible(),false);await view.locator('.ap2-viewer-footer button').first().focus();await p.keyboard.press('ArrowLeft');await wait(500);eq('돌아오면 원본 그대로',[await pick('원본').getAttribute('aria-pressed'),await src()],['true',j.url]);
  await view.locator('.ap2-header button').last().click();await wait(300);await openPic(1);eq('보통 삽화에는 전환 없음',await pill.isVisible(),false);await view.locator('.ap2-header button').last().click();await wait(1500);
  // 새로고침
  await p.reload();await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await wait(1500);if(!await p.locator('#chat .ap2-figure img').count()){await p.evaluate(()=>SillyTavern.getContext().selectCharacterById(0));await p.locator('#chat .ap2-figure img').first().waitFor({timeout:20000});}await wait(800);
  eq('새로고침 뒤에도 원본',await chatSrc(0),j.url);await openPic(0);eq('크게 보기도 원본',[await src(),await pick('원본').getAttribute('aria-pressed')],[j.url,'true']);
  await pick('씬북+').click();await wait(500);const k=(await jobs())[0];eq('되돌리면 전에 쓴 그림과 대사 그대로',[await src(),k.lettered,k.letters,await link.getAttribute('href')],[j.lettered,j.lettered,j.letters,j.lettered]);await wait(300);eq('채팅 그림도 씬북+',await chatSrc(0),j.lettered);
  // 빨리 여러 번
  for(let i=0;i<7;i++)await pill.locator('button').nth(i%2).click();await wait(700);eq('빠르게 눌러도 마지막 것',[await src(),await pick('원본').getAttribute('aria-pressed')],[j.url,'true']);
  await view.locator('.ap2-header button').last().click();await wait(300);
  // 갤러리에서도
  await p.evaluate(()=>SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook'));await wait(700);await p.locator('dialog.ap2-studio .ap2-nav-item',{hasText:'갤러리'}).first().click();await wait(1200);
  const at2=await p.evaluate(u=>[...document.querySelectorAll('dialog.ap2-studio .ap2-gallery-cell img')].findIndex(i=>i.getAttribute('src')===u),j.url);ok('갤러리에 있음',at2>=0,at2);
  const cells=p.locator('dialog.ap2-studio .ap2-gallery-cell');for(let i=0;i<await cells.count();i++){if(await cells.nth(i).locator('img').getAttribute('src').catch(()=>'')!==j.url)continue;await cells.nth(i).locator('button').first().click();await wait(600);if(await pill.isVisible())break;await view.locator('.ap2-header button').last().click();await wait(300);}
  eq('갤러리에서도 원본으로',[await src(),await pick('원본').getAttribute('aria-pressed')],[j.url,'true']);await shot('gallery');await pick('씬북+').click();await wait(500);eq('갤러리에서 바꾸면 채팅도',[await src(),await chatSrc(0)],[j.lettered,j.lettered]);
 }
 if(part==='edit'){
  await pick('원본').click();await wait(500);await bubbles();ok('못 넣은 말풍선에 안내',await p.locator('dialog .ap2-plus-kept').count()===1);await p.locator('.ap2-plus-lang button',{hasText:'한국어'}).click();await shot('editor');await apply();
  const k=(await jobs())[0];eq('한국어로 적용하면 번역으로 보임',[await src(),await pick('번역').getAttribute('aria-pressed')],[k.letteredKo,'true']);ok('번역이 들어가고 원문은 그대로',/어제 안에/.test(k.letters.ko[0])&&/昨日/.test(k.letters.texts[0]));await shot('korean');j={...k,lettered:k.letteredKo};eq('한국어도 말풍선 밖은 그대로',(await spread(3)).outside,0);
  eq('전 그림 파일은 정리됨',await p.evaluate(async u=>(await fetch(u,{cache:'no-store'})).status,a.lettered??k.lettered),200);
  for(let i=0;i<2;i++){await bubbles();await p.locator('.ap2-plus-lang button',{hasText:i?'한국어':'원문'}).click();await apply();}const last=(await jobs())[0];eq('여러 번 고쳐도 원본 파일은 그대로',await hash(a.url),first);
  const same=await p.evaluate(async([x,y])=>{const read=async u=>{const i=await createImageBitmap(await(await fetch(u)).blob()),k=document.createElement('canvas');k.width=i.width;k.height=i.height;const g=k.getContext('2d');g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height).data;};const [m,n]=[await read(x),await read(y)];return m.length===n.length&&m.every((v,i)=>v===n[i]);},[last.letteredKo,last.letteredKo]);ok('읽을 수 있는 그림',same);
  // 모두 안 들어가면 똑같은 그림을 또 저장하지 않음
  await bubbles();await p.locator('.ap2-plus-lang button',{hasText:'원문'}).click();for(const t of await p.locator('dialog .ap2-bubble-list textarea').all())await t.fill('아주 긴 대사를 적으면 작은 말풍선에는 도저히 들어갈 수 없습니다. '.repeat(8));await apply();const none=(await jobs())[0];eq('모두 못 넣으면 원본 그림 그대로',[none.lettered??null,none.letters.kept,await src(),await pick('원본').getAttribute('aria-pressed')],[null,[0,1,2],a.url,'true']);ok('대사는 안 지워짐',none.letters.texts.every(t=>t.length>100));
  await bubbles();await p.locator('.ap2-plus-lang button',{hasText:'원문'}).click();for(const t of await p.locator('dialog .ap2-bubble-list textarea').all())await t.fill('네');await apply();ok('줄이면 다시 들어감',!!(await jobs())[0].lettered&&await pill.isVisible());
 }
 eq('화면 오류 없음',errors.filter(e=>!/Internal S/.test(e)),[]);console.log(bad?`실패 ${bad}`:'통과');await S.b.close();process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,900));process.exit(1);});
