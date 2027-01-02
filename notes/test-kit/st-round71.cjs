// 71차: [이 부분 그리기]가 다른 확장의 떠 있는 단추를 피하는지. 안라스 · AI 요청 없음, 채팅 저장 없음. 인자: 스크린샷 폴더 [pc]
const {chromium}=require('playwright');const dir=process.argv[2]||'.',pc=process.argv[3]==='pc';
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext(pc?{viewport:{width:1280,height:800}}:{viewport:{width:412,height:883},hasTouch:true,isMobile:true});const p=await ctx.newPage();
 let bad=0,paid=0;const ok=(v,t,x='')=>{if(!v)bad++;console.log(v?'OK  ':'FAIL',t,x);};
 p.on('pageerror',e=>{if(!/Internal S/.test(e.message))ok(false,'PAGEERROR',e.message);});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',r=>{paid++;r.abort();});
 await p.route('**/api/chats/save',r=>r.fulfill({json:{result:'ok'}}));
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2500));
  const box=document.querySelector('#chat .mes:not([is_user="true"]) .mes_text');box.innerHTML=Array.from({length:14},(_,i)=>`<p>시험 문단 ${i+1} 입니다. 창가에 서서 비를 본다.</p>`).join('');document.querySelector('#chat').scrollTop=0;
  window.__mes=Number(box.closest('.mes').getAttribute('mesid'));SillyTavern.getContext().chat[window.__mes].mes=[...box.children].map(x=>x.textContent).join('\n\n');
  window.__pop=(list,late)=>{document.querySelectorAll('.t-pop').forEach(x=>x.remove());const add=()=>{const r=getSelection().getRangeAt(0).getBoundingClientRect();for(const [dx,dy,w,h] of list){const d=document.createElement('button');d.className='t-pop';d.textContent='문단 재생성';d.style.cssText=`position:fixed;z-index:99999;margin:0;padding:0;left:${dx==='full'?0:r.left+dx}px;top:${r.bottom+dy}px;width:${w}px;height:${h}px;background:#fffaf0;color:#333;border:1px solid #ccc;border-radius:20px`;document.body.append(d);}};late?setTimeout(add,late):add();};
  window.__pick=(n,list=[],late=0)=>{getSelection().removeAllRanges();document.querySelectorAll('.t-pop').forEach(x=>x.remove());const t=box.children[n].firstChild,r=document.createRange();r.setStart(t,3);r.setEnd(t,6);getSelection().addRange(r);if(list.length)window.__pop(list,late);};
  window.__look=()=>{const d=document.querySelector('.ap2-plus-seldraw');if(!d||d.hidden)return null;const r=d.getBoundingClientRect(),s=getSelection().getRangeAt(0).getBoundingClientRect(),hit=[...document.querySelectorAll('.t-pop')].some(x=>{const q=x.getBoundingClientRect();return q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top;});return{x:Math.round(r.left),y:Math.round(r.top),below:Math.round(r.top-s.bottom),hit,inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight};};
 });
 const run=async(name,n,list,late,check,shot)=>{await p.evaluate(()=>getSelection().removeAllRanges());await p.waitForTimeout(300);await p.evaluate(([n,l,t])=>window.__pick(n,l,t),[n,list,late]);await p.waitForTimeout(1500);const r=await p.evaluate(()=>window.__look());ok(r&&r.inside&&check(r),name,JSON.stringify(r));if(shot)await p.screenshot({path:`${dir}/${shot}${pc?'-pc':''}.png`});return r;};
 await run('다른 단추 없음: 전과 같은 자리(30px 아래)',2,[],0,r=>Math.abs(r.below-30)<=1,'71-none');
 await run('폰에서 본 겹침: 아래로 비켜남',2,[[-10,34,137,41]],0,r=>!r.hit&&r.below>30,'71-below');
 await run('단추가 0.5초 늦게 떠도 비켜남',2,[[-10,34,137,41]],500,r=>!r.hit);
 await run('단추 두 개가 위아래로 있음',2,[[-10,34,137,41],[-10,80,137,41]],0,r=>!r.hit);
 await run('아래가 막히면 옆으로',2,[[-10,30,150,2000]],0,r=>!r.hit,'71-side');
 await run('화면 전체가 덮이면 원래 자리 그대로',2,[['full',-2000,3000,5000]],0,r=>Math.abs(r.below-30)<=1);
 const r=await run('비켜난 뒤',2,[[-10,34,137,41]],0,r=>!r.hit);
 if(r){await (pc?p.mouse.click(r.x+40,r.y+15):p.touchscreen.tap(r.x+40,r.y+15));await p.waitForTimeout(1200);const open=await p.evaluate(()=>{const d=document.querySelector('dialog.ap2-manual[open]');return d?.querySelector('h2')?.textContent==='이 부분 그리기'&&d.querySelector('.ap2-excerpt')?.textContent.trim()==='문단';});ok(open,'비켜난 버튼을 눌러 창이 열림',open?'':await p.evaluate(()=>[...document.querySelectorAll('.toast,dialog[open]')].map(x=>x.className+': '+x.textContent.slice(0,120)).join(' | ')||'창 없음'));await p.screenshot({path:`${dir}/71-open${pc?'-pc':''}.png`});}
 ok(paid===0,'생성 요청 없음',paid);
 console.log(bad?`실패 ${bad}`:'모두 통과');await b.close();process.exit(bad?1:0);
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
