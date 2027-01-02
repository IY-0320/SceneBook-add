// 씬북+ · 답변 전체를 웹툰 · 만화 한 편으로 (60차): 수동 생성 카드, 구성 창, 콘티 미리보기.
// - [AI로 컷 나누기] = AI 요청 1번. 그 전후로 NovelAI에는 아무것도 보내지 않고, [N장 생성]을 눌러야 장마다 1번씩 요청합니다.
// - 콘티는 그 답변의 지금 글 · 스와이프 기록(views[..].plusEpisode)에 저장하고, 자동 삽화의 초안(draft)은 건드리지 않습니다.
import { el, button, field, modal, notice as say, segmented, confirmAction, setText } from '../ui.mjs';
import { MODELS } from '../../plugin/core.mjs';
import { PAGE_GRIDS, STRIP_HEIGHTS, pagesAllowed, compilePage } from '../comic.mjs';
import { withLook } from '../framing.mjs';
import { writeInFormat } from './regen-format.mjs';
import { talkNote } from './dialogue-fill.mjs';
import { plusAccountLine } from './account-usage.mjs';
import { plusLinkLine } from './scene-link-ui.mjs';
import { episodeLink, stateOf, linkOn } from './scene-link.mjs';
import { plusRebase } from './link-rebase.mjs';
import { countBatch } from './scene-count.mjs';
import { EPISODE_MAX, PANELS_MAX, checkEpisode, settleSpans, runs, spanOf, placeOf, pageBefore, panelSpan, spanText, beatsOf, canMove, movePanel, dropPanel, dropPerson, canSplit, splitPage, canJoin, joinPage, insertPages, splitLine, joinLine, tagChange, hasTags, swapTags, slotOfPage, pageSig, changedSince } from './episode.mjs';

const LAST='autopic2_episode',FORMATS=[['webtoon','세로 웹툰'],['manga','흑백 만화'],['comic','컬러 만화']];
const nameOf=format=>FORMATS.find(([id])=>id===format)?.[1]??format;
const CSS=`
.ap2-plus-whole{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 12px;padding:12px 14px;border:0;border-radius:var(--ap2-r,10px);background:var(--ap2-1,#8882);color:inherit;font:inherit;text-align:left;cursor:pointer}
.ap2-plus-whole>span{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.ap2-plus-whole small{font-size:.86em;opacity:.72}
.ap2-plus-ep-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px}
.ap2-plus-ep-head>*{margin:0}
.ap2-plus-ep-page{margin:0 0 10px;padding:0 14px;border-radius:var(--ap2-r,10px);background:var(--ap2-1,#8882)}
.ap2-plus-ep-page>summary{display:grid;grid-template-columns:auto 1fr auto;gap:2px 10px;align-items:center;padding:12px 0;cursor:pointer;list-style:none}
.ap2-plus-ep-page>summary::-webkit-details-marker{display:none}
.ap2-plus-ep-page>summary>i{transition:transform .15s;font-size:.8em}
.ap2-plus-ep-page[open]>summary>i{transform:rotate(90deg)}
.ap2-plus-ep-page>summary>p{grid-column:2/-1;margin:0;font-size:.88em;opacity:.75;line-height:1.5}
.ap2-plus-ep-state{font-size:.82em;opacity:.8;white-space:nowrap}
.ap2-plus-ep-source{margin:0 0 12px;padding:10px 12px;border-left:3px solid color-mix(in srgb,currentColor 30%,transparent);font-size:.9em;line-height:1.6;white-space:pre-wrap;max-height:180px;overflow:auto}
.ap2-plus-ep-panel{margin:0 0 12px;padding:12px 0 0;border-top:1px solid color-mix(in srgb,currentColor 14%,transparent)}
.ap2-plus-ep-panel h4{margin:0 0 8px;font-size:.95em}
.ap2-plus-ep-panel h4 small{font-weight:400;opacity:.7}
.ap2-plus-ep-acts{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0}
.ap2-plus-ep-acts>*{margin:0;width:auto}
.ap2-plus-ep-note{margin:0 0 10px}
.ap2-plus-ep-note .ap2-plus-ep-acts{margin-top:10px}
.ap2-plus-ep-sent{white-space:pre-wrap;word-break:break-word;font-size:.82em;line-height:1.5;max-height:220px;overflow:auto}
.ap2-plus-ep-tick{display:inline-flex;align-items:center;gap:8px;margin:4px 0 10px;font-size:.9em}
.ap2-plus-ep-tick input{margin:0}
`;
function css(){if(document.getElementById('ap2-plus-ep-css'))return;const style=el('style');style.id='ap2-plus-ep-css';style.textContent=CSS;document.head.append(style);}
const store=()=>{try{return SillyTavern.getContext();}catch{return null;}};
// 마지막에 고른 구성. 처음 값은 세로 웹툰 · AI 자동 · 자동 칸 · 답변 아래. 말풍선은 기억하지 않고 늘 그림 설정의 값으로 시작합니다(65차).
export function cleanEpisodeChoice(value){
    const v=value&&typeof value==='object'?value:{},int=(x,ok,or)=>ok.includes(x)?x:or;
    return{format:int(v.format,FORMATS.map(([id])=>id),'webtoon'),count:int(v.count,[0,1,2,3,4,5,6],0),panelCount:int(v.panelCount,[0,2,3,4],0),bubbles:v.bubbles===true,placement:int(v.placement,['end','auto'],'end')};
}
// 분석하는 사이 다른 채팅에 가면 받은 콘티를 여기 두었다가, 그 답변에서 다시 열 때 씁니다(새로고침하면 사라짐).
const kept=new Map(),keyOf=target=>`${target.scope}|${target.id}|${target.key}`;
// 콘티가 바뀌면 이 답변의 열린 미리보기에 알립니다: 같은 콘티면 다시 그리고, 예전 콘티면 저장하지 않고 닫습니다.
const CHANGED='scenebook-plus-episode',tell=(target,plan)=>document.dispatchEvent(new CustomEvent(CHANGED,{detail:{key:keyOf(target),plan}}));

