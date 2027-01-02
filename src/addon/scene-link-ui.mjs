// 씬북+ · 같은 장면 자동 이어 그리기 화면 (59차): 시작 탭 칸, 수동 생성 줄, 기준 고치기 창, 큰 그림 보기 메뉴.
import { el, button, field, modal, notice, setText, setFlag } from '../ui.mjs';
import { host } from './host.mjs';
import { sourceKey } from '../../plugin/core.mjs';
import { LINK_KEY, LINK_READY, linkOn, linkBase, slotState, nextSpot } from './scene-link.mjs';
import { wornText } from './link-rebase.mjs';

const CSS=`
.ap2-plus-link{display:flex;flex-direction:column;gap:10px;margin:14px 0 2px;padding-top:12px;border-top:1px solid color-mix(in srgb,currentColor 14%,transparent)}
.ap2-plus-link>*,.ap2-plus-link-row>*{margin:0}
.ap2-plus-link-row{display:flex;align-items:center;gap:10px;min-width:0}
.ap2-manual .ap2-plus-link-row{margin-top:14px}
.ap2-plus-link-row[hidden],.ap2-plus-link>[hidden]{display:none}
.ap2-plus-link-pic{flex:none;width:64px;height:48px;border-radius:8px;object-fit:cover;background:color-mix(in srgb,currentColor 10%,transparent)}
.ap2-plus-link-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.ap2-plus-link-text strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ap2-plus-link-text span{font-size:.88em;opacity:.72}
.ap2-plus-link-row .ap2-button,.ap2-plus-link-row .menu_button{flex:none;margin:0;white-space:nowrap}
.ap2-plus-link-strip{display:grid;grid-auto-flow:column;grid-auto-columns:74px;gap:8px;overflow-x:auto;padding:2px 2px 8px;margin:0 0 6px}
.ap2-plus-link-strip [data-job]{position:relative;padding:0;border:2px solid transparent;border-radius:10px;background:none;cursor:pointer;line-height:0}
.ap2-plus-link-strip [data-job][aria-pressed=true]{border-color:currentColor}
.ap2-plus-link-strip [data-job] span{position:absolute;left:4px;bottom:4px;padding:3px 5px;border-radius:6px;background:#000a;color:#fff;font-size:11px;line-height:1}
.ap2-plus-link-strip .ap2-plus-link-more{width:74px;min-height:70px;margin:0;padding:4px;white-space:normal;font-size:.82em;line-height:1.3}
.ap2-plus-link-strip [hidden]{display:none}
.ap2-plus-link-strip img{width:70px;height:70px;object-fit:cover;border-radius:8px}
`;
function css(){if(document.getElementById('ap2-plus-link-css'))return;const style=el('style');style.id='ap2-plus-link-css';style.textContent=CSS;document.head.append(style);}
const ctx=()=>SillyTavern.getContext(),library=()=>host.api.visualSettings().library??[],changed=()=>document.dispatchEvent(new Event('scenebook-workflow-status'));
// 기준이 적히는 답변: 그 자리에 답변이 있으면 그 답변(다시 그릴 때도, 그다음 답변에도 쓰임), 아직 없으면 바로 앞 답변
const answer=m=>!!m&&!m.is_user&&!m.is_system;
const owner=before=>{const chat=ctx().chat??[];if(answer(chat[before]))return chat[before];for(let i=Math.min(before,chat.length)-1;i>=0;i--)if(answer(chat[i]))return chat[i];return null;};
async function save(messages){
    for(const message of messages)if(message.swipe_info?.[message.swipe_id??0])message.swipe_info[message.swipe_id??0].extra=structuredClone(message.extra);
    changed();await host.persistChat();
}
// 사용자가 정한 기준을 적습니다. value: {off:true} · {state}
async function setBase(before,value){
    const message=owner(before);if(!message)throw new Error('이어 그릴 앞 답변이 없습니다.');
    const {KEY}=host;message.extra??={};message.extra[KEY]??={schema:1,id:crypto.randomUUID(),views:{}};
    message.extra[KEY].plusBase={id:crypto.randomUUID().slice(0,8),...value};await save([message]);
}
// 자동으로: 지금 쓰이는 기준을 지웁니다. 그 앞에 정해 둔 것이 또 나오면 그것도.
async function clearBase(before){
    const {KEY}=host,chat=ctx().chat,done=[];
    for(let base=linkBase(chat,before,library());base&&(base.pinned||base.off);base=linkBase(chat,before,library())){const message=chat[base.home];delete message.extra[KEY].plusBase;done.push(message);}
    if(done.length)await save(done);
}
// 지금 보이는 답변들의 그림을 최근 것부터 하나씩. 필요한 만큼만 읽으므로 긴 채팅에서도 창이 바로 열립니다.
function* pictures(before){
    const {KEY}=host,chat=ctx().chat??[];
    for(let i=Math.min(before,chat.length-1);i>=0;i--){
        const m=chat[i],views=m?.extra?.[KEY]?.views;if(!views)continue;const view=views[sourceKey(String(m.mes??''),m.swipe_id??0)];
        for(const slot of [...(view?.slots??[])].reverse())if(!slot.deleted&&!slot.hidden&&slot.versions?.length)yield{job:slot.versions[slot.selected]??slot.versions.at(-1),view,slot,index:i};
    }
}
// 그림 번호로 채팅 전체에서 찾기(고르지 않은 버전 · 숨긴 그림도)
function findPicture(id){
    const {KEY}=host,chat=ctx().chat??[];if(!id)return null;
    for(let i=chat.length-1;i>=0;i--)for(const view of Object.values(chat[i]?.extra?.[KEY]?.views??{}))for(const slot of view?.slots??[]){const job=slot.versions?.find(v=>v.id===id);if(job)return{job,view,slot,index:i};}
    return null;
}
// 그림 → 장면 상태. AI가 적은 장면 이름이 답변 기록에 있으면 그것을 씁니다.
function pictureState({job,view,slot}){
    const scene=job.pageScene??job.plainScene??job.scene,planned=view?.draft?.find(s=>s.plusLink&&s.prompt===scene?.prompt);
    const state=slotState(slot,job,library(),planned)??{label:'',place:'',worn:{},people:(scene?.characters??[]).map(c=>c.name).filter(Boolean)};
    for(const [name,w] of Object.entries(state.worn))if(w.due){delete w.due;if(!Object.keys(w).length)delete state.worn[name];} /* 그 무렵 글에만 나온 일은 지금 기준에 안 따라옴 */
    return{...state,url:job.url,jobId:job.id};
}
const image=(url,cls='')=>{const node=el('img',cls);node.alt='';node.loading='lazy';if(url&&host.safeImagePath(url))node.src=url;return node;};

