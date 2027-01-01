// 씬북+ · 안라스 잔액과 V5 남은 할당량 (54차)
// 기존 서버 조회(/account)만 씁니다. 그림 생성 · AI 요청은 없습니다.
// NovelAI는 V5 할당량을 횟수가 아니라 퍼센트로 알려 줍니다: usage.percent = 남은 %, isNegative = 다 씀,
// timeUntilNextPercent = 1% 차는 데 걸리는 초(다음 1%까지 남은 시간이 아니라 속도). purchasedPercent = 따로 산 추가 사용량 %.
// Opus가 아닌 계정에도 percent=100이 오므로, 켜져 있는 Opus 구독인지 확인될 때만 보여 줍니다 (63차).
// 조회는 이 표시가 화면에 보일 때만 합니다(실리를 켤 때나 숨은 탭에서는 요청하지 않음).
import { MODELS } from '../../plugin/core.mjs';
import { el, button, iconButton, modal, setText, setFlag } from '../ui.mjs';
import { host } from './host.mjs';

const STALE=180000,RETRY=60000,SETTLE=1500,OPUS=3;
const TIERS={0:'없음',1:'Tablet',2:'Scroll',3:'Opus'};
const state={value:null,at:0,error:'',tried:0,dirty:false,loading:null,turn:0};
const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;

// 서버 응답을 화면에 쓸 값으로. 없는 값은 0으로 지어내지 않고 null로 둡니다.
export function readAccount(data){
    const steps=data?.trainingStepsLeft,fixed=num(steps?.fixedTrainingStepsLeft),bought=num(steps?.purchasedTrainingSteps),plain=num(steps);
    const known=[fixed,bought].filter(v=>v!==null),anlas=plain??(known.length?known.reduce((a,b)=>a+b,0):null);
    const active=typeof data?.active==='boolean'?data.active:null,tier=num(data?.tier),usage=data?.usage,percent=num(usage?.percent);
    let v5;const extra=Math.max(0,num(usage?.purchasedPercent)??0);
    if(active===false||tier!==null&&tier<OPUS)v5={kind:'plan'};
    else if(active!==true||tier===null)v5={kind:'plan?'}; /* 구독을 모르면 단정하지 않음 */
    else if(percent===null&&usage?.isNegative!==true)v5={kind:'unknown'};
    else if(usage.isNegative===true)v5={kind:'empty',percent:0,extra,rate:num(usage.timeUntilNextPercent)};
    else v5={kind:'left',percent:Math.max(0,percent),extra,rate:num(usage.timeUntilNextPercent)};
    return{active,tier,fixed,bought,anlas,partial:plain===null&&known.length===1,v5};
}
const count=n=>Math.floor(n).toLocaleString('ko-KR');
const anlasText=v=>v.anlas===null?'확인 불가':v.partial?`${count(v.anlas)} 이상`:v.anlas<=0?'0 (소진)':count(v.anlas);
const percentText=v5=>v5.kind==='empty'?'소진':v5.percent>0&&v5.percent<1||v5.percent===0?'1% 미만':`${Math.floor(v5.percent)}%`;
const extraText=v5=>`${Math.floor(v5.extra)}%`;
const v5Text=v5=>v5.kind==='plan?'?'V5 확인 불가':v5.kind==='unknown'?'V5 조회 미지원':v5.kind==='empty'?v5.extra>0?`V5 추가분 ${extraText(v5)} 남음`:'V5 할당량 소진':`V5 ${percentText(v5)} 남음${v5.extra>0?` · 추가분 ${extraText(v5)}`:''}`;
function ago(at){
    const min=Math.floor((Date.now()-at)/60000);
    return min<1?'방금 전':min<60?`${min}분 전`:new Date(at).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'});
}
function span(seconds){
    const hours=Math.round(seconds/3600);
    return hours<1?'1시간 안':hours<24?`약 ${hours}시간`:`약 ${Math.floor(hours/24)}일${hours%24?` ${hours%24}시간`:''}`;
}

const views=new Set();
const paintAll=()=>{for(const view of views){if(view.seen&&!view.node.isConnected){views.delete(view);watcher?.unobserve(view.node);}else view.paint();}};
const watcher=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries)for(const view of views)if(view.node===entry.target){view.seen=true;view.on=entry.isIntersecting;if(view.on){view.paint();fresh();}}
}):null;
function show(node,paint){views.add({node,paint,on:false,seen:false});watcher?.observe(node);paint();}
const onScreen=()=>[...views].some(view=>view.on&&view.node.isConnected);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&onScreen())fresh();});

