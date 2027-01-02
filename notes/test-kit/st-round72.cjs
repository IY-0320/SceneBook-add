// 72차: 전용 인물 목록(현재 채팅 · 현재 캐릭터)이 처음 생길 때 먼저 묻기. node st-round72.cjs <폴더> [pc]  (안라스 0 · AI 요청 0)
const fs=require('fs');const {open}=require('./st-lib.cjs');const out=process.argv[2]??'.',pc=process.argv[3]==='pc';fs.mkdirSync(out,{recursive:true});
let bad=0;const eq=(name,a,b)=>{const pass=JSON.stringify(a)===JSON.stringify(b);if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${pass?'':` · ${JSON.stringify([a,b]).slice(0,600)}`}`);};
(async()=>{
 const S=await open(pc?{w:1280,h:900,touch:false}:{w:390,h:800}),{p}=S,errors=[],wait=t=>p.waitForTimeout(t);p.on('pageerror',e=>errors.push(e.message));
 const page=()=>p.locator('.ap2-page[data-page="characters"]:not([data-replaced])').last(),studio=p.locator('dialog.ap2-studio');
 const ask=()=>p.locator('dialog[open]',{has:p.locator('h2',{hasText:/에 저장$/})}),asked=()=>ask().count(),pick=async t=>{await ask().getByRole('button',{name:t}).click();await wait(900);},labels=()=>ask().locator('footer button').allInnerTexts();
 const P=(...n)=>n.map(name=>({id:name,name,appearance:'1girl',outfit:'',negative:'',player:false,profiles:[]}));
 const state=()=>p.evaluate(()=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2,f=l=>l?.map(x=>x.name+(x.outfit?`:${x.outfit}`:''))??null;return[f(s.library),f(s.characterVisuals?.[c.characters[c.characterId].avatar]?.library),f(c.chatMetadata.autopic2?.visual?.library)];});
 const tab=async()=>{await p.evaluate(()=>{if(!document.querySelector('dialog.ap2-studio[open]'))document.querySelectorAll('#ap2-wand .list-group-item')[0].click();});await wait(900);await studio.getByText('인물',{exact:true}).first().click();await wait(600);};
 const scope=async v=>{await page().locator('select').first().selectOption(v);await wait(600);},scopeNow=()=>page().locator('select').first().inputValue();
 const reset=async(account,character,where)=>{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await wait(300);await p.evaluate(async([a,b])=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2;s.library=a;s.characterVisuals=b?{[c.characters[c.characterId].avatar]:{library:b}}:{};delete c.chatMetadata.autopic2;await c.saveMetadata();document.dispatchEvent(new Event('scenebook-plus-imported'));},[account,character]);await tab();await scope(where);};
 const card=i=>page().locator('.ap2-stack>details.ap2-character').nth(i),box=(i,k)=>card(i).locator(':scope>.ap2-field').nth(k).locator('input,textarea');
 const type=async(i,k,t)=>{await card(i).evaluate(d=>{d.open=true;});await box(i,k).click();await box(i,k).fill(t);},leave=async()=>{await p.evaluate(()=>document.activeElement.blur());await wait(700);},bar=()=>page().locator('.ap2-savebar').innerText();
 const A=()=>P('가','나','다'),C=()=>P('라','마');
 // 보기만 · 적는 중
 await reset(A(),null,'chat');eq('보기만 하면 안 묻고 안 생김',[await asked(),await state()],[0,[['가','나','다'],null,null]]);
 await type(0,2,'red hat');await wait(1300);eq('적는 중에는 안 묻고 안 생김',[await asked(),await state(),await box(0,2).inputValue()],[0,[['가','나','다'],null,null],'red hat']);
 await leave();eq('칸을 떠나면 한 번 물음',[await asked(),await labels()],[1,['취소','전용 목록: “가”만','전용 목록: 3명 모두','계정 전체에 저장']]);await p.screenshot({path:`${out}/r72-ask-${pc?'pc':'phone'}.png`});
 eq('창이 화면 안에',await ask().evaluate(d=>{const r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&d.scrollWidth<=d.clientWidth+1;}),true);
 await pick('취소');eq('취소하면 안 생기고 적은 글은 남음',[await state(),await box(0,2).inputValue(),/저장 안 됨/.test(await bar())],[[['가','나','다'],null,null],'red hat',true]);
 await type(0,2,'red hat, scarf');await leave();await pick(/계정 전체에 저장/);eq('계정 전체에 저장',[await state(),await scopeNow()],[[['가:red hat, scarf','나','다'],null,null],'account']);
 await reset(A(),null,'chat');await type(1,2,'blue coat');await leave();await pick(/“나”만/);eq('그 인물만',[await state(),await scopeNow()],[[['가','나','다'],null,['나:blue coat']],'chat']);
 await type(0,2,'green coat');await wait(900);eq('생긴 뒤에는 안 묻고 바로 저장',[await asked(),(await state())[2]],[0,['나:green coat']]);
 await reset(A(),C(),'chat');await type(1,2,'blue coat');await leave();eq('캐릭터 목록을 빌려 볼 때',await labels(),['취소','전용 목록: “마”만','전용 목록: 2명 모두','현재 캐릭터에 저장']);await pick(/모두/);eq('모두 담기',await state(),[['가','나','다'],['라','마'],['라','마:blue coat']]);
 await reset(A(),C(),'chat');await type(0,2,'cap');await leave();await pick(/현재 캐릭터에 저장/);eq('캐릭터에 저장',[await state(),await scopeNow()],[[['가','나','다'],['라:cap','마'],null],'character']);
 // 캐릭터 범위 · 단추로 바꾸기 · 새 인물
 await reset(A(),null,'character');await card(0).evaluate(d=>{d.open=true;});await card(0).getByRole('button',{name:'아래로'}).click();await wait(600);eq('순서만 바꿔도 물음(캐릭터 범위)',[await asked(),await labels()],[1,['취소','전용 목록: 3명 모두','계정 전체에 저장']]);await pick(/계정 전체에 저장/);eq('순서가 계정에 저장',await state(),[['나','가','다'],null,null]);
 await reset(A(),null,'chat');await page().getByRole('button',{name:'인물 추가'}).click();await wait(700);eq('빈 칸만 더하면 안 물음',[await asked(),(await state())[2]],[0,null]);
 await type(0,0,'새봄');await wait(900);eq('이름을 적는 중에는 안 물음',await asked(),0);await leave();await pick(/“새봄”만/);eq('새 인물만',await state(),[['가','나','다'],null,['새봄']]);
 // 세계관 · 겹친 이름 · 창 닫기 · 빈 계정
 await reset(A(),null,'chat');await page().locator('details.ap2-group').first().evaluate(d=>{d.open=true;});const world=page().locator('details.ap2-group textarea').first();await world.click();await world.fill('modern city');await leave();eq('세계관만 고침',await labels(),['취소','전용 목록: 3명 모두','계정 전체에 저장']);await pick(/모두/);eq('세계관은 채팅에만',await p.evaluate(()=>{const c=SillyTavern.getContext();return[c.chatMetadata.autopic2.visual.world,c.extensionSettings.autopic2.world==='modern city'];}),['modern city',false]);
 await reset(A(),null,'chat');await type(0,2,'boots');await wait(500);await studio.locator('button[aria-label="닫기"]').first().click();await wait(900);eq('적다가 창을 닫아도 물음',[await asked(),(await state())[2]],[1,null]);await pick(/계정 전체에 저장/);eq('닫은 뒤 골라도 저장',await state(),[['가:boots','나','다'],null,null]);
 await reset([],null,'chat');await page().getByRole('button',{name:'인물 추가'}).click();await wait(500);await type(0,0,'하나');await leave();eq('빌려 볼 인물이 없으면 안 묻고 저장',[await asked(),await state()],[0,[[],null,['하나']]]);
 await reset(A(),null,'account');await type(0,2,'hat');await wait(900);eq('계정 전체는 그대로 바로 저장',[await asked(),(await state())[0][0]],[0,'가:hat']);
 eq('오류 없음',errors,[]);console.log(bad?`실패 ${bad}`:'모두 통과');
 await p.evaluate(async()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const c=SillyTavern.getContext();c.extensionSettings.autopic2.library=[];c.extensionSettings.autopic2.characterVisuals={};delete c.chatMetadata.autopic2;await c.saveMetadata();});await S.close();process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message);process.exit(1);});
