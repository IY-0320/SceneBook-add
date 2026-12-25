// 씬북+ · 버전 글자를 누르면 이번 업데이트 내용을 보여 줍니다(확장 칸 · 큰 창 제목 옆 두 곳).
// !! NEWS의 글은 사용자가 "버전 올리고 적자"처럼 직접 말했을 때만 고칩니다. 마음대로 더하거나 바꾸지 마세요.
//    이번 버전 내용만 둡니다. version이 지금 버전과 다르면(아직 안 적은 버전) 버전 글자는 눌리지 않습니다.
import { el, modal } from '../ui.mjs';
import { ADDON_VERSION } from './info.mjs';

const NEWS={
    version:'1.6.3',
    added:[],
    fixed:[
        ['대화 저장','그림을 저장하는 중에 다른 채팅을 열면 그 채팅의 대화가 지워질 수 있던 문제를 고쳤습니다.'],
        ['그림 형식','만화 · 웹툰을 골라도 삽화로 그려지던 문제를 고쳤습니다. AI가 칸을 쓰지 않으면 그리지 않고 알려 줍니다.'],
        ['그리는 중 채팅 이동','다른 채팅에 다녀오면 그림이 답변에 붙지 않던 문제를 고쳤습니다.'],
        ['연결 끊김','그리는 중 연결이 끊겨도 서버에 완성된 그림을 먼저 찾아, Anlas가 두 번 쓰이지 않게 했습니다.'],
        ['손보기','손본 그림을 재생성하면 바꾼 그림체가 적용되지 않던 문제를 고쳤습니다.'],
        ['인물','인물을 모두 다른 범위로 옮기면 등록한 인물 없이 그려지던 문제를 고쳤습니다.'],
        ['갤러리','오래된 즐겨찾기와 숨긴 그림이 보이지 않던 문제를 고쳤습니다.'],
        ['상태창','한 줄 상태창이 있는 답변에서 그림이 그려지지 않던 문제를 고쳤습니다.'],
        ['설정 내보내기','프리셋 폴더 · ★ · 저장한 지시문이 빠지던 문제를 고쳤습니다.'],
        ['속도','창이 더 빨리 열리고 닫히며, 오래 쓰면 느려지던 문제를 고쳤습니다.'],
    ],
};

const icon=name=>{const i=el('i',`fa-solid ${name}`);i.setAttribute('aria-hidden','true');return i;};

function openNews(){
    const {dialog,body}=modal('이번 업데이트');dialog.classList.add('ap2-plus-news');
    dialog.querySelector('.ap2-header-title').append(el('span','ap2-chip ap2-plus-news-version',ADDON_VERSION));
    for(const [title,name,items] of [['새 기능','fa-wand-magic-sparkles',NEWS.added],['오류 수정','fa-screwdriver-wrench',NEWS.fixed]]){
        if(!items.length)continue;
        const card=el('section','ap2-section'),head=el('header','ap2-plus-news-head'),mark=el('span','ap2-plus-news-icon'),list=el('ul');
        mark.append(icon(name));head.append(mark,el('h3','',title),el('span','ap2-chip',String(items.length)));
        for(const [label,text] of items){const li=el('li');li.append(el('b','',label),el('span','',text));list.append(li);}
        card.append(head,list);body.append(card);
    }
}

// 테마 CSS가 버튼의 위치 기준(position)을 풀면 버튼 둘레의 누르는 여유(::after)가 제목 줄 전체를 덮습니다.
// 그래서 위치는 테마가 못 바꾸게 정해 두고, 그래도 버튼에서 떨어진 곳을 누른 것이면 버튼을 누른 것으로 보지 않습니다.
// ›도 아이콘(i · fa-)으로 만들면 테마가 확장 대표 아이콘으로 보고 줄 왼쪽으로 빼므로, 글자 없는 span에 CSS로 그립니다.
const pin=node=>node.style.setProperty('position','relative','important');
function pressedNear(badge,event){
    if(!event.detail)return true; // 키보드로 누름
    const r=badge.getBoundingClientRect();
    return r.width>0&&event.clientX>=r.left-12&&event.clientX<=r.right+12&&event.clientY>=r.top-14&&event.clientY<=r.bottom+14;
}

export function plusVersionBadge(){
    if(!ADDON_VERSION.endsWith(`-add.${NEWS.version}`))return el('small','ap2-version',ADDON_VERSION);
    const badge=el('button','ap2-plus-version'),arrow=el('span','ap2-plus-version-arrow');arrow.setAttribute('aria-hidden','true');badge.type='button';badge.append(el('span','',ADDON_VERSION),arrow);pin(badge);
    badge.title='이번 업데이트 보기';badge.setAttribute('aria-label',`${ADDON_VERSION} · 이번 업데이트 보기`);
    // 확장 칸 제목 줄 안에 있어서, 누를 때 칸이 접히거나 펴지지 않게 막습니다.
    badge.addEventListener('click',event=>{if(!pressedNear(badge,event))return;event.preventDefault();event.stopPropagation();openNews();});
    badge.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')event.stopPropagation();});
    return badge;
}