// 오래됐거나 그림을 그린 뒤일 때만 다시 읽습니다. 실패하면 1분 동안은 스스로 다시 묻지 않습니다.
function fresh(){
    if(state.error&&Date.now()-state.tried<RETRY)return;
    if(!state.value||state.dirty||Date.now()-state.at>STALE)void load();
}
// 여러 화면이 함께 요청해도 조회는 한 번만. 도중에 키가 바뀌면 늦게 온 옛 계정 응답은 버립니다.
function load(){
    if(state.loading)return state.loading;
    const turn=state.turn;state.dirty=false;state.tried=Date.now();
    const work=(async()=>{
        try{const data=await host.account();if(turn!==state.turn)return;state.value=readAccount(data);state.at=Date.now();state.error='';}
        catch(e){if(turn!==state.turn)return;state.error=e.message||'계정 상태를 조회하지 못했습니다.';}
        finally{if(turn===state.turn){state.loading=null;paintAll();if(state.dirty&&onScreen())later();}}
    })();
    state.loading=work;paintAll();return work;
}
let timer=0;
function later(){clearTimeout(timer);timer=setTimeout(()=>{if(host.queueBusy?.())return; /* 남은 그림이 있으면 마지막 장이 끝난 뒤 한 번만 */if(onScreen())void load();},SETTLE);}
// 그림 한 장이 끝났을 때(실패 포함). 화면에 안 보이면 표시만 해 두고, 다음에 보일 때 읽습니다.
export function plusAnlasSpent(){state.dirty=true;state.error='';later();}
// NovelAI 키를 바꾸거나 지웠을 때: 이전 계정의 숫자를 바로 버립니다.
export function plusWatchKey(ctx){
    const changed=key=>{
        if(typeof key==='string'&&key!=='api_key_novel')return;
        state.turn++;Object.assign(state,{value:null,at:0,error:'',tried:0,dirty:false,loading:null});paintAll();if(onScreen())void load();
    };
    for(const name of ['SECRET_WRITTEN','SECRET_DELETED','SECRET_ROTATED','SECRET_EDITED'])if(ctx.eventTypes[name])ctx.eventSource.on(ctx.eventTypes[name],changed);
}

function lineText({v5=true,pictures=0}={}){
    const value=state.value;
    if(!value)return state.loading?'잔액 확인 중…':state.error?/키를 먼저/.test(state.error)?'NovelAI 키를 저장하면 잔액이 보입니다':'잔액 확인 불가':'안라스 · V5 잔여량';
    const parts=[`안라스 ${anlasText(value)}`];
    if(v5&&value.v5.kind!=='plan')parts.push(v5Text(value.v5));
    if(pictures>1)parts.unshift(`이번 ${pictures}장`);
    if(state.error)parts.push(`${ago(state.at)} 값 · 갱신 실패`);
    return parts.join(' · ');
}
function bar(options={}){
    const wrap=el('div','ap2-plus-account'),text=el('span','ap2-plus-account-text'),icon=el('i','fa-solid fa-coins');icon.setAttribute('aria-hidden','true');
    const open=button('',openAccount);open.className='ap2-plus-account-open';open.replaceChildren(icon,text);open.title='계정 사용량 자세히';
    const again=iconButton('잔액 새로고침','fa-rotate-right',()=>load());again.classList.add('ap2-plus-account-again');
    wrap.append(open,again);
    const paint=()=>{
        const line=lineText({v5:options.model?MODELS[options.model()]?.family===5:true,pictures:options.pictures?.()??0});
        setText(text,line);setFlag(wrap,'data-state',state.loading?'loading':state.error?'error':'ready');
        setFlag(open,'aria-label',`${line} · 계정 사용량 자세히`);
    };
    show(wrap,paint);return{wrap,paint};
}
// 시작 탭(확장 칸 포함)의 자동 삽화 위
export const plusAccountBar=()=>bar().wrap;
// 그림을 만드는 창의 아래 버튼 바로 위. V4.5로 그릴 때는 V5 할당량을 빼고 보여 줍니다.
export function plusAccountLine(footer,options={}){
    const {wrap,paint}=bar({model:()=>host.settings().model,...options});wrap.classList.add('ap2-plus-account-line');footer.before(wrap);
    /* 장면 수나 고른 프리셋의 모델이 바뀌면 글도 바뀜 (프리셋 창을 닫으면 focusin) */
    for(const name of ['click','focusin'])footer.parentElement.addEventListener(name,()=>setTimeout(()=>{if(wrap.isConnected)paint();}));
}

