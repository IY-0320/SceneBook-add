// 씻는 장면: 외출복 → 씻기 → 나와서 잠옷 (일본어 · 한국어). node st-bath.cjs [ja|ko] <폴더> [pc]   가짜 AI · 가짜 그림
const {open}=require('./st-lib.cjs');
const ja=(process.argv[2]??'ja')==='ja',pc=process.argv[4]==='pc',name=ja?'美咲':'서연';
const check=(label,good,more='')=>{console.log(good?'OK':'FAIL',label,good?'':more);if(!good)process.exitCode=1;};
const T=ja?['美咲はコートを羽織って街へ出かけた。','帰宅した美咲は浴室でシャワーを浴びていた。','美咲は風呂から上がり、ベッドに座った。','美咲は健太に電話をかけながら手を洗った。']:['서연은 코트를 걸치고 거리로 외출했다.','집에 돌아온 서연은 욕실에서 샤워를 하고 있었다.','서연은 씻고 나와 침대에 앉았다.','서연은 전화를 하면서 손을 씻었다.'];
(async()=>{
 const {p,st,close}=await open(pc?{w:1280,h:860,touch:false}:{}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.evaluate(async([config,hi])=>{const {host}=await import(X+'src/addon/host.mjs');host.saveSettings({...host.settings(),...config});await put(hi,[]);},[{model:'nai-diffusion-5-full',library:[{id:'b0',name,appearance:'girl, black hair',outfit:'school uniform',negative:'',player:false,profiles:[]}],automatic:'generate',maxScenes:2,pageFormat:'single'},ja?'ある日。':'어느 날.']);
  const draw=async(body,link,prompt,outfit)=>{const n=st.gens.length+1;await p.evaluate(m=>reply(m),`${body}\n\n<!--scenebook\nscene\nlink: ${link}\ncamera: medium shot\nprompt: 1girl, ${prompt}\nchar: ${name}\n${outfit?`outfit: ${outfit}\n`:''}action: girl, looking away\n-->`);for(let i=0;i<200&&st.gens.length<n;i++)await p.waitForTimeout(100);if(st.gens.length<n)throw Error('그림 요청 누락 '+n);await p.waitForTimeout(450);return st.gens[n-1].scene.characters.map(c=>c.prompt).join(' | ');};
  let s=await draw(T[0],'move 거리','street','blue dress, black coat');check('외출복',s.includes('blue dress'),s);
  s=await draw(T[1],'move 욕실','bathroom, shower','bath towel');check('씻는 장면에 외출복 없음',s.includes('towel')&&!/dress|coat|uniform/.test(s),s);
  s=await draw(T[2],'move 침실','bedroom, bed','pink pajamas');check('씻고 나와 잠옷',s.includes('pink pajamas')&&!/towel|dress|uniform/.test(s),s);
  s=await draw(T[3],'same','bedroom, sink','nude');check('손만 씻으면 잠옷 그대로',s.includes('pink pajamas')&&!s.includes('nude'),s);
  check('AI 추가 요청 없음 · 그림 4장',await p.evaluate(()=>asks.length)===0&&st.gens.length===4);check('오류 없음',!errors.length,errors.join(' / '));
  if(!process.exitCode)console.log('모두 통과');
 }catch(e){check('실행',false,e.message);}finally{await close();}
})();
