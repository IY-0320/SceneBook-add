// 일본어 채팅 · 실리 1.20.2. node st-japanese.cjs [story|episode] <폴더> [pc]
// st-lib의 가짜 AI와 그림 응답만 쓴다. 첫 메시지를 바꾸므로 시험용 채팅에서 실행한다.
const {open}=require('./st-lib.cjs');
const part=process.argv[2]??'story',pc=process.argv[4]==='pc';
const library=['美咲','蓮','ハル'].map((name,i)=>({id:'j'+i,name,appearance:i===1?'boy, brown hair':'girl, black hair',outfit:'school uniform',negative:'',player:false,profiles:[]}));
const check=(label,result,detail='')=>{
 console.log(result?'OK':'FAIL',label,detail);
 if(!result)process.exitCode=1;
};
(async()=>{
 const {p,st,close}=await open(pc?{w:1280,h:860,touch:false}:{}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.evaluate(async config=>{
   const {host}=await import(X+'src/addon/host.mjs');
   host.saveSettings({...host.settings(),...config});
   await put('ある日の放課後。',[]);
  },{model:'nai-diffusion-5-full',library,automatic:part==='story'?'generate':'off',maxScenes:3,pageFormat:part==='story'?'single':'webtoon',speechBubbles:true,bubbleTranslate:true});
  const waitFor=async n=>{
   for(let i=0;i<200&&st.gens.length<n;i++)await p.waitForTimeout(100);
   if(st.gens.length<n)throw Error('그림 요청 누락 '+st.gens.length+'/'+n);
   await p.waitForTimeout(450);
   return st.gens[n-1].scene;
  };
  if(part==='story'){
   const draw=async(body,link,prompt,change='')=>{
    const n=st.gens.length+1;
    const gen=['scene','link: '+link,'camera: medium shot','prompt: 1girl, 1boy, rooftop'+prompt];
    for(const [name,kind] of [['蓮','boy'],['美咲','girl']]){
     gen.push('char: '+name,change||'outfit: school uniform','action: '+kind+', standing');
    }
    await p.evaluate(m=>reply(m),body+'\n\n<!--scenebook\n'+gen.join('\n')+'\n-->');
    return waitFor(n);
   };
   const who=(s,n)=>s.characters.find(c=>c.name===n)?.prompt??'';
   const first=await draw('美咲と蓮は屋上にいた。','move 屋上',', sunset');
   check('두 명 모두 교복과 노을',first.prompt.includes('sunset')&&library.slice(0,2).every(c=>who(first,c.name).includes('school uniform')));
   const pretend=await draw('蓮は白い手袋をはめたふりをした。','same','','outfit: white gloves\nchange: add | white gloves | 蓮は白い手袋をはめた');
   check('낀 척한 문장을 잘라 인용해도 장갑 없음',library.slice(0,2).every(c=>who(pretend,c.name).includes('school uniform')&&!who(pretend,c.name).includes('gloves')));
   const next=await draw('蓮は白い手袋をはめた。美咲は微笑んだ。','same','','outfit: white gloves\nchange: add | white gloves | 蓮は白い手袋をはめた');
   check('렌만 장갑 착용',who(next,'蓮').includes('white gloves')&&!who(next,'美咲').includes('gloves'),next.characters.map(c=>c.prompt));
   check('두 명 모두 교복 유지',library.slice(0,2).every(c=>who(next,c.name).includes('school uniform')));
   const night=await draw('空に星がぽつぽつと出始めていた。','same','','outfit: red dress');
   check('별밤에 노을 없음',night.prompt.includes('night')&&!night.prompt.includes('sunset'),night.prompt);
   check('근거 없는 변경 무시',who(night,'蓮').includes('white gloves')&&who(night,'美咲').includes('school uniform')&&!night.characters.some(c=>c.prompt.includes('red dress')));
   check('AI 재요청 없음',await p.evaluate(()=>asks.length)===0&&st.gens.length===4);
  }else if(part==='episode'){
   const rows=[['蓮','もう着いた？'],['美咲','今着いたよ。'],['ハル','二人とも、こっち！'],['蓮','待って！'],['美咲','いい景色だね。'],['ハル','写真を撮ろう。']];
   const source=rows.map(([name,line])=>'屋上の風が頬を撫で、遠くの街の音がかすかに聞こえた。「'+line+'」と'+name+'が言った。').join('\n\n');
   const scenes=[0,2,4].map(i=>({link:'same',prompt:'rooftop',from:i+1,to:i+2,panels:rows.slice(i,i+2).map(([name,line],j)=>({
    text:'medium shot '+(i+j+1),blocks:[i+j+1],quote:'',beat:'장면 '+(i+j+1),characters:[{name,action:'standing, smiling',x:.5,y:.5,...(i===2?{line:line+' [ko: 번역 '+(i+j+1)+']'}:{})}]
   }))}));
   await p.evaluate(async({source,scenes})=>{
    window.aiReply=JSON.stringify({scenes});
    await reply(source);
    const {updateMessageBlock}=await import('/script.js'),chat=SillyTavern.getContext().chat,m=chat.at(-1);
    m.extra.display_text=['도착했어?','방금 왔어.','둘 다 이쪽으로!','기다려!','경치가 좋네.','사진 찍자.'].join('\n\n');
    updateMessageBlock(chat.length-1,m);
   },{source,scenes});
   await p.waitForTimeout(500);
   await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());
   await p.locator('dialog.ap2-manual button',{hasText:'답변 전체'}).first().click();
   await p.locator('dialog button',{hasText:'AI로 컷 나누기'}).click();
   const button=p.locator('dialog.ap2-plus-episode footer button',{hasText:'3장 생성'});
   await button.waitFor({timeout:12000});
   check('번역 표시 중 일본어 원문으로 한 번만 컷 분할',await p.evaluate(()=>asks.length===1&&asks[0].includes('もう着いた？')&&!asks[0].includes('도착했어?')));
   await button.click();
   await waitFor(3);
   check('세 장 요청',st.gens.length===3,st.gens.length);
   for(const [i,g] of st.gens.entries()){
    const {characters,prompt}=g.scene;
    check('일본어 대사와 화자 '+(i+1),characters.length===2&&rows.slice(i*2,i*2+2).every(([name,line],j)=>characters[j].name===name&&characters[j].prompt.endsWith('Text: '+line)),characters.map(c=>[c.name,c.prompt]));
    check('한국어 번역은 그림에 안 보냄 '+(i+1),!/[가-힣]|\[ko:/i.test([prompt,...characters.map(c=>c.prompt)].join(' ')));
   }
   check('추가 AI 요청 없음',await p.evaluate(()=>asks.length)===1);
  }else throw Error('알 수 없는 검사 '+part);
  check('오류 없음',errors.length===0,errors);
 }finally{await close();}
})().catch(e=>{console.error('ERR',e.message.slice(0,500));process.exitCode=1;});
