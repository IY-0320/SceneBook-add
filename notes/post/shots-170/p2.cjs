require('./c2.cjs').run(async(S,p)=>{const{wait}=S;const B='#scenebook_add_card';
const a=await S.make('서연');await S.go(a);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
await p.evaluate(()=>{document.querySelector('#rightNavDrawerIcon').click();});await wait(700);await p.evaluate(()=>document.querySelector('#rm_button_selected_ch').click());await wait(700);
await p.addStyleTag({content:'#form_create textarea,#form_create input,#form_create select{background:#f3f3f4!important}#description_textarea{height:76px!important;min-height:0!important;flex:none!important}#descriptionWrapper,#description_div{flex:none!important;height:auto!important}'});
await p.locator(`${B} summary`).click();
for(const[k,v]of Object.entries({appearance:'girl, long brown hair, brown eyes',outfit:'white cardigan, blue skirt',negative:'glasses'}))await p.fill(`${B} [data-sb=${k}]`,v);await wait(1300);
await p.evaluate(()=>document.activeElement.blur());await S.clear();
const r=await p.evaluate(()=>{const r=document.querySelector('#scenebook_add_card').getBoundingClientRect(),d=document.querySelector('#description_div').getBoundingClientRect();return[d.top,r.bottom]});console.log(r);
await S.shot('_card2');await S.shot('card-tags',{x:0,y:r[0]+4,width:412,height:r[1]-r[0]+4});
// 받은 사람: 다른 캐릭터로 갔다가 이 카드로
await p.evaluate(()=>document.querySelector('#rightNavDrawerIcon').click());await wait(400);await S.setLib(['하준','boy, short black hair','navy hoodie']);
await S.go('default_Seraphina.png');await S.go(a);await wait(500);console.log('toasts',await S.toasts(),JSON.stringify((await S.lib('character')).map(x=>x.name)),(await S.lib('account')).length);
await S.tab();console.log('scope',await S.PG().locator('select').first().evaluate(s=>s.selectedOptions[0].textContent));
await S.PG().locator('button',{hasText:'캐릭터 카드에서'}).first().click();await wait(400);await S.shot('_card-menu');await p.keyboard.press('Escape');await wait(300);
if(!await S.PG().count()){await S.tab();}
const sum=S.PG().locator('summary',{hasText:'인물 불러오기'});await sum.click();await wait(300);const g=S.PG().locator('details',{has:p.locator('[data-plus-import=card]')}).last();await g.scrollIntoViewIfNeeded();console.log(await S.text(g));await S.clear();await S.shot('people-import-modes',g);
console.log('values',await g.locator('select').evaluateAll(x=>x.map(s=>[s.dataset.plusImport,s.selectedOptions[0].textContent])));
});
