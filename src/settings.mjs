import { DEFAULTS } from '../plugin/core.mjs';
import { migrateWorkflow } from './automatic.mjs';
import { openHistory, packHistory } from './addon/settings-history.mjs'; // [add] 씬북+ 이전 설정 기록 줄이기
const KEY='autopic2',HISTORY='scenebookSettingsHistory';
export const CLIENT_DEFAULTS={...DEFAULTS,placement:'end',leanPrompt:false,autoSize:true,frame:'soft',frameWide:'',customFrames:[],look:'',frameInk:'',analysisLength:0,imageTools:'tap',galleryHidden:[],pageFormat:'single',panelCount:0,cutLayout:'story',planSource:'reply',separateProfileId:'',separateLength:16000,speechBubbles:false,bubbleLettering:true,bubbleFont:'plex',bubbleFontName:'',photos:'off',captions:false,galleryFavorites:[]};
CLIENT_DEFAULTS.fixedScenes=0; // [add] 씬북+ 그릴 장수: 0 = AI 자동(최대 maxScenes), 1~6 = 정확히
CLIENT_DEFAULTS.bubbleTranslate=false; // [add] 씬북+ 한국어 번역본 생성하기
export function settingsSnapshot(value){return {...Object.fromEntries(Object.keys(DEFAULTS).filter(k=>value?.[k]!==undefined).map(k=>[k,structuredClone(value[k])])),...(value?.look!==undefined?{look:value.look}:{})/* [add] 씬북+ 그림체도 되돌림 */,fixedScenes:value?.fixedScenes??0/* [add] 씬북+ 그릴 장수 */,characterVisuals:structuredClone(value?.characterVisuals??{})};}
export function preserveSettings(store,value,{now=Date.now(),reason='변경 전',force=false}={}){
    const previous=store[KEY];
    if(previous&&JSON.stringify(settingsSnapshot(previous))!==JSON.stringify(settingsSnapshot(value))){
        const history=Array.isArray(store[HISTORY])?store[HISTORY]:[];
        if(force||!history.length||now-history[0].time>60000){history.unshift({time:now,reason,settings:settingsSnapshot(previous)});store[HISTORY]=packHistory(history.slice(0,10))/* [add] */;}
    }
    // Retain future/legacy fields owned by this extension; no whole-store reset.
    store[KEY]={...previous,...structuredClone(value)};
    return store[KEY];
}
export function initializeSettings(store){
    const saved=store[KEY],next=migrateWorkflow(saved,CLIENT_DEFAULTS);
    // Adopt reply-bottom placement once for existing installations, without
    // changing prompts, generation settings or a later explicit inline choice.
    if(next.replyPlacementVersion!==1){next.placement='end';next.replyPlacementVersion=1;}
    const changed=JSON.stringify(saved)!==JSON.stringify(next);
    if(changed)preserveSettings(store,next,{reason:'업데이트 전',force:true});
    return changed;
}
export function settingsHistory(store){return structuredClone(openHistory(Array.isArray(store[HISTORY])?store[HISTORY]:[])/* [add] */);}
