// 손보기한 그림에도 씬북이 써넣은 대사가 들어가는지(21차). 말풍선을 써넣은 만화 그림 한 장(v1)을 채팅에 두고
// 큰 그림 → 손보기 → (칠하지 않고) 손보기. 생성은 가짜 응답(66666666… 그림)으로 받고, 새 버전에 lettered · letters가
// 생기는지, 큰 그림이 말풍선 그림을 보여 주는지 봄. 끝나면 첫 메시지를 되돌림. 인자: 스크린샷 폴더
// 이미지 폴더에 55555555-…(원래 그림), 66666666-…(손본 결과), 77777777-…(v1의 말풍선 그림) .png 가 있어야 합니다.
const {chromium}=require('playwright');const path=require('path');const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:1000}});
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 let sent=null;
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();sent=body;await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/66666666-6666-4666-8666-666666666666.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:8}});});
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0],before={mes:m.mes,extra:structuredClone(m.extra??{})};
   const line='七時半には目玉焼き焼いて待ってるからね。……いってらっしゃい、ハーニー';
   const v1={id:'v1',url:'/user/images/autopic2/55555555-5555-4555-8555-555555555555.png',status:'done',created:new Date().toISOString(),seed:5,
     scene:{title:'',prompt:'a vertical webtoon strip',finalPrompt:true,characters:[]},config:{model:'nai-diffusion-5-full',width:832,height:1216,steps:23,scale:5},
     pageScene:{prompt:'bedroom',characters:[],page:{layout:'',local:true,panels:[{text:'a',characters:[{name:'S',prompt:'boy, speech bubble, Text: '+line,x:.5,y:.5}]}]},pageFormat:'webtoon',bubbles:true,letter:true},
     lettered:'/user/images/autopic2/77777777-7777-4777-8777-777777777777.png',letters:{boxes:[{x0:300,y0:640,x1:780,y1:900}],texts:[line],scan:2,marks:[],effects:[]}};
   m.extra={...(m.extra??{}),autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:0,quote:'',source:m.mes},versions:[v1],selected:0}]}}}};
   c.extensionSettings.autopic2.placement='end';c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();return before;});
 await p.waitForTimeout(2000);
 await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(800);
 await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'손보기'}).first().click();await p.waitForTimeout(800);
 await p.locator('dialog.ap2-retouch footer button',{hasText:'손보기'}).click();
 await p.waitForFunction(()=>{const m=SillyTavern.getContext().chat[0];const slot=Object.values(m.extra.autopic2.views)[0].slots[0];return slot.versions.length>1;},null,{timeout:60000});
 await p.waitForTimeout(1500);
 const got=await p.evaluate(()=>{const m=SillyTavern.getContext().chat[0];const slot=Object.values(m.extra.autopic2.views)[0].slots[0],j=slot.versions.at(-1);return{versions:slot.versions.length,selected:slot.selected,lettered:j.lettered??null,texts:j.letters?.texts??null,pageScene:!!j.pageScene,edit:!!j.scene};});
 console.log('보낸 edit.source',sent?.edit?.source,'| 새 버전',JSON.stringify(got));
 const src=await p.locator('#chat .mes[mesid="0"] .ap2-figure img').first().getAttribute('src');console.log('채팅 그림',src?.slice(-44));
 await p.locator('#chat .mes[mesid="0"] .ap2-figure img').first().scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,'retouch-chat.png')});
 if(got.lettered){const data=await p.evaluate(async u=>{const r=await fetch(u);const b=await r.blob();return await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.readAsDataURL(b);});},got.lettered);require('fs').writeFileSync(path.join(out,'retouch-lettered.png'),Buffer.from(data.split(',')[1],'base64'));
   await p.evaluate(async u=>{await fetch('/api/images/delete',{method:'POST',headers:SillyTavern.getContext().getRequestHeaders(),body:JSON.stringify({path:u.replace(/^\//,'')})});},got.lettered);}
 await p.evaluate(async v=>{const c=SillyTavern.getContext();const m=c.chat[0];m.mes=v.mes;m.extra=v.extra;await c.saveChat();await new Promise(r=>setTimeout(r,1500));},saved);
 console.log(errs.join('\n')||'오류 없음');await b.close();})();
