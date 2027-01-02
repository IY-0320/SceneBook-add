// '이전 설정' 기록 줄이기(70차): 무작위로 바꿔 가며 저장 · 새로고침 · 예전 버전 기록을 섞어도 꺼낸 기록이 원래와 같은지. node unit-history.mjs
import { preserveSettings, settingsHistory, initializeSettings, settingsSnapshot } from '../../src/settings.mjs';
import { packHistory, openHistory } from '../../src/addon/settings-history.mjs';
let pass=0,bad=0;const ok=(name,x,more='')=>{x?pass++:(bad++,console.log('FAIL',name,more));};
let seed=7;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n;},copy=x=>JSON.parse(JSON.stringify(x)),text=x=>JSON.stringify(x);
// 열쇠 순서와 상관없이 견줌
const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x;
const person=i=>({id:'p'+i,name:'인물'+i,appearance:'girl, '+rnd(9),outfit:'',negative:'',player:false,profiles:[]});
const list=n=>Array.from({length:n},(_,i)=>person(i));
for(let round=0;round<60;round++){
    let store={},now=1e6;const truth=[];
    const value={steps:20,library:list(3),characterVisuals:{},presets:[{name:'a',config:{steps:1}}]};
    preserveSettings(store,copy(value),{now});
    for(let i=0;i<25;i++){
        const before=copy(settingsSnapshot(store.autopic2));
        for(let k=rnd(3);k>=0;k--)switch(rnd(8)){
            case 0:value.steps++;break;case 1:value.library=[...value.library,person(20+i)];break;case 2:value.library=value.library.slice(1);break;
            case 3:value.characterVisuals={...value.characterVisuals,['b'+rnd(5)]:{library:list(1+rnd(4)),world:''}};break;
            case 4:{const {['b'+rnd(5)]:_,...rest}=value.characterVisuals;value.characterVisuals=rest;break;}
            case 5:value.characterVisuals={};break;case 6:value.presets=[...value.presets,{name:'x'+i,config:{}}];break;case 7:value.library=[];}
        const changed=text(before)!==text(settingsSnapshot({...store.autopic2,...value}));now+=rnd(4)?61000:10;
        const size=store.scenebookSettingsHistory?.length??0,last=store.scenebookSettingsHistory?.[0]?.time??-1e9;
        preserveSettings(store,copy(value),{now});
        if(changed&&(!size||now-last>60000)){truth.unshift({time:now,settings:before});truth.length=Math.min(truth.length,10);}
        if(!rnd(4))store=copy(store); /* 새로고침 */
        if(!rnd(6))store.scenebookSettingsHistory=store.scenebookSettingsHistory&&openHistory(store.scenebookSettingsHistory).map(copy); /* 줄이지 않은 예전 기록 */
        if(!rnd(5))initializeSettings(store),value.placement=store.autopic2.placement;
        const got=settingsHistory(store).filter(x=>truth.some(t=>t.time===x.time));
        for(const t of truth){const g=got.find(x=>x.time===t.time);if(!g)continue;
            const {presets:a,...x}=g.settings,{presets:b,...y}=t.settings;
            ok('인물 · 설정 그대로',text(sorted(x.library))===text(sorted(y.library))&&text(sorted(x.characterVisuals))===text(sorted(y.characterVisuals))&&x.steps===y.steps,text([x,y]).slice(0,400));
            ok('프리셋 그대로이거나, 오래돼 뺐다고 적음',g.presetsKept===false?a===undefined:text(a)===text(b));}
        ok('꺼낸 기록에는 줄인 표시가 안 남음',settingsHistory(store).every(x=>!('people' in x)));
    }
    ok('기록은 10개까지',store.scenebookSettingsHistory.length<=10);
}
// 크기: 인물 60명 + 봇 10개(61명씩), 설정만 11번 바꿈
{
    const big=(n,k)=>Array.from({length:n},(_,i)=>({...person(i),id:k+i,appearance:'girl, black hair, blue eyes, '.repeat(8),outfit:'school uniform, white shirt, '.repeat(6)})),store={};
    const base={steps:1,presets:[],library:big(60,'a'),characterVisuals:Object.fromEntries(Array.from({length:10},(_,b)=>['bot'+b,{library:big(61,'b'+b)}]))};
    for(let i=0;i<12;i++)preserveSettings(store,{...base,steps:i},{now:i*61000});
    const now=text(store.autopic2).length,all=text(store.scenebookSettingsHistory).length;console.log(`지금 설정 ${(now/1e3).toFixed(0)}KB · 기록 10개 ${(all/1e3).toFixed(0)}KB`);ok('기록 10개가 지금 설정의 1.2배 안',all<now*1.2);
    const plain=openHistory(store.scenebookSettingsHistory),old=text(plain).length;const fresh={autopic2:copy(store.autopic2),scenebookSettingsHistory:copy(plain)};initializeSettings(fresh);ok('예전 기록은 시작할 때 줄임',text(fresh.scenebookSettingsHistory).length<old/5,[text(fresh.scenebookSettingsHistory).length,old]);/* 처음 시작할 때 '업데이트 전' 기록이 하나 더 생김 */ok('줄여도 내용은 같음',text(sorted(openHistory(fresh.scenebookSettingsHistory).slice(1)))===text(sorted(copy(plain).slice(0,9))));
    // people을 모르는 예전 버전이 그대로 읽어도 인물 칸이 '없음'일 뿐, 빈 목록으로 보이지 않음
    ok('예전 버전에서 복구해도 인물을 지우지 않음',store.scenebookSettingsHistory.slice(1).every(x=>x.settings.characterVisuals===undefined&&x.settings.library===undefined));
}
ok('빈 기록 · 망가진 기록',text(packHistory([]))==='[]'&&openHistory([{time:1},{time:2,settings:{steps:1},people:{library:true}}]).length===2);
console.log(bad?`FAIL ${bad} / ${pass+bad}`:`PASS ${pass}`);process.exit(bad?1:0);
