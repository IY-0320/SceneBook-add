// 씬북+ · 대사를 NovelAI가 그린 말풍선 안에만 써넣기 (68차)
// 전에는 대사가 정해진 글자 크기로 안 들어가면 글자를 키워 새 타원을 그려 덮었습니다. 그래서 얼굴 · 옆 말풍선 · 옆 칸을 가렸습니다.
// 이제 말풍선은 절대 새로 그리거나 키우지 않습니다. 글자 크기 · 줄 간격 · 여백 · 줄 나누기를 함께 맞춰 보고,
// 읽을 수 있는 크기로 안 들어가거나 말풍선 안쪽을 못 찾으면 그 말풍선은 지우지도 않고 NovelAI가 그린 그대로 둡니다.
import { plusWords, plusJoin, plusLines } from './cjk-wrap.mjs';
import { plusTate, plusFitV, plusDrawV } from './tate.mjs';

const NOSPACE='⁠',HANGUL=/[가-힣]/;
const SPACING=[{line:1.24,pad:.45,worth:1},{line:1.16,pad:.3,worth:.94},{line:1.08,pad:.18,worth:.88}];
// 가로쓰기 조각: 띄어쓰기에서 먼저 끊고, 한국어 낱말은 정말 좁을 때만 글자 사이에서 끊음(어색함 4점). 영어 낱말은 안 끊음.
function pieces(text){
    const tokens=[],pen=[];
    for(const token of plusWords(text)){
        const glued=token.startsWith(NOSPACE);
        if(glued||!HANGUL.test(token)){tokens.push(token);pen.push(glued?1:0);continue;}
        let first=true;
        for(const ch of token){
            if(!first&&!(HANGUL.test(ch)&&HANGUL.test(tokens.at(-1).at(-1)))){tokens[tokens.length-1]+=ch;continue;}
            tokens.push(first?ch:NOSPACE+ch);pen.push(first?0:4);first=false;
        }
    }
    return{tokens,pen};
}
// 말풍선 안 가로줄마다 가운데(cx)에서 좌우로 쓸 수 있는 폭
function rows(inside){
    const {w,h,mask}=inside,xs=[],ys=[];
    for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)if(mask[y*w+x]){xs.push(x);ys.push(y);}
    xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);
    const cx=xs[xs.length>>1],half=new Float64Array(h).fill(-1);
    for(let y=0;y<h;y++){if(!mask[y*w+cx])continue;let l=cx,r=cx;while(l>0&&mask[y*w+l-1])l--;while(r<w-1&&mask[y*w+r+1])r++;half[y]=Math.min(cx-l,r-cx);}
    let most=Math.max(...half),a=-1,b=-1;for(let y=0;y<h;y++)if(half[y]>most*.5){if(a<0)a=y;b=y;}
    const cy=ys[ys.length>>1];
    return{cx,half,wide:most,centres:a<0||Math.abs((a+b)/2-cy)<2?[cy]:[cy,(a+b)/2]};
}
export function plusFitH(ctx,inside,text,font,largest,smallest){
    const {cx,half,centres,wide}=rows(inside),{h}=inside,{tokens,pen}=pieces(text),n=tokens.length;if(!n)return null;
    ctx.font=`${font.weight} 100px ${font.family}`;
    const size1=line=>ctx.measureText(line).width/100,total=size1(tokens.reduce(plusJoin,'')),lost=size1(' ')*1.5,most=(wide*2-6)/smallest;
    // 가장 작은 글자로 10줄을 가득 채워도 안 들어가는 대사는 재 보지 않습니다.
    if(total*.99-9*lost>Math.min(10,Math.floor(h/(smallest*SPACING.at(-1).line)))*most)return null;
    // unit[i][j]: i~j-1 조각을 한 줄로 이은 길이. 가장 넓은 줄에도 안 들어가는 길이부터는 재지 않습니다(400자 대사에서 8만 번 → 몇천 번).
    const unit=tokens.map((_,i)=>{const row=new Float64Array(n+1).fill(Infinity);let line='';for(let j=i;j<n;j++){line=plusJoin(line,tokens[j]);row[j+1]=size1(line);if(row[j+1]>most)break;}return row;});unit[0][n]=total;
    let best=null;
    for(let s=largest;;s-=Math.max(1,s*.06)){
        const size=Math.max(smallest,Math.round(s));
        for(const {line,pad:space,worth} of SPACING){
            if(best&&size*worth<=best.score)break;
            const lineHeight=size*line,pad=Math.max(3,size*space);
            for(const cy of centres)for(let count=1;count<=10;count++){
                const top=cy-count*lineHeight/2;if(top<0||top+count*lineHeight>h)break;
                const room=k=>{let most=Infinity;for(let y=Math.floor(top+k*lineHeight);y<Math.min(h,Math.ceil(top+(k+1)*lineHeight));y++)most=Math.min(most,half[y]);return most*2-pad*2;};
                const done=plusLines(n,unit,pen,size,count,room,.8,lost);if(!done)continue;
                const score=size*worth*(1-.06*done.penalty-.01*count);
                if(!best||score>best.score)best={score,size,lineHeight,lines:done.cuts.map(([i,j])=>tokens.slice(i,j).reduce(plusJoin,'')),top,cx};
            }
        }
        if(size<=smallest)break;
    }
    return best;
}
// 말풍선마다 대사를 놓을 자리. 못 넣는 말풍선은 {kept:true}(그림 그대로), 대사가 없으면 null(전처럼 비움).
export function plusPlan(ctx,insides,lines,font,W,H){
    const scale=font.scale??1,base=Math.min(W,Math.sqrt(W*H)*.91),floor=Math.max(10,Math.round(base*.0155)),most=Math.round(W*.045);
    const fit=(inside,text,cap)=>{
        if(!inside)return null;
        const v=plusTate(text)?plusFitV(ctx,inside,text,font,Math.max(floor,Math.min(cap,Math.round(inside.w*.45))),floor):null;
        if(v)return{...v,seen:v.size};
        const small=Math.round(floor*scale),h=plusFitH(ctx,inside,text,font,Math.max(small,Math.min(Math.round(cap*scale),Math.round(inside.h*.45))),small);
        return h&&{...h,seen:h.size/scale};
    };
    const texts=insides.map((_,i)=>String(lines[i]??'').trim()),set=insides.map((inside,i)=>texts[i]?fit(inside,texts[i],most):null);
    // 한 그림의 대사는 비슷한 크기로: 가운데 크기의 1.3배까지만(넓은 말풍선은 조금 크게)
    const sizes=set.filter(Boolean).map(s=>s.seen).sort((a,b)=>a-b),page=Math.round((sizes[sizes.length>>1]??0)*1.3);
    return set.map((placed,i)=>!texts[i]?null:!placed?{kept:true}:placed.seen>page?fit(insides[i],texts[i],page)??placed:placed);
}
export function plusWrite(ctx,inside,placed,font){
    const dark=inside.paper[0]*.299+inside.paper[1]*.587+inside.paper[2]*.114<110,colour=dark?'#f4f4f4':'#141414';
    if(placed.vertical)plusDrawV(ctx,inside.x0,inside.y0,placed,font,colour);
    else{
        ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${font.weight} ${placed.size}px ${font.family}`;ctx.fillStyle=colour;
        for(const [k,line] of placed.lines.entries())ctx.fillText(line,inside.x0+placed.cx,inside.y0+placed.top+(k+.5)*placed.lineHeight);
        ctx.restore();
    }
    return{size:placed.size,lines:placed.lines.length,loose:false,...(placed.vertical?{vertical:true}:{})};
}
