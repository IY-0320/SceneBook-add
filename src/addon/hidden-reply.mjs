// 씬북+ · 숨긴(눈 감긴) 답변에도 그림 보이기
// 실리에서 답변을 숨기면 그 메시지에 is_system 표시가 붙습니다(화면에는 그대로 보임).
// 씬북은 is_system을 시스템 메시지로 보고 건너뛰어, 숨긴 답변의 그림이 안 보였습니다.
// 씬북 그림 기록이 있는 숨긴 캐릭터 답변만 골라냅니다. 진짜 시스템 메시지(도움말 · 도구 호출 · 코멘트)는 그대로 건너뜁니다.
export function plusHiddenReply(m,key='autopic2'){
    const views=m?.extra?.[key]?.views;
    return !!m&&!m.is_user&&!!m.is_system&&!!views&&typeof views==='object'&&Object.keys(views).length>0;
}
