// 씬북+ · 프리셋 대표 그림(썸네일): 저장 · 자리 맞추기 · 사진 보기 카드
// 사용자가 고른 자리만 작은 JPG로 다시 그려 실리의 내 이미지 폴더(user/images/scenebook-presets)에 둡니다.
//  · 원본 PNG와 그 안의 생성 정보는 저장하지 않습니다(화면에 다시 그린 그림이라 남지 않음).
//  · 설정에는 파일 경로만 적습니다: extensionSettings.autopic2_preset_thumbs = {프리셋 이름: {path, from}} (from: 원래 그림 번호)
//  · 같은 계정이면 PC와 휴대폰이 같은 파일을 봅니다. 설정 내보내기 파일에는 넣지 않습니다(backup.mjs 목록에 없음).
// 사진은 프리셋 고르기 창(preset-picker.mjs)의 '사진' 보기에서만 보입니다.
import { el, button, iconButton, modal, confirmAction, notice } from '../ui.mjs';
import { host } from './host.mjs';

export const THUMB_KEY='autopic2_preset_thumbs';
const FOLDER='scenebook-presets',WIDTH=480,HEIGHT=640;
const stContext=()=>{try{return SillyTavern.getContext();}catch{return null;}};
const safePath=path=>typeof path==='string'&&/^\/?user\/images\/scenebook-presets\/[\w-]+\.jpg$/i.test(path);