const PAGE=12;
// 기준 고치기. job을 주면 그 그림의 값으로 시작합니다.
export function openLinkEdit({before=nextSpot(ctx().chat),job=null}={}){
    css();const scope=host.api.contextKey(),now=linkBase(ctx().chat,before,library()),same=()=>{if(host.api.contextKey()!==scope)throw new Error('채팅이 바뀌었습니다. 다시 열어 주세요.');};
    if(!owner(before))throw new Error('이어 그릴 앞 답변이 없습니다.');
    let state=job?pictureState(findPicture(job.id)??{job}):now&&!now.off?structuredClone(now):{label:'',place:'',worn:{},people:[]};
    const {dialog,body}=modal('이어 그리기 기준','다음 그림이 같은 장면이면 아래 내용을 이어 씁니다. 마지막 답변을 수동으로 다시 그릴 때도 쓰입니다. AI 요청은 없습니다.');
    const strip=el('div','ap2-plus-link-strip'),form=el('div'),source=pictures(before),more=button('이전 그림 더 보기',()=>load(PAGE));more.classList.add('ap2-plus-link-more');
    const thumb=item=>{const b=el('button'),no=`#${item.index}`;b.type='button';b.dataset.job=item.job.id;b.setAttribute('aria-label',`${no} 답변의 그림을 기준으로`);b.append(image(item.job.url),el('span','',no));
        b.addEventListener('click',()=>{if(state.jobId===item.job.id)return;/* 이미 고른 그림: 고친 태그를 지우지 않음 */state=pictureState(item);draw();});return b;};
    const thumbs=()=>[...strip.querySelectorAll('[data-job]')],mark=()=>{for(const b of thumbs())b.setAttribute('aria-pressed',String(b.dataset.job===state.jobId));};
    // 이미 놓은 그림(맨 앞에 놓은 기준 그림 · 여러 곳에 쓰인 같은 그림)은 건너뜁니다. 그것만 남았으면 [더 보기]도 숨깁니다. (69차)
    const placed=new Set(),step=()=>{let item=source.next();while(!item.done&&placed.has(item.value.job.id))item=source.next();return item;};
    let next=step();const load=n=>{
        if(!next.done&&placed.has(next.value.job.id))next=step();
        for(;n>0&&!next.done;n--){placed.add(next.value.job.id);strip.insertBefore(thumb(next.value),more);next=step();}
        more.hidden=next.done;mark();
    };
    strip.append(more);
    function draw(){
        mark();form.replaceChildren();
        const label=field('장면 이름',state.label,{placeholder:'예: 비 오는 카페'});label.input.maxLength=40;label.input.addEventListener('input',()=>{state.label=label.read();});
        const place=field('배경 · 시간 · 날씨 · 소품',state.place,{multiline:true,rows:3,placeholder:'예: cafe, rain, window seat, red umbrella'});place.input.maxLength=600;place.input.addEventListener('input',()=>{state.place=place.read();});
        form.append(label.wrap,place.wrap);
        for(const name of state.people){
            const worn=field(`${name}의 옷 · 머리 모양`,state.worn[name]?.outfit??'',{multiline:true,rows:2,placeholder:(text=>text?`비워 두면 등록된 복장: ${text}`:'비워 두면 등록된 기본 복장')(wornText(library(),name,state.worn[name]?.profileId?{[name]:{profileId:state.worn[name].profileId}}:{}))});
            worn.input.addEventListener('input',()=>{const value=worn.read().trim();const {outfit:_,profileId:__,...rest}=state.worn[name]??{};if(value)state.worn[name]={...rest,outfit:value.slice(0,4000)};else if(Object.keys(rest).length)state.worn[name]=rest;else delete state.worn[name];});form.append(worn.wrap);
        }
        form.append(el('p','ap2-muted','표정 · 자세 · 구도는 이어 쓰지 않습니다. 이야기에서 옷을 벗거나 장소를 옮기면 그때부터 자동으로 바뀝니다.'));
    }
    load(PAGE);
    // 고른 그림이 처음 묶음보다 오래됐으면 맨 앞에도 놓아, 창을 열자마자 보이게 합니다.
    const chosen=state.jobId&&!thumbs().some(b=>b.dataset.job===state.jobId)?findPicture(state.jobId):null;if(chosen){placed.add(state.jobId);strip.prepend(thumb(chosen));load(0);}
    if(thumbs().length)body.append(el('p','ap2-field-label','기준 그림'),strip);body.append(form);draw();
    const picked=strip.querySelector('[aria-pressed=true]');if(picked)strip.scrollLeft=Math.max(0,picked.offsetLeft-strip.offsetLeft-strip.clientWidth/2+37);
    const footer=el('footer','ap2-footer');
    if(now?.pinned)footer.append(button('자동으로 되돌리기',async()=>{same();await clearBase(before);dialog.close();notice('이어 그릴 장면을 다시 자동으로 찾습니다.');}));
    footer.append(button('취소',()=>dialog.close()),button('기준으로 저장',async()=>{
        same();const place=state.place.trim(),label=state.label.trim();if(!place&&!Object.keys(state.worn).length)throw new Error('이어 쓸 배경이나 옷을 적어 주세요.');
        await setBase(before,{state:{label:label||place.split(',').slice(0,2).join(',').slice(0,40)||'직접 정한 장면',place,worn:state.worn,people:state.people,url:state.url??'',jobId:state.jobId??''}});
        dialog.close();notice('다음 그림부터 이 장면을 이어 그립니다.');
    },true));
    dialog.append(footer);return dialog;
}
// 큰 그림 보기 → 더 보기
export const plusLinkItem=job=>linkOn()?[{label:'이어 그리기 기준으로',icon:'fa-link',close:true,run:()=>openLinkEdit({job})}]:[];

