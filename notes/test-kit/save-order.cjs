const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
// 말풍선 [적용]의 저장 순서: 실리 저장을 흉내 내어 '이어진 저장 하나만 실패 · 갈라진 채팅 · 실리 저장과 겹침'을 봅니다 (69차). node save-order.cjs   (안라스 0 · 실리 필요 없음)
const root=path.resolve(__dirname,'../..'),pre='/scripts/extensions/third-party/SceneBook-add/';
const core=`
export let isChatSaving=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// SillyTavern 1.20.2 saveChatConditional/waitUntilCondition semantics
const wait=(c,t=1000,i=100)=>new Promise((res,rej)=>{const a=setTimeout(()=>{clearInterval(b);rej(Error('timeout'));},t),b=setInterval(()=>{if(c()){clearTimeout(a);clearInterval(b);res();}},i);});
export async function saveChatConditional(){try{await wait(()=>!isChatSaving);}catch{window.log.push('ST: Timeout waiting for chat to save');return;}
 isChatSaving=true;try{const r=await fetch('/api/chats/save',{method:'POST',body:JSON.stringify(window.ctx.chat)});if(!r.ok)throw Error('x');}catch{window.log.push('ST: toast save failed');}finally{isChatSaving=false;}}
`;
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'){r.setHeader('content-type','text/html');return r.end('<!doctype html><meta charset=utf-8>');}
 if(u==='/script.js'){r.setHeader('content-type','text/javascript');return r.end(core);}
 if(u.startsWith(pre))return fs.readFile(path.join(root,u.slice(pre.length)),(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type',/js$/.test(u)?'text/javascript':'application/octet-stream');r.end(d);});
 r.statusCode=404;r.end();});
let bad=0;const ok=(name,pass,more)=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${pass?'':' · '+JSON.stringify(more)}`);};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch();
const run=async(name,fn,test)=>{const c=await b.newContext(),p=await c.newPage();p.on('pageerror',e=>console.log('PAGEERROR',e.message));await p.goto(`http://127.0.0.1:${srv.address().port}/`);
 await p.evaluate(async pre=>{
  window.log=[];const files=window.files=new Set(),real=fetch;window.server={chat:null,branches:{}};window.netOk=()=>true;window.saveMs=400;let n=0;
  const cv=document.createElement('canvas');cv.width=832;cv.height=1216;const g=cv.getContext('2d');g.fillStyle='#88a';g.fillRect(0,0,832,1216);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=3;g.beginPath();g.ellipse(300,300,120,140,0,0,7);g.fill();g.stroke();const png=cv.toDataURL();
  const OI=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{...OI,set(v){OI.set.call(this,String(v).startsWith('/user/')?png:v);}});
  window.fetch=async(u,o)=>{u=String(u);if(u==='/api/chats/save'){const body=o.body,no=++window.saveNo||(window.saveNo=1);await new Promise(r=>setTimeout(r,saveMs));if(!netOk(no)){log.push(`save#${no} FAIL`);throw TypeError('net');}server.chat=JSON.parse(body);log.push(`save#${no} ok`);return new Response('{}');}
   if(u==='/api/images/delete'){const p='/'+JSON.parse(o.body).path;files.delete(p);log.push('DELETE '+p);return new Response('{}');}
   if(u.startsWith('/user/'))return png&&files.has(u)?real(png):new Response('',{status:404});return real(u,o);};
  const core=await import('/script.js'),{host}=await import(pre+'src/addon/host.mjs'),ss=await import(pre+'src/addon/safe-save.mjs'),bs=await import(pre+'src/addon/bubble-sides.mjs');
  const F=i=>`/user/images/autopic2/${i}.png`;
  window.ctx={chat:[],chatId:'A',characterId:0,characters:[{avatar:'c.png'}],chatMetadata:{},extensionSettings:{},saveSettingsDebounced(){},getRequestHeaders:()=>({}),getCurrentChatId(){return this.chatId;},saveChat:()=>core.saveChatConditional()};
  window.SillyTavern={getContext:()=>ctx};
  Object.assign(host,{KEY:'autopic2',persistChat:ss.plusPersistChat,settings:()=>({bubbleFont:'custom',bubbleFontName:'sans-serif'}),scheduleRender(){},notice:m=>log.push('NOTICE '+m),saveLettered:async()=>{const u=F('b'+(++n));files.add(u);return u;}});
  const boxes=[{x0:180,y0:160,x1:420,y1:440}];files.add(F('a0'));files.add(F('b0'));
  const job=window.job={id:'j1',url:F('a0'),lettered:F('b0'),letters:{boxes,texts:['old text'],scan:2,marks:[],effects:[]}};
  const msg=window.msg={mes:'m5',extra:{autopic2:{views:{k:{slots:[{versions:[job],selected:0}]}}}}};ctx.chat.push(msg,{mes:'last',swipe_id:0,swipes:['last'],swipe_info:[{extra:{}}],extra:{}});
  server.chat=JSON.parse(JSON.stringify(ctx.chat));
  window.edit=t=>bs.plusEditBubbles({job,boxes,texts:[t],check(){},sync(){},hidden:()=>new Promise(()=>{})});window.persist=ss.plusPersistChat;window.core=core;
  window.state=()=>{const s=server.chat[0].extra.autopic2.views.k.slots[0].versions[0];return{memory:[job.lettered,job.letters.texts[0],files.has(job.lettered)?'file exists':'FILE GONE'],server:[s.lettered,s.letters.texts[0],files.has(s.lettered)?'file exists':'FILE GONE'],log};};
 },pre);
 const x=await p.evaluate(fn);ok(name,test(x),x);await c.close();};
