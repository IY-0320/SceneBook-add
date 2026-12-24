// 씬북+ · 버전 글자를 누르면 이번 업데이트 내용을 보여 줍니다(확장 칸 · 큰 창 제목 옆 두 곳).
// !! NEWS의 글은 사용자가 "버전 올리고 적자"처럼 직접 말했을 때만 고칩니다. 마음대로 더하거나 바꾸지 마세요.
//    이번 버전 내용만 둡니다. version이 지금 버전과 다르면(아직 안 적은 버전) 버전 글자는 눌리지 않습니다.
import { el, modal } from '../ui.mjs';
import { ADDON_VERSION } from './info.mjs';

const NEWS={
    version:'1.6.2',
    added:[],
    fixed:[
        ['스와이프 삭제','지운 답변의 그림이 다음 답변에 붙던 문제를 고쳤습니다.'],
        ['이어쓰기','있던 그림이 사라지거나 새 그림이 그려지지 않던 문제를 고쳤습니다.'],
        ['그림 자리','똑같은 문단이 여러 개일 때 그림이 첫 문단에 붙던 문제를 고쳤습니다.'],
        ['이어서 그리기','드래그 그리기나 실패한 그림 다시 그리기를 이어서 하면 한 장만 그려지던 문제를 고쳤습니다.'],
        ['그림 고치기(연필)','프리셋을 고른 뒤 고친 글이 앞으로 그릴 그림에 적용되지 않던 문제와, AI로 고쳐 쓰기가 고른 그림 형식을 따르지 않던 문제를 고쳤습니다.'],
        ['그림 확대','확대한 그림을 조금씩 끌면 누른 것으로 처리되던 문제를 고쳤습니다.'],
        ['프리셋','새로 저장한 프리셋이 적용 중으로 바뀌지 않던 문제와, Steps · Guidance 등만 바꾸면 달라졌다고 알려 주지 않던 문제를 고쳤습니다.'],
        ['지시문 고르기','빈 칸을 고르면 첫 번째 지시문이 적용되던 문제를 고쳤습니다.'],
        ['인물 순서','폴더가 있을 때 끌어서 바꾼 순서가 어긋나던 문제를 고쳤습니다.'],
        ['이전 설정 기록','프리셋 목록이 기록마다 겹쳐 저장되어 용량이 커지던 문제를 고쳤습니다.'],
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
