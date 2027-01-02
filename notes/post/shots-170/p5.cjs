require('./c2.cjs').run(async(S,p)=>{const{wait}=S;const close=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
// 예전 그림(합쳐진 프롬프트) + 갤러리 길
await p.evaluate(()=>put('서연은 벤치에 앉았다.',[{versions:[{...job(ID(901)),url:ART(1),plainScene:{title:'',prompt:'park',camera:'',negative:'',after:1,evidence:'',characters:[{name:'서연',prompt:'girl, long brown hair, brown eyes, white cardigan, blue skirt, smile, sitting',negative:'',x:.5,y:.5}]}}]}]));
await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());await p.waitForSelector('dialog[open] .ap2-nav-item');await p.locator('dialog[open] .ap2-nav-item',{hasText:'갤러리'}).click();await wait(1500);await S.shot('_gallery');
const g=p.locator('dialog[open] .ap2-page[data-page="gallery"]').last();await g.locator('img').first().click();await wait(900);
const V=p.locator('dialog.ap2-viewer').last();await V.getByRole('button',{name:'더 보기'}).click();await wait(300);console.log('GMENU',await p.evaluate(()=>[...document.querySelectorAll('dialog.ap2-viewer button')].map(x=>x.textContent.trim()).filter(Boolean)));await V.getByRole('button',{name:'인물로 저장'}).click();await wait(400);
const D=p.locator('dialog.ap2-plus-person');console.log('OLD',await D.locator('[data-key=appearance]').inputValue(),'|',await D.locator('[data-key=outfit]').inputValue(),'|',await D.locator('.ap2-plus-person-tags summary').innerText(),await D.locator('.ap2-plus-person-tags').evaluate(d=>d.open));await S.shot('_old-pic');
console.log('scopes',await D.locator('.ap2-plus-person-place .ap2-segment').allInnerTexts(),await D.locator('.ap2-plus-person-place [aria-checked=true]').innerText());await close();
// 카드 태그가 바뀌었을 때
const mk=l=>({extensions:JSON.stringify({scenebook_add:{v:1,appearance:l,outfit:'white cardigan',negative:''}})});
const a=await S.make('서연',mk('girl, long brown hair'));await S.go(a);await wait(500);console.log('1',(await S.lib('character')).map(x=>x.appearance));
await p.evaluate(async a=>{const c=SillyTavern.getContext();await c.writeExtensionField(c.characters.findIndex(x=>x.avatar===a),'scenebook_add',{v:1,appearance:'girl, short brown hair',outfit:'white cardigan',negative:''});},a);
await S.go('default_Seraphina.png');await S.go(a);await wait(500);console.log('2 after card changed',(await S.lib('character')).map(x=>x.appearance),await S.toasts(),await p.locator('dialog[open]').count());
await S.tab();await S.PG().locator('button',{hasText:'캐릭터 카드에서'}).first().click();await wait(300);await p.locator('button',{hasText:'카드의 외형 태그'}).last().click();await wait(500);console.log('Q',await S.text(S.top()));await S.top().getByRole('button',{name:'덮어쓰기'}).click();await wait(600);console.log('3',(await S.lib('character')).map(x=>x.appearance));await close();
// 등록 전 확인 문구
await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2_people_import={card:'ask'};});const b=await S.make('하준',mk('boy, short black hair'));await S.go(b);await wait(500);console.log('CARDASK',await S.text(S.top()));await close();
});
