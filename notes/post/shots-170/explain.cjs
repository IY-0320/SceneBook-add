const fs=require('fs');const {chromium}=require('playwright');
const I=n=>'data:image/png;base64,'+fs.readFileSync(__dirname+'/out/'+n+'.png').toString('base64');
const P=[
['1-전체그리기','답변 전체 그리기',[['① 수동 생성 창 맨 위의 카드를 누릅니다','whole-start'],['② 형식 · 장수를 고르고 [AI로 컷 나누기]','whole-setup'],['③ 콘티를 보고 고친 뒤 [N장 생성]','whole-plan',0,1150],['④ 답변 아래에 순서대로 붙습니다','whole-result',0,1150]],'②까지는 AI 요청 1번만 쓰고 그림은 안 그립니다. 안라스는 ③에서 생성을 눌러야 씁니다.'],
['2-그릴장수','그릴 장수',[['① 3장을 고르면 "꼭 3장"입니다','count',260],['② 그래도 모자라면 그리지 않고 묻습니다','count-short']],'전에 쓰던 "최대 장 수"는 [AI 자동]을 고르면 바로 아래에 그대로 있습니다.'],
['3-원본번역','원본 · 씬북+ · 번역',[['① 씬북+: 원문 대사를 또렷하게','view-switch-ja'],['② 번역: 한국어 대사','view-switch-ko']],'왼쪽 아래 단추입니다. [원본]은 NovelAI가 그린 그대로이고, [저장]은 보고 있는 그림을 저장합니다.'],
['4-인물저장','그림 속 인물을 저장',[['① 태그가 미리 채워집니다','save-person'],['② 전용 목록이 없으면 먼저 묻습니다','save-where']],'그림을 분석하는 것이 아니라, 그릴 때 쓴 태그를 가져옵니다.'],
['5-카드월드인포','봇카드 · 월드인포로 인물 나누기',[['① 봇카드: 설명 아래 칸에 적습니다','card-tags'],['② 월드인포: 이 양식으로 적습니다','world-form'],['③ 채팅을 열면 묻습니다','world-ask'],['④ 골라서 넣을 수도 있습니다','world-pick']],'봇카드는 묻지 않고 등록하고 알려 주며, 월드인포는 먼저 묻습니다. 인물 탭에서 바꿀 수 있습니다.'],
['6-프리셋사진','프리셋 사진 보기',[['① [목록 | 사진]에서 사진을 고릅니다','thumb-grid'],['② 돋보기를 누르면 사진을 바꾸거나 지웁니다','thumb-zoom'],['③ 만든 그림은 크게 보기 → 더 보기에서 바로 넣습니다','thumb-crop']],'사진 없는 카드는 오른쪽 위 사진 아이콘을 눌러 휴대폰 갤러리의 사진을 넣습니다.'],
];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:600},deviceScaleFactor:1.6});
for(const[f,t,c,n]of P){await p.setContent(`<style>*{box-sizing:border-box;margin:0}body{width:900px;padding:32px 30px;background:#fff;color:#1d1d20;font-family:"Noto Sans KR","Noto Sans CJK KR",sans-serif;word-break:keep-all}h1{font-size:34px;margin-bottom:10px}p{font-size:22px;line-height:1.5;color:#55555c;margin-bottom:24px}main{display:grid;grid-template-columns:1fr 1fr;gap:28px 24px;align-items:start}h2{font-size:21px;line-height:1.4;min-height:60px;display:flex;align-items:end;margin-bottom:10px}.s{border:1px solid #ccc;border-radius:14px;overflow:hidden}img{display:block;width:100%}</style><h1>${t}</h1><p>${n}</p><main>${c.map(([h,i,top=0,H])=>`<section><h2>${h}</h2><div class="s" style="${H?`max-height:${H/2}px;`:''}"><img style="margin-top:-${top/2*410/412}px" src="${I(i)}"></div></section>`).join('')}</main>`);
await p.waitForTimeout(150);const h=await p.evaluate(()=>document.documentElement.scrollHeight);await p.screenshot({path:`explain/${f}.png`,fullPage:true});console.log(f,h);}
await b.close();})();
