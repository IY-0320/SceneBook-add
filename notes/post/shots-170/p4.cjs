require('./c2.cjs').run(async(S,p)=>{const{wait}=S;const size=async h=>{await p.setViewportSize({width:412,height:h});await wait(400);},blur=()=>p.evaluate(()=>document.activeElement?.blur());
const a=await S.make('서연');await S.go(a);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
await S.setLib(['서연','girl, long brown hair, brown eyes','white cardigan, blue skirt'],['하준','boy, short black hair, brown eyes','navy hoodie, jeans']);
await S.tab();const scope=async v=>{await S.PG().locator('select').first().selectOption(v);await wait(700);};console.log('scope default',await S.PG().locator('select').first().inputValue());await scope('account');
const card=i=>S.PG().locator('.ap2-stack>details.ap2-character').nth(i);
await S.PG().getByRole('button',{name:'인물 추가'}).click();await wait(400);console.log('titles',await S.PG().locator('.ap2-stack>details.ap2-character>summary').allInnerTexts());await S.shot('_new-top');
await card(0).locator('input[type=text]').first().fill('서연');await card(0).locator('textarea').first().fill('girl, short blonde hair');await card(0).locator('textarea').nth(1).fill('red dress');await wait(900);await blur();await wait(300);
console.log('HELD',await card(0).locator('.ap2-plus-held').innerText(),'| bar',await S.PG().locator('.ap2-savebar').innerText(),'| lib',(await S.lib('account')).map(x=>x.name),await S.toasts());
await p.mouse.move(2,2);await S.clear();await S.shot('_dup-full');await S.shot('_dup-card',card(0));
await card(0).getByRole('button',{name:'아래로'}).click();await wait(700);console.log('after down',await S.PG().locator('.ap2-stack>details.ap2-character>summary').allInnerTexts(),await S.PG().locator('.ap2-plus-held').count());
await card(1).evaluate(d=>{d.open=true});await wait(200);await S.PG().getByRole('button',{name:'인물 추가'}).scrollIntoViewIfNeeded();await S.clear();
const r=await p.evaluate(()=>{const P=[...document.querySelectorAll('dialog[open] .ap2-page[data-page="characters"]')].filter(x=>!x.dataset.replaced).at(-1),c=[...P.querySelectorAll('.ap2-stack>details.ap2-character')];c[0].scrollIntoView({block:'center'});return 0;});await wait(300);await S.shot('_dup2');
const q=await p.evaluate(()=>{const P=[...document.querySelectorAll('dialog[open] .ap2-page[data-page="characters"]')].filter(x=>!x.dataset.replaced).at(-1),c=[...P.querySelectorAll('.ap2-stack>details.ap2-character')];return[c[0].getBoundingClientRect().top,c[1].querySelectorAll('textarea')[1].getBoundingClientRect().bottom];});console.log(q);await S.shot('people-dup',{x:0,y:q[0]-6,width:412,height:q[1]-q[0]+18});
await card(1).getByRole('button',{name:'위로'}).click();await wait(600);await card(0).evaluate(d=>{d.open=true});
// 기존 인물 이름을 겹치게
await card(0).locator('input[type=text]').first().fill('서연 (겨울)');await wait(900);console.log('fixed',await S.PG().locator('.ap2-plus-held').count(),(await S.lib('account')).map(x=>x.name),await S.PG().locator('.ap2-savebar').innerText());
await card(2).evaluate(d=>{d.open=true});await card(2).locator('input[type=text]').first().fill('서연');await wait(900);console.log('HELD2',await S.PG().locator('.ap2-plus-held').allInnerTexts(),(await S.lib('account')).map(x=>x.name));
await card(2).locator('input[type=text]').first().fill('하준');await wait(700);
// 처음 전용 목록
await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await wait(300);await S.setLib(['서연','girl, long brown hair, brown eyes','white cardigan, blue skirt'],['하준','boy, short black hair, brown eyes','navy hoodie, jeans']);await S.tab();await scope('chat');
await card(0).locator(':scope>summary').click();await card(0).locator('textarea').nth(1).click();await card(0).locator('textarea').nth(1).fill('yellow raincoat');await wait(600);await blur();await wait(900);console.log('FIRST',await S.text(S.top()));await S.clear();await blur();await S.shot('_first-full');await S.shot('people-first',S.top());
await S.top().getByRole('button',{name:'취소'}).click();await wait(600);console.log('bar',await S.PG().locator('.ap2-savebar').innerText());
});