await run('1. 수정은 저장되고 이어진 다른 저장만 실패 → 되돌리지 않음',async()=>{netOk=no=>no!==2;const e=edit('new text').then(()=>'applied',x=>'ERROR '+x.message);await new Promise(r=>setTimeout(r,300));persist();const said=await e;const mid=structuredClone(state());await persist();await new Promise(r=>setTimeout(r,100));return{said,mid,last:state()};},x=>x.said==='applied'&&x.mid.memory.join()===x.mid.server.join()&&x.last.server.slice(1).join()==='new text,file exists');
await run('2. 분기한 답변을 넘긴 뒤 앞 그림을 고쳐도 분기가 쓰는 파일이 남음',async()=>{const br=JSON.parse(JSON.stringify(ctx.chat));ctx.chat[1].extra.branches=['A - Branch #1'];const m=ctx.chat[1];m.swipe_info[0].extra=structuredClone(m.extra);m.swipes.push('other');m.swipe_info.push({extra:{}});m.swipe_id=1;m.extra={};await edit('new text');const f=br[0].extra.autopic2.views.k.slots[0].versions[0].lettered;return{branchFile:f,exists:files.has(f),log};},x=>x.exists);
await run('3. 체크포인트를 바꿔 걸어도 두 파일이 모두 남음',async()=>{ctx.chat[1].extra.bookmark_link='cp1';await edit('t1');const keep=files.has('/user/images/autopic2/b0.png');const cp2=job.lettered;ctx.chat[1].extra.bookmark_link='cp2';await edit('t2');return{cp1kept:keep,cp2File:cp2,exists:files.has(cp2),log};},x=>x.cp1kept&&x.exists);
await run('4. 실리의 긴 저장과 겹쳐도 기다렸다가 저장',async()=>{saveMs=1500;const e=(async()=>{core.saveChatConditional();await new Promise(r=>setTimeout(r,20));return edit('new text');})().then(()=>'applied',x=>'ERROR '+x.message);const said=await e;return{said,...state()};},x=>x.said==='applied'&&x.server.slice(1).join()==='new text,file exists');
await run('5. 저장을 기다리는 사이 고친 것도 자기 저장의 결과를 받음',async()=>{saveMs=300;core.saveChatConditional();await new Promise(r=>setTimeout(r,150));persist();await new Promise(r=>setTimeout(r,20));netOk=no=>no!==3;const said=await edit('new text').then(()=>'applied',x=>'ERROR');await persist();await new Promise(r=>setTimeout(r,100));return{said,...state()};},x=>x.memory[2]==='file exists'&&x.server[2]==='file exists'&&x.memory[1]===x.server[1]);
await run('6. 두 번 이어 고치고 둘째만 실패: 첫째로 돌아가고 파일이 있음',async()=>{netOk=no=>no!==2;const one=edit('first').then(()=>'applied',()=>'ERROR');await new Promise(r=>setTimeout(r,350));const two=edit('second').then(()=>'applied',()=>'ERROR');const said=[await one,await two],mid=structuredClone(state());await persist();await new Promise(r=>setTimeout(r,100));return{said,mid,last:state()};},x=>x.said.join()==='applied,ERROR'&&x.mid.memory.slice(1).join()==='first,file exists'&&x.last.server.slice(1).join()==='first,file exists');
console.log(bad?`실패 ${bad}`:'통과');await b.close();srv.close();process.exitCode=bad?1:0;})();
