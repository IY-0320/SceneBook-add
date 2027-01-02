// 씬북+ · 버전 글자를 누르면 이번 업데이트 내용을 보여 줍니다(확장 칸 · 큰 창 제목 옆 두 곳).
// !! NEWS의 글은 사용자가 "버전 올리고 적자"처럼 직접 말했을 때만 고칩니다. 마음대로 더하거나 바꾸지 마세요.
//    이번 버전 내용만 둡니다. version이 지금 버전과 다르면(아직 안 적은 버전) 버전 글자는 눌리지 않습니다.
import { el, modal } from '../ui.mjs';
import { ADDON_VERSION } from './info.mjs';

const NEWS={
    version:'1.7.0',
    added:[
        ['답변 전체 그리기','마법봉 › 씬북+ · 수동 생성. 답변 하나를 처음부터 끝까지 웹툰이나 만화로 그립니다(1~6장).'],
        ['그릴 장수','그림 설정 › 그림 형식. 답변마다 그릴 장수를 정합니다.'],
        ['원본 · 씬북+ · 번역','그림 크게 보기 › 왼쪽 아래. 씬북이 대사를 써넣은 그림을 바꿔 봅니다.'],
        ['인물로 저장','그림 크게 보기 › 더 보기. 그림 속 인물을 인물 탭에 저장합니다.'],
        ['봇카드 외형 태그','실리 캐릭터 편집 창 › 설명 아래. 카드를 공유하면 인물까지 함께 갑니다.'],
        ['월드인포 인물','인물 탭 › 월드인포에서 가져오기. 양식대로 적힌 인물을 골라 저장합니다.'],
        ['프리셋 사진','시작 탭 › 프리셋 빠른 선택의 목록 아이콘 › 사진. 사진을 보고 그림체를 고릅니다.'],
        ['안라스 · V5 잔여량','시작 탭 맨 위. 그리는 창 아래쪽에도 보입니다.'],
        ['나눠서 백업','그림 설정 › 프리셋 · 백업 › ⋯. 프리셋만, 인물만 내보내고 가져옵니다.'],
        ['바뀐 점 · 그림 형식','연필에서 형식을 바꿔 다시 그리면 다음 답변도 그 형식으로 그립니다.'],
        ['바뀐 점 · 인물 탭','새 인물 칸이 맨 위에 생깁니다. 전용 인물 목록을 새로 만들 때는 먼저 묻습니다.'],
    ],
    fixed:[
        ['말풍선','대사를 써넣은 말풍선이 얼굴이나 옆 칸을 덮던 문제를 고쳤습니다.'],
        ['만화 · 웹툰','자동 삽화에서 삽화로 그려지던 문제와, no text 같은 태그가 말풍선을 막던 문제를 고쳤습니다.'],
        ['이 부분 그리기','그림이 답변 맨 아래에 붙던 문제와, 버튼이 다른 버튼에 가려지던 문제를 고쳤습니다.'],
        ['인물','‘서연 엄마’처럼 등록한 이름이 들어간 다른 사람이 서연으로 그려지던 문제를 고쳤습니다.'],
        ['그리는 중','같은 답변에서 새 그림을 또 만들면 그려지지 않던 문제와, 분석 중 다른 채팅에 다녀오면 장면이 버려지던 문제를 고쳤습니다.'],
        ['갤러리','새 그림이 생기면 검색 · 필터 · 쪽이 처음으로 돌아가던 문제를 고쳤습니다.'],
        ['속도','만화를 그린 뒤 메모리를 많이 쓰던 문제와, 인물이 많으면 저장이 무거워지던 문제를 고쳤습니다.'],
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
