(async()=>{const S=await require('./s1-common.cjs').start();const{p}=S;
 await p.evaluate(async()=>{await seed('수채화',4);await seed('셀 애니',3);});
 const t=await S.studio('home');await t.locator('.ap2-plus-chooser-name:visible').first().click();await S.wait(600);
 await S.top().getByText('사진',{exact:true}).click();await S.wait(600);
 await p.locator('.ap2-plus-photo-zoom:visible:not(.ap2-plus-photo-add)').first().click();await S.wait(700);
 const d=S.top();console.log(await S.labels(d));await S.clean();
 await p.addStyleTag({content:'dialog::backdrop{background:#fff!important}'});await S.shot('thumb-zoom',d);
 const fc=p.waitForEvent('filechooser',{timeout:4000});await d.getByText('사진 바꾸기').click();await fc;console.log('사진 바꾸기 → 기기 사진 고르기 창 열림');
 await S.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
