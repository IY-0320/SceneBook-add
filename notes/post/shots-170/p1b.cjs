require('./c2.cjs').run(async(S,p)=>{const{wait}=S;
const a=await S.make('서연');await S.go(a);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
await S.setLib(['서연','girl, long brown hair, brown eyes','white cardigan, blue skirt'],['하준','boy, short black hair, brown eyes','navy hoodie, jeans']);
await p.evaluate(()=>{const ch=(name,look,outfit)=>({name,prompt:[look,outfit,'smile, standing'].join(', '),negative:'',x:.5,y:.5,plusLook:{look,outfit}});const g='girl, long brown hair, brown eyes';
 const page={title:'',prompt:'school',camera:'',negative:'',after:1,evidence:'',characters:[],page:{panels:[{text:'a',characters:[ch('서연',g,'school uniform')]},{text:'b',characters:[ch('서연',g,'yellow raincoat')]},{text:'c',characters:[ch('서연',g,'school uniform')]}]}};
 return put('서연은 우산을 펴고 교문을 나섰다.\n\n비가 내리고 있었다.',[{versions:[{...job(ID(911)),url:PAGE(1),pageScene:page}]}]);});await wait(500);
for(let i=0;i<2&&!await p.locator('dialog.ap2-viewer').count();i++){await p.evaluate(()=>document.querySelector('#chat .ap2-image-open').click());await wait(500);}await wait(900);
const V=p.locator('dialog.ap2-viewer').last();await V.getByRole('button',{name:'더 보기'}).click();await wait(300);await V.getByRole('button',{name:'인물로 저장'}).click();await p.waitForSelector('dialog.ap2-plus-person');await wait(400);
const D=p.locator('dialog.ap2-plus-person');console.log(await S.text(D));console.log(await D.locator('select').evaluateAll(x=>x.map(s=>[...s.options].map(o=>o.textContent))));
await D.locator('select').first().selectOption({label:'2칸'});await wait(200);console.log('mode title',await D.locator('[data-key=title]').inputValue(),'| outfit',await D.locator('[data-key=outfit]').inputValue());
await D.locator('[data-key=title]').fill('비 오는 날');await S.clear();await S.shot('save-look');
await D.getByRole('button',{name:'다른 외형으로 추가'}).click();await wait(500);console.log('Q',await S.text(S.top()));await S.clear();await S.shot('save-look-where',S.top());
await S.top().getByRole('button',{name:'계정 전체에 추가'}).click();await wait(800);console.log(JSON.stringify(await S.lib('account')),await p.evaluate(async()=>(await H()).api.hasVisualOverride('character')),await S.toasts());
// 기록 없는 그림
await p.evaluate(()=>put('노을이 졌다.',[{versions:[{...job(ID(901)),url:ART(1)}]}]));await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
});
