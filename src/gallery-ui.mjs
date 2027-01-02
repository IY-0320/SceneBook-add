import { sceneLabel, sceneHint } from './scene-label.mjs';
import { el, button, iconButton, actionMenu, modal, inspect, confirmAction, notice, setText, setFlag, choiceChips } from './ui.mjs';
import { openViewer } from './addon/viewer.mjs'; // [add] 씬북+ 큰 그림 보기
import { shownUrl } from './lettering.mjs'; // [add]
import { plusLive } from './addon/original-view.mjs'; // [add]
import { plusPlainOf } from './addon/lettered-fallback.mjs'; // [add]
import { formatFilter, rememberFormats } from './addon/gallery-format.mjs'; // [add] 씬북+ 그림 형식 칸
import { plusCoverItem } from './addon/preset-cover.mjs'; // [add] 씬북+ 프리셋 대표 그림
import { plusPersonItem } from './addon/save-person.mjs'; // [add] 씬북+ 인물로 저장
import { openFlat } from './addon/nai-bubbles.mjs'; // [add] 씬북+ 만화의 말풍선을 막는 글 빼기
import { plusThumbNote } from './addon/preset-thumbs.mjs'; // [add] 씬북+ 완전 삭제 안내
import { tidyGallery } from './addon/tidy.mjs'; // [add] 씬북+ 갤러리 위쪽 정리
import { plusGotoPicture, plusMarkImported, plusGotoLabel } from './addon/goto-picture.mjs'; // [add] 씬북+ 원래 자리로 이동

