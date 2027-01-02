// 씬북+ 말풍선 · 효과음 창의 '원문 / 한국어' 바꾸기 (휴대폰 Pixel 7). 합성 그림 + 대사 줄([ko:] 번역 포함)로
// plusLangs → bubbleEditor를 직접 열고, [한국어] → 칸이 번역으로, [원문] → 원래대로, 번역 없는 줄은 원문 유지인지 봄.
// [적용]을 누르면 onSave로 받은 대사로 letter()를 다시 그려 한국어는 가로로 들어가는지 그림으로 남김. 인자: 출력 폴더
const {chromium,devices}=require('playwright');const path=require('path');const fs=require('fs');
const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{
  const base='/scripts/extensions/third-party/SceneBook-add/src/';
  const {letter,pairLines}=await import(base+'lettering.mjs');const {bubbleEditor}=await import(base+'lettering-ui.mjs');
  const {pageLines}=await import(base+'comic.mjs');const {plusLangs}=await import(base+'addon/bubble-translate.mjs');
  const c=document.createElement('canvas');c.width=832;c.height=600;const x=c.getContext('2d');x.fillStyle='#c98a4b';x.fillRect(0,0,832,600);
  const boxes=[];for(const [cx,cy,rx,ry] of [[200,250,120,180],[600,300,120,200]]){x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=4;x.strokeStyle='#111';x.stroke();boxes.push({x0:cx-rx,y0:cy-ry,x1:cx+rx,y1:cy+ry});}
  const page={panels:[{text:'a',characters:[{name:'A',prompt:'girl, speech bubble, Text: うわっ、すみません、汗かいてるんで汚れるっすよ！ [ko: 우왓, 죄송해요, 땀 흘려서 더러워질 거예요!]',x:.3,y:.5}]},{text:'b',characters:[{name:'B',prompt:'boy, speech bubble, Text: 構いませんよ。洗えば済むものですから [ko: 괜찮아요. 빨면 되니까요.]',x:.7,y:.5}]}]};
  const lines=pageLines(page),{texts}=pairLines(boxes,lines,null,832,600);
  const shot=document.createElement('canvas');shot.width=832;shot.height=600;shot.getContext('2d').drawImage(c,0,0);letter(shot,boxes,texts);
  window.__saved=null;
  bubbleEditor({canvas:shot,boxes,texts,plusLang:(x=>({side:'ours',ours:x.source,ko:x.ko.map((t,i)=>t===x.source[i]?null:t),kept:{ours:[],ko:[]}}))(plusLangs(boxes,lines,null,c,pairLines)),onSave:async(next,_,__,two)=>{window.__two=two;const again=document.createElement('canvas');again.width=832;again.height=600;again.getContext('2d').drawImage(c,0,0);letter(again,boxes,next);window.__saved={next,url:again.toDataURL('image/png')};}});
 });
 await p.waitForTimeout(600);
 const vals=()=>p.locator('dialog .ap2-bubble-list textarea').evaluateAll(t=>t.map(x=>x.value));
 console.log('처음',await vals());await p.screenshot({path:path.join(out,'lang-0.png')});
 await p.locator('.ap2-plus-lang button',{hasText:'한국어'}).tap();console.log('한국어',await vals());await p.screenshot({path:path.join(out,'lang-1.png')});
 await p.locator('.ap2-plus-lang button',{hasText:'원문'}).tap();console.log('원문',await vals());
 await p.locator('.ap2-plus-lang button',{hasText:'한국어'}).tap();
 await p.locator('dialog button',{hasText:'적용'}).tap();await p.waitForTimeout(500);
 const saved=await p.evaluate(()=>window.__saved);console.log('적용',saved?.next);
 if(saved)fs.writeFileSync(path.join(out,'lang-2.png'),Buffer.from(saved.url.split(',')[1],'base64'));
 await b.close();})();
