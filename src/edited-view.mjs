import { sourceKey } from '../plugin/core.mjs';
import { illustrationBlocks, scenePosition } from './context.mjs';
import { moveEpisode } from './addon/episode.mjs'; // [add] 씬북+ 답변 전체 그리기
import { plusNearest, plusOldAnchor } from './addon/paragraphs.mjs'; // [add] 씬북+
// Illustrations are stored against the exact reply text. When the user edits
// the reply, carry that swipe's illustrations over to the edited text.
const filled=view=>!!(view?.slots?.length||view?.draft?.length||view?.injected||view?.automatic||view?.plusEpisode/* [add] 씬북+ 콘티 */);
export function adoptEditedView(data,message,placement='end'){
    const views=data?.views;if(!views||typeof views!=='object')return false;
    const source=String(message.mes??''),swipe=message.swipe_id??0,key=sourceKey(source,swipe);
    if(filled(views[key])&&views[key].source===source)return false;
    const stale=Object.keys(views).filter(k=>k!==key&&k.startsWith(`${swipe}-`)&&filled(views[k]));
    const from=stale.findLast(k=>views[k].slots?.length)??stale.at(-1);
    if(!from)return false;
    const view=views[from],previous=view.source,blocks=illustrationBlocks(source),plusBefore=illustrationBlocks(String(previous??''));/* [add] 씬북+ */
    delete views[from];delete views[key];views[key]=view;view.source=source;
    for(const slot of view.slots??[]){
        const anchor=plusOldAnchor(slot.anchor,String(previous??''),plusBefore)/* [add] 씬북+ */;if(!anchor)continue;
        // Keep an inline picture beside its paragraph, including when that paragraph was the edited one.
        const block=anchor.quote?plusNearest(blocks,anchor,plusBefore)/* [add] 씬북+ 같은 글의 문단이 여럿이면 가까운 것 */??blocks.find(b=>b.index===anchor.index):null;
        slot.anchor=block?{index:block.index,quote:block.content}:{index:0,quote:''};
    }
    if(previous!==source)moveEpisode(view.plusEpisode,plusBefore,blocks); // [add] 씬북+ 콘티의 문단 번호도
    if(Array.isArray(view.draft))view.draft=view.draft.map(scene=>scenePosition(scene,{blocks},placement));
    // The stored plan was already handled for this reply; an edit must not replay it.
    if(view.automatic?.source===previous)view.automatic.source=source;
    return true;
}