// 수동 생성 창의 카드
export function wholeCard(open){
    css();const card=el('button','ap2-plus-whole'),icon=el('i','fa-solid fa-table-columns'),text=el('span');card.type='button';text.append(el('strong','','답변 전체 그리기'),el('small','','처음부터 끝까지 한 편의 세로 웹툰 · 만화로'));
    card.append(icon,text,el('i','fa-solid fa-chevron-right'));card.addEventListener('click',()=>{try{const r=open();r?.catch?.(e=>say(e.message,true));}catch(e){say(e.message,true);}});return card;
}
export function openEpisode(deps){
    css();const {target,viewState}=deps,view=viewState(target),late=kept.get(keyOf(target));
    if(late){kept.delete(keyOf(target));if(late.plan)view.plusEpisode=late.plan;else if(view.plusEpisode?.id===late.id)insertPages(view.plusEpisode,late.pages);tell(target,view.plusEpisode);void deps.saveMessage(target).catch(e=>say(e.message,true));}
    return view.plusEpisode?.pages?.length?storyboard(deps,view.plusEpisode):setup(deps);
}
const blocksOf=deps=>deps.target.snapshot.blocks,alive=deps=>{if(!deps.current(deps.target))throw new Error('대상 답변이 바뀌었습니다. 그 답변에서 다시 열어 주세요.');};

// ---- AI에 콘티 부탁하기 (누를 때마다 1번) ----
async function ask(deps,choice,{from=1,to=blocksOf(deps).at(-1).index,count=choice.count,base=null,part=''}={}){
    alive(deps);const {target}=deps,own={...target,config:target.config};
    const linked=episodeLink(target.config,store().chat,deps.index,base); /* 이어 그리기를 꺼도 한 편 안에서는 이어짐 */
    const config={...target.config,plusLink:linked,plusSelection:undefined,placement:'end',basePlacement:undefined,analysisMode:'quick'/* 약속한 AI 요청 1번만 */,fixedScenes:0,maxScenes:count||EPISODE_MAX,panelCount:choice.panelCount,speechBubbles:choice.bubbles,plusEpisode:{count,from,to}};
    const plan={...cleanEpisodeChoice(choice),id:crypto.randomUUID(),pages:[]},build=scenes=>{for(const scene of scenes){if(scene.page?.panels?.length)plan.pages.push(scene);}plan.pages.forEach((page,i)=>{page.plusEp={id:plan.id,no:i+1};});return plan;};
    own.plusEpisodeKeep=scenes=>{if(!build(scenes).pages.length)return false;kept.set(keyOf(target),part?{id:part,pages:plan.pages}:{plan});return true;};
    const scenes=await writeInFormat({target:own,config,want:choice.format,analyze:deps.analyze,notice:deps.notice});
    return build(scenes);
}