// 지금 기준을 보여 주는 줄 + 변경 / 해제. before(): 그릴 답변의 자리
function statusRow(before){
    const row=el('div','ap2-plus-link-row'),pic=image('','ap2-plus-link-pic'),text=el('div','ap2-plus-link-text'),name=el('strong'),how=el('span');text.append(name,how);
    const edit=button('변경',()=>openLinkEdit({before:before()})),cut=button('해제',async()=>{await setBase(before(),{off:true});}),back=button('되돌리기',()=>clearBase(before()));
    row.append(pic,text,edit,cut,back);let shown='';const editText=edit.querySelector('span');
    const paint=()=>{
        const chat=ctx().chat??[],at=before(),base=owner(at)?linkBase(chat,at,library()):null,live=base&&!base.off;
        // 가까운 답변에 그림이 없어 자동 기준을 못 찾아도, 예전 그림에서 직접 고를 수 있게 (69차)
        const older=!base&&!!owner(at)&&!pictures(at-1).next().done;
        setText(name,base?.off?'연결을 끊었습니다':live?base.label:older?'가까운 답변에 그림이 없습니다':'이어 그릴 그림이 아직 없습니다');
        setText(how,base?.off?'다음 그림은 새 장면으로 시작합니다':live?(base.pinned?'직접 정한 기준':'자동 연결 중'):older?'예전 그림을 기준으로 고를 수 있습니다':'그림을 그리면 자동으로 이어집니다');
        setText(editText,older?'기준 선택':'변경');
        const url=live&&base.url&&host.safeImagePath(base.url)?base.url:'';if(url!==shown){shown=url;if(url)pic.src=url;else pic.removeAttribute('src');}
        const hide=(node,on)=>{if(node.hidden!==on)node.hidden=on;};hide(pic,!url);hide(edit,!live&&!older);hide(cut,!live);hide(back,!base?.off);return live?base:null;
    };
    return{row,paint,back};
}
// 시작 탭 → 자동 삽화 안
export function plusLinkCard(listen){
    if(!LINK_READY){const box=el('div');box.hidden=true;return{box,refresh(){}};} /* 배포판에서는 숨김 */
    css();const box=el('div','ap2-plus-link'),f=field('같은 장면 자동 이어 그리기',linkOn(),{type:'checkbox',help:'같은 장면이면 다음 답변의 그림도 배경과 옷을 이어 그립니다. 장소를 옮기면 옷만 이어지고, 다음 날이면 새로 시작합니다. 수동 생성에도 적용되고, AI 요청은 늘지 않습니다.'});
    const {row,paint}=statusRow(()=>nextSpot(ctx().chat??[])),refresh=()=>{const on=linkOn(),has=!!ctx().getCurrentChatId?.();if(f.input.checked!==on)f.input.checked=on;if(row.hidden!==(!on||!has))row.hidden=!on||!has;if(on&&has)paint();};
    f.input.addEventListener('change',()=>{const c=ctx();c.extensionSettings[LINK_KEY]=f.input.checked;c.saveSettingsDebounced();changed();refresh();});
    box.append(f.wrap,row);listen(['scenebook-workflow-status','scenebook-context-changed'],()=>{if(box.isConnected)refresh();});refresh();
    return{box,refresh};
}
// 수동 생성 창. mode가 바뀔 때 sync(mode)를 부릅니다. insert(tags): 직접 쓰기 칸에 넣기
export function plusLinkLine(index,insert){
    css();if(!linkOn())return null;
    const {row,paint,back}=statusRow(()=>index),put=button('배경 태그 넣기',()=>{const base=paint();if(base?.place)insert(base.place);});put.hidden=true;row.append(put);let mode='ai';
    const sync=next=>{mode=next??mode;const base=paint(),hide=mode==='plan'&&!base?.pinned&&back.hidden/* 저장된 장면은 직접 정한 기준만 따름 */||!base&&!row.querySelector('button:not([hidden])');if(row.hidden!==hide)row.hidden=hide;const direct=mode==='direct'&&!!base?.place;if(put.hidden===direct)put.hidden=!direct;if(direct)for(const b of row.querySelectorAll('button'))if(b!==put)b.hidden=true;};
    const on=()=>{if(row.isConnected)sync();else if(row.dataset.seen)document.removeEventListener('scenebook-workflow-status',on);};document.addEventListener('scenebook-workflow-status',on);setTimeout(()=>{row.dataset.seen='1';});
    return{row,sync};
}
