(async()=>{const S=await require('./s1-common.cjs').start();const{p,wait}=S;
 // 채팅 그림에서
 await p.evaluate(async()=>{const c=structuredClone(E().autopic2.presets[0].config);await put('창밖으로 노을이 번지고 있었다.\n\n"오늘은 여기까지 걷자." 서연이 조용히 말했다.',[{versions:[{...job(ID(904),{preset:'수채화',config:{...c,seed:1}}),url:ART(4),scene:{...job('x').scene,prompt:'sunset hill'}}]}]);});
 for(let k=0;k<3&&!await p.locator('dialog.ap2-viewer').count();k++){await p.locator('#chat figure .ap2-image-open').first().click();await wait(600);}
 const v=p.locator('dialog.ap2-viewer').last();console.log('VIEW',await S.labels(v));await v.getByRole('button',{name:'더 보기'}).click();await wait(300);console.log('MORE',await S.labels(v));await S.shot('t-more');
 await v.getByRole('button',{name:'프리셋 대표 그림으로'}).click();await wait(600);let q=S.top();console.log('COVER',await S.text(q),await S.labels(q));
 const r=q.locator('input[type=range]'),rb=await r.boundingBox();await p.mouse.click(rb.x+rb.width*.14,rb.y+rb.height/2);await wait(200);const b=await q.locator('.ap2-plus-crop-box').boundingBox();await p.mouse.move(b.x+110,b.y+90);await p.mouse.down();await p.mouse.move(b.x+80,b.y+125,{steps:5});await p.mouse.up();console.log('zoom',await r.inputValue());
 await S.clean();{const cs=await p.addStyleTag({content:'dialog.ap2-viewer{visibility:hidden!important}dialog::backdrop{background:#fff!important;backdrop-filter:none!important}#chat,#sheld,#top-bar,#top-settings-holder{visibility:hidden!important}'});await wait(300);await S.shot('thumb-crop',await q.boundingBox());await cs.evaluate(n=>n.remove());}
 await q.getByRole('button',{name:'등록'}).click();await wait(700);console.log(await S.toasts(),await p.evaluate(()=>E().autopic2_preset_thumbs));
 await v.getByRole('button',{name:'더 보기'}).click();await wait(200);await v.getByRole('button',{name:'프리셋 대표 그림으로'}).click();await wait(500);console.log('AGAIN',await S.text(S.top()));await S.top().getByRole('button',{name:'취소'}).click();await v.getByRole('button',{name:'닫기'}).click();await wait(400);
 // 프리셋이 없을 때
 const keep=await p.evaluate(()=>{const k=E().autopic2.presets;E().autopic2.presets=[];return k;});
 for(let k=0;k<3&&!await p.locator('dialog.ap2-viewer').count();k++){await p.locator('#chat figure .ap2-image-open').first().click();await wait(600);}
 await p.locator('dialog.ap2-viewer').last().getByRole('button',{name:'더 보기'}).click();await wait(200);await p.locator('dialog.ap2-viewer').last().getByRole('button',{name:'프리셋 대표 그림으로'}).click();await wait(400);console.log('NOPRESET',(await S.toasts()).slice(-1));await p.locator('dialog.ap2-viewer').last().getByRole('button',{name:'닫기'}).click();
 await S.clean();const pe=await S.studio('prompt');console.log('PROMPT-EMPTY',await S.labels(pe));await p.evaluate(k=>{E().autopic2.presets=k;},keep);
 // 갤러리에서
 const g=await S.studio('gallery');await wait(500);console.log('GAL',(await S.text(g)).slice(0,300));await g.locator('.ap2-gallery-item').first().click();await wait(600);const gv=p.locator('dialog.ap2-viewer').last();console.log('GVIEW',await S.labels(gv));await gv.getByRole('button',{name:'더 보기'}).click();await wait(300);console.log('GMORE',await S.labels(gv));await gv.getByRole('button',{name:'프리셋 대표 그림으로'}).click();await wait(500);console.log('GCOVER',await S.text(S.top()));await S.top().getByRole('button',{name:'취소'}).click();await gv.getByRole('button',{name:'닫기'}).click();
 // 프롬프트 탭
 await S.studio('home');const pr=await S.studio('prompt');console.log('PROMPT',await S.labels(pr));await pr.locator('.ap2-plus-chooser .ap2-icon-button').first().click();await wait(400);console.log('PROMPTPICK',(await S.text(S.top())).slice(0,120));await S.top().getByRole('button',{name:'닫기'}).click();
 // 사진 보기
 await p.evaluate(async()=>{for(const [n,k]of[['수채화',4],['셀 애니',3],['연필 스케치',6],['유화',1],['밤 풍경',2]])await seed(n,k);});
 await p.setViewportSize({width:412,height:1142});let h=await S.studio('home');await h.locator('.ap2-plus-chooser .ap2-icon-button').click();await wait(400);let d=S.top();await d.getByRole('radio',{name:'사진'}).click();await wait(600);
 await d.locator('.ap2-plus-photo-card',{hasText:'셀 애니'}).locator('.ap2-plus-photo-main').click();await wait(900);h=await S.studio('home');await h.locator('.ap2-plus-chooser .ap2-icon-button').click();await wait(500);
 await p.evaluate(()=>{document.activeElement?.blur();});await S.clean();await wait(300);await S.shot('thumb-grid');
 console.log('asks',await p.evaluate(()=>asks.length),'gens',S.st.gens.length,S.log);await p.evaluate(()=>put('창밖으로 노을이 번지고 있었다.',[]));await S.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
