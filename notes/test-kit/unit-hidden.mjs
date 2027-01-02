// 이어 그리기를 숨긴 판에서 옷이 맞는지 (AI · 안라스 없음). node notes/test-kit/unit-hidden.mjs   LINK_READY가 무엇이든 끔(false)으로 저장된 상태에서 봄
import { L, I, C, cfg0, read, LIB } from './rebase-kit.mjs';
globalThis.SillyTavern={getContext:()=>({extensionSettings:{autopic2_scene_link:false},name1:'나리',chat:[]})};
let bad=0,n=0;const ok=(name,pass,more='')=>{n++;if(!pass){bad++;console.log('FAIL',name,typeof more==='string'?more:JSON.stringify(more));}};
const panels=(...list)=>list.map(([text,...cast])=>({text,characters:cast.map(([name,outfit,action='smiling'])=>({name,...(outfit?{outfit}:{}),action:`girl, ${action}`}))}));
const wear=s=>s.page?s.page.panels.map(p=>p.characters.map(c=>c.prompt).join(' | ')):s.characters.map(c=>c.prompt).join(' | '),chat=mes=>[{is_user:false,name:'서연',mes,swipe_id:0,extra:{}}];
// 1) 답변 끝에서 바뀐 옷이 앞 장에 오지 않음 (자동 = injectedScenes, 수동 = analyze 순서)
const COAT='서연은 눈을 맞으며 검은 코트 차림으로 기다렸다.\n\n민준이 달려왔다.\n\n둘은 카페로 들어가 자리에 앉았다.\n\n서연은 코트를 벗어 의자에 걸었다.',PJ='서연은 교실에서 책을 읽었다.\n\n서연은 집까지 걸었다.\n\n서연은 저녁을 먹었다.\n\n한참 뒤 서연은 잠옷으로 갈아입었다.',COATJ='ソヨンは雪の中、黒いコート姿で待っていた。\n\nミンジュンが走ってきた。\n\n二人はカフェに入って座った。\n\nソヨンはコートを脱いで椅子に掛けた。';
for(const format of ['comic','manga','webtoon'])for(const placement of ['end','inline','auto'])for(const [way,go] of [['자동',(c,mes,x)=>I.injectedScenes({scenes:structuredClone(x)},mes,L.plusLinked(c,chat(mes),0),{onInvalid:e=>ok('읽기 오류',false,e)})],['수동',(c,mes,x)=>read(L.plusLinked(c,chat(mes),0),mes,x)]]){
 const c={...cfg0,speechBubbles:false,pageFormat:format,placement,library:[...LIB,{id:'j',name:'ソヨン',appearance:'girl, black hair',outfit:'school uniform',profiles:[]}]},tag=`${way} ${format} ${placement}`;
 for(const [mes,name] of [[COAT,'서연'],[COATJ,'ソヨン']]){const s=go(c,mes,[{prompt:'snow street',panels:panels(['a',[name,'school uniform, black coat']],['b',[name,'school uniform, black coat']])},{prompt:'cafe',panels:panels(['c',[name,'school uniform, black coat']],['d',[name,'school uniform']])}]).map(wear);ok(`${tag} ${name}: 첫 장은 두 칸 모두 코트`,s[0].every(x=>/black coat/.test(x)),s);ok(`${tag} ${name}: 마지막 칸은 벗음`,!/black coat/.test(s[1][1]),s);}
 const p=go(c,PJ,[1,2,3].map(i=>({prompt:`scene ${i}`,panels:panels(['a',['서연','school uniform']],['b',['서연',i===3?'pajamas':'school uniform']])}))).map(wear);ok(`${tag}: 잠옷은 셋째 장에서만`,p.slice(0,2).flat().every(x=>/school uniform/.test(x)&&!/pajamas/.test(x))&&/pajamas/.test(p[2][1]),p);
}
// 2) 형식을 바꾸거나 재분석할 때 그림에 있던 옷을 지킴
const MES='서연이 창가에 앉아 차를 마셨다.\n\n"좋은 아침." 서연이 웃었다.',base={title:'',prompt:'1girl, room',camera:'',negative:'',after:1,evidence:''};
const old=(prompt,extra={})=>({...base,characters:[{id:'a',name:'서연',prompt,x:.5,y:.5,negative:'',...extra}]}),again=(scene,outfit,o={},name='서연',appearance='')=>{const comic=o.format!=='single';return wear(read(L.plusLinked({...cfg0,speechBubbles:false,pageFormat:comic?'comic':'single'},chat(MES),0),MES,[comic?{prompt:'room',after:1,panels:[{text:'a',characters:[{name,outfit,appearance,action:'girl, sitting'}]},{text:'b',characters:[{name,outfit,appearance,action:'girl, smiling'}]}]}:{prompt:'room',after:1,characters:[{name,outfit,appearance,action:'girl, sitting'}]}],{existing:[scene],direction:o.direction??''})[0]);};
const all=(x,re)=>[x].flat().every(v=>re.test(v)),made=(outfit,mes=MES)=>read(L.plusLinked({...cfg0,pageFormat:'single'},chat(mes),0),mes,[{prompt:'room',after:1,characters:[{name:'서연',...(outfit?{outfit}:{}),action:'girl, smiling'}]}])[0],edit=(s,f)=>{const x=structuredClone(s);x.characters[0].prompt=f(x.characters[0].prompt);return x;},strip=s=>{const x=structuredClone(s);for(const c of x.characters)if(c.plusLook)delete c.plusLook.said;return x;};
for(const format of ['comic','single']){const o={format};
 ok(`${format} 1.6.3 그림의 옷`,all(again(old('girl, black hair, blue dress, smiling'),'blue dress',o),/blue dress/));
 ok(`${format} 1.6.3 그림: AI가 옷을 안 적어도`,all(again(old('girl, black hair, blue dress, smiling'),'',o),/blue dress/));
 ok(`${format} 1.6.3 그림: AI가 등록한 옷으로 되돌리려 해도`,all(again(old('girl, black hair, blue dress, smiling'),'school uniform',o),/blue dress/));
 ok(`${format} 1.6.3 모르는 낱말의 옷`,all(again(old('girl, black hair, zorblax wrap thing, smiling'),'zorblax wrap thing',o),/zorblax/));
 ok(`${format} 1.6.3 등록한 옷 그대로`,all(again(old('girl, black hair, school uniform, smiling'),'red gown',o),/school uniform/));
 for(const [kind,f] of [['기록 있음',x=>x],['기록 없음',strip]]){
  const s=f(made(''));ok(`${format} ${kind}: 안 고친 그림`,all(again(s,'red gown',o),/school uniform/)&&!all(again(s,'red gown',o),/red gown/));
  ok(`${format} ${kind}: 직접 바꾼 옷`,all(again(edit(s,p=>p.replace('school uniform','red dress')),'red dress',o),/red dress/));ok(`${format} ${kind}: 직접 바꾼 옷, 옛 옷은 안 남음`,!all(again(edit(s,p=>p.replace('school uniform','red dress')),'school uniform',o),/school uniform/));
  ok(`${format} ${kind}: 더한 목도리`,all(again(edit(s,p=>p.replace('school uniform','school uniform, red scarf')),'school uniform, red scarf',o),/school uniform.*red scarf/));
  const d=f(made('blue dress'));ok(`${format} ${kind}: AI가 정한 옷`,all(again(d,'blue dress',o),/blue dress/));ok(`${format} ${kind}: 표정만 고침`,all(again(edit(d,p=>p.replace('smiling','crying')),'blue dress',o),/blue dress/));}
 ok(`${format} 지시를 적으면 지시대로`,all(again(made(''),'green kimono',{...o,direction:'초록 기모노로'}),/green kimono/));
 ok(`${format} 등록 안 한 사람의 1.6.3 그림`,all(again({...base,characters:[{name:'하나',prompt:'girl, ponytail, blue dress, smiling',x:.5,y:.5,negative:''}]},'blue dress',o,'하나','girl, ponytail'),/ponytail, blue dress/));}
