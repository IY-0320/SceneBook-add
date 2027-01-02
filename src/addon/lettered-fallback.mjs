// 씬북+ · 말풍선 글자를 얹은 그림 파일이 없으면 글자 없는 원본을 보여 줍니다. (50차)
// 분기 채팅은 원래 채팅과 같은 파일을 쓰므로, 한쪽에서 대사를 고치면 다른 쪽 파일이 없어질 수 있습니다.
import { plusBroken } from './original-view.mjs';

export function plusPlainOf(image,job){
    if((job?.lettered||job?.letteredKo)&&job.url)image.dataset.plusPlain=job.url;else delete image.dataset.plusPlain;
    return image;
}
let on=false;
export function initLetteredFallback(){
    if(on)return;on=true;
    document.addEventListener('error',event=>{
        const image=event.target,plain=image?.dataset?.plusPlain;if(!plain)return;
        // 크게 보기 창의 [저장]도 원본을 받게
        const dead=image.getAttribute('src');for(const link of image.closest('dialog')?.querySelectorAll('a')??[])link.dispatchEvent(new CustomEvent('ap2-plus-href',{detail:{from:dead,to:plain}}));
        delete image.dataset.plusPlain; /* 원본도 없으면 되풀이하지 않음 */
        if(dead===plain)return;
        image.src=plain;
        plusBroken(dead); /* 채팅 · 갤러리 · 크게 보기의 단추도 모두 '원본'으로 (69차) */
    },true);
}
