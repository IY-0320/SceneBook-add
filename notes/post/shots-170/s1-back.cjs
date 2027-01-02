const fs=require('fs');
(async()=>{const S=await require('./s1-common.cjs').start();const{p,wait}=S;
 const AV=await p.evaluate(()=>{const mk=(name,appearance,x={})=>({id:crypto.randomUUID(),name,appearance,outfit:'',negative:'',player:false,profiles:[],...x});window.mk=mk;const s=E().autopic2;s.library=[mk('서연','girl, black hair'),mk('하준','boy, brown hair')];E().autopic2_preset_favorites=['셀 애니'];return SillyTavern.getContext().characters[0].avatar;});
 await p.evaluate(()=>put('창밖으로 노을이 번지고 있었다.',[]));
 const g=await S.studio('image');const sec=g.locator('details',{has:p.locator('summary',{hasText:'프리셋 · 백업'})}).first();console.log('기본 펼침',await sec.evaluate(d=>d.open));if(!await sec.evaluate(d=>d.open))await sec.locator(':scope>summary').click();await wait(400);
 const menu=async l=>{await sec.locator('.ap2-plus-backup-top .ap2-menu-trigger').click();await wait(300);const m=p.locator('.ap2-action-panel:popover-open');if(l===null){console.log('MENU',await S.labels(m));return;}return m.getByRole('button',{name:l,exact:true});};
 console.log('SEC',await S.labels(sec));await menu(null);await p.keyboard.press('Escape');await wait(200);
 if(!await p.locator('dialog.ap2-studio[open]').count())await S.studio('image');
 await (await menu('내보내기')).click();await wait(500);console.log('EXPORT',await S.text(S.top()),await S.labels(S.top()));await S.shot('b-full');
 const cs=await p.addStyleTag({content:'dialog.ap2-studio{visibility:hidden!important}dialog::backdrop{background:#fff!important;backdrop-filter:none!important}#chat,#sheld,#top-bar,#top-settings-holder{visibility:hidden!important}'});await p.evaluate(()=>document.activeElement?.blur());await wait(300);await S.shot('backup-split',await S.top().boundingBox());await cs.evaluate(n=>n.remove());
 const save=async how=>{const [d]=await Promise.all([p.waitForEvent('download'),S.top().getByRole('button',{name:how,exact:true}).click()]);const f=__dirname+'/s1-'+d.suggestedFilename();await d.saveAs(f);await wait(300);return f;};
 const fp=await save('프리셋만');await (await menu('내보내기')).click();await wait(400);const fc=await save('인물만');await (await menu('내보내기')).click();await wait(400);const fa=await save('전부');
 for(const f of[fp,fc,fa]){const j=JSON.parse(fs.readFileSync(f));console.log(f.split('/').pop(),Object.keys(j),JSON.stringify(j.addon??{}).slice(0,160),'thumbs',/scenebook-presets/.test(JSON.stringify(j)));}
 const load=async f=>{const b=await menu('가져오기');const [c]=await Promise.all([p.waitForEvent('filechooser'),b.click()]);await c.setFiles(f);await wait(900);};
 const now=()=>p.evaluate(()=>[E().autopic2.presets.map(x=>x.name).join(),E().autopic2.library.map(x=>x.name+':'+x.appearance).join(' / '),E().autopic2.automatic,E().autopic2.style]);
 // 다른 상태에서 가져오기
 await p.evaluate(()=>{const s=E().autopic2;s.presets=[{name:'수채화',config:{...s.presets[0].config,style:'my own watercolor'}},{name:'내 그림체',config:{...s.presets[0].config,style:'mine'}}];s.library=[mk('서연','girl, short hair')];s.automatic='generate';s.style='now';});
 await load(fp);console.log('CLASH',await S.text(S.top()),await S.labels(S.top()));await S.shot('b-clash');await S.top().getByRole('button',{name:'지금 것 유지'}).click();await wait(900);console.log(await now(),(await S.toasts()).slice(-1));await S.clean();
 await load(fc);console.log('CLASH2',await S.text(S.top()));await S.top().getByRole('button',{name:'파일 것으로 바꾸기'}).click();await wait(900);console.log(await now(),(await S.toasts()).slice(-1));await S.clean();
 await load(fa);console.log('ALL',await S.text(S.top()),await S.labels(S.top()));await S.shot('b-import');await S.top().getByRole('button',{name:'전부',exact:true}).click();await wait(900);if(await p.locator('dialog[open]').count()>1)console.log('더 물음',await S.text(S.top()));console.log(await now(),(await S.toasts()).slice(-1));
 for(const f of[fp,fc,fa])fs.unlinkSync(f);
 console.log('asks',await p.evaluate(()=>asks.length),'gens',S.st.gens.length,S.log);await S.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
