// 씬북+ · 드래그해서 고른 부분 그리기
// 캐릭터 답변의 글을 드래그해서 고르면, 고른 글 아래에 [이 부분 그리기] 버튼이 뜹니다.
// 누르면 수동 생성 창이 열리고, AI에게는 언제나 원문을 보냅니다.
//  - 원문 화면에서 고르면: 고른 글 그대로
//  - 번역문 화면에서 고르면: 번역문은 보내지 않고, 고른 문단과 짝인 원문 문단(para-align.mjs)
// 그림은 고른 부분이 끝나는 원문 문단 뒤에 붙습니다(selection-rule.mjs).
import { illustrationBlocks } from '../context.mjs';
import { sourceIndexes } from './para-align.mjs';
import { field } from '../ui.mjs';

const CSS=`
.ap2-plus-seldraw{position:fixed;z-index:9000;display:inline-flex;align-items:center;gap:7px;padding:9px 15px;border:0;border-radius:999px;
 background:#1d1d20;color:#fff;font:600 14px/1.2 system-ui,-apple-system,'Noto Sans KR',sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.28);
 cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation;white-space:nowrap}
.ap2-plus-seldraw[hidden]{display:none}
.ap2-plus-seldraw i{font-size:.95em}
`;
const MAX_TEXT=1500;
const plain=text=>String(text??'').normalize('NFC').replace(/[\s*_~`"'“”‘’「」『』]/g,'');

let button=null,picked=null,timer=0,opener=null,pressing=0;

function addButton(){
    if(button)return button;
    const style=document.createElement('style');style.id='ap2-plus-seldraw-css';style.textContent=CSS;document.head.append(style);
    button=document.createElement('button');button.type='button';button.className='ap2-plus-seldraw';button.hidden=true;
    button.innerHTML='<i class="fa-solid fa-wand-magic-sparkles"></i><span>이 부분 그리기</span>';
    button.setAttribute('aria-label','씬북 · 고른 부분 그리기');
    // 누르는 순간 글 선택이 풀리지 않게 합니다(휴대폰).
    button.addEventListener('pointerdown',e=>{e.preventDefault();pressing=Date.now();});
    button.addEventListener('mousedown',e=>e.preventDefault());
    button.addEventListener('click',()=>{
        const data=picked;hide();
        if(!data)return;
        globalThis.getSelection?.()?.removeAllRanges();
        opener?.(data.index,data);
    });
    document.body.append(button);
    return button;
}
function hide(){picked=null;if(button)button.hidden=true;}

// 지금 고른 글이 캐릭터 답변 한 곳 안에 있으면 그 내용을, 아니면 null.
export function readSelection(selection=globalThis.getSelection?.()){
    if(!selection?.rangeCount||selection.isCollapsed)return null;
    const text=selection.toString().trim();if(plain(text).length<2)return null;
    const range=selection.getRangeAt(0);
    const node=range.commonAncestorContainer,element=node.nodeType===1?node:node.parentElement;
    const content=element?.closest?.('.mes_text');const mes=content?.closest('#chat .mes');
    if(!content||!mes||mes.getAttribute('is_user')==='true'||mes.getAttribute('is_system')==='true')return null;
    const index=Number(mes.getAttribute('mesid'));
    const message=globalThis.SillyTavern?.getContext?.()?.chat?.[index];
    if(!Number.isInteger(index)||!message||message.is_user||message.is_system||!String(message.mes??'').trim())return null;
    // 그림 자리를 찾을 때와 같은 화면 문단(index.js place())
    let nodes=[...content.querySelectorAll('p')].filter(p=>!p.closest('details,pre,table,.ap2-figure'));
    if(!nodes.length)nodes=[content];
    const shown=nodes.map((p,i)=>range.intersectsNode(p)?i:-1).filter(i=>i>=0);
    if(!shown.length)return null;
    const blocks=illustrationBlocks(message.mes);
    const indexes=sourceIndexes(nodes,blocks,shown);if(!indexes.length)return null;
    // 원문 화면이면 고른 글이 원문 안에 그대로 있습니다. 아니면(번역문) 짝인 원문 문단을 보냅니다.
    const original=plain(message.mes).includes(plain(text));
    const chosen=blocks.filter(b=>indexes.includes(b.index));
    const sourceText=original?text:chosen.map(b=>String(b.content??'').trim()).join('\n\n');
    return{index,blocks:indexes,original,text:sourceText.length>MAX_TEXT?`${sourceText.slice(0,MAX_TEXT)}…`:sourceText,rect:range.getBoundingClientRect()};
}

// 그 자리에서 채팅 글 위에 떠 있는 다른 단추들(다른 확장의 [문단 재생성] 등). 없으면 빈 목록 (71차)
function covering(left,top,w,h){
    const chat=document.getElementById('chat'),found=new Set();
    for(const x of [0,.25,.5,.75,1])for(const y of [0,.5,1])for(const el of document.elementsFromPoint(left+4+(w-8)*x,top+2+(h-4)*y)){
        if(el===button||button.contains(el)||el.closest('#form_sheld'))continue; /* 입력칸 위에는 전처럼 떠도 됨 */
        if(el===document.documentElement||el.contains(chat)||chat?.contains(el))break; /* 여기부터는 채팅 글과 그 뒤 */
        found.add(el);
    }
    return[...found].map(el=>el.getBoundingClientRect());
}
// 고른 글 바로 아래. 다른 단추가 있으면 그 아래 → 오른쪽 → 왼쪽 → 고른 글 위. 빈자리가 없으면 바로 아래 그대로
function freeSpot(rect,w,h){
    const gap=30 /* 휴대폰 선택 손잡이를 피함 */,low=innerHeight-h-8,right=innerWidth-w-8,above=Math.max(8,rect.top-h-12);
    const left=Math.min(Math.max(8,rect.left+rect.width/2-w/2),right),first=rect.bottom+gap>low?above:rect.bottom+gap;
    const fits=(x,y)=>x>=8&&x<=right&&y>=8&&y<=low&&!covering(x,y,w,h).length;
    let boxes=covering(left,first,w,h);if(!boxes.length)return[left,first];
    const edge=side=>(side==='left'||side==='top'?Math.min:Math.max)(...boxes.map(b=>b[side])),sides=[edge('right')+8,edge('left')-w-8];
    for(let y=first,turn=0;turn<4&&boxes.length;turn++){y=edge('bottom')+8;if(y>low)break;boxes=covering(left,y,w,h);if(!boxes.length)return[left,y];}
    for(const x of sides)if(fits(x,first))return[x,first];
    return fits(left,above)?[left,above]:[left,first];
}
function place(rect){
    const b=addButton();b.hidden=false;
    const [left,top]=freeSpot(rect,b.offsetWidth||140,b.offsetHeight||38);
    b.style.top=`${Math.round(top)}px`;b.style.left=`${Math.round(left)}px`;
}
// 다른 확장의 단추가 늦게 뜰 수 있어 잠깐 뒤에 두 번 더 봅니다. 지금 자리가 비어 있으면 움직이지 않습니다.
let checks=[];
function recheck(){
    checks.forEach(clearTimeout);
    checks=[250,800].map(ms=>setTimeout(()=>{if(!picked||button.hidden)return;const r=button.getBoundingClientRect();if(covering(r.left,r.top,r.width,r.height).length)place(picked.rect);},ms));
}
function update(){
    let data=null;if(selectionDrawOn())try{data=readSelection();}catch{data=null;}
    // 버튼을 누르는 중에 선택이 풀려도(휴대폰) 버튼과 고른 내용은 그대로 둡니다.
    if(!data&&picked&&Date.now()-pressing<1500)return;
    if(!data||!data.rect.width&&!data.rect.height){hide();return;}
    picked=data;place(data.rect);recheck();
}
const later=()=>{clearTimeout(timer);timer=setTimeout(update,180);};

// open(index, {blocks, text, original}): index.js의 수동 생성 창을 엽니다.
export function initSelectionDraw(open){
    if(opener){opener=open;return;}
    opener=open;
    document.addEventListener('selectionchange',later);
    // 채팅을 내리면 버튼도 따라 움직입니다.
    document.addEventListener('scroll',()=>{if(picked)later();},true);
    addEventListener('resize',()=>{if(picked)later();});
}

// 설정 · 채팅에 보이는 모습: 드래그 버튼 켜고 끄기. 그림체 프리셋에 섞이지 않게 따로 저장합니다(기본 켜짐).
const ON_KEY='autopic2_selection_draw';
const stContext=()=>{try{return SillyTavern.getContext();}catch{return null;}};
export function selectionDrawOn(){return stContext()?.extensionSettings?.[ON_KEY]!==false;}
export function plusSelectionDrawToggle(place){
    const f=field('글 드래그하면 [이 부분 그리기] 버튼',selectionDrawOn(),{type:'checkbox',help:'끄면 글을 드래그해도 버튼이 뜨지 않습니다. 수동 생성은 그대로 쓸 수 있습니다.'});
    f.wrap.classList.add('ap2-plus-seldraw-toggle');
    // 프리셋 저장 목록(fields)에는 넣지 않고 바로 저장합니다.
    f.input.addEventListener('change',()=>{const c=stContext();if(!c?.extensionSettings)return;c.extensionSettings[ON_KEY]=f.input.checked;c.saveSettingsDebounced?.();if(!f.input.checked)hide();});
    place.append(f.wrap);
}
