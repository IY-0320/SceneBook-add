// 65차 두 번째 점검. 독립적으로 만든 두 이야기의 정답을 고정해 재실행합니다.
// node notes/test-kit/unit-link.mjs [-v] 에서 호출. 매 행은 같은 첫 그림에서 따로 시작합니다.
export function checkOutfitStories({room,P,ok}){
    const misses=[0,0],counts=[0,0];
    function check({library,first,bg,narrator,body,who,kind,tag,proposal,actualChange,explicit=true}){
        const r=room({library});
        const [start]=r.reply(first,P('move',bg,library.map(c=>[c.name,{outfit:c.outfit}])),{name:narrator});
        const at=s=>s.characters.find(c=>c.name===who)?.plusLook?.outfit;
        const base=library.find(c=>c.name===who).outfit;
        if(at(start)!==base)throw Error('첫 그림 오류 '+at(start));
        if(library.length>1)r.me('출항 직후 세 사람의 모습을 이어서 보여줘.');
        const change=explicit?[`${kind} | ${tag} | ${body}`]:[];
        const cast=library.map(c=>[c.name,{action:'standing',...(c.name===who?{outfit:proposal,change}:{})}]);
        const [scene]=r.reply(body,P('same',bg,cast),{name:narrator});
        // 'open blue coat'와 'blue coat, open coat'는 같은 옷입니다.
        const tokens=s=>s.replace(/open ((?:navy )?blue coat)/g,'$1, open coat').split(',').map(t=>t.trim()).filter(Boolean).sort().join(', ');
        const got=at(scene),expected=actualChange?proposal:base;
        const pass=scene.plusLink.how==='same'&&tokens(got)===tokens(expected);
        const group=actualChange?0:1;
        counts[group]++;if(!pass)misses[group]++;
        ok(`${who} · ${body}`,pass,{expected,got,explicit});
    }
    {
        const original=['navy blue coat','ivory sweater','blue jeans','brown boots','red scarf','black gloves'];
        const actions={
          coat:['remove',original[0]], boots:['remove',original[3]],scarf:['remove',original[4]],gloves:['remove',original[5]],
          beanie:['add','gray beanie'], rain:['add','yellow raincoat'], cap:['add','white cap'], hat:['add','black hat'],
          glasses:['add','sunglasses'],vest:['add','orange life jacket'],dress:['replace','white dress'],pajamas:['replace','pink pajamas'],
          open:['state','open coat']
        };
        const real=[
         ['은채는 남색 코트를 벗어 의자에 걸었다.','coat'],
         ['손이 미끄러워 검은 장갑부터 벗었다.','gloves'],
         ['은채가 갈색 부츠를 벗고 발을 말렸다.','boots',false],
         ['빨간 목도리를 풀어 가방에 넣었다.','scarf'],
         ['은채는 코트 단추를 모두 풀었다.','open'],
         ['파도가 들이치자 은채는 노란 우비를 뒤집어썼다.','rain'],
         ['회색 비니를 귀까지 푹 눌러썼다.','beanie'],
         ['은채는 선글라스를 꼈다.','glasses'],
         ['은채가 흰 모자를 썼다.','cap',false],
         ['은채는 주황색 구명조끼를 코트 위에 걸쳤다.','vest'],
         ['촬영을 위해 은채는 흰 원피스로 갈아입었다.','dress'],
         ['촬영을 끝낸 은채는 분홍 잠옷으로 갈아입었다.','pajamas',false],
         ['더워진 은채가 코트를 벗었다.','coat',false],
         ['장갑을 벗은 은채는 맨손으로 셔터를 눌렀다.','gloves'],
         ['은채는 목도리를 벗었다.','scarf',false],
         ['은채가 검은 모자를 머리에 썼다.','hat'],
         ['은채는 부츠를 벗어 한쪽에 가지런히 놓았다.','boots'],
         ['은채가 검은 장갑을 벗었다.','gloves',false],
         ['코트를 훌훌 벗어 버렸다.','coat'],
         ['은채는 눈이 부셔 선글라스를 썼다.','glasses',false],
        ];
        const fake=[
         ['은채는 코트를 벗지 않았다.','coat'],
         ['장갑을 벗을까 하다가 그대로 뒀다.','gloves'],
         ['은채는 부츠를 벗으려다 그만뒀다.','boots'],
         ['은채는 목도리를 풀 생각이 없었다.','scarf',false],
         ['“등대 안에서는 코트를 벗으세요.” 안내 방송이 들렸다.','coat'],
         ['잠시 후 노란 우비를 입을 계획이었다.','rain'],
         ['회색 비니를 썼더라면 덜 추웠을 텐데.','beanie'],
         ['은채는 선글라스를 낀 작년 여름의 자신을 떠올렸다.','glasses'],
         ['흰 모자를 쓴 은채의 옛 사진이 벽에 걸려 있었다.','cap'],
         ['은채는 주황색 구명조끼를 입는 법을 읽었다.','vest'],
         ['은채는 흰 원피스로 갈아입는 상상을 했다.','dress'],
         ['은채는 분홍 잠옷으로 갈아입기로 했다.','pajamas',false],
         ['코트를 벗었다고 적힌 대본을 은채는 덮었다.','coat'],
         ['장갑을 벗은 건 어제의 일이었다.','gloves'],
         ['은채는 목도리를 풀면 춥겠다고 생각했다.','scarf'],
         ['검은 모자가 벤치에 놓여 있었다.','hat',false],
         ['부츠를 벗으려면 먼저 끈을 풀어야 했다.','boots'],
         ['장갑을 벗는 대신 삼각대를 옮겼다.','gloves',false],
         ['은채는 코트를 벗는 시늉만 했다.','coat'],
         ['바다를 바라보며 카메라 렌즈를 닦았다.','glasses',false],
        ];
        const first='은채는 남색 코트와 아이보리 니트, 청바지에 갈색 부츠를 신고 빨간 목도리와 검은 장갑까지 갖춘 채 등대에 도착했다.';
        const library=[{id:'a',name:'은채',appearance:'girl, black hair',outfit:original.join(', '),profiles:[]}];
        for(const [actualChange,rows] of [[true,real],[false,fake]])for(const [body,code,explicit] of rows){
            const [kind,tag]=actions[code];
            const proposal=kind==='replace'?[tag]:kind==='remove'?original.filter(x=>x!==tag):[...original,tag];
            check({library,first,bg:'1girl, lighthouse, camera',narrator:'은채',body,who:'은채',kind,tag,proposal:proposal.join(', '),actualChange,explicit});
        }
    }
    {
        const library=[{id:'a',name:'현주',appearance:'girl, black hair',outfit:'white shirt, jeans, red jacket',profiles:[{id:'p1',name:'무대',outfit:'red stage dress',appearance:''}]},{id:'b',name:'도윤',appearance:'boy, brown hair, glasses',outfit:'black sweater, grey pants, blue coat',profiles:[]},{id:'c',name:'세린',appearance:'girl, silver hair',outfit:'green dress, brown cardigan',profiles:[]}];
        const first='기상 관측을 떠나는 현주와 사진가 도윤, 안전 담당 세린은 여객선 갑판에서 바라보는 하늘을 찍었다.';
        // + 실제 변화, - 잘못 적은 변화. !는 별도 근거 줄을 주지 않는 경우.
        const H='현주', D='도윤', S='세린', bg='2girls, 1boy, ocean, ship, deck';
        const matrix={
          coat:[D,'remove','blue coat','black sweater, grey pants'],
          red:[H,'remove','red jacket','white shirt, jeans'],
          cardi:[S,'remove','brown cardigan','green dress'],
          scarf:[H,'add','yellow scarf','white shirt, jeans, red jacket, yellow scarf'],
          hat:[S,'add','black hat','green dress, brown cardigan, black hat'],
          suit:[D,'replace','navy suit','navy suit'],
          wet:[H,'state','wet clothes','white shirt, jeans, red jacket, wet clothes'],
          open:[D,'state','open coat','black sweater, grey pants, blue coat, open coat']
        };
        const rows=[
        ['+','red','현주가 빨간 재킷을 벗었다.'],
        ['+','coat','현주가 도윤의 파란 코트를 벗겨 주었다.'],
        ['+','cardi','도윤은 세린이 입은 갈색 가디건을 조심스럽게 벗겨 줬다.'],
        ['+','scarf','세린은 현주의 목에 노란 목도리를 둘러 주었다.'],
        ['+','hat','도윤이 세린에게 검은 모자를 씌웠다.'],
        ['+','suit','도윤은 남색 정장으로 갈아입었다.'],
        ['+','wet','파도가 갑판을 덮치자 현주의 옷이 흠뻑 젖었다.'],
        ['+','open','도윤은 더워서 파란 코트의 단추를 모두 풀었다.'],
        ['+','coat','현주가 고개를 돌리자 도윤은 코트를 벗어 난간에 걸었다.'],
        ['+','red','세린과 이야기를 나누며 현주는 빨간 재킷을 벗어 의자에 걸쳤다.'],
        ['+','hat','세린이 도윤의 검은 모자를 빌려 썼다.'],
        ['+','scarf','현주는 세린에게서 받은 노란 목도리를 목에 둘렀다.'],
        ['+','cardi','세린은 결국 갈색 가디건을 벗고 나서도 계속 부채질을 했다.'],
        ['+','coat','도윤은 코트를 벗을까 망설이다가 결국 파란 코트를 벗었다.'],
        ['+!','red','현주가 빨간 재킷을 벗었다.'],
        ['+!','hat','세린은 검은 모자를 썼다.'],
        ['+!','suit','도윤이 남색 정장으로 갈아입었다.'],
        ['+!','coat','현주가 도윤의 파란 코트를 벗겨 주었다.'],
        ['-','red','현주가 도윤의 파란 코트를 벗겨 주었다.'],
        ['-','coat','도윤은 세린이 입은 갈색 가디건을 조심스럽게 벗겨 줬다.'],
        ['-','hat','세린이 현주에게 검은 모자를 씌웠다.'],
        ['-','scarf','현주는 세린의 목에 노란 목도리를 둘러 주었다.'],
        ['-','hat','현주가 세린의 검은 모자를 빌려 썼다.'],
        ['-','wet','현주가 물을 쏟아 도윤의 옷이 젖었다.'],
        ['-','open','세린이 코트 단추를 풀자 도윤은 시선을 피했다.'],
        ['-','red','현주는 잠시 후 빨간 재킷을 벗을 생각이었다.'],
        ['-','coat','도윤은 코트를 벗으려다 찬바람에 그만두었다.'],
        ['-','cardi','세린은 기온이 떨어져 갈색 가디건을 벗지 않았다.'],
        ['-','suit','“도윤 씨, 남색 정장으로 갈아입어 주세요.” 세린이 말했다.'],
        ['-','hat','세린은 검은 모자를 쓰고 싶다고 했다.'],
        ['-','scarf','현주가 노란 목도리를 목에 둘렀던 작년 겨울을 떠올렸다.'],
        ['-','coat','도윤은 코트를 벗은 선장을 바라봤다.'],
        ['-!','red','현주는 도윤이 코트를 벗는 모습을 카메라에 담았다.'],
        ['-!','hat','세린이 현주에게 검은 모자를 씌웠다.'],
        ['-!','suit','도윤은 남색 정장으로 갈아입기로 했다.'],
        ['-!','cardi','세린은 갈색 가디건의 소매 끝을 매만졌다.']
        ];
        for(const [mode,k,body] of rows){
            const [who,kind,tag,proposal]=matrix[k];
            check({library,first,bg,narrator:'여객선 일행',body,who,kind,tag,proposal,actualChange:mode[0]==='+',explicit:!mode.endsWith('!')});
        }
    }
    console.log(`실제 변화 훼손 ${misses[0]}/${counts[0]} · 잘못된 변화 수용 ${misses[1]}/${counts[1]}`);
}