// The server's job list is read once and reused; it is read again on request
// or after a couple of minutes. New pictures of this chat come from the chat itself.
let serverJobs=null;
const VIEWS=[['done','전체 삽화'],['fav','♥ 즐겨찾기'],['chat','이 채팅'],['hidden','숨긴 그림'],['failed','미완료']];
export async function galleryPage(page,{api,open,isCurrent,forced,previous:oldPage}/* [add] */) {
    const refresh=()=>open('gallery',true);
    const bar=el('div','ap2-gallery-toolbar'),search=el('input'),filter=el('select');
    search.type='search';search.placeholder='프롬프트 검색';search.setAttribute('aria-label','갤러리 검색');
    filter.setAttribute('aria-label','갤러리 범위');
    for(const [value,label]of VIEWS){const option=el('option','',label);option.value=value;filter.append(option);}
    const plusFormat=formatFilter(el);rememberFormats(api.chatImages()); // [add] 그림 형식 칸 (이 채팅 그림 형식 기록)
    const selectButton=button('고르기',()=>setSelecting(!selecting),false,'fa-check-double');selectButton.title='여러 장을 골라 숨기거나 삭제합니다.';selectButton.classList.add('ap2-icon-button');selectButton.setAttribute('aria-label','고르기');/* [add] 아이콘만 */
    bar.append(search,filter,plusFormat.select/* [add] */,selectButton,actionMenu([{label:'새로고침',icon:'fa-rotate-right',run:refresh},{label:'채팅 내보내기',icon:'fa-file-export',run:()=>api.exportChat()}],'더 보기',{compact:true}/* [add] 아이콘만 */));tidyGallery(page); // [add]
    // Shown while choosing: how many are chosen and what to do with them.
    const tray=el('div','ap2-gallery-tray'),trayCount=el('span','ap2-gallery-tray-count'),trayActions=el('div','ap2-actions');tray.append(trayCount,trayActions);tray.hidden=true;
    const count=el('p','ap2-muted'),list=el('div','ap2-gallery'),pager=el('div','ap2-gallery-pager');count.setAttribute('role','status');
    // Who is in the picture: the album of one person, like a character's CG collection.
    const peopleRow=el('div','ap2-gallery-people');peopleRow.hidden=true;let person='';
    page.append(bar,peopleRow,tray,count,list,pager);count.textContent='그림을 불러오는 중…';
    const scope=api.contextKey(),chatJobs=api.chatImages(),chatIds=new Set(chatJobs.map(j=>j.id));let recent=[],failure='';
    if(forced||!serverJobs||Date.now()-serverJobs.time>120000){try{serverJobs={time:Date.now(),jobs:await api.jobs()};}catch(e){failure=e.message;}}
    recent=serverJobs?.jobs??[];
    if(!isCurrent(page))return;
    if(scope!==api.contextKey()){count.textContent='채팅이 바뀌었습니다. 새로고침을 눌러 주세요.';return;}
    // Retain older images saved with this chat, even beyond the server's recent
    // 100-record window. Deduplicate regenerated images by their stable job ID.
    // The chat's copy adds what only the client knows, such as the preset and a page's panels.
    const byId=new Map(recent.map(job=>[job.id,job]));for(const job of chatJobs)byId.set(job.id,{...byId.get(job.id),...job});
    let jobs=[...byId.values()].sort((a,b)=>new Date(b.created)-new Date(a.created));
    // [add] 씬북+ 서버 목록(최근 100개)에서 밀려난 즐겨찾기 · 숨긴 그림도 그 두 화면에는 보이게 (파일 주소만 앎)
    {const known=new Set(jobs.map(job=>job.id)),lost=new Set(api.removedFiles?.()??[]),ids=[...new Set([...(api.favorites?.()??[]),...(api.settings().galleryHidden??[]),...(api.deletedJobs?.()??[])])].reverse();
    if(recent.length>=100)for(const id of ids)if(!known.has(id)&&!lost.has(id)&&/^[0-9a-f-]{36}$/i.test(id))jobs.push({id,status:'done',url:`/user/images/autopic2/${id}.png`,plusOld:true,scene:{prompt:''}});}
    const namesOf=job=>[...new Set([...(job.scene?.characters??[]),...(job.plainScene?.characters??[]),...(job.pageScene?.page?.panels??[]).flatMap(p=>p.characters??[])].map(c=>String(c?.name??'').trim()).filter(Boolean))];
    const tally=new Map();for(const job of jobs)if(job.status==='done')for(const name of namesOf(job))tally.set(name,(tally.get(name)??0)+1);
    const names=[...tally.entries()].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([name])=>name);
    // [add] 씬북+ 서버 응답을 기다리는 동안 바뀐 선택까지 같은 채팅에서만 이어받습니다.
    const kept=oldPage?.plusGalleryState?.(scope);
    if(kept){search.value=kept.query;filter.value=kept.filter;plusFormat.select.value=kept.format;person=kept.person;}
    if(person&&!names.includes(person))names.push(person);
    if(names.length>1||person){const chips=choiceChips('인물별로 보기',[['','모든 인물'],...names.map(name=>[name,name])],person,value=>{person=value;pageIndex=0;chosen.clear();render();});peopleRow.append(chips.wrap);peopleRow.hidden=false;}
    const favorites=()=>api.favorites?.()??new Set();
    const favorite=async(job,value)=>{await api.setFavorite([job.id],value);render();};
    let pageIndex=kept?.pageIndex??0,selecting=false,matches=[];const size=24,chosen=new Set(); // [add]
    page.plusGalleryState=key=>key===scope?{query:search.value,filter:filter.value,format:plusFormat.select.value,person,pageIndex,selecting,chosen}:null; // [add]
    const previous=iconButton('이전 페이지','fa-chevron-left',()=>{pageIndex--;render();}),next=iconButton('다음 페이지','fa-chevron-right',()=>{pageIndex++;render();}),pageNumber=el('span','ap2-muted');pager.append(previous,pageNumber,next);
    const ready=job=>job.status==='done'&&api.isImage(job.url);
    const hidden=()=>new Set([...(api.settings().galleryHidden??[]),...(api.deletedJobs?.()??[])]),removed=()=>new Set(api.removedFiles?.()??[]); // [add] 씬북+ 예전 숨김 기록도 함께, 파일까지 지운 그림은 빼고
    // Hiding keeps the chat and the file; deleting removes the file and takes the picture out of this chat.
    async function hide(ids,value){
        await api.hideFromGallery(ids,value);if(!value)api.restoreHidden?.(ids); // [add] 씬북+ 숨김 기록에서도 빼기
        notice(value?`갤러리에서 ${ids.length}장을 뺐습니다. 범위의 “숨긴 그림”에서 되살릴 수 있습니다.`:`${ids.length}장을 갤러리에 다시 보이게 했습니다.`);
        chosen.clear();render();
    }
    async function remove(items){
        if(!items.some(ready))return plusErase(items); // [add] 씬북+ 미완료 기록에는 지울 파일이 없음
        const inChat=items.filter(job=>chatIds.has(job.id)).length;
        if(!await confirmAction('완전히 삭제',`${items.length}장의 이미지 파일을 지웁니다.${inChat?` 지금 채팅에 들어간 ${inChat}장도 채팅에서 빠집니다.`:''} 되돌릴 수 없습니다.${plusThumbNote(items)/* [add] */}`,'완전히 삭제'))return false;
        const done=await api.deleteImages(items);
        jobs=jobs.filter(job=>!done.includes(job.id));chosen.clear();render();
        notice(done.length===items.length?`${done.length}장을 삭제했습니다.`:`${done.length}장을 삭제했습니다. ${items.length-done.length}장은 지우지 못했습니다.`,done.length!==items.length);
        return true;
    }
    async function plusErase(items){ // [add] 씬북+ 삭제: 갤러리·지금 채팅에서 빼고 파일은 남김
        if(!await confirmAction('삭제',`${items.length}장을 갤러리와 지금 채팅에서 뺍니다. 이미지 파일은 지우지 않고 남겨 둡니다.`,'삭제'))return false;
        const done=await api.hideEverywhere(items);chosen.clear();render();
        notice(`${done.hidden}장을 삭제했습니다.${done.removed?` 채팅에서 ${done.removed}장을 뺐습니다.`:''}`);return true;
    }
    function setSelecting(value,ids=[]){selecting=value;chosen.clear();for(const id of ids)chosen.add(id);/* [add] */setFlag(selectButton,'aria-pressed',value);setText(selectButton.querySelector('span'),value?'고르기 끝':'고르기');render();}
    function renderTray(){
        tray.hidden=!selecting;if(!selecting)return;
        setText(trayCount,chosen.size?`${chosen.size}장 고름`:'그림을 눌러 고르세요');
        const items=jobs.filter(job=>chosen.has(job.id)),none=!items.length;
        trayActions.replaceChildren(
            actionMenu([ /* [add] 씬북+ 고르기 메뉴로 묶음 */
                {label:'이 쪽 모두',icon:'fa-square-check',run:()=>{for(const job of matches.slice(pageIndex*size,(pageIndex+1)*size))chosen.add(job.id);render();}},
                {label:`전체 선택 (${matches.length})`,icon:'fa-check-double',run:()=>{for(const job of matches)chosen.add(job.id);render();}}, // [add] 씬북+ 모든 쪽
                {label:'선택 해제',icon:'fa-square',run:()=>{chosen.clear();render();}}, // [add]
            ],'선택'),
            filter.value==='hidden'?button('다시 보이기',()=>hide(items.map(j=>j.id),false),false,'fa-eye'):button('빼기',()=>hide(items.map(j=>j.id),true),false,'fa-eye-slash'),
            button('삭제',()=>plusErase(items),false,'fa-eraser'), // [add] 씬북+ 삭제
            button('완전 삭제',()=>remove(items),false,'fa-trash-can'),
        );
        const [,toggle,plusHide,erase]=trayActions.children;toggle.disabled=plusHide.disabled=erase.disabled=none;erase.classList.add('ap2-danger');toggle.title=filter.value==='hidden'?'갤러리에 다시 보이기':'갤러리에서만 빼기 (채팅·파일 그대로)';plusHide.title='갤러리·지금 채팅에서 빼기 (파일은 남김)';erase.title='이미지 파일까지 지우기'; // [add] 고르기 메뉴·삭제
    }
    function render(){
        const query=search.value.trim().toLocaleLowerCase(),gone=hidden(),view=filter.value,lost=removed(); // [add] lost
        matches=jobs.filter(job=>{
            if(view==='failed'?ready(job):!ready(job))return false;
            if(job.plusOld&&view!=='fav'&&view!=='hidden')return false; // [add] 씬북+
            if(view==='hidden'?!gone.has(job.id)||lost.has(job.id):gone.has(job.id))return false; // [add] 파일까지 지운 그림은 숨긴 그림에도 안 보임
            if(view==='chat'&&!chatIds.has(job.id))return false;
            if(view==='fav'&&!favorites().has(job.id))return false;
            if(person&&!namesOf(job).includes(person))return false;
            if(!plusFormat.matches(job))return false; // [add] 그림 형식
            return !query||[job.scene?.title,job.scene?.prompt,...(job.scene?.characters??[]).map(c=>c.name)].join(' ').toLocaleLowerCase().includes(query);
        });
        if(chosen.size){const visible=new Set(matches.map(job=>job.id));for(const id of chosen)if(!visible.has(id))chosen.delete(id);} /* [add] */
        const pages=Math.max(1,Math.ceil(matches.length/size));pageIndex=Math.max(0,Math.min(pageIndex,pages-1));list.replaceChildren();
        count.textContent=`${matches.length}개 · ${plusFormat.label()?`${plusFormat.label()} · `:''/* [add] */}${view==='chat'?'현재 채팅':view==='hidden'?'갤러리에서 뺀 그림':view==='fav'?'즐겨찾기':`최근 서버 기록${recent.length>=100?' 100개':''} + 현재 채팅`}${person?` · ${person}`:''}${failure?' · 서버 기록을 불러오지 못했습니다':''}`;count.title=failure;
        if(!matches.length)list.append(el('p','ap2-empty',query?'검색 결과가 없습니다.':view==='hidden'?'갤러리에서 뺀 그림이 없습니다.':view==='fav'?'즐겨찾기한 그림이 없습니다. 그림의 하트를 눌러 모아 보세요.':'표시할 그림이 없습니다.'));
        const liked=favorites();
        list.classList.toggle('is-selecting',selecting);
        for(const job of matches.slice(pageIndex*size,(pageIndex+1)*size)){
            const label=sceneLabel(job.scene),title=sceneHint(job.scene)||'삽화',isReady=ready(job);
            const card=button('',()=>{
                if(selecting){chosen.has(job.id)?chosen.delete(job.id):chosen.add(job.id);setFlag(card,'aria-pressed',chosen.has(job.id));renderTray();return;}
                if(!isReady){const {body}=modal(label||'삽화');body.append(el('p','',job.error||'결과가 아직 확정되지 않았습니다.'),button('생성 기록',()=>inspect(job)));return;}
                openGalleryViewer(job);
            });
            card.className='ap2-gallery-item';card.replaceChildren();card.title=title;card.setAttribute('aria-label',`${title} · ${selecting?'고르기':isReady?'이미지 보기':'작업 확인'}`);
            if(selecting)setFlag(card,'aria-pressed',chosen.has(job.id));
            if(isReady){const img=el('img');img.loading='lazy';img.decoding='async';img.alt='';if(view==='hidden'||job.plusOld)img.src=job.url;else plusPlainOf(plusLive(img,job),job).src=shownUrl(job);/* [add] 씬북+ 채팅 · 크게 보기와 같은 쪽 */card.append(img);if(view==='hidden'||job.plusOld)img.addEventListener('error',()=>{img.replaceWith(el('span','ap2-gallery-failed','파일 없음'));},{once:true});/* [add] 예전에 파일까지 지운 그림 */}
            else card.append(el('span','ap2-gallery-failed',job.status==='failed'?'실패':job.status==='running'?'생성 중':'확인 필요'));
            // Only a title someone wrote is shown over the picture; the prompt is the tooltip.
            if(label)card.append(el('span','ap2-gallery-title',label));
            const tick=el('span','ap2-gallery-check');tick.setAttribute('aria-hidden','true');card.append(tick);
            // The heart sits beside the card, not inside it: a button cannot hold another button.
            const cell=el('div','ap2-gallery-cell');cell.append(card);
            if(isReady&&!selecting){
                const on=liked.has(job.id),heart=el('button','ap2-gallery-heart');heart.type='button';setFlag(heart,'aria-pressed',on);heart.setAttribute('aria-label',on?'즐겨찾기에서 빼기':'즐겨찾기');heart.title=heart.getAttribute('aria-label');
                const glyph=el('i','fa-solid fa-heart');glyph.setAttribute('aria-hidden','true');heart.append(glyph);
                heart.addEventListener('click',()=>{favorite(job,!on).catch(e=>notice(e.message,true));});cell.append(heart);
            }
            list.append(cell);
        }
        previous.disabled=pageIndex===0;next.disabled=pageIndex>=pages-1;pageNumber.textContent=`${pageIndex+1} / ${pages}`;pager.hidden=pages<2;
        renderTray();
    }
    function openGalleryViewer(job){
        const ensureScope=()=>{if(scope!==api.contextKey())throw new Error('채팅이 바뀌었습니다. 갤러리를 새로고침해 주세요.');};
        // The viewer moves through the same filtered list the grid shows, page after page.
        const shown=matches.filter(ready);
        const view=openViewer({items:shown,index:Math.max(0,shown.indexOf(job)),describe:item=>({actions:item.plusOld?[]:/* [add] 씬북+ 기록이 없는 오래된 그림 */[
            {label:'삽입',icon:'fa-plus',close:true,run:()=>{ensureScope();return api.recover(item);}},
            {label:'편집',icon:'fa-sliders',close:true,run:()=>{ensureScope();plusMarkImported();/* [add] 씬북+ 최근 답변에 새로 만든다는 안내 */return api.importScene(item.pageScene??item.plainScene??openFlat(item)/* [add] 씬북+ */,item.config);}},
        ],more:[
            ...(item.plusOld?[]:[{label:plusGotoLabel(item),icon:'fa-location-crosshairs',close:true,run:()=>{ensureScope();return plusGotoPicture(item);}}]), // [add] 씬북+ 원래 자리로 이동
            favorites().has(item.id)?{label:'즐겨찾기에서 빼기',icon:'fa-heart-crack',close:true,run:()=>favorite(item,false)}:{label:'즐겨찾기',icon:'fa-heart',close:true,run:()=>favorite(item,true)},
            plusPersonItem(item), // [add] 씬북+ 인물로 저장
            plusCoverItem(item), // [add] 씬북+ 프리셋 대표 그림으로
            ...(item.plusOld?[]:[{label:'AI 검수',icon:'fa-magnifying-glass',run:()=>api.review(item)},
            {label:'생성 기록',icon:'fa-file-lines',run:()=>inspect(item)}]),
            hidden().has(item.id)?{label:'갤러리에 다시 보이기',icon:'fa-eye',close:true,run:()=>hide([item.id],false)}:{label:'갤러리에서 빼기',icon:'fa-eye-slash',close:true,run:()=>hide([item.id],true)},
            {label:'삭제 (채팅에서도 빼기)',icon:'fa-eraser',run:async()=>{if(await plusErase([item]))view.dialog.close();}}, // [add] 씬북+ 삭제
            {label:'완전히 삭제',icon:'fa-trash-can',danger:true,run:async()=>{if(await remove([item]))view.dialog.close();}},
        ]})});
    }
    for(const control of [search,filter,plusFormat.select]/* [add] */)control.addEventListener('input',()=>{pageIndex=0;chosen.clear();render();});
    if(kept?.selecting)setSelecting(true,kept.chosen);else render(); // [add] 씬북+ 선택 중이던 그림
}
