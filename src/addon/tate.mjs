// 씬북+ · 일본어 대사 세로쓰기
// 일본 만화처럼 일본어(가나가 든) 대사는 말풍선 안에 세로로, 오른쪽 줄부터 왼쪽으로 써넣습니다.
// 한국어 · 영어 · 중국어(가나 없음)는 원본처럼 가로쓰기입니다. 한국어로 바꾼 대사도 가로로 들어갑니다.
// bubble-fit.mjs가 이 파일의 plusTate · plusFitV · plusDrawV를 부릅니다.
// (68차) 원래 말풍선에 안 들어가면 새 타원을 크게 그려 덮던 plusOwnV를 없앴습니다. 안 들어가면 null을 돌려줍니다.
import { plusWords, plusJoin, plusLines } from './cjk-wrap.mjs';

const KANA=/[぀-ヿㇰ-ㇿｦ-ﾟ]/,HANGUL=/[가-힣ᄀ-ᇿ㄰-㆏]/;
export const plusTate=text=>KANA.test(String(text??''))&&!HANGUL.test(String(text??''));

// 세로로 쓸 때 90도 돌려 그리는 글자(장음 · 물결 · 줄임표 · 괄호 등)
const TURN=/[ー－—―‐\-~〜～…‥「」『』（）()【】〈〉《》〔〕［］\[\]＜＞<>＝=：:；;]/;
// 칸 오른쪽 위로 붙는 문장부호, 조금 오른쪽 위로 가는 작은 가나
const CORNER=/[、。，．,.]/,SMALL=/[ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ]/;
const NOSPACE='\u2060',BREAK_AFTER=/[、。，．,.!?！？…‥」』）)】〉》〕\s]/;
const HIRA=/[\u3041-\u309f]/,KATA=/[\u30a1-\u30ff\uff66-\uff9f]/,KANJI=/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff々〆]/;
// 글자 칸 사이(step) · 줄 사이(gap) · 말풍선 테두리와의 여백(pad), 모두 글자 크기 기준. 넉넉한 것부터, 아래로 갈수록 빽빽함.
const SPACING=[{step:1.04,gap:1.32,pad:.45,worth:1},{step:1.02,gap:1.22,pad:.3,worth:.93},{step:1,gap:1.14,pad:.18,worth:.87}];