export function presetThumbs(){
    const value=stContext()?.extensionSettings?.[THUMB_KEY],map=new Map();
    if(value&&typeof value==='object'&&!Array.isArray(value))for(const [name,item]of Object.entries(value))if(safePath(item?.path))map.set(name,{path:item.path,from:typeof item.from==='string'?item.from:''});
    return map;
}
function write(map){const c=stContext();if(!c?.extensionSettings)return;c.extensionSettings[THUMB_KEY]=Object.fromEntries(map);c.saveSettingsDebounced?.();}
// 안 쓰게 된 파일 지우기. 설정이 저장될 때까지 기다린 뒤, 그사이 되돌려져 다시 쓰이면 지우지 않습니다.
function release(path,wait=6000){
    if(!safePath(path))return;
    setTimeout(()=>{
        if([...presetThumbs().values()].some(item=>item.path===path))return;
        const c=stContext();if(!c)return;
        fetch('/api/images/delete',{method:'POST',headers:c.getRequestHeaders(),body:JSON.stringify({path:path.replace(/^\//,'')})}).catch(()=>{});
    },wait);
}
// 올리는 중인 대표 그림. 끝나는 차례와 상관없이 나중에 고른 것이 남고, 그사이 프리셋 이름을 바꾸면 따라가고, 지우거나 빼면 버립니다 (63차).
const uploads=new Set(),applied=new Map();let turns=0;
export function renamePresetThumb(from,to){
    if(from!==to){for(const up of uploads)if(up.name===to)up.gone=true;else if(up.name===from)up.name=to;if(applied.has(from))applied.set(to,applied.get(from));applied.delete(from);}
    const map=presetThumbs(),item=map.get(from);if(!item||from===to)return;
    const old=map.get(to);map.delete(from);map.set(to,item);write(map);if(old)release(old.path);
}
// 프리셋 저장이 거절되어 기록을 되돌릴 때, 올리는 중인 그림의 이름도 되돌리는 함수를 돌려줍니다.
export function holdUploads(){
    const was=[...uploads].map(up=>[up,up.name,up.gone]),done=[...applied];
    return()=>{for(const [up,name,gone]of was){up.name=name;up.gone=gone;}applied.clear();for(const [name,turn]of done)applied.set(name,turn);};
}
export function dropPresetThumbs(names){
    names=[...names];for(const up of uploads)if(names.includes(up.name))up.gone=true;
    const map=presetThumbs(),gone=[];for(const name of names){const item=map.get(name);if(item){gone.push(item.path);map.delete(name);}}
    if(!gone.length)return 0;write(map);for(const path of gone)release(path);return gone.length;
}
// blob: cropFrame의 read() 결과, from: 원래 그림 번호, exists(지금 이름): 저장하는 동안 프리셋이 없어지지 않았는지
// 돌려주는 값: 넣었으면 true, 그사이 더 나중에 고른 그림이 이미 들어갔거나 대표 그림을 뺐으면 false.
export async function savePresetThumb(name,blob,options={}){
    const up={name,turn:++turns,gone:false};uploads.add(up);
    try{return await upload(up,blob,options);}finally{uploads.delete(up);}
}
async function upload(up,blob,{from='',exists=()=>true}){
    const c=stContext(),data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]??'');reader.onerror=()=>reject(new Error('대표 그림을 읽지 못했습니다.'));reader.readAsDataURL(blob);});
    const response=await fetch('/api/images/upload',{method:'POST',headers:c.getRequestHeaders(),body:JSON.stringify({image:data,format:'jpg',ch_name:FOLDER,filename:crypto.randomUUID()})}).catch(()=>null);
    if(!response?.ok)throw new Error('대표 그림을 저장하지 못했습니다. 연결을 확인하고 다시 시도하세요.');
    const path=String((await response.json().catch(()=>null))?.path??'').replaceAll('\\','/');
    if(!safePath(path))throw new Error('저장된 대표 그림의 경로를 확인할 수 없습니다.');
    const name=up.name;
    if(!exists(name)){release(path,0);throw new Error('프리셋이 없어졌습니다. 다시 골라 주세요.');}
    if(up.gone||(applied.get(name)??0)>up.turn){release(path,0);return false;}
    const map=presetThumbs(),old=map.get(name);map.set(name,{path,from});applied.set(name,up.turn);write(map);if(old&&old.path!==path)release(old.path);return true;
}
// 원본을 완전히 지울 때 확인 창에 덧붙이는 말. 해당하는 그림이 없으면 ''.
export function plusThumbNote(jobs){
    const ids=new Set((jobs??[]).map(job=>job?.id).filter(Boolean)),names=[...presetThumbs()].filter(([,item])=>ids.has(item.from)).map(([name])=>name);
    return names.length?` 프리셋 대표 그림(${names.slice(0,3).join(', ')}${names.length>3?` 외 ${names.length-3}개`:''})은 따로 저장되어 그대로 남습니다.`:'';
}

const CSS=`
.ap2-plus-crop{display:flex;flex-direction:column;align-items:center;gap:8px}
.ap2-plus-crop[hidden]{display:none}
.ap2-plus-crop-box{position:relative;width:min(210px,56vw,max(105px,calc((100dvh - 200px)*.75)));aspect-ratio:3/4;overflow:hidden;border-radius:14px;background:var(--ap2-2);touch-action:none;cursor:grab}
.ap2-plus-crop-box:active{cursor:grabbing}
.ap2-plus-crop-box img{position:absolute;left:0;top:0;max-width:none!important;max-height:none!important;margin:0;border-radius:0;background:#fff;user-select:none;-webkit-user-drag:none;pointer-events:none}
.ap2-plus-crop-zoom{display:flex;align-items:center;gap:10px;width:min(260px,70vw)}
.ap2-plus-crop-zoom input{flex:1;min-width:0}
.ap2-plus-picker-list[data-view=photo]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:max-content;gap:10px;align-content:start}
.ap2-plus-picker-list[data-view=photo]>*{grid-column:1/-1}
.ap2-plus-picker-list[data-view=photo]>.ap2-plus-photo-card{grid-column:auto}
@media (min-width:651px){.ap2-plus-picker-list[data-view=photo]{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}}
.ap2-plus-photo-card{position:relative;min-width:0;border-radius:14px;background:var(--ap2-1);overflow:hidden}
.ap2-plus-photo-card[data-current=true]::after,.ap2-plus-photo-card:has(.ap2-plus-photo-main:focus-visible)::after{content:'';position:absolute;inset:0;border:2px solid var(--ap2-fg);border-radius:14px;pointer-events:none}
.ap2-plus-photo-main{all:unset;box-sizing:border-box;display:flex;flex-direction:column;width:100%;cursor:pointer}
.ap2-plus-photo-frame{position:relative;display:block;width:100%;aspect-ratio:3/4;overflow:hidden;background:var(--ap2-2)}
.ap2-plus-photo-frame>img{display:block;width:100%;height:100%;object-fit:cover;margin:0;border-radius:0}
.ap2-plus-photo-none{position:absolute;inset:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:7;overflow:hidden;box-sizing:border-box;margin:46px 12px 12px;font-size:.8em;line-height:1.5;opacity:.7;overflow-wrap:anywhere}
.ap2-plus-photo-name{display:flex;align-items:center;gap:6px;min-width:0;box-sizing:border-box;width:100%;padding:8px 10px;font-weight:600}
.ap2-plus-photo-name>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ap2-plus-photo-name>b{flex:none;font-size:.74em;padding:2px 7px;border-radius:99px;background:var(--ap2-fg);color:var(--ap2-on-solid)}
.ap2-dialog .ap2-plus-photo-tool.ap2-icon-button{position:absolute;top:6px;width:36px;height:36px;min-width:36px;min-height:36px;padding:0;border-radius:50%;background:#0008!important;color:#fff}
.ap2-plus-photo-tool i{color:#fff!important}.ap2-plus-photo-tool[aria-pressed=true] i{color:#f5b301!important}
.ap2-dialog .ap2-plus-photo-star.ap2-icon-button{left:6px}.ap2-dialog .ap2-plus-photo-zoom.ap2-icon-button{right:6px}
.ap2-plus-photo-big{display:block;max-width:100%;max-height:62vh;margin:0 auto;border-radius:14px}
.ap2-plus-photo-acts{display:flex;justify-content:center;gap:8px;margin:12px 0}
`;
export function addThumbStyle(){if(document.getElementById('ap2-plus-thumbs-css'))return;const style=document.createElement('style');style.id='ap2-plus-thumbs-css';style.textContent=CSS;document.head.append(style);}

// 대표 그림으로 쓸 자리 맞추기: 끌어서 옮기고 막대로 확대합니다. 보이는 네모 그대로 저장됩니다.
// src: 그림 주소. 돌려주는 값 {wrap, ready(그림을 읽으면 끝나는 약속), read(): Promise<Blob>}
export function cropFrame(src){
    addThumbStyle();
    const wrap=el('div','ap2-plus-crop'),box=el('div','ap2-plus-crop-box'),img=el('img');img.alt='대표 그림으로 쓸 자리';img.draggable=false;box.append(img);
    const bar=el('label','ap2-plus-crop-zoom'),zoom=el('input');zoom.type='range';zoom.min='1';zoom.max='4';zoom.step='0.05';zoom.value='1';zoom.setAttribute('aria-label','확대');bar.append(el('span','','확대'),zoom);
    wrap.append(box,bar,el('p','ap2-muted','그림을 끌어서 보일 자리를 맞추세요.'));
    // x·y: 네모 왼쪽 위가 원본에서 어디인지(원본 픽셀), side: 지금 배율에서 네모 폭이 원본 몇 픽셀인지
    let w=0,h=0,x=0,y=0;
    const side=()=>Math.min(w,h*WIDTH/HEIGHT)/Number(zoom.value);
    const paint=()=>{
        if(!w)return;const s=side(),t=s*HEIGHT/WIDTH;x=Math.min(Math.max(x,0),w-s);y=Math.min(Math.max(y,0),h-t);
        // 칸 크기를 몰라도 되게 %로 놓습니다(숨겨 두었다가 펼쳐도 그대로 맞음).
        img.style.width=`${w/s*100}%`;img.style.height=`${h/t*100}%`;img.style.left=`${-x/s*100}%`;img.style.top=`${-y/t*100}%`;
    };
    const ready=new Promise((resolve,reject)=>{
        img.addEventListener('load',()=>{w=img.naturalWidth;h=img.naturalHeight;if(!w||!h)return reject(new Error('그림을 읽지 못했습니다.'));const s=side();x=(w-s)/2;const t=s*HEIGHT/WIDTH;y=Math.min((h-t)*.15,t*.05); /* 긴 그림은 위쪽(얼굴)부터 */paint();resolve();},{once:true});
        img.addEventListener('error',()=>reject(new Error('그림을 읽지 못했습니다.')),{once:true});
    });
    ready.catch(()=>{});img.src=src;
    let was=0;ready.then(()=>{was=side();},()=>{});
    zoom.addEventListener('input',event=>{event.stopPropagation();const s=side();x+=(was-s)/2;y+=(was-s)/2*HEIGHT/WIDTH;was=s;paint();}); /* 가운데를 그대로 두고 확대 */
    let drag=null;
    box.addEventListener('pointerdown',event=>{if(!w||drag)return;event.preventDefault();drag={id:event.pointerId,px:event.clientX,py:event.clientY};try{box.setPointerCapture(event.pointerId);}catch{}});
    box.addEventListener('pointermove',event=>{if(drag?.id!==event.pointerId)return;const rate=side()/(box.clientWidth||1);x-=(event.clientX-drag.px)*rate;y-=(event.clientY-drag.py)*rate;drag.px=event.clientX;drag.py=event.clientY;paint();});
    for(const type of['pointerup','pointercancel'])box.addEventListener(type,event=>{if(drag?.id===event.pointerId)drag=null;});
    const read=async()=>{
        await ready;const s=side(),t=s*HEIGHT/WIDTH,scale=Math.min(1,s/WIDTH),canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(WIDTH*scale));canvas.height=Math.max(1,Math.round(HEIGHT*scale));
        const g=canvas.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);g.imageSmoothingQuality='high'; /* 투명 배경 그림은 흰 바탕 */
        g.drawImage(img,x,y,s,t,0,0,canvas.width,canvas.height);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.86));
        if(!blob||blob.type!=='image/jpeg')throw new Error('대표 그림을 만들지 못했습니다.');
        return blob;
    };
    return{wrap,ready,read};
}

