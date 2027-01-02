// 씬북+ · 그림 설정의 '그릴 장수' 고르기 (58차): [AI 자동] [1장]~[6장]. AI 자동일 때만 최대 장수를 고릅니다.
import { el, segmented, field } from '../ui.mjs';

const CSS=`
.ap2-plus-count{display:flex;flex-direction:column;gap:8px;margin:12px 0 2px}
.ap2-plus-count>*{margin:0}
.ap2-plus-count-title{font-weight:600}
.ap2-plus-count>.ap2-segmented{display:grid;grid-template-columns:1.9fr repeat(6,minmax(0,1fr));width:100%}
.ap2-plus-count>.ap2-segmented>.ap2-segment{min-width:0;padding-inline:2px;white-space:nowrap}
`;
// row: 원래의 '최대 장 수' 줄(이 자리를 대신함)
export function plusCountPicker({scenes,fixed=0,row,onMax,onFixed}){
    if(!document.getElementById('ap2-plus-count-css')){const style=el('style');style.id='ap2-plus-count-css';style.textContent=CSS;document.head.append(style);}
    fixed=Number.isInteger(fixed)&&fixed>=0&&fixed<=6?fixed:0;
    const box=el('div','ap2-plus-count'),title=el('span','ap2-plus-count-title','그릴 장수'),help=el('p','ap2-muted'),numbers=[1,2,3,4,5,6];
    const choice=segmented('그릴 장수',[['0','AI 자동'],...numbers.map(n=>[String(n),`${n}장`])],String(fixed),value=>{fixed=Number(value);sync();onFixed();});
    const max=field('최대 장수',String(scenes),{choices:numbers.map(n=>[String(n),`${n}장`])});max.input.addEventListener('change',()=>{scenes=Number(max.read());sync();onMax(scenes);});
    function sync(){
        max.wrap.hidden=!!fixed;
        help.textContent=fixed?`답변 하나에 그림을 정확히 ${fixed}장 그립니다. ${fixed>3?'짧은 답변은 구도를 나눠 맞추고, 그래도 모자라면 그리지 않고 묻습니다.':`짧은 답변도 구도를 나눠 ${fixed}장을 맞춥니다.`} 어떤 장면을 그릴지는 AI가 정합니다.`
            :scenes>1?`답변에 그릴 만한 장면이 얼마나 있는지 AI가 보고 1~${scenes}장을 그립니다.`:`답변마다 1장까지 그립니다.`;
    }
    box.append(title,choice.wrap,max.wrap,help);row.replaceWith(box);sync();
    return{read:()=>fixed,setMax:n=>{scenes=n;max.input.value=String(n);sync();},sync};
}
