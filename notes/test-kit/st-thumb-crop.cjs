// 프리셋 대표 그림: 화면에 보이는 자리와 저장되는 자리가 같은지. 색 = 좌표(빨강 가로, 초록 세로)인 그림으로 잽니다. 실리 자료는 건드리지 않음.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await(await b.newContext({viewport:{width:400,height:850},hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage();
 const X='/scripts/extensions/third-party/SceneBook-add/';await p.goto('http://127.0.0.1:8000'+X+'manifest.json');
 let bad=0;for(const [w,h]of[[832,1216],[1216,832],[1024,1024],[832,2400],[200,260]])for(const z of[1,2.5]){
  const r=await p.evaluate(async({X,w,h,z})=>{const m=await import(X+'src/addon/preset-thumbs.mjs');document.body.replaceChildren();
   const k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d'),d=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;d.data[i]=x/w*255;d.data[i+1]=y/h*255;d.data[i+2]=90;d.data[i+3]=255;}g.putImageData(d,0,0);
   const c=m.cropFrame(k.toDataURL());document.body.append(c.wrap);await c.ready;const range=c.wrap.querySelector('input');range.value=z;range.dispatchEvent(new Event('input'));
   const box=c.wrap.querySelector('.ap2-plus-crop-box'),ev=(t,x,y)=>box.dispatchEvent(new PointerEvent(t,{pointerId:1,clientX:x,clientY:y,bubbles:true,cancelable:true}));ev('pointerdown',100,100);ev('pointermove',130,60);ev('pointerup',130,60);
   const br=box.getBoundingClientRect(),ir=box.querySelector('img').getBoundingClientRect();
   const seen=(fx,fy)=>[(br.left+fx*br.width-ir.left)/ir.width*255,(br.top+fy*br.height-ir.top)/ir.height*255];
   const bm=await createImageBitmap(await c.read()),q=document.createElement('canvas');q.width=bm.width;q.height=bm.height;const qg=q.getContext('2d');qg.drawImage(bm,0,0);
   let worst=0;for(const [fx,fy]of[[.1,.1],[.9,.1],[.5,.5],[.1,.9],[.9,.9]]){const a=qg.getImageData(Math.floor(fx*bm.width),Math.floor(fy*bm.height),1,1).data,e=seen(fx,fy);worst=Math.max(worst,Math.abs(a[0]-e[0]),Math.abs(a[1]-e[1]));}
   const full=ir.left<=br.left+.6&&ir.right>=br.right-.6&&ir.top<=br.top+.6&&ir.bottom>=br.bottom-.6,ratio=Math.abs(ir.width/ir.height-w/h)<.01;
   return{worst:Math.round(worst*10)/10,size:bm.width+'x'+bm.height,full,ratio};},{X,w,h,z});
  const ok=r.worst<5&&r.full&&r.ratio;if(!ok)bad++;console.log(ok?'OK':'FAIL',`${w}x${h} 확대 ${z}`,JSON.stringify(r));}
 await b.close();process.exitCode=bad?1:0;})();