// 고른 보기(목록 · 사진)는 기기마다 기억합니다.
const VIEW_KEY='autopic2_preset_view';let view=null;
export function presetView(){if(view===null)try{view=localStorage.getItem(VIEW_KEY)==='photo'?'photo':'list';}catch{view='list';}return view;}
export function setPresetView(value){view=value;try{localStorage.setItem(VIEW_KEY,value);}catch{}}

// 기기의 사진첩(파일)에서 대표 그림 고르기: 고른 사진은 자리를 맞춘 만큼만 작게 저장하고, 원본은 올리지 않습니다. 프리셋 설정은 그대로입니다.
export function pickOwnPhoto(name,onDone=()=>{}){
    document.querySelector('body>input.ap2-plus-photo-file')?.remove(); /* 취소를 알려 주지 않는 웹뷰에서 남은 것 */
    const input=el('input','ap2-plus-photo-file');input.type='file';input.accept='image/*';input.hidden=true;document.body.append(input); /* 화면에 붙어 있어야 고른 뒤 사라지지 않는 웹뷰가 있음 */
    input.addEventListener('change',()=>{const file=input.files?.[0];input.remove();if(file)openOwnPhoto(name,file,onDone);},{once:true});
    input.addEventListener('cancel',()=>input.remove(),{once:true});input.click();
}
function openOwnPhoto(name,file,onDone){
    const url=URL.createObjectURL(file),{dialog,body}=modal('썸네일 자리 맞추기',name);dialog.classList.add('ap2-compact');
    dialog.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
    const crop=cropFrame(url),note=el('p','ap2-muted','보이는 자리만 작게 저장합니다. 프리셋 설정은 바뀌지 않습니다.');note.setAttribute('role','status');
    const save=button('등록',async()=>{
        let done=false;
        try{done=await savePresetThumb(name,await crop.read(),{exists:now=>dialog.open&&(host.settings().presets??[]).some(p=>p.name===now)});}catch(e){if(!dialog.open)return; /* 올리는 중에 취소함: 전 그림 그대로 */throw e;}
        dialog.close();if(done){onDone();notice(`“${name}”의 썸네일로 등록했습니다.`);}
    },true,'fa-check');save.disabled=true;
    body.append(crop.wrap,note);const footer=el('footer','ap2-footer');footer.append(button('취소',()=>dialog.close()),save);dialog.append(footer);
    crop.ready.then(()=>{save.disabled=false;},()=>{crop.wrap.hidden=true;note.textContent='이 사진은 열 수 없는 형식입니다. JPG · PNG · WebP 사진을 골라 주세요.';});
}

