// 분석 답 길이: 자동이면 16,000, 직접 입력 20,000이면 20,000이 나가는지, 못 읽는 답이면 고치는 법 안내가 붙는지
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/**',r=>r.request().url().includes('health')?r.fulfill({json:{version:'0.6.0',models:{},hasKey:true}}):r.fulfill({json:{}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 const once=(manual,reply)=>p.evaluate(async([manual,reply])=>{
  const orig=window.__origCtx||(window.__origCtx=SillyTavern.getContext.bind(SillyTavern));window.lengths=[];
  SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async({responseLength})=>{window.lengths.push(responseLength);return reply;};return c;};
  const c=SillyTavern.getContext();if(manual)c.extensionSettings.autopic2_analysis_length=manual;else delete c.extensionSettings.autopic2_analysis_length;
  await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
  const m=c.chat[0];m.mes='First paragraph: you wake up in a cottage.\n\nSecond paragraph: she pours the tea and smiles.';delete m.extra?.autopic2;
  c.extensionSettings.autopic2={...c.extensionSettings.autopic2,placement:'end',analysisMode:'quick',analysisLength:0};await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1200));
  document.querySelectorAll('#toast-container .toast').forEach(t=>t.remove());
  try{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenegen mode=ai');}catch{}await new Promise(r=>setTimeout(r,3000));
  return {lengths:window.lengths,toasts:[...document.querySelectorAll('#toast-container .toast-message')].map(t=>t.textContent.slice(0,260))};},[manual,reply]);
 const good=JSON.stringify({scenes:[{camera:'from side',prompt:'tea',after:1,evidence:'she pours the tea',characters:[]}]});
 console.log('자동',JSON.stringify(await once(0,good)));
 console.log('직접 20000',JSON.stringify(await once(20000,good)));
 console.log('못 읽는 답',JSON.stringify(await once(0,'I cannot do this {"scenes": [ {"camera"')));
 await p.evaluate(()=>{const c=window.__origCtx();delete c.extensionSettings.autopic2_analysis_length;c.saveSettingsDebounced();});
 console.log('errors',errs);await b.close();})();
