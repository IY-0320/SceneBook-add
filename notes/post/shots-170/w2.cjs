const{ring,off,hideVer}=require('./ring.cjs');
require('./c2.cjs').run(async(S,p)=>{const{wait}=S;await hideVer(p);
 const a=await S.make('서연');await S.go(a);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 await p.evaluate(()=>put('서연과 하준은 벤치에 앉아 노을을 바라보았다.\n\n"오늘은 여기까지 걷자." 서연이 말했다.',[{versions:[{...job('33333333-3333-4333-8333-777777777901'),url:'/user/images/autopic2/33333333-3333-4333-8333-777777777901.png',plainScene:{...job('x').scene,prompt:'park bench, sunset, hills',characters:[]},scene:{...job('x').scene,prompt:'park bench, sunset, hills',characters:[{name:'서연',prompt:'girl, long brown hair, brown eyes, white cardigan'}]}}]}]));await wait(500);
 await p.evaluate(()=>document.querySelector('#chat figure').scrollIntoView({block:'center'}));await wait(300);
 for(let i=0;i<3&&!await p.locator('dialog.ap2-viewer').count();i++){await p.evaluate(()=>document.querySelector('#chat .ap2-image-open').click());await wait(500);}await wait(700);
 const V=p.locator('dialog.ap2-viewer').last(),more=V.getByRole('button',{name:'더 보기'});await ring(more,0);await S.clear();await S.shot('at-more');await off(p);
 const ed=V.getByRole('button',{name:'수정'});await ring(ed,0);await S.shot('at-edit');await off(p);await ed.click();await wait(900);{const f=p.locator('dialog[open]').last().locator('section',{hasText:'그림 형식'}).last();await f.evaluate(n=>n.scrollIntoView({block:'center'}));await ring(f,1);await S.clear();await S.shot('at-format');await off(p);await p.locator('dialog[open]').last().getByRole('button',{name:'닫기'}).click();await wait(500);for(let i=0;i<3&&!await p.locator('dialog.ap2-viewer').count();i++){await p.evaluate(()=>document.querySelector('#chat .ap2-image-open').click());await wait(600);}}
 await more.click();await wait(400);await ring(V.getByRole('button',{name:'인물로 저장'}),-2);await S.shot('at-person');await off(p);await ring(V.getByRole('button',{name:'프리셋 대표 그림으로'}),-2);await S.shot('at-cover');await off(p);
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 // 인물 탭: 월드인포 단추 · 불러오기
 await S.setLib(['서연','girl, long brown hair','white cardigan'],['하준','boy, short black hair','navy hoodie']);await S.tab();const w=S.PG().locator('button',{hasText:'월드인포에서 가져오기'}).first();await ring(w);await S.clear();await S.shot('at-world');await off(p);
 const sum=S.PG().locator('summary',{hasText:'인물 불러오기'});await sum.click();await wait(300);const g=S.PG().locator('details',{has:p.locator('[data-plus-import=card]')}).last();await g.evaluate(n=>{const q=n.closest('.ap2-pages');q.scrollTop=q.scrollHeight;});await wait(300);await ring(g,1);await S.clear();await S.shot('at-modes');await off(p);
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 // 캐릭터 편집 창
 await p.evaluate(()=>document.querySelector('#rightNavDrawerIcon').click());await wait(700);await p.evaluate(()=>document.querySelector('#rm_button_selected_ch').click());await wait(700);
 await p.addStyleTag({content:'#form_create textarea,#form_create input,#form_create select{background:#f3f3f4!important}#description_textarea{height:76px!important;min-height:0!important;flex:none!important}#descriptionWrapper,#description_div{flex:none!important;height:auto!important}'});
 const B=p.locator('#scenebook_add_card');await B.evaluate(n=>n.scrollIntoView({block:'center'}));await ring(B,1);await S.clear();await S.shot('at-card');
});
