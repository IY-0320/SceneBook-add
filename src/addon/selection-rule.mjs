// 씬북+ · 드래그해서 고른 부분 그리기: AI 지시에 붙는 한 줄과, 그린 장면의 자리.
// (import 없음: prompts.mjs → regen-format.mjs에서도 불러 쓰므로 순환을 만들지 않습니다.)

// config.plusSelection = {blocks:[원문 문단 번호(1부터)], text:원문 글}
export function selectionRule(sel){
    if(!sel?.blocks?.length)return'';
    const list=sel.blocks.length>1?`blocks ${sel.blocks[0]} to ${sel.blocks.at(-1)}`:`block ${sel.blocks[0]}`;
    return `SELECTED PASSAGE: the user selected this part of the reply to illustrate (TARGET ${list}): "${sel.text}". Write exactly one scene that shows this moment only, with its people, action and setting; do not illustrate the start of the reply or any other block. Place it after block ${sel.blocks.at(-1)} and copy its evidence from that block. WHO IS THERE: work out the people of this moment from the whole reply and the recent chat, not from the selected words alone. The speaker of a quoted line is present even when not named, and a name, title or form of address in it (senpai, hyung, oppa, sensei, a nickname) points to the person spoken to; find both among the people of the surrounding text. Use only library characters who take part in this moment in the reply; never bring in another library character because the library lists them, and never change anyone's sex.`;
}

// 장면은 한 장만, 고른 부분이 끝나는 문단 뒤에 둡니다. 그린 설정에는 고른 부분 표시를 남기지 않습니다.
// (최대 장 수를 1로 보내면 AI가 2장을 쓸 때 '장면 수가 설정과 맞지 않습니다'로 멈춰서, 설정은 그대로 두고 여기서 첫 장만 씁니다.)
export function selectionPlace(scenes,target,config,blocks){
    const sel=config?.plusSelection;if(!sel)return{scenes,config};
    const last=sel.blocks.at(-1),block=blocks.find(b=>b.index===last);
    const head=String(block?.content??'').replace(/\s+/g,' ').trim().slice(0,40);
    const placed=scenes.slice(0,1).map(scene=>scene.after===last&&scene.evidence?{...scene}:{...scene,after:last,evidence:head});
    for(const scene of placed)scene.plusKey=`sel-${sel.blocks.join('-')}`; /* 대기열 이름: 같은 답변의 다른 부분도 이어서 그릴 수 있게 */
    const {plusSelection,...given}=config,rest={...given,placement:'auto'}; /* 그림 위치가 '답변 아래'여도 고른 문단 뒤에 (70차) */
    target.plusSpot=true;target.config=rest;
    return{scenes:placed,config:rest};
}
// 이 그림 자리가 따르는 위치: 웹툰 컷 · 한 편 · 드래그해서 그린 그림은 그릴 때 정한 자리, 나머지는 표시 탭의 '그림 위치' (70차)
export const slotPlacement=(slot,usual)=>(slot.cut||slot.episode||slot.plusSpot)&&slot.placement?slot.placement:usual;
