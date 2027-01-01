// 답변 전체 콘티 · 만화 장을 실제와 같은 순서로 읽는 시험 부품 (unit-rebase.mjs가 씀)
globalThis.document??={addEventListener(){},createElement:()=>({style:{},classList:{add(){}},append(){},setAttribute(){},dataset:{}}),head:{append(){}},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,hidden:false,visibilityState:'visible'};globalThis.window??=globalThis;
const X={autopic2_scene_link:true};globalThis.SillyTavern={getContext:()=>({extensionSettings:X,name1:'나리',chat:[]})};
const B=new URL('../../',import.meta.url).href;
export const L=await import(B+'src/addon/scene-link.mjs'),I=await import(B+'src/injection.mjs'),C=await import(B+'src/context.mjs'),K=await import(B+'plugin/core.mjs'),T=await import(B+'src/plan-text.mjs'),RB=await import(B+'src/addon/link-rebase.mjs'),E=await import(B+'src/addon/episode.mjs'),CO=await import(B+'src/comic.mjs'),PR=await import(B+'src/addon/page-rescue.mjs'),RV=await import(B+'src/revision.mjs'),PS=await import(B+'src/addon/page-shape.mjs');
export const DF=await import(B+'src/addon/dialogue-fill.mjs');
export const LIB=[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',profiles:[{id:'p1',name:'무대',outfit:'red stage dress',appearance:''}]},{id:'b',name:'민준',appearance:'boy, brown hair, glasses',outfit:'white shirt, jeans',profiles:[]},{id:'c',name:'유진',appearance:'girl, silver hair',outfit:'',profiles:[]}];
export const cfg0={model:'nai-diffusion-5-full',maxScenes:8,placement:'inline',playerMode:'auto',library:LIB,pageFormat:'comic',speechBubbles:true};
const ok1=v=>v;
// index.js analyze()와 같은 순서
export function read(config,mes,scenes,{existing=[],direction='',scope='all'}={}){
  const blocks=C.illustrationBlocks(mes);scenes=PR.plusRescue(structuredClone(scenes),config,{existing});
  const rd=L.linkReader(config,{existing,direction,total:scenes.length}),talk=DF.talkFiller(config,blocks,scenes,{existing,direction}),out=[];
  for(const [i,input] of scenes.entries()){
    const link=rd.open(input),raw=C.scenePosition?C.scenePosition(input,{blocks},config.placement):{...input,after:input.after??blocks.at(-1).index};if(existing[i]){raw.after=existing[i].after;raw.evidence=existing[i].evidence;}
    const page=config.pageFormat!=='single'?CO.readPage(input,ch=>C.compileCharacter(link.wear(ch),config.library,config.playerMode)):null;PR.apartWear(page);
    if(page)raw.characters=PS.plusCast(raw.characters);
    const scene=K.normalizeScene({...raw,prompt:raw.prompt||page?.panels[0].text,title:'',characters:(raw.characters??[]).map(ch=>C.compileCharacter(link.wear(ch),config.library,config.playerMode)).filter(Boolean)},config.model,blocks.length);
    if(page)Object.assign(scene,{page,pageFormat:config.pageFormat,bubbles:!!config.speechBubbles});
    talk(scene,input);if(config.plusEpisode)scene.plusSpan=E.readSpan(input,blocks);
    link.close(scene);if(existing[i]?.plusLink)scene.plusLink=L.plusRedo(existing[i].plusLink,scene,existing[i]);
    out.push(existing.length?L.plusRevised(RV.mergeRevision(existing[i],scene,scope),scene,scope):scene);
  }return out;
}
let N=0;
export function room(o={}){const chat=[],config={...cfg0,...o};return{chat,config,
  add(mes,name='서연'){const m={is_user:false,name,mes,swipe_id:0,extra:{}};const view={source:mes,draft:[],slots:[]};m.extra.autopic2={views:{[K.sourceKey(mes,0)]:view}};m.view=view;chat.push(m);return m;},
  reply(mes,scenes,draw=true,single=false){this.add(mes);const c={...config,...(single?{pageFormat:'single'}:{})};const s=read(L.plusLinked(c,chat,chat.length-1),mes,scenes);const v=chat.at(-1).view;v.draft=s;if(draw)for(const x of s)this.draw(v,x);return s;},
  episode(mes,pages,at=null){if(at===null){this.add(mes);at=chat.length-1;}const blocks=C.illustrationBlocks(mes),link=L.episodeLink(config,chat,at);const s=read({...config,plusLink:link,plusEpisode:{count:0,from:1,to:blocks.at(-1).index}},mes,pages);
    const plan={id:'ep'+(++N),format:'comic',bubbles:true,count:0,panelCount:0,placement:'end',pages:s.filter(x=>x.page?.panels?.length)};plan.pages.forEach((p,i)=>p.plusEp={id:plan.id,no:i+1});chat[at].view.plusEpisode=plan;return plan;},
  drawPage(at,plan,page){const v=chat[at].view;const j={id:crypto.randomUUID(),url:'/x.png',plusLink:structuredClone(page.plusLink),episode:{id:plan.id,no:page.plusEp.no,sig:E.pageSig(plan,page)},pageScene:structuredClone({...page,plusLink:undefined})};const slot={id:crypto.randomUUID(),episode:{id:plan.id,no:page.plusEp.no},anchor:{index:E.placeOf(page)},versions:[j],selected:0};v.slots.push(slot);return slot;},
  draw(v,s){const slot={id:crypto.randomUUID(),anchor:{index:s.after??0},versions:[{id:crypto.randomUUID(),url:'/x.png',plusLink:structuredClone(s.plusLink),plainScene:structuredClone({...s,plusLink:undefined}),...(s.page?{pageScene:structuredClone({...s,plusLink:undefined})}:{})}],selected:0};v.slots.push(slot);return slot;},
  pin(at,worn,x={}){chat[at].extra.autopic2.plusBase={id:'B'+(++N),state:{label:'기준',place:'park',worn,people:Object.keys(worn),...x}};},
  off(at){chat[at].extra.autopic2.plusBase={id:'B'+(++N),off:true};},auto(at){delete chat[at].extra.autopic2.plusBase;},
  open(at){const m=chat[at],plan=m.view.plusEpisode,drawn=p=>!!E.slotOfPage(m.view,plan,p);const made=RB.plusRebase(plan.pages,L.episodeLink(config,chat,at),config.library,{chat,index:at,playerMode:'auto',keep:drawn});if(made.plusPinned)plan.pages.splice(0,plan.pages.length,...made);return plan;},
  stored(at){return RB.plusRebase(chat[at].view.draft,L.plusLinked(config,chat,at).plusLink,config.library,{chat,index:at,playerMode:'auto'});}
};}
export const show=(pages,label='')=>{console.log(label);pages.forEach((p,i)=>{p.characters?.forEach(c=>console.log(`  ${i+1}장 장면인물 ${c.name}: ${c.prompt}`));p.page?.panels.forEach((x,k)=>x.characters.length?x.characters.forEach(c=>console.log(`  ${i+1}장${k+1}칸 ${c.name}: ${c.prompt}`)):console.log(`  ${i+1}장${k+1}칸 (${x.text})`));});};
export const sc=(name,outfit,more={})=>({name,...(outfit?{outfit}:{}),action:'girl, smiling',...more});
export const pn=(blocks,...characters)=>({text:'view '+blocks,...(blocks?{blocks:[blocks].flat()}:{}),characters});
