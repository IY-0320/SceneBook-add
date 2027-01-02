const block=(n,a,o,u)=>`<SceneBook_add>\n이름: ${n}\n외형: ${a}\n복장: ${o}${u?`\nUC: ${u}`:''}\n</SceneBook_add>`;
require('./c2.cjs').run(async(S,p)=>{const{wait}=S;const D=p.locator('dialog.ap2-plus-world');const size=async h=>{await p.setViewportSize({width:412,height:h});await wait(400);},blur=()=>p.evaluate(()=>document.activeElement?.blur());
await p.addStyleTag({content:':root{--SmartThemeCheckboxTickColor:#fff!important;--SmartThemeCheckboxTickColorValue:255!important}'});
await S.book('우리 동네',[['서연 외형',block('서연','girl, long brown hair, brown eyes','white cardigan, blue skirt','glasses'),true],['하준 외형',block('하준','boy, short black hair, brown eyes','navy hoodie, jeans'),true],['벤치','공원 끝에 오래된 벤치가 있다.']]);
const a=await S.make('동네 이야기',{world:'우리 동네',first_mes:'창밖으로 노을이 번지고 있었다.\n\n"오늘은 여기까지 걷자." 서연이 조용히 말했다.\n\n하준은 고개를 끄덕이고 벤치에 앉았다.'});
await S.go(a);await wait(600);await S.clear();await size(480);await blur();await S.shot('world-ask');
await S.top().getByRole('button',{name:'골라서 등록'}).click();await D.waitFor();await wait(600);
await D.locator('select').first().selectOption('우리 동네');await wait(500);await D.locator('.ap2-plus-world-row').first().locator('button').click();await p.mouse.move(5,5);await size(630);await S.clear();await blur();await S.shot('world-pick');
await D.getByRole('button',{name:'양식 보기'}).click();await size(520);await blur();await S.shot('world-form');
await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await size(860);
await p.evaluate(()=>{document.querySelector('#WIDrawerIcon').click();});await wait(700);
await p.evaluate(()=>{const s=document.querySelector('#world_editor_select'),o=[...s.options].find(x=>x.textContent==='우리 동네');s.value=o.value;$(s).trigger('change');});await wait(1200);await p.evaluate(()=>document.querySelectorAll('#world_popup_entries_list .world_entry .inline-drawer-toggle').forEach(x=>x.click()));await wait(1500);
console.log('btn',await p.locator('.scenebook_add_entry').allInnerTexts());await p.addStyleTag({content:'#world_popup textarea,#world_popup input,#world_popup select{background:#f3f3f4!important}'});await p.locator('.scenebook_add_entry').first().scrollIntoViewIfNeeded();await S.clear();await S.shot('_world-editor');{const r=await p.evaluate(()=>{const b=document.querySelector('.scenebook_add_entry'),t=b.parentElement.querySelector('textarea');return[t.getBoundingClientRect().top,b.getBoundingClientRect().bottom]});await p.addStyleTag({content:'#world_popup .world_entry.disabledWIEntry,#world_popup .world_entry.disabledWIEntry *{opacity:1!important;filter:none!important}'});await S.shot('world-editor',{x:0,y:r[0]-3,width:412,height:r[1]-r[0]+14});}
await p.locator('.scenebook_add_entry').first().click();await D.waitFor();await wait(500);console.log('EDIT',await S.text(D));
});
