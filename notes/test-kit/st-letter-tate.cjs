// 씬북+ 일본어 세로쓰기: 합성 그림(세로로 긴 말풍선 · 넓은 말풍선)에 letter()로 써넣음.
// 0: 일본어 → 세로(오른쪽 줄부터), 1: 같은 말풍선에 한국어 번역 → 가로, 2: 아주 작은 말풍선 + 일본어 → 세로로 긴 새 말풍선
// 3: 사용자 사진 대사(넓은 말풍선) · 4: 세로로 긴 말풍선 — 말 단위로 끊기는지(19차)
// 5: 종조사(から、ね / からね。)와 말줄임표가 혼자 한 줄로 떨어지는지(20차)
// 인자: 출력 png(뒤에 -0~-5가 붙음)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:700}});
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext,null,{timeout:60000});
 const r=await p.evaluate(async()=>{
  const {letter}=await import('/scripts/extensions/third-party/SceneBook-add/src/lettering.mjs');
  const ja=['うわっ、すみません、汗かいてるんで汚れるっすよ！','構いませんよ。洗えば済むものですから','え……ちょっと待って〜'];
  const ko=['우왓, 죄송해요, 땀 흘려서 더러워질 거예요!','괜찮아요. 빨면 되니까요.','어…… 잠깐만~'];
  const out=[];
  const photo=['七時半には目玉焼き焼いて待ってるからね。……いってらっしゃい、ハーニー'],honey=['いってらっしゃい、ハーニー','七時半には目玉焼き焼いて待ってるからね。'];
  for(const [lines,shape] of [[ja],[ko],[ja,[[180,180,40,30],[470,300,45,30],[700,460,30,24]]],[photo,[[420,300,230,130]]],[honey,[[200,300,80,200],[560,300,110,220]]],[['待ってるからね。……いってらっしゃい、ハーニー','待ってるから、ね。'],[[220,300,120,150],[600,300,90,140]]]]){
   const c=document.createElement('canvas');c.width=832;c.height=600;const x=c.getContext('2d');
   const g=x.createLinearGradient(0,0,832,600);g.addColorStop(0,'#d98a2b');g.addColorStop(1,'#3a2a4a');x.fillStyle=g;x.fillRect(0,0,832,600);
   const boxes=[];for(const [cx,cy,rx,ry] of shape??[[180,220,110,170],[470,300,105,190],[700,430,110,90]]){x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=4;x.strokeStyle='#111';x.stroke();
     x.fillStyle='#555';x.font='bold 22px sans-serif';x.fillText('~~ ~~',cx-30,cy);boxes.push({x0:cx-rx,y0:cy-ry,x1:cx+rx,y1:cy+ry});}
   out.push([JSON.stringify(letter(c,boxes,lines)),c.toDataURL('image/png')]);
  }
  return out;});
 const fs=require('fs');r.forEach(([j,d],i)=>{console.log(j);fs.writeFileSync(process.argv[2].replace('.png',`-${i}.png`),Buffer.from(d.split(',')[1],'base64'));});await b.close();})();
