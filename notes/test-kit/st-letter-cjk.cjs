// 씬북+ 말풍선 대사 줄 나누기: 그림 위에 흰 타원 말풍선 두 개를 그리고, 씬북 letter()로 일본어 · 한국어 대사를 써넣은 모습을 찍음. 셋째는 아주 작은 말풍선(대사에 맞춘 새 말풍선을 덮어 그림). 인자: 출력 png(뒤에 -0,-1,-2가 붙음)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:700}});
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext,null,{timeout:60000});
 const r=await p.evaluate(async()=>{
  const {letter}=await import('/scripts/extensions/third-party/SceneBook-add/src/lettering.mjs');
  const out=[];
  for(const [i,lines,shape] of [[0,['うわっ、すみません、汗かいてるんで汚れるっすよ！','構いませんよ。洗えば済むものですから']],[1,['괜찮아? 땀이 많이 나네. 이거 써.','고마워요, 형!']],[2,['うわっ、すみません、汗かいてるんで汚れるっすよ！','構いませんよ。洗えば済むものですから'],[[200,150,60,35],[560,420,70,40]]]]){
   const c=document.createElement('canvas');c.width=832;c.height=600;const x=c.getContext('2d');
   const g=x.createLinearGradient(0,0,832,600);g.addColorStop(0,'#d98a2b');g.addColorStop(1,'#3a2a4a');x.fillStyle=g;x.fillRect(0,0,832,600);
   const boxes=[];for(const [cx,cy,rx,ry] of shape??[[260,150,180,95],[560,420,190,100]]){x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=4;x.strokeStyle='#111';x.stroke();
     x.fillStyle='#555';x.font='bold 22px sans-serif';x.fillText('~~~ ~~ ~~~',cx-60,cy);boxes.push({x0:cx-rx,y0:cy-ry,x1:cx+rx,y1:cy+ry});}
   out.push([JSON.stringify(letter(c,boxes,lines)),c.toDataURL('image/png')]);
  }
  return out;});
 const fs=require('fs');r.forEach(([j,d],i)=>{console.log(j);fs.writeFileSync(process.argv[2].replace('.png',`-${i}.png`),Buffer.from(d.split(',')[1],'base64'));});await b.close();})();
