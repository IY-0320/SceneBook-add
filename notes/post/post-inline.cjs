// 본문 글꾸(kkangtong-post.html)에서 아직 인라인 색이 없는 글자 요소에만 색을 넣습니다. (이미 넣은 요소는 그대로)
// 사용: node notes/post/post-inline.cjs notes/post/kkangtong-post.html
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const file=process.argv[2];const src=fs.readFileSync(file,'utf8');
 const styleEnd=src.indexOf('</style>')+8;const css=src.slice(0,styleEnd);
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:900}});
 await p.setContent('<!doctype html><meta charset=utf-8><body>'+src,{waitUntil:'load'});
 const r=await p.evaluate(()=>{
   const hex=c=>'#'+c.match(/\d+(\.\d+)?/g).map(Number).slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');
   const root=document.querySelector('.sbp');let n=0;
   for(const el of [root,...root.querySelectorAll('*')]){
     if(![...el.childNodes].some(c=>c.nodeType===3&&c.textContent.trim()))continue;
     if(/-webkit-text-fill-color/.test(el.getAttribute('style')??''))continue;
     const c=hex(getComputedStyle(el).color);
     el.setAttribute('style',(el.getAttribute('style')?el.getAttribute('style').replace(/;?\s*$/,';'):'')+`color:${c};color:${c} !important;-webkit-text-fill-color:${c} !important;`);n++;
   }
   return {n,out:root.outerHTML};
 });
 fs.writeFileSync(file,css+'\n\n'+r.out.replace(/<!--[\s\S]*?-->\s*/g,'')+'\n');console.log('인라인 색을 넣은 요소',r.n);await b.close();})();
