// 씬북+ · 말풍선 대사 줄 나누기 (일본어 · 중국어)
// 원본 lettering.mjs는 띄어쓰기로만 줄을 나눕니다. 일본어 · 중국어 대사는 띄어쓰기가 없어 한 단어로 취급되고,
// 원래 말풍선에 한 줄로 안 들어가면 대사 길이만큼 긴 새 타원을 덮어 그려 말풍선을 벗어났습니다.
// 그래서 가나 · 한자 글자 사이에서도 줄을 나눌 수 있게 낱말 조각을 만듭니다. 한국어 · 영어는 지금처럼 띄어쓰기로 나눕니다.
// 조각 앞의 NOSPACE 표시는 '앞 조각과 띄우지 않고 붙임'이라는 뜻이고, 줄로 합칠 때(join) 지워집니다.
const NOSPACE='⁠';
const CJK=/[぀-ヿㇰ-ㇿ㐀-䶿一-鿿豈-﫿ｦ-ﾟ]/;
// 줄 첫머리에 오면 안 되는 글자(닫는 괄호 · 문장부호 · 작은 가나 · 장음)와 줄 끝에 오면 안 되는 여는 괄호
const NO_START=/[、。，．,.!?！？…‥」』）)】〉》〕ー〜～ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ・：；:;]/;
const NO_END=/[「『（(【〈《〔]/;
export function plusWords(text){
    const out=[];
    for(const word of String(text??'').trim().split(/\s+/).filter(Boolean)){
        if(!CJK.test(word)){out.push(word);continue;}
        let first=true,piece='';
        const push=()=>{if(!piece)return;out.push(first?piece:NOSPACE+piece);first=false;piece='';};
        for(const ch of word){
            if(piece&&!NO_START.test(ch)&&!NO_END.test(piece.at(-1))&&(CJK.test(ch)||CJK.test(piece.at(-1))))push();
            piece+=ch;
        }
        push();
    }
    return out;
}
// 줄에 조각 하나를 더함(line이 비면 조각만). 표시는 지우고, 표시가 없으면 띄어 씀.
export function plusJoin(line,token){
    const glued=token.startsWith(NOSPACE),bare=glued?token.slice(1):token;
    return line?(glued?line+bare:`${line} ${bare}`):bare;
}
// 조각들을 count줄로 나누는 가장 나은 방법. unit[i][j]: i~j-1 조각을 한 줄로 이은 길이(글자 크기 1 기준),
// (그 줄에 절대 못 들어가는 길이부터는 Infinity. 전체 길이 unit[0][n]만은 늘 맞음)
// pen[j]: j번째 조각 앞에서 끊는 어색함, room(k): k번째 줄에 쓸 수 있는 길이, even: 줄 길이를 고르게 하는 정도,
// lost: 줄을 나눌 때 없어지는 띄어쓰기 하나의 길이(글자 크기 1 기준). 모든 줄을 합쳐도 모자라면 나눠 보지 않고 바로 그만둡니다.
export function plusLines(n,unit,pen,size,count,room,even=0,lost=Infinity){
    const rooms=[];let all=0;for(let k=0;k<count;k++){const most=room(k);if(!(most>0))return null;rooms.push(most);all+=most;}
    if((unit[0][n]*.99-(count-1)*lost)*size>all)return null;
    const cost=Array.from({length:count+1},()=>new Float64Array(n+1).fill(Infinity)),from=Array.from({length:count+1},()=>new Int32Array(n+1).fill(-1)),each=unit[0][n]/count;
    cost[0][0]=0;
    for(let k=0;k<count;k++){const most=rooms[k];for(let i=0;i<n;i++){if(cost[k][i]===Infinity)continue;
        for(let j=i+1;j<=n;j++){
            if(unit[i][j]*size>most)break;
            const off=even?(unit[i][j]-each)/each:0,v=cost[k][i]+(j<n?pen[j]:0)+even*off*off;
            if(v<cost[k+1][j]){cost[k+1][j]=v;from[k+1][j]=i;}
        }}}
    if(cost[count][n]===Infinity)return null;
    const cuts=[];for(let k=count,j=n;k>0;k--){const i=from[k][j];cuts.unshift([i,j]);j=i;}
    return{cuts,penalty:cost[count][n]};
}