// ---- 구성 창 ----
function setup(deps,from=null){
    css();const {target}=deps,blocks=blocksOf(deps),choice=cleanEpisodeChoice(from??{...store().extensionSettings[LAST],bubbles:target.config.speechBubbles===true}),allowed=pagesAllowed(target.config);
    const {dialog,body}=modal('답변 전체 그리기',`본문 ${blocks.length}문단을 처음부터 끝까지 한 편으로 나눕니다.`);
    const row=(title,node)=>{const box=el('div','ap2-quick-shape');box.append(el('span','',title),node);body.append(box);return box;};
    body.append(el('blockquote','ap2-excerpt',blocks.map(b=>b.content).join('\n').slice(0,240)));
    if(!allowed)body.append(el('p','ap2-note ap2-warning','만화 · 웹툰은 NovelAI V5 모델에서만 그릴 수 있습니다. 그림 설정이나 프리셋에서 V5 모델을 골라 주세요.'));
    const help=el('p','ap2-muted'),sync=()=>{help.textContent=choice.count?`그림을 정확히 ${choice.count}장으로 나눕니다. 긴 글도 결말까지 ${choice.count}장 안에 담습니다.`:`글의 분량과 장면 전환을 보고 AI가 1~${EPISODE_MAX}장으로 나눕니다.`;};
    row('그림 형식',segmented('그림 형식',FORMATS,choice.format,v=>{choice.format=v;}).wrap);
    row('그릴 장수',segmented('그릴 장수',[['0','AI 자동'],...Array.from({length:EPISODE_MAX},(_,i)=>[String(i+1),`${i+1}장`])],String(choice.count),v=>{choice.count=Number(v);sync();}).wrap);body.append(help);sync();
    row('장당 칸',segmented('장당 칸',[['0',`자동 2~${PANELS_MAX}칸`],['2','2칸'],['3','3칸'],['4','4칸']],String(choice.panelCount),v=>{choice.panelCount=Number(v);}).wrap);
    row('놓는 자리',segmented('놓는 자리',[['end','답변 아래 이어서'],['auto','문단 뒤']],choice.placement,v=>{choice.placement=v;}).wrap);
    const bubbles=field('말풍선에 대사 넣기',choice.bubbles,{type:'checkbox',help:`AI가 답변의 중요한 대사를 골라 말풍선에 넣습니다. 여기서 바꾸면 이 한 편에만 적용됩니다. 대사는 씬북이 써넣기: ${target.config.bubbleLettering===false?'꺼짐':'켜짐'}(그림 설정)`});bubbles.input.addEventListener('change',()=>{choice.bubbles=bubbles.read();});body.append(bubbles.wrap);
    const link=plusLinkLine(deps.index,()=>{});if(link){body.append(link.row);link.sync('ai');}
    const footer=el('footer','ap2-footer'),saved=deps.viewState(target).plusEpisode;
    if(saved?.pages?.length)footer.append(button('저장된 콘티',()=>{dialog.close();return storyboard(deps,saved);}));
    const go=button('AI로 컷 나누기',async()=>{
        if(saved?.pages?.length&&!await confirmAction('콘티 다시 만들기','저장된 콘티를 새 콘티로 바꿀까요? 이미 그린 그림은 채팅에 그대로 남습니다.','새로 만들기'))return;
        const c=store();const {bubbles:_,...last}=choice;c.extensionSettings[LAST]=last;c.saveSettingsDebounced();
        const plan=await ask(deps,choice);if(!plan.pages.length)throw new Error('AI가 콘티를 쓰지 못했습니다. 그림은 그리지 않았습니다. 다시 누르면 AI에 새로 요청합니다.');
        await adopt(deps,plan,()=>dialog.close());
    },true,'fa-wand-magic-sparkles');go.disabled=!allowed;
    body.append(el('p','ap2-muted','AI 요청 1번을 씁니다. 콘티를 확인하고 생성을 누르기 전에는 그림을 그리지 않습니다(안라스 0).'));
    footer.append(go);dialog.append(footer);return dialog;
}

// 새 콘티를 저장하고 그 미리보기만 열어 둡니다.
async function adopt(deps,plan,ready=()=>{}){alive(deps);deps.viewState(deps.target).plusEpisode=plan;await deps.saveMessage(deps.target);tell(deps.target,plan);ready();return storyboard(deps,plan);}