// 사진 보기의 카드 하나. 카드를 누르면 적용, 돋보기는 크게 보기만, ★은 즐겨찾기. 사진이 없는 카드는 돋보기 자리에 사진 고르기.
export function photoCard({name,text,thumb=null,current=false,currentLabel='적용 중',fav=false,onPick,onStar,onChange}){
    const card=el('div','ap2-plus-photo-card');card.dataset.current=String(current);
    const main=el('button','ap2-plus-photo-main');main.type='button';main.title=name;
    const frame=el('span','ap2-plus-photo-frame'),none=()=>frame.append(el('span','ap2-plus-photo-none',text));
    const star=iconButton(fav?'즐겨찾기에서 빼기':'즐겨찾기','fa-star',onStar);star.classList.add('ap2-plus-photo-tool','ap2-plus-photo-star');star.setAttribute('aria-pressed',String(fav));
    const add=()=>{const b=iconButton(`${name} 썸네일 고르기`,'fa-image',()=>pickOwnPhoto(name,onChange));b.classList.add('ap2-plus-photo-tool','ap2-plus-photo-zoom','ap2-plus-photo-add');return b;};
    let zoom=null;
    if(thumb){
        const img=el('img');img.loading='lazy';img.decoding='async';img.alt='';frame.append(img);
        img.addEventListener('error',()=>{img.remove();const next=add();zoom.replaceWith(next);zoom=next;none();},{once:true}); /* 파일이 없으면 사진 없는 카드로 */
        img.src=thumb.path;
        zoom=iconButton(`${name} 크게 보기`,'fa-magnifying-glass-plus',()=>openThumb({name,text,thumb,onPick,onChange}));zoom.classList.add('ap2-plus-photo-tool','ap2-plus-photo-zoom');
    }else{none();zoom=add();}
    const label=el('span','ap2-plus-photo-name');label.append(el('span','',name));if(current)label.append(el('b','',currentLabel));
    main.append(frame,label);main.addEventListener('click',onPick);
    card.append(main,star,zoom);return card;
}
function openThumb({name,text,thumb,onPick,onChange}){
    const {dialog,body}=modal(name);dialog.classList.add('ap2-compact','ap2-plus-thumb-view');
    const img=el('img','ap2-plus-photo-big');img.src=thumb.path;img.alt=`${name} 대표 그림`;const acts=el('div','ap2-plus-photo-acts');body.append(img,acts,el('p','ap2-muted',text));
    const footer=el('footer','ap2-footer');
    acts.append(button('사진 바꾸기',()=>pickOwnPhoto(name,()=>{if(dialog.open)dialog.close();onChange();}),false,'fa-image'),
        button('썸네일 삭제',async()=>{if(!await confirmAction('썸네일 삭제',`“${name}”의 썸네일만 지웁니다. 프리셋과 원래 삽화는 그대로입니다.`))return;dropPresetThumbs([name]);dialog.close();onChange();notice(`“${name}”의 썸네일을 지웠습니다.`);},false,'fa-trash-can'));
    footer.append(button('이 프리셋 고르기',()=>{dialog.close();onPick();},true,'fa-check'));
    dialog.append(footer);
}
