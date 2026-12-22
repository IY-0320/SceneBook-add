// 저장할 때 메타데이터: 글 정보(tEXt)와 알파 끝자리 정보가 든 PNG를 채팅 그림으로 두고, 그림 보기 [저장]을
// 켬/끔 두 번 받아 파일을 남깁니다(검사는 python). 표시 탭에 스위치가 있는지도 봅니다. 인자: 원본 PNG, 받은 파일 폴더
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{
 const [src,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});const png=fs.readFileSync(src);
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true,acceptDownloads:true});const p=await ctx.newPage();
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 /* 원본 PNG는 실리 user/images/autopic2/abcdef00-1111-4111-8111-111111111111.png 로 미리 복사해 둡니다(다운로드는 가짜 응답을 못 받음) */
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');const m=c.chat[0],old={mes:m.mes,extra:JSON.parse(JSON.stringify(m.extra??{})),on:c.extensionSettings.autopic2_save_metadata};
   m.mes='二人は並んで座った。\n\n夜は静かだった。';
   m.extra={...(m.extra??{}),autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,slots:[{id:'m1',anchor:{index:1,quote:'二人は'},versions:[{id:'meta-1',url:'/user/images/autopic2/abcdef00-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{prompt:'room',characters:[]},config:{model:'nai-diffusion-5-full'},seed:42}],selected:0}]}}}};
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,2000));return old;});
 const grab=async(on,name)=>{
   await p.evaluate(v=>{SillyTavern.getContext().extensionSettings.autopic2_save_metadata=v;},on);
   const open=p.locator('#chat .mes[mesid="0"] .ap2-image-open').first();await open.click();await p.waitForTimeout(300);if(!await p.locator('dialog.ap2-viewer[open]').count()){await open.click();await p.waitForTimeout(400);}
   const all=[];const on1=d=>all.push(d);p.on('download',on1);
   const [dl]=await Promise.all([p.waitForEvent('download',{timeout:10000}),p.locator('dialog.ap2-viewer[open] a.ap2-button',{hasText:'저장'}).click()]);
   await p.waitForTimeout(2500);p.off('download',on1);console.log(on?'켬':'끔','→ 받은 개수',all.length);
   const file=path.join(out,name);await dl.saveAs(file);console.log(on?'켬':'끔','→ 받은 파일',dl.suggestedFilename(),fs.statSync(file).size,'bytes');
   await p.locator('dialog.ap2-viewer[open] .ap2-close').click();await p.waitForTimeout(300);};
 await grab(true,'on.png');await grab(false,'off.png');
 // 표시 탭 스위치
 await p.evaluate(()=>document.querySelector('#extensionsMenuButton, #extensions_settings')&&0);
 const sw=await p.evaluate(async()=>{const mod=await import('/scripts/extensions/third-party/SceneBook-add/src/addon/save-metadata.mjs');const box=document.createElement('div');mod.plusSaveMetadataToggle(box);return box.textContent;});
 console.log('스위치 글',sw.slice(0,40));
 await p.evaluate(async v=>{const c=SillyTavern.getContext();const m=c.chat[0];m.mes=v.mes;m.extra=v.extra;if(v.on===undefined)delete c.extensionSettings.autopic2_save_metadata;else c.extensionSettings.autopic2_save_metadata=v.on;await c.saveChat();await new Promise(r=>setTimeout(r,1500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
