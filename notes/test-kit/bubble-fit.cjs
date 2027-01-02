// 68차: 대사가 NovelAI가 그린 말풍선 밖으로 절대 나가지 않는지(합성 그림, 실리 없이).
// 쓰는 법: node bubble-fit.cjs <저장소 폴더> [그림 저장 폴더]
// 그림 크기 6가지 × 말풍선 모양 · 크기 × 말(일본어 · 한국어 · 영어 · 중국어) × 글꼴 배율로 letter()를 돌려
// ① 바뀐 점이 모두 말풍선 테두리 안인지 ② 대사가 한 글자도 안 빠지는지 ③ 못 넣은 말풍선은 한 점도 안 바뀌는지 ④ 글자가 읽을 크기인지 봄.
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const [root,out]=process.argv.slice(2),T={'.mjs':'text/javascript'};
const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'){r.setHeader('content-type','text/html');return r.end('<!doctype html><meta charset=utf-8>');}fs.readFile(path.join(root,u),(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type',T[path.extname(u)]||'application/octet-stream');r.end(d);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('PAGEERROR',e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/`);
const r=await p.evaluate(async()=>{
 const m=await import('/src/lettering.mjs'),f=await import('/src/addon/bubble-fit.mjs');
 const TEXT={ja1:'なに？',ja2:'相変わらず不便な山奥ね',ja3:'昨日のうちにポップコーンも塩とキャラメル両方買っといって！',ja4:'大事な書類に判をもらうまで帰らないって言いに来たのよ。……それに、久しぶりに顔も見たかったしね。元気そうで安心したわ、本当に。',ko1:'뭐?',ko2:'여전히 불편한 산속이네',ko3:'중요한 서류에 도장 받을 때까지 안 돌아간다고 말하러 온 거야',ko4:'어제 안에 팝콘도 소금 맛이랑 캐러멜 맛 둘 다 사 놓으라고 했잖아! 내가 몇 번을 말해야 알아듣겠어, 정말. 다음부터는 직접 가서 사 와.',en:"I'm not leaving until you sign these papers.",zh:'我说过不签字就不回去，你听见了吗？'};
 const SIZE=[[832,1216],[1216,832],[1024,1024],[640,640],[512,768],[1664,2432]],SHAPE=['oval','tall','wide','box','dark','tail','small','tiny'];
 const say=[],fails=[];let count=0,kept=0;const low=[],sample=[];
 for(const [W,H]of SIZE)for(const shape of SHAPE)for(const [key,text]of Object.entries(TEXT))for(const scale of [1,1.25]){
  count++;const k=Math.sqrt(W*H)/1006,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});
  const sky=g.createLinearGradient(0,0,W,H);sky.addColorStop(0,'#7c93b5');sky.addColorStop(1,'#c98f78');g.fillStyle=sky;g.fillRect(0,0,W,H);
  let [rx,ry]={oval:[75,95],tall:[48,105],wide:[115,48],box:[90,50],dark:[75,90],tail:[62,85],small:[42,62],tiny:[15,20]}[shape].map(v=>v*k);const cx=W*.4,cy=H*.35;
  g.lineWidth=Math.max(2,2*k);g.strokeStyle=shape==='dark'?'#eee':'#151515';g.fillStyle=shape==='dark'?'#16161c':'#f4f4fa';
  g.beginPath();if(shape==='box')g.rect(cx-rx,cy-ry,rx*2,ry*2);else g.ellipse(cx,cy,rx,ry,0,0,7);g.fill();g.stroke();
  if(shape==='tail'){g.beginPath();g.moveTo(cx-rx*.97,cy);g.lineTo(cx-rx*1.5,cy+ry*.2);g.lineTo(cx-rx*.9,cy+ry*.3);g.fill();g.stroke();}
  g.fillStyle=shape==='dark'?'#eee':'#333';g.font=`${12*k}px sans-serif`;g.textAlign='center';for(let i=-1;i<2;i++)g.fillText('abcd',cx,cy+i*13*k);
  const box={x0:Math.round(cx-rx*(shape==='tail'?1.3:1)),y0:Math.round(cy-ry),x1:Math.round(cx+rx),y1:Math.round(cy+ry)};
  const before=g.getImageData(0,0,W,H).data.slice(),font={family:'sans-serif',weight:600,scale};
  const done=m.letter(c,[box],[text],font,[],[])[0],after=g.getImageData(0,0,W,H).data;
  let changed=0,outside=0;const inner=shape==='box'?0:1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(before[i]===after[i]&&before[i+1]===after[i+1]&&before[i+2]===after[i+2])continue;changed++;
   const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry,out=inner?dx*dx+dy*dy>1&&!(shape==='tail'&&dx<-.8):Math.max(Math.abs(dx),Math.abs(dy))>1;if(out)outside++;}
  const name=`${W}x${H} ${shape} ${key} x${scale}`;
  if(!done){fails.push(name+' 결과 없음');continue;}
  if(done.redrawn)fails.push(name+' 새로 그림');
  if(done.kept){kept++;if(changed)fails.push(name+` 그대로 둔다면서 ${changed}점 바뀜`);if(!['tiny','small'].includes(shape)&&!key.endsWith('4'))low.push(name);}
  else{if(outside)fails.push(name+` 밖으로 ${outside}점`);if(done.size<9)fails.push(name+' 글자 '+done.size);}
  if(['832,1216'].includes([W,H]+'')&&scale===1){const t=document.createElement('canvas');t.width=260;t.height=230;t.getContext('2d').drawImage(c,cx-130,cy-115,260,230,0,0,260,230);sample.push([name,t.toDataURL()]);}
 }
 // 글자가 안 빠지는지: 자리 계산 결과를 이어 붙이면 원래 대사
 const c=document.createElement('canvas');c.width=832;c.height=1216;const g=c.getContext('2d'),w=160,h=220,mask=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(((x-80)/80)**2+((y-110)/110)**2<1)mask[y*w+x]=1;
 for(const [key,text]of Object.entries(TEXT))for(const shrink of [1,.7]){const ww=Math.round(w*shrink),hh=Math.round(h*shrink),mm=new Uint8Array(ww*hh);for(let y=0;y<hh;y++)for(let x=0;x<ww;x++)mm[y*ww+x]=mask[Math.floor(y/shrink)*w+Math.floor(x/shrink)];
  const [placed]=f.plusPlan(g,[{x0:0,y0:0,w:ww,h:hh,mask:mm,paper:[255,255,255]}],[text],{family:'sans-serif',weight:600,scale:1},832,1216);if(placed.kept){say.push(`${key} x${shrink}: 그대로 둠`);continue;}
  const flat=s=>s.replace(/\s+/g,'');if(flat(placed.lines.join(''))!==flat(text))fails.push(`${key} 글자가 다름: ${placed.lines.join('|')}`);say.push(`${key} x${shrink}: ${placed.size}px ${placed.lines.join('|')}`);}
 return{count,kept,fails,low,say,sample};});
if(out){fs.mkdirSync(out,{recursive:true});const q=await b.newPage({viewport:{width:1500,height:1400}});await q.setContent('<body style="margin:0;background:#222;display:flex;flex-wrap:wrap;gap:6px">'+r.sample.map(([n,d])=>`<div style="color:#fff;font:10px sans-serif"><img src="${d}" style="display:block;width:180px">${n.split(' ').slice(1,3).join(' ')}</div>`).join(''));await q.screenshot({path:path.join(out,'fit.png'),fullPage:true});}
console.log(r.say.join('\n'));console.log(`${r.count}가지 · 원래 그림 그대로 둔 것 ${r.kept} · 보통 말풍선인데 못 넣은 것 ${r.low.length}`,r.low.slice(0,12));
for(const f of r.fails.slice(0,20))console.log('FAIL',f);console.log(r.fails.length?`실패 ${r.fails.length}`:'통과');await b.close();server.close();process.exit(r.fails.length?1:0);})();
