// 씬북+ · 그림 [저장]할 때 메타데이터 넣기 / 빼기
// NovelAI가 만든 PNG에는 프롬프트 · 시드 같은 생성 정보가 두 군데 들어 있습니다.
//  ① 글 조각(tEXt · iTXt · zTXt 등)  ② 투명도(알파) 값의 맨 끝 자리에 숨긴 정보(stealth)
// 끄면 받을 때만 그림을 캔버스로 다시 만들어 ①을 없애고, 거의 불투명한 점(알파 254 · 255)을 255로 맞춰 ②도 지웁니다.
// 진짜 투명한 부분(투명 배경)은 그대로 둡니다. 서버에 있는 원본 파일은 바뀌지 않습니다.
import { field } from '../ui.mjs';

const ON_KEY='autopic2_save_metadata';
const stContext=()=>globalThis.SillyTavern?.getContext?.();
export function saveMetadataOn(){return stContext()?.extensionSettings?.[ON_KEY]!==false;}

export function plusSaveMetadataToggle(place){
    const f=field('그림 [저장]할 때 메타데이터 넣기',saveMetadataOn(),{type:'checkbox',help:'끄면 [저장]으로 받는 PNG에서 프롬프트 · 시드 같은 생성 정보를 빼고 저장합니다. 서버에 있는 원본 파일과 갤러리는 그대로입니다.'});
    f.wrap.classList.add('ap2-plus-meta-toggle');
    f.input.addEventListener('change',()=>{const c=stContext();if(!c?.extensionSettings)return;c.extensionSettings[ON_KEY]=f.input.checked;c.saveSettingsDebounced?.();});
    place.append(f.wrap);
}

// 생성 정보를 뺀 PNG(Blob)
export async function stripMetadata(blob){
    const bitmap=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
    /* canvas.toBlob과 OffscreenCanvas.convertToBlob은 둘 다 브라우저가 한가할 때(idle)까지 PNG 만들기를 미룹니다(재 보니 바쁘면 1초 넘게).
       toDataURL은 미루지 않고 그 자리에서 만들어서 이걸 씁니다. */
    const canvas=Object.assign(document.createElement('canvas'),{width:bitmap.width,height:bitmap.height});
    const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(bitmap,0,0);bitmap.close?.();
    const data=g.getImageData(0,0,canvas.width,canvas.height),px=data.data;
    for(let i=3;i<px.length;i+=4)if(px[i]>=254)px[i]=255;
    g.putImageData(data,0,0);
    const url=canvas.toDataURL('image/png');const bin=atob(url.slice(url.indexOf(',')+1));const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    return new Blob([bytes],{type:'image/png'});
}

// [저장] 링크: 켜져 있으면 원본 그대로, 꺼져 있으면 정보를 뺀 사본을 받습니다.
export function plusSaveLink(link,name){
    /* 끄면 링크에서 파일 주소(href · download)를 아예 떼어 둡니다. 실리를 감싼 웹뷰 앱은 다운로드 링크 클릭을
       페이지보다 먼저 가로채 원본 파일을 받아 버려서(preventDefault로 못 막음), 메타데이터 있는 그림과 없는 그림 2장이 받아졌습니다. */
    let href=link.getAttribute('href');const file=link.getAttribute('download');
    const sync=()=>{
        if(saveMetadataOn()){link.setAttribute('href',href);link.setAttribute('download',file);link.removeAttribute('role');}
        else{link.removeAttribute('href');link.removeAttribute('download');link.setAttribute('role','button');link.tabIndex=0;link.style.cursor='pointer';}
    };
    sync();
    link.addEventListener('ap2-plus-href',event=>{if(!event.detail.from||href===event.detail.from){href=event.detail.to;sync();}}); /* 말풍선 그림 파일이 없으면 원본(lettered-fallback.mjs) */
    for(const type of ['pointerdown','touchstart','mouseenter','focus'])link.addEventListener(type,sync,{passive:true});
    link.addEventListener('keydown',event=>{if(!saveMetadataOn()&&(event.key==='Enter'||event.key===' ')){event.preventDefault();link.click();}});
    link.addEventListener('click',async event=>{
        sync();
        if(saveMetadataOn())return;
        event.preventDefault();if(link.dataset.plusBusy)return;link.dataset.plusBusy='1';
        const label=link.querySelector('span'),before=label?.textContent;if(label)label.textContent='저장 중…';
        await new Promise(r=>setTimeout(r,30)); /* 글자가 먼저 바뀌어 보이게 */
        try{
            const response=await fetch(href);if(!response.ok)throw new Error(`그림을 불러오지 못했습니다 (${response.status})`);
            const url=URL.createObjectURL(await stripMetadata(await response.blob()));
            const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
            setTimeout(()=>URL.revokeObjectURL(url),10000);
        }catch(error){globalThis.toastr?.error?.(error.message,'씬북+');}
        finally{delete link.dataset.plusBusy;if(label)label.textContent=before;}
    });
}
