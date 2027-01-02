// 서버 1 공통: 설정 저장을 막고(시험용 실리에 흔적 없음), 올린 대표 그림은 기억 속에서만 돌려줌
const fs=require('fs');
exports.start=async()=>{
 const S=await require('./lib.cjs').open(1);const{p,st}=S;S.up=new Map();S.log=[];
 p.on('pageerror',e=>S.log.push('pageerror '+e.message));
 await p.route('**/api/settings/save',r=>r.fulfill({json:{result:'ok'}}));
 await p.route('**/api/images/upload',r=>{const d=r.request().postDataJSON(),path=`/user/images/scenebook-presets/${d.filename}.jpg`;S.up.set(path,Buffer.from(d.image,'base64'));return r.fulfill({json:{path}});});
 await p.route('**/user/images/scenebook-presets/**',r=>{const b=S.up.get(new URL(r.request().url()).pathname);return b?r.fulfill({contentType:'image/jpeg',body:b}):r.fulfill({status:404,body:''});});
 S.acc={calls:0,status:200,reply:{active:true,tier:3,trainingStepsLeft:{fixedTrainingStepsLeft:9200,purchasedTrainingSteps:1250},usage:{percent:62,isNegative:false,timeUntilNextPercent:7888}}};
 await p.route('**/api/plugins/autopic2/account',r=>{S.acc.calls++;return r.fulfill({status:S.acc.status,json:S.acc.reply});});
 await p.evaluate(async()=>{
  const E=window.E=()=>SillyTavern.getContext().extensionSettings;localStorage.removeItem('autopic2_preset_view');
  Object.assign(E(),{autopic2_preset_thumbs:{},autopic2_preset_favorites:[],autopic2_preset_folders:{},autopic2_preset_folder_favorites:[],autopic2_active_style:''});
  const {presets:_,...base}=structuredClone(E().autopic2);
  const P=[['수채화','watercolor, soft wash, pale colors'],['셀 애니','anime coloring, clean lineart, bright sky'],['연필 스케치','pencil sketch, monochrome, rough lines'],['유화','oil painting, thick brush strokes, warm light'],['밤 풍경','night, deep blue, soft glow'],['색연필','colored pencil, paper texture, gentle shading']];
  E().autopic2.presets=P.map(([name,style])=>({name,config:{...structuredClone(base),style,negative:'',look:''}}));
  window.seed=async(name,k)=>{const m=await import(X+'src/addon/preset-thumbs.mjs'),c=m.cropFrame(ART(k));document.body.append(c.wrap);await c.ready;const b=await c.read();c.wrap.remove();await m.savePresetThumb(name,b,{from:ID(900+k)});};
 });
 S.wait=t=>p.waitForTimeout(t);
 S.studio=async(tab='home')=>{if(!await p.locator('dialog.ap2-studio').count())await p.evaluate(()=>SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook'));await S.wait(700);await p.locator(`dialog.ap2-studio .ap2-nav-item[data-page="${tab}"]`).click();await S.wait(600);return p.locator(`dialog.ap2-studio .ap2-page[data-page="${tab}"]`);};
 S.top=()=>p.locator('dialog[open]').last();
 S.text=async l=>(await l.innerText()).replace(/\s*\n\s*/g,' | ');
 S.labels=l=>l.locator('button').evaluateAll(a=>a.filter(b=>b.offsetParent).map(b=>(b.innerText.trim()||'['+(b.title||b.getAttribute('aria-label'))+']').replace(/\s+/g,' ')));
 S.toasts=()=>p.evaluate(()=>window.toasts);
 S.clean=()=>p.evaluate(()=>{toastr.options.hideDuration=0;toastr.clear();document.querySelectorAll('#toast-container,.toast').forEach(x=>x.remove());document.activeElement?.blur?.();});
 return S;};
