// 씬북+ · 버전 글자를 누르면 이번 업데이트 내용을 보여 줍니다(확장 칸 · 큰 창 제목 옆 두 곳).
// !! NEWS의 글은 사용자가 "버전 올리고 적자"처럼 직접 말했을 때만 고칩니다. 마음대로 더하거나 바꾸지 마세요.
//    이번 버전 내용만 둡니다. version이 지금 버전과 다르면(아직 안 적은 버전) 버전 글자는 눌리지 않습니다.
import { el, modal } from '../ui.mjs';
import { ADDON_VERSION } from './info.mjs';

const NEWS={
    version:'1.6.1',
    added:[
        ['이번 업데이트 보기','씬북+ 옆의 버전 글자를 누르면 이번 버전에서 바뀐 내용이 보입니다.'],
    ],
    fixed:[
        ['메타데이터 끄고 저장','일부 앱에서 그림이 2장 받아지거나 늦게 저장되던 문제를 고쳤습니다.'],
    ],
};

function openNews(){
    const {dialog,body}=modal('이번 업데이트',ADDON_VERSION);dialog.classList.add('ap2-plus-news');
    for(const [title,items] of [['새 기능',NEWS.added],['오류 수정',NEWS.fixed]]){
        if(!items.length)continue;
        const list=el('ul');
        for(const [name,text] of items){const li=el('li');li.append(el('b','',name),el('span','',text));list.append(li);}
        body.append(el('h3','',title),list);
    }
}

export function plusVersionBadge(){
    if(!ADDON_VERSION.endsWith(`-add.${NEWS.version}`))return el('small','ap2-version',ADDON_VERSION);
    const badge=el('button','ap2-version ap2-plus-version',ADDON_VERSION);badge.type='button';
    badge.title='이번 업데이트 보기';badge.setAttribute('aria-label',`${ADDON_VERSION} · 이번 업데이트 보기`);
    // 확장 칸 제목 줄 안에 있어서, 누를 때 칸이 접히거나 펴지지 않게 막습니다.
    badge.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();openNews();});
    badge.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')event.stopPropagation();});
    return badge;
}