export function openAccount(){
    const {dialog,body}=modal('계정 사용량');dialog.classList.add('ap2-compact','ap2-plus-usage');
    const row=(name,value)=>{const line=el('div','ap2-plus-usage-row');line.append(el('span','',name),el('strong','',value));return line;};
    const box=(title,big,...rest)=>{const node=el('section','ap2-section ap2-plus-usage-box');node.append(el('h3','',title),el('p','ap2-plus-usage-big',big),...rest);return node;};
    const content=el('div'),when=el('p','ap2-muted');when.setAttribute('role','status');
    const again=button('새로고침',()=>load(),false,'fa-rotate-right'),footer=el('footer','ap2-footer ap2-editor-footer ap2-plus-usage-footer');footer.append(when,again);
    body.append(content);dialog.append(footer);
    const paint=()=>{
        const value=state.value;content.replaceChildren();
        setText(when,state.loading?'확인 중…':state.error?`${value?`마지막 확인 ${ago(state.at)} · `:''}갱신 실패`:value?`마지막 확인 ${ago(state.at)}`:'');
        if(state.error)content.append(el('p','ap2-note',/키를 먼저/.test(state.error)?'NovelAI 키가 없습니다. SillyTavern의 API 연결에서 NovelAI를 고르고 키를 저장하세요.':state.error));
        if(!value){if(!state.error)content.append(el('p','ap2-empty','계정 정보를 확인하고 있습니다.'));return;}
        const v5=value.v5,plan=value.active===false?'비활성':value.tier===null?'확인 불가':TIERS[value.tier]??`등급 ${value.tier}`;
        content.append(box('안라스 잔액',anlasText(value),row('구독분',value.fixed===null?'확인 불가':count(value.fixed)),row('구매분',value.bought===null?'확인 불가':count(value.bought)),row('구독',plan)));
        if(v5.kind==='plan')content.append(box('V5 남은 할당량','해당 없음',el('p','ap2-muted','V5 무료 할당량은 Opus 구독에만 있습니다.')));
        else if(v5.kind==='plan?')content.append(box('V5 남은 할당량','확인 불가',el('p','ap2-muted','Opus 구독인지 확인하지 못해 할당량을 보여 주지 않습니다. NovelAI 사이트의 이미지 생성 화면에서 확인해 주세요.')));
        else if(v5.kind==='unknown')content.append(box('V5 남은 할당량','조회 미지원',el('p','ap2-muted','NovelAI가 V5 할당량을 알려 주지 않았습니다. NovelAI 사이트의 이미지 생성 화면에서 확인해 주세요.')));
        else{
            const meter=el('div','ap2-plus-usage-meter'),fill=el('span'),rate=v5.rate>0?v5.rate:0,notes=[];
            fill.style.width=`${Math.min(100,v5.percent)}%`;meter.append(fill);meter.setAttribute('role','img');meter.setAttribute('aria-label',`V5 할당량 ${percentText(v5)}`);
            if(rate)notes.push(row('차는 속도',`하루 약 ${(86400/rate).toFixed(1).replace(/\.0$/,'')}%`));
            if(v5.percent>=100)notes.push(row('상태','가득 참'));
            else if(rate&&v5.kind==='left')notes.push(row('가득 찰 때까지',span((100-v5.percent)*rate)));
            if(v5.extra>0)notes.push(row('추가로 산 사용량',`${extraText(v5)} 남음`));
            content.append(box('V5 남은 할당량',percentText(v5),meter,...notes,el('p','ap2-muted',v5.kind==='empty'&&!v5.extra?'지금 V5로 그리면 안라스가 쓰입니다. 시간이 지나면 다시 찹니다.':'NovelAI는 횟수 대신 퍼센트로 알려 줍니다. V4.5에는 이 할당량이 쓰이지 않습니다.')));
        }
    };
    show(content,paint);if(!state.loading&&(state.error||!state.value||Date.now()-state.at>5000))void load();
    return dialog;
}
