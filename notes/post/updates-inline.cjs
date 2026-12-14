// 업데이트 글꾸(updates-src.html)에 글자마다 인라인 색을 넣어 kkangtong-updates.html로 저장합니다.
// 사용: node notes/post/updates-inline.cjs notes/post
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const dir=process.argv[2];const src=fs.readFileSync(dir+'/updates-src.html','utf8');
 const styleEnd=src.indexOf('</style>')+8;const css=src.slice(0,styleEnd);
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:900}});
 await p.setContent('<!doctype html><meta charset=utf-8><body style="background:#f4f4f5">'+src,{waitUntil:'load'});
 const r=await p.evaluate(()=>{
   const hex=c=>'#'+c.match(/\d+(\.\d+)?/g).map(Number).slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');
   const root=document.querySelector('.sbpu');let n=0;
   for(const el of [root,...root.querySelectorAll('*')]){
     if(![...el.childNodes].some(c=>c.nodeType===3&&c.textContent.trim()))continue;
     if(/-webkit-text-fill-color/.test(el.getAttribute('style')??''))continue; // 이미 색을 고정한 요소(사용자가 준 부분)는 그대로
     const c=hex(getComputedStyle(el).color);
     el.setAttribute('style',(el.getAttribute('style')?el.getAttribute('style').replace(/;?\s*$/,';'):'')+`color:${c};color:${c} !important;-webkit-text-fill-color:${c} !important;`);n++;
   }
   // 깡통은 목록 · 카드 여백을 자기 CSS로 덮어써서 글이 카드 끝에 붙습니다(12-11). 여백 · 목록 모양도 인라인 !important로 고정합니다.
   const keep=['padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','list-style-type'];
   for(const el of root.querySelectorAll('.sbpu-body,.sbpu-list,.sbpu-list li,summary,.sbpu-past,details,.sbpu-older-body')){
     const cs=getComputedStyle(el);
     const add=keep.map(k=>`${k}:${cs.getPropertyValue(k)} !important;`).join('');
     el.setAttribute('style',(el.getAttribute('style')?el.getAttribute('style').replace(/;?\s*$/,';'):'')+add);
   }
   return {n,out:root.outerHTML};
 });
 fs.writeFileSync(dir+'/kkangtong-updates.html',css+'\n\n'+r.out.replace(/<!--[\s\S]*?-->\s*/g,'')+'\n');console.log('인라인 색을 넣은 요소',r.n);await b.close();})();