// 글자 수로 재는 세로 길이(띄어쓰기는 반 칸)
const chars=text=>[...String(text)];
const tall=text=>chars(text).reduce((sum,ch)=>sum+(ch===' '?.5:1),0);
// 한국어 손글씨 글꼴은 가나가 작고 한자는 없어서(기기 글꼴로 나옴) 한 줄에 큰 글자와 작은 글자가 섞입니다.
// 실제로 그려지는 크기를 재서, 글자 칸 안에서 가나 · 한자가 보통 일본어 글꼴과 비슷한 크기가 되게 맞춥니다.
function inks(ctx,font){
    const look=(sample,want)=>{
        ctx.save();ctx.font=`${font.weight} 100px ${font.family}`;ctx.textAlign='center';ctx.textBaseline='middle';
        let size=0,dx=0,dy=0;const list=[...sample];
        for(const ch of list){const m=ctx.measureText(ch),l=m.actualBoundingBoxLeft,r=m.actualBoundingBoxRight,a=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent;size+=Math.max(l+r,a+d)/100;dx+=(l-r)/200;dy+=(a-d)/200;}
        ctx.restore();const n=list.length,scale=Math.min(1.7,Math.max(.85,want/(size/n)));
        return Number.isFinite(scale)&&size>0?{scale,dx:dx/n*scale,dy:dy/n*scale}:{scale:1,dx:0,dy:0};
    };
    return{kana:look('あのきまれコラメ',.84),kanji:look('国書連絡',.92)};
}
// 말풍선 안 세로 줄마다 가운데(cy)에서 위아래로 쓸 수 있는 길이
function columns(inside){
    const {w,h,mask}=inside,xs=[],ys=[];
    for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)if(mask[y*w+x]){xs.push(x);ys.push(y);}
    xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);
    const cx=xs[xs.length>>1],cy=ys[ys.length>>1],top=new Int32Array(w).fill(-1),bottom=new Int32Array(w).fill(-1);
    for(let x=0;x<w;x++){
        if(!mask[cy*w+x])continue;
        let t=cy,b=cy;while(t>0&&mask[(t-1)*w+x])t--;while(b<h-1&&mask[(b+1)*w+x])b++;
        top[x]=t;bottom[x]=b;
    }
    // 꼬리는 빼고, 키가 절반이 넘는 부분의 가운데
    let most=0;for(let x=0;x<w;x++)if(top[x]>=0)most=Math.max(most,bottom[x]-top[x]);
    let a=-1,b=-1;for(let x=0;x<w;x++)if(top[x]>=0&&bottom[x]-top[x]>most*.5){if(a<0)a=x;b=x;}
    return{centres:a<0||Math.abs((a+b)/2-cx)<2?[cx]:[cx,(a+b)/2],cy,top,bottom};
}
// 「ね。……」처럼 앞 글자에 붙은 말줄임표를 따로 떼어 둡니다(줄이 넘치면 「……」가 혼자 한 줄로 갈 수 있게).
function splitDots(tokens){
    return tokens.flatMap(token=>{
        const glued=token.startsWith(NOSPACE),bare=glued?token.slice(1):token,at=bare.search(DOTS);
        return at>0?[(glued?NOSPACE:'')+bare.slice(0,at),NOSPACE+bare.slice(at)]:[token];
    });
}
// 끊는 자리의 어색한 정도: 띄어쓰기 · 문장부호 뒤 0, 히라가나 다음 한자 · 가타카나(말 덩어리 사이) 0.3,
// 한자 · 가타카나 다음 히라가나(焼|いて) 3, 히라가나 사이(いってらっ|しゃい) 5, 작은 가나 뒤 6, 가타카나 · 한자 묶음 안 8
// 종조사(から|ね。처럼 문장 끝 ね · よ 등)는 앞말과 한 세트라 떼지 않음 9. 「……」 앞은 줄이 넘칠 때 떨어져도 됨 0.5.
const ENDING=/^[ねよなわぞさか][、。，．,.!?！？…‥〜～ー]*$/,DOTS=/[…‥・.]{2,}/;
function breakCost(prev,token,last_){
    if(!token.startsWith(NOSPACE))return 0;
    const bare=token.slice(1),last=[...prev].at(-1),first=[...bare][0];
    if(DOTS.test(bare.slice(0,2)))return .5;
    if(ENDING.test(bare)&&(last_||/[、。，．,.!?！？…‥〜～]/.test(bare))&&HIRA.test(last))return 9;
    if(BREAK_AFTER.test(last))return 0;
    if(SMALL.test(last))return 6; /* 待っ|て처럼 작은 가나 뒤 */
    if(HIRA.test(last))return KANJI.test(first)||KATA.test(first)?.3:HIRA.test(first)?(/[にをはがで]/.test(last)?2.5:5):2; /* 連絡もなしに|こんな처럼 조사 뒤는 조금 나음 */
    if((KANJI.test(last)||KATA.test(last))&&HIRA.test(first))return 3;
    if((KATA.test(last)&&KANJI.test(first))||(KANJI.test(last)&&KATA.test(first)))return .8; /* キャラメル|両方 */
    if((KATA.test(last)&&KATA.test(first))||(KANJI.test(last)&&KANJI.test(first)))return 8;
    return 4;
}
// 원래 말풍선 안에 들어가는 세로 줄들. 글자 크기 · 간격 · 끊는 자리의 어색함을 함께 따져 가장 나은 것을 고릅니다
// (어색함 1점마다 글자 크기 6%만큼 손해로 셈). 오른쪽 줄이 첫 줄입니다. smallest로도 안 들어가면 null.
export function plusFitV(ctx,inside,text,font,largest,smallest){
    const {centres,cy,top,bottom}=columns(inside),{w}=inside,tokens=splitDots(plusWords(text)),n=tokens.length;
    if(!n)return null;
    const pen=tokens.map((token,j)=>j?breakCost(tokens[j-1],token,j===n-1):0);
    // unit[i][j]: i~j-1 조각을 한 줄로 이었을 때 글자 크기 1 기준 길이. 글자 수라서 앞에서부터 더한 값(sum)으로 바로 나옵니다.
    const sum=new Float64Array(n+1),gaps=tokens.map(token=>token.startsWith(NOSPACE)?0:.5);tokens.forEach((token,j)=>{sum[j+1]=sum[j]+gaps[j]+tall(token.replace(NOSPACE,''));});
    let longest=0;for(let x=0;x<w;x++)if(top[x]>=0)longest=Math.max(longest,bottom[x]-top[x]);
    const total=sum[n]-gaps[0],most=(longest-6)/smallest; /* 가장 작은 글자로 가장 긴 줄에 들어가는 글자 수 */
    if(total*.99-8*.5>Math.min(9,Math.floor(w/(smallest*SPACING.at(-1).gap)))*most)return null;
    const unit=tokens.map((_,i)=>{const row=new Float64Array(n+1).fill(Infinity);for(let j=i;j<n;j++){row[j+1]=sum[j+1]-sum[i]-gaps[i];if(row[j+1]>most)break;}return row;});unit[0][n]=total;
    // 줄마다 쓸 수 있는 위 · 아래 끝. 말풍선을 벗어나면 null
    const spans=(cx,count,colWidth,pad)=>{
        const right=cx+count*colWidth/2;if(right>w||right-count*colWidth<0)return null;
        const out=[];
        for(let k=0;k<count;k++){
            let t=0,b=Infinity;
            for(let x=Math.floor(right-(k+.9)*colWidth);x<Math.ceil(right-(k+.1)*colWidth);x++){if(!(top[x]>=0))return null;t=Math.max(t,top[x]);b=Math.min(b,bottom[x]);}
            out.push([t+pad,b-pad]);
        }
        return out;
    };
    // 줄마다 시작하는 높이. level: 만화처럼 줄 머리를 맞춤, 아니면 줄마다 말풍선 모양에 맞춰 가운데로. 안 들어가면 null
    const begin=(ends,long,level)=>{
        if(!level)return ends.every((end,k)=>end[1]-end[0]>=long[k])?ends.map((end,k)=>Math.min(end[1]-long[k],Math.max(end[0],cy-long[k]/2))):null;
        const head=Math.max(...ends.map(end=>end[0])),free=Math.min(...ends.map((end,k)=>end[1]-head-long[k]));if(free<0)return null;
        return ends.map(()=>head+Math.min(free,Math.max(0,cy-Math.max(...long)/2-head)));
    };
    let best=null;
    for(let s=largest;;s-=Math.max(1,s*.06)){
        const size=Math.max(smallest,Math.round(s));
        for(const {step,gap,pad:space,worth} of SPACING){
            if(best&&size*worth<=best.score)break;
            const pad=Math.max(3,size*space);
            for(const cx of centres)for(let count=1;count<=9;count++){
                const ends=spans(cx,count,size*gap,pad);if(!ends)break;
                const head=Math.max(...ends.map(end=>end[0]));
                for(const level of [true,false]){
                    const done=plusLines(n,unit,pen,size*step,count,level?k=>ends[k][1]-head:k=>ends[k][1]-ends[k][0],.9,.5);if(!done)continue;
                    const score=size*worth*(level?1:.94)*(1-.06*done.penalty-.01*count);
                    if(!best||score>best.score)best={score,size,step,gap,pad,level,cx,cuts:done.cuts};
                }
            }
        }
        if(size<=smallest)break;
    }
    if(!best)return null;
    const {size,step,level,cx,cuts}=best,lines=cuts.map(([i,j])=>tokens.slice(i,j).reduce(plusJoin,'')),long=lines.map(line=>tall(line)*size*step);
    // 크기와 줄 나눔은 그대로 두고, 자리가 남으면 줄 사이만 넉넉하게
    for(let gap=Math.max(best.gap,SPACING[0].gap);;gap=Math.max(best.gap,gap-.04)){
        const ends=spans(cx,lines.length,size*gap,best.pad),starts=ends&&begin(ends,long,level);
        if(starts)return{vertical:true,size,step,colWidth:size*gap,lines,cx,starts};
        if(gap<=best.gap)return null;
    }
}
// 세로 줄들을 그림. (x0,y0)은 말풍선 안쪽 영역의 왼쪽 위, placed.cx · starts는 그 안의 가운데 · 줄마다 시작하는 높이.
export function plusDrawV(ctx,x0,y0,placed,font,colour){
    const {size,step,colWidth,lines,starts}=placed,right=x0+placed.cx+lines.length*colWidth/2,ink=inks(ctx,font);
    ctx.save();ctx.fillStyle=colour;ctx.textAlign='center';ctx.textBaseline='middle';
    for(const [k,line] of lines.entries()){
        const x=right-(k+.5)*colWidth;let y=y0+starts[k];
        for(const ch of chars(line)){
            if(ch===' '){y+=size*step*.5;continue;}
            const cy=y+size*step/2,{scale,dx,dy}=KANJI.test(ch)?ink.kanji:ink.kana;
            ctx.font=`${font.weight} ${size*scale}px ${font.family}`;
            if(TURN.test(ch)){ctx.save();ctx.translate(x,cy);ctx.rotate(Math.PI/2);ctx.fillText(ch,0,0);ctx.restore();}
            else if(CORNER.test(ch))ctx.fillText(ch,x+size*.55,cy-size*.55);
            else if(SMALL.test(ch))ctx.fillText(ch,x+dx*size+size*.1,cy+dy*size-size*.1);
            else ctx.fillText(ch,x+dx*size,cy+dy*size);
            y+=size*step;
        }
    }
    ctx.restore();
}
