require('./c2.cjs').run(async(S,p)=>{const{wait}=S;
const a=await S.make('서연');await S.go(a);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
await S.setLib(['하준','boy, short black hair, brown eyes','navy hoodie, jeans']);
await p.evaluate(()=>{window.aiReply=JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'1girl, 1boy, park, sunset',after:1,characters:[{id:'하준',name:'하준',action:'boy, sitting, smile',x:.3,y:.5},{name:'서연',appearance:'girl, long brown hair, brown eyes',outfit:'white cardigan, blue skirt',action:'sitting on bench, smile, looking at viewer, speech bubble, Text: 예쁘다',negative:'glasses',x:.7,y:.5}]}]});return put('서연과 하준은 공원 벤치에 앉아 노을을 바라보았다.\n\n"오늘은 여기까지 걷자." 서연이 말했다.',[]);});await wait(500);
await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('dialog[open] footer');await p.locator('dialog[open] footer button',{hasText:'생성'}).click();await wait(4000);
for(let i=0;i<2&&!await p.locator('dialog.ap2-viewer').count();i++){await p.evaluate(()=>document.querySelector('#chat .ap2-image-open').click());await wait(500);}await wait(900);
const V=p.locator('dialog.ap2-viewer').last();await S.shot('_viewer');await V.getByRole('button',{name:'더 보기'}).click();await wait(300);await S.shot('_more');
await V.getByRole('button',{name:'인물로 저장'}).click();await p.waitForSelector('dialog.ap2-plus-person');await wait(400);await S.clear();
const D=p.locator('dialog.ap2-plus-person');console.log(await S.text(D));for(const k of['name','appearance','outfit','negative'])console.log(k,await D.locator(`[data-key=${k}]`).inputValue());
console.log('chip open',await D.locator('.ap2-plus-person-tags').evaluate(d=>d.open));
await S.shot('save-person');

await D.getByRole('button',{name:'새 인물로 저장'}).click();await wait(500);console.log('Q',await S.text(S.top()));await S.clear();await S.shot('save-where',S.top());await S.shot('_save-where-full');
await S.top().locator('button',{hasText:'+ 이 인물'}).click();await wait(800);console.log('char',JSON.stringify(await S.lib('character')),'acc',(await S.lib('account')).length,await S.toasts());
});