// ---- 콘티 미리보기 ----
// 공통 배경을 비우면 첫 칸의 글로(AI가 비웠을 때와 같게)
const commonOf=page=>String(page.prompt??'').trim()||page.page.layout||page.page.panels[0].text;
function storyboard(deps,plan){
    css();const {target}=deps,blocks=blocksOf(deps),view=()=>deps.viewState(target),{dialog,body}=modal('콘티 미리보기',`본문 ${blocks.length}문단`);dialog.classList.add('ap2-plus-episode');
    const skip=new Set(),open=new Set();let dirty=false;
    const config=()=>({...target.config,plusSelection:undefined,plusLink:undefined,basePlacement:undefined,placement:plan.placement,pageFormat:plan.format,speechBubbles:plan.bubbles});
    const keep=async()=>{
        alive(deps);const now=view().plusEpisode;if(now&&now.id!==plan.id){dirty=false;throw new Error('이 답변의 콘티가 새것으로 바뀌었습니다. 답변 전체 그리기를 다시 열어 주세요.');}
        delete plan.textChanged;view().plusEpisode=plan;await deps.saveMessage(target);dirty=false;
    };
    const head=el('div','ap2-plus-ep-head'),title=el('strong');head.append(title,button('구성 변경',async()=>{if(dirty)await keep();dialog.close();return setup(deps,plan);},false,'fa-sliders'));
    const report=el('div'),list=el('div'),count=el('p','ap2-muted');count.setAttribute('role','status');body.append(head,report,list,count);
    const footer=el('footer','ap2-footer'),draft=button('초안 저장',async()=>{await keep();say('콘티를 저장했습니다. 이 답변의 수동 생성 → 답변 전체 그리기에서 다시 열 수 있습니다.');},false,'fa-floppy-disk'),make=button('생성',()=>generate(),true,'fa-wand-magic-sparkles');
    footer.append(draft,make);dialog.append(footer);
    const itemOf=page=>deps.queue.items.findLast(x=>x.plusEp?.id===plan.id&&x.plusEp.no===page.plusEp.no&&x.message===target.message),busy=page=>['waiting','running'].includes(itemOf(page)?.state);
    const stale=page=>{const slot=slotOfPage(view(),plan,page);return!!slot&&changedSince(plan,page,slot);},drawn=page=>!!slotOfPage(view(),plan,page)&&!stale(page);
    const stateText=page=>{const item=itemOf(page);return item?.state==='running'?'그리는 중':item?.state==='waiting'?'차례 기다리는 중':drawn(page)?'그림 있음':stale(page)?'고침 · 다시 생성 필요':item?.state==='failed'&&!item.cancelled?'실패 · 다시 생성':'';};
    // 콘티를 만든 뒤에 기준을 직접 정했으면, 아직 안 그린 장이 이어받은 옷만 그 기준에 맞춥니다(고친 칸은 그대로 · AI 요청 없음).
    if(linkOn()){const made=plusRebase(plan.pages,episodeLink(target.config,store().chat,deps.index),target.config.library,{chat:store().chat,index:deps.index,playerMode:target.config.playerMode,keep:page=>drawn(page)||stale(page)||busy(page)});if(made.plusPinned){plan.pages.splice(0,plan.pages.length,...made);dirty=true;/* 옷이 그대로여도 어느 기준인지는 적음 */if(made.plusChanged)say('안 그린 장의 옷을 직접 정한 기준에 맞췄습니다(AI 요청 없음).');}}
    const pending=()=>plan.pages.filter(page=>!drawn(page)&&!busy(page)),todo=()=>pending().filter(page=>!skip.has(page.plusEp.no));
    const change=()=>{dirty=true;},free=(...pages)=>{if(pages.some(page=>page&&busy(page)))throw new Error('그리는 중이거나 차례를 기다리는 장입니다. 끝난 뒤에 고쳐 주세요.');};
    // 장 구성이 바뀌면 목록을 다시 그리고, 글자만 고치면 위 요약만 둡니다.
    const redraw=()=>{change();draw();};

    async function again(text,run){if(!await confirmAction('AI에 다시 부탁하기',`${text} AI 요청 1번을 씁니다. 그림은 아직 그리지 않습니다.${plan.pages.some(page=>slotOfPage(view(),plan,page))?' 이미 그린 그림은 채팅에 그대로 남습니다.':''}`,'부탁하기'))return;await run();if(dialog.open)draw();}
    const replan=()=>async()=>{const next=await ask(deps,plan);if(!next.pages.length)throw new Error('AI가 콘티를 쓰지 못했습니다. 지금 콘티는 그대로입니다.');await adopt(deps,next);};
    const addRange=(from,to)=>async()=>{const before=pageBefore(plan,from),next=await ask(deps,plan,{from,to,count:0,base:before?{...stateOf(before,target.config.library),seen:from-1}:null,part:plan.id});if(!next.pages.length)throw new Error('AI가 빠진 문단의 콘티를 쓰지 못했습니다. 지금 콘티는 그대로입니다.');
        const now=dialog.open?plan:view().plusEpisode;if(now?.id!==plan.id)throw new Error('그사이 콘티가 새것으로 바뀌어, 새로 나눈 장을 넣지 않았습니다.');insertPages(now,next.pages);alive(deps);view().plusEpisode=now;await deps.saveMessage(target);tell(target,now);if(!dialog.open)say('빠진 문단을 새 장으로 넣었습니다.');};
    function drawReport(){
        const check=checkEpisode(plan,blocks,MODELS[target.config.model].characters);report.replaceChildren();
        setText(title,`${nameOf(plan.format)} · ${plan.pages.length}장 ${check.panels}칸`);
        report.append(el('p','ap2-muted',`${check.total}문단 중 ${check.covered}문단 반영${check.unsure.length?` · ${check.unsure.length}문단 확인 필요`:''} · 총 ${check.panels}칸. 뜻까지 잘 담겼는지는 각 장을 펼쳐 원문과 나란히 확인해 주세요.`));
        const talk=talkNote(plan,blocks);if(talk)report.append(el('p','ap2-muted',talk)); /* 대사는 가볍게만 알림(65차) */
        const note=(text,...acts)=>{const box=el('div','ap2-note ap2-warning ap2-plus-ep-note');box.append(el('div','',text));if(acts.length){const row=el('div','ap2-plus-ep-acts');row.append(...acts);box.append(row);}report.append(box);};
        if(check.short)note(`${plan.count}장을 골랐는데 지금 ${plan.pages.length}장입니다. 장을 펼쳐 ${check.short>0?'둘로 나누거나':'앞 장과 합치거나'}, 아래에서 고르세요.`,button('다시 구성',()=>again(`${plan.count}장에 맞춰 처음부터 다시 나눕니다.`,replan())),button(`${plan.pages.length}장으로 그리기`,()=>{plan.count=0;redraw();}));
        if(check.missing.length){
            const parts=runs(check.missing),label=parts.map(x=>spanText(x)).join(', '),acts=[button('전체 다시 구성',()=>again(plan.count?`${plan.count}장 안에 빠진 문단까지 담아 다시 나눕니다.`:'빠진 문단까지 담아 처음부터 다시 나눕니다.',replan()))];
            if(!plan.count)acts.unshift(button(parts[0][1]===blocks.at(-1).index&&parts.length===1?'이어서 더 나누기':`${spanText(parts[0])}만 나누기`,()=>again(`${spanText(parts[0])}을 새 장으로 나눠 넣습니다.`,addRange(...parts[0]))));
            note(`콘티에 안 들어간 문단이 있습니다: ${label}`,...acts);
        }
        if(check.unsure.length)note(`${runs(check.unsure).map(x=>spanText(x)).join(', ')}은 확인이 필요합니다. AI가 칸마다 문단을 적지 않아, 이 문단들이 지금 남은 칸에 다 들어 있는지 알 수 없습니다. 장을 펼쳐 원문과 견줘 보고, 빠진 내용은 남은 칸에 적거나 다시 구성하세요.`,button('확인했어요',()=>{settleSpans(plan);redraw();}),button('전체 다시 구성',()=>again('빠진 문단까지 담아 처음부터 다시 나눕니다.',replan())));
        if(plan.textChanged)note('콘티를 만든 뒤 답변이 바뀌었습니다. 칸 내용이 지금 글과 맞는지 확인해 주세요.');
        const lone=(view()?.slots??[]).filter(x=>x.episode?.id===plan.id&&!x.deleted&&x.versions?.length&&!plan.pages.some(page=>page.plusEp.no===x.episode.no)).length;if(lone)note(`지금 콘티에 없는 장의 그림 ${lone}장이 채팅에 남아 있습니다. 필요 없으면 채팅에서 지워 주세요.`);
        if(check.notes.length)note(check.notes.join('\n'));
        const planned=todo().length,left=pending().length,locked=!!check.short,done=plan.pages.length-left;
        make.disabled=locked||!planned;make.lastChild.textContent=locked?'장수 확인 필요':planned?`${planned}장 생성`:plan.pages.some(busy)?'그리는 중':'모두 그림';
        setText(count,`그림 요청 ${planned}회${planned<left?` · 고르지 않은 ${left-planned}장은 나중에 그릴 수 있습니다`:''}${done?` · 이미 그렸거나 그리는 중 ${done}장`:''}`);
    }
    function draw(){drawReport();list.replaceChildren(...plan.pages.map(pageBox));}
    function pageBox(page,at){
        const box=el('details','ap2-plus-ep-page'),head=el('summary'),beats=el('p','',beatsOf(page)),state=el('span','ap2-plus-ep-state',stateText(page)),no=page.plusEp.no;box.dataset.no=no;box.dataset.busy=String(busy(page));
        head.append(el('i','fa-solid fa-chevron-right'),el('strong','',`${at+1}장 · ${spanText(spanOf(page),page)} · ${page.page.panels.length}칸`),state,beats);box.append(head);
        const fill=()=>{if(box.childElementCount>1)return;box.append(pageBody(page,at,()=>setText(beats,beatsOf(page))));};
        box.addEventListener('toggle',()=>{if(box.open){open.add(no);fill();}else open.delete(no);});if(open.has(no)){box.open=true;fill();}
        return box;
    }
    // 바꾼 태그가 뒤 칸에도 있으면 한 번에 바꿀지 묻습니다.
    function offerLater(holder,before,after,places,label){
        holder.querySelector('.ap2-plus-ep-later')?.remove();const diff=tagChange(before,after);if(!diff)return;const same=places().filter(x=>hasTags(x.get(),diff));if(!same.length)return;
        const b=button(`뒤의 ${same.length}곳 ${label}도 '${diff.gone.join(', ')}' → '${diff.come.join(', ')}'`.slice(0,160),()=>{free(...plan.pages);for(const x of same)x.set(swapTags(x.get(),diff));redraw();});b.classList.add('ap2-plus-ep-later');holder.append(b);
    }
    function pageBody(page,at,beats){
        const node=el('div'),spans=page.plusSpan?.panels??[],span=spanOf(page);
        const locked=busy(page);if(locked)node.append(el('p','ap2-muted','그리는 중에는 고칠 수 없습니다. 그림이 끝나면 고칠 수 있습니다.'));
        if(!drawn(page)&&!locked&&plan.pages.length>1){const tick=el('label','ap2-plus-ep-tick'),input=el('input');input.type='checkbox';input.checked=!skip.has(page.plusEp.no);input.addEventListener('change',()=>{if(input.checked)skip.delete(page.plusEp.no);else skip.add(page.plusEp.no);drawReport();});tick.append(input,el('span','','이 장도 생성'));node.append(tick);}
        if(span)node.append(el('div','ap2-plus-ep-source',blocks.filter(b=>b.index>=span[0]&&b.index<=span[1]).map(b=>`${b.index}. ${b.content}`).join('\n\n')));
        const common=field('공통 배경 · 시간 · 빛',page.prompt,{multiline:true,rows:2}),commonBox=el('div');commonBox.append(common.wrap);let was=page.prompt;
        common.input.addEventListener('input',()=>{page.prompt=common.read();change();});
        common.input.addEventListener('change',()=>{offerLater(commonBox,was,page.prompt,()=>plan.pages.slice(at+1).map(p=>({get:()=>p.prompt,set:v=>{p.prompt=v;}})),'배경');was=page.prompt;});node.append(commonBox);
        if(plan.format!=='webtoon'&&PAGE_GRIDS[page.page.panels.length]){const grids=PAGE_GRIDS[page.page.panels.length],grid=field('칸 배치',grids.some(([id])=>id===page.page.grid)?page.page.grid:grids[0][0],{choices:grids.map(([id,label])=>[id,label])});grid.input.addEventListener('change',()=>{page.page.grid=grid.read();change();});node.append(grid.wrap);}
        page.page.panels.forEach((panel,i)=>{
            const info=spans[i],card=el('section','ap2-plus-ep-panel'),h=el('h4','',`${i+1}칸${info?.beat?` · ${info.beat}`:''} `);h.append(el('small','',panelSpan(info)));card.append(h);
            if(info?.quote&&!info.sure)card.append(el('p','ap2-muted',`AI가 적은 근거를 원문에서 찾지 못했습니다: “${info.quote.slice(0,80)}”`));
            const text=field('구도 · 행동',panel.text,{multiline:true,rows:3});text.input.addEventListener('input',()=>{panel.text=text.read().slice(0,1500);change();beats();});card.append(text.wrap);
            if(plan.format==='webtoon'){const height=field('칸 높이',panel.height??'medium',{choices:STRIP_HEIGHTS});height.input.addEventListener('change',()=>{panel.height=height.read();change();});card.append(height.wrap);}
            (panel.characters??[]).forEach((person,k)=>{
                const part=splitLine(person.prompt),box=el('div'),name=person.name||'이름 없는 인물',write=()=>{person.prompt=joinLine(part.tags,part.line,part.voice).slice(0,8000);change();};let old=part.tags;
                const tags=field(`${name} · 태그`,part.tags,{multiline:true,rows:3});tags.input.addEventListener('input',()=>{part.tags=tags.read();write();});
                tags.input.addEventListener('change',()=>{const later=()=>plan.pages.flatMap((p,pi)=>p.page.panels.flatMap((x,xi)=>pi>at||pi===at&&xi>i?(x.characters??[]).filter(c=>c.name&&c.name===person.name):[])).map(c=>({get:()=>splitLine(c.prompt).tags,set:v=>{const own=splitLine(c.prompt);c.prompt=joinLine(v,own.line,own.voice);}}));offerLater(box,old,part.tags,later,name);old=part.tags;});box.append(tags.wrap);
                if(plan.bubbles||part.line){const line=field(`${name} · 대사`,part.line,{placeholder:'비워 두면 말풍선 없음'});line.input.addEventListener('input',()=>{part.line=line.read();write();});box.append(line.wrap);}
                const out=button(`${name} 빼기`,()=>{free(page);dropPerson(page,i,k);redraw();});const row=el('div','ap2-plus-ep-acts');row.append(out);box.append(row);card.append(box);
            });
            const acts=el('div','ap2-plus-ep-acts');
            if(i===0&&canMove(plan,at,-1))acts.append(button('앞 장으로 옮기기',()=>{free(page,plan.pages[at-1]);movePanel(plan,at,-1);redraw();},false,'fa-arrow-up'));
            if(i===page.page.panels.length-1&&canMove(plan,at,1))acts.append(button('뒤 장으로 옮기기',()=>{free(page,plan.pages[at+1]);movePanel(plan,at,1);redraw();},false,'fa-arrow-down'));
            if(page.page.panels.length>1)acts.append(button('칸 삭제',async()=>{free(page);if(!await confirmAction('칸 삭제',`${at+1}장의 ${i+1}칸을 콘티에서 뺄까요?`))return;dropPanel(page,i);redraw();},false,'fa-trash-can'));
            if(acts.childElementCount)card.append(acts);node.append(card);
        });
        const uc=field('이 장에서만 제외 (UC)',page.negative??'',{multiline:true,rows:2});uc.input.addEventListener('input',()=>{page.negative=uc.read();change();});node.append(uc.wrap);
        const sent=el('details'),sentText=el('div','ap2-plus-ep-sent');sent.append(el('summary','','NovelAI에 보낼 내용 보기'),sentText);
        sent.addEventListener('toggle',()=>{if(!sent.open)return;const c=withLook(config(),target.config.look??''),made=compilePage({...page,prompt:commonOf(page),pageFormat:plan.format,bubbles:plan.bubbles},c);sentText.textContent=[`[프롬프트] ${made.scene.prompt}`,...made.scene.characters.map((x,i)=>`[인물 ${i+1}] ${x.prompt}`),`[UC] ${made.scene.negative}`].join('\n\n');});node.append(sent);
        const acts=el('div','ap2-plus-ep-acts');
        if(canSplit(page))acts.append(button('이 장을 둘로 나누기',()=>{free(page);splitPage(plan,at);redraw();}));
        if(canJoin(plan,at))acts.append(button('앞 장과 합치기',()=>{free(page,plan.pages[at-1]);joinPage(plan,at);redraw();}));
        if(slotOfPage(view(),plan,page))acts.append(button('이 장만 다시 생성 (그림 1장)',()=>redo(page),false,'fa-rotate-right'));
        node.append(acts);if(locked)for(const x of node.querySelectorAll('input,textarea,select'))x.disabled=true;return node;
    }
    // ---- 그리기: 장마다 NovelAI 요청 1번, 앞 장부터 차례로 ----
    function sceneOf(page,more={}){
        const no=page.plusEp.no,sig=pageSig(plan,page),block=blocks.find(b=>b.index===(placeOf(page)??blocks.at(-1).index))??blocks.at(-1);
        return{...structuredClone(page),prompt:commonOf(page),after:block.index,evidence:String(block.content??'').replace(/\s+/g,' ').trim().slice(0,200),pageFormat:plan.format,bubbles:plan.bubbles,plusEp:{id:plan.id,no,sig},plusKey:`ep-${plan.id}-${no}`,
            // 실패한 카드의 [다시 그리기]: 그사이 콘티에서 이 장을 고쳤으면 고친 장면
            plusFresh:now=>{const saved=deps.viewState(now,false)?.plusEpisode,own=saved?.id===plan.id?saved.pages.find(x=>x.plusEp?.no===no):null;if(!own||pageSig(saved,own)===sig)return null;return sceneOf(own);},...more};
    }
    // 결과를 못 받은 장은 서버에 이미 그려져 있는지부터 봅니다(고친 장은 새로 그림).
    async function order(pages){
        const batch=pages.length>1?{plusBatch:countBatch(pages.length)}:{},own={...target,plusPicked:'',automaticCandidate:null,config:config()};
        const list=pages.map((page,i)=>{const old=itemOf(page),lost=['failed','cancelled'].includes(old?.state)&&old.plusLost&&old.plusEp.sig===pageSig(plan,page)?{plusTry:old.plusLost}:{};return{scene:sceneOf(page,{...batch,plusAt:i,...lost}),slotId:slotOfPage(view(),plan,page)?.id??null,old};});
        const send=async(items,slotId)=>{await deps.enqueue({...own},items.map(x=>x.scene),slotId);for(const {old} of items)if(old?.state==='failed')old.dismissed=true;};
        if(list.every(x=>!x.slotId))return send(list,null);
        for(const item of list)await send([item],item.slotId); /* 고친 장은 원래 그림 자리에 새 버전으로 */
    }
    async function generate(){
        alive(deps);const pages=todo();if(!pages.length)return;if(checkEpisode(plan,blocks).short)throw new Error('고른 장수와 콘티의 장수가 다릅니다.');
        await keep();await order(pages);dialog.close();
    }
    async function redo(page){free(page);if(!slotOfPage(view(),plan,page))throw new Error('이 장의 그림을 찾지 못했습니다.');await keep();await order([page]);draw();}
    // 그리는 동안 열어 두면 상태만 새로 씁니다(고치던 칸은 그대로).
    // 장마다 상태 글. 하나라도 바뀌었으면 true
    const paint=()=>{let moved=false;for(const box of list.children){const page=plan.pages.find(x=>String(x.plusEp.no)===box.dataset.no),node=box.querySelector('.ap2-plus-ep-state');if(page&&node.textContent!==stateText(page)){node.textContent=stateText(page);moved=true;}}return moved;};
    for(const name of ['input','change'])list.addEventListener(name,()=>{if(paint())drawReport();}); /* 그린 장을 고치면 생성 버튼의 장수도 바로 */
    const onStatus=()=>{
        if(!dialog.isConnected)return off();
        // 잠금이 풀리거나 걸린 장만 새로 만듭니다(글을 쓰는 중인 장은 그대로).
        const at=document.activeElement?.closest?.('input,textarea,select');
        for(const box of [...list.children]){const i=plan.pages.findIndex(x=>String(x.plusEp.no)===box.dataset.no),page=plan.pages[i];if(page&&box.dataset.busy!==String(busy(page))&&!(at&&box.contains(at)))box.replaceWith(pageBox(page,i));}
        paint();drawReport();
    };
    const onChanged=({detail})=>{if(detail.key!==keyOf(target))return;if(detail.plan===plan){if(dialog.open)draw();}else{dirty=false;dialog.close();}};
    const off=()=>{document.removeEventListener('scenebook-workflow-status',onStatus);document.removeEventListener(CHANGED,onChanged);};
    document.addEventListener('scenebook-workflow-status',onStatus);document.addEventListener(CHANGED,onChanged);
    // 고친 내용은 닫을 때 저장합니다. 그사이 답변이 바뀌었으면 저장할 곳이 없습니다.
    dialog.addEventListener('close',()=>{off();if(dirty)void keep().catch(e=>say(`콘티를 저장하지 못했습니다 · ${e.message}`,true));});
    draw();plusAccountLine(footer,{model:()=>target.config.model,pictures:()=>todo().length});return dialog;
}
