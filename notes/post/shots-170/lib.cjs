// 사진 찍기용: const S=await require('./lib.cjs').open(1, {pc:false}); S.p(페이지) S.st(가짜 서버) S.shot(이름, 로케이터|clip|없음)
// 가짜 AI · 가짜 NovelAI(안라스 0). 그림 주소: ART(1..6)=풍경, PAGE(1..3)=칸 나뉜 그림, BUB('ja'|'ko')=말풍선 그림(웹툰)
const fs=require('fs'),path=require('path');const D=__dirname;
exports.open=async(n,{pc=false}={})=>{
 const src=fs.readFileSync(path.join(D,'../par/s'+n+'/kit/st-lib.cjs'),'utf8').replace('isMobile:touch,','isMobile:touch,deviceScaleFactor:2,');const f=path.join(D,`st-lib-${n}.cjs`);fs.writeFileSync(f,src);delete require.cache[f];
 const S=await require(f).open(pc?{w:1100,h:760,touch:false}:{w:412,h:860}),{p,st}=S;
 // 그림 id 끝 숫자: 901~906=풍경, 911~913=칸 그림, 921=일본어 말풍선, 922=한국어 말풍선, 그 밖은 차례로 풍경
 const pick=u=>{const k=Number(u.match(/(\d{3})\.png/)?.[1]);const a=x=>path.join(D,'art',x);if(k>900&&k<907)return a(`art${k-900}.png`);if(k>910&&k<914)return a(`page${k-910}.png`);if(k===921)return a('bubble-ja.png');if(k===922)return a('bubble-ko.png');let h=0;for(const c of u)h=(h*31+c.charCodeAt(0))>>>0;return a(`${st.pages?'page'+(h%3+1):'art'+(h%5+1)}.png`);};
 await p.route('**/user/images/autopic2/**',r=>r.fulfill({contentType:'image/png',body:fs.readFileSync(pick(new URL(r.request().url()).pathname))}));
 await p.evaluate(()=>{window.ID=k=>`11111111-1111-4111-8111-${String(k).padStart(12,'0')}`;window.ART=k=>`/user/images/autopic2/${ID(900+k)}.png`;window.PAGE=k=>`/user/images/autopic2/${ID(910+k)}.png`;window.BUB=l=>`/user/images/autopic2/${ID(l==='ko'?922:921)}.png`;
  const s=document.createElement('style');s.textContent=':root{--SmartThemeBodyColor:#1d1d20!important;--SmartThemeEmColor:#55555c!important;--SmartThemeQuoteColor:#b2672a!important;--SmartThemeBlurTintColor:rgba(252,252,252,1)!important;--SmartThemeChatTintColor:rgba(255,255,255,1)!important;--SmartThemeBotMesBlurTintColor:rgba(255,255,255,1)!important;--SmartThemeUserMesBlurTintColor:rgba(246,246,247,1)!important;--SmartThemeBorderColor:rgba(0,0,0,.12)!important;--SmartThemeShadowColor:rgba(0,0,0,.08)!important;}#bg1,#bg_custom{background:#fff!important;background-image:none!important}';document.head.append(s);});
 S.shot=async(name,what)=>{await p.waitForTimeout(450);const file=path.join(D,'out',name+'.png');if(what?.screenshot)await what.screenshot({path:file});else await p.screenshot({path:file,...(what?{clip:what}:{})});console.log('찍음',file);return file;};
 return S;};