// 3) 두 번 이어서 고침: 고친 그림을 다시 형식만 바꿔도
{let s=read(L.plusLinked({...cfg0,pageFormat:'single'},chat(MES),0),MES,[{prompt:'room',after:1,characters:[{name:'서연',outfit:'red dress',action:'girl, sitting'}]}],{existing:[edit(made(''),p=>p.replace('school uniform','red dress'))]})[0];s=edit(s,p=>p.replace('red dress','white robe'));ok('두 번째로 고친 옷도',all(again(s,'white robe',{}),/white robe/));}
// 4) 만화 한 장 → 삽화 · 만화: 칸의 옷
{const s=read(L.plusLinked({...cfg0,pageFormat:'comic'},chat(MES),0),MES,[{prompt:'room',panels:panels(['a',['서연','blue dress']],['b',['서연','blue dress']])}])[0];ok('만화 재분석',all(again(s,'blue dress',{}),/blue dress/),again(s,'blue dress',{}));const e=structuredClone(s);for(const p of e.page.panels)p.characters[0].prompt=p.characters[0].prompt.replace('blue dress','pink yukata');ok('칸마다 고친 옷',all(again(e,'pink yukata',{}),/pink yukata/),again(e,'pink yukata',{}));const o=structuredClone(s);for(const p of o.page.panels)delete p.characters[0].plusLook;ok('1.6.3 만화',all(again(o,'blue dress',{}),/blue dress/),again(o,'blue dress',{}));}
console.log(bad?`FAIL ${bad} / ${n}`:`PASS ${n}`);process.exit(bad?1:0);
