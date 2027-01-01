// 씬북+ · 태그가 옷인지, 표정 · 동작인지, 몸의 생김새인지 알아보기 (64차). AI를 부르지 않고 낱말로만 봅니다.
// 이어 그리기에서 사람이 글로 고친 옷만 다음 장면에 넘기려고 씁니다(scene-link.mjs).
const words=list=>new RegExp(`(?:^|[^a-z])(?:${list.trim().split(/\s*\|\s*|\s*\n\s*/).filter(Boolean).join('|')})(?![a-z])`,'i');
// 머리 묶음과 안경: 외형에 적힌 것을 다른 것으로 바꾸면(twintails → ponytail) 외형을 고친 것으로 봅니다.
const HAIR=words(`(?:side )?ponytails?|twin-?tails?|pigtails?|braids?|braided|(?:double |hair )?buns?|updo|topknot|chignon|hair (?:up|down|tied|tied back)|tied hair`),LENS=words(`glasses|eyewear|sunglasses|goggles|monocle`);
// 입는 것 · 걸치는 것, 그리고 옷차림을 뜻하는 말
const WEAR=words(`
(?:sun|mini|night|house|ball|under|over)?(?:dress(?:es)?|skirts?|gowns?)|microskirts?|petticoats?|pinafores?|tunics?|tabards?|togas?|tutus?|kilts?|culottes|sarongs?|(?:t-|under|sweat|night|over)?shirts?|tees?|blouses?|tops?|bandeaus?|camisoles?|chemises?|sweaters?|pullovers?|jumpers?|cardigans?|boleros?|hoodies?|(?:rain|over|pea|tail|waist)?coats?|jackets?|windbreakers?|anoraks?|parkas?|blazers?|vests?|(?:swim|body|jump|track|pant|space|cat|bunny|wet|plug|dress )?suits?|rash ?guards?|swimwear|tuxedos?|uniforms?|gakuran|serafuku|kimonos?|yukatas?|hakamas?|haoris?|furisode|jinbei|hanbok|jeogori|durumagi|cheongsam|qipao|hanfu|ao dai|saris?|dirndl|(?:bath)?robes?|capes?|capelets?|cloaks?|shawls?|stoles?|ponchos?|maid|(?:sweat)?pants|trousers|slacks|jeans|denim|shorts|bloomers|buruma|leggings?|tights|pantyhose|(?:body-?)?stockings?|fishnets?|thigh-?highs?|knee-?highs?|over-kneehighs|zettai ryouiki|socks?|tabi|legwear|footwear|shoes?|boots?|sneakers|heels|stilettos|pumps|loafers|sandals|slippers|geta|mary janes|flip-flops
hats?|caps?|fedoras?|berets?|beanies?|hoods?|helmets?|crowns?|tiaras?|veils?|hijabs?|bonnets?|headbands?|hairbands?|headdress|headwear|headphones|earmuffs|headscar(?:f|ves)|kerchiefs?|bandanas?|ribbons?|bows?|scrunchies?|hairpins?|hairclips?|barrettes?|hair ornaments?|hair flower|flower crown|wreath|circlet
scar(?:f|fs|ves)|mufflers?|neckties?|ties?|bow-?ties?|neckerchief|cravats?|ascots?|chokers?|necklaces?|pendants?|lockets?|collars?|earrings?|piercings?|bracelets?|bangles?|rings?|anklets?|brooch(?:es)?|badges?|wristwatch|watch(?:es)?|gloves?|mittens?|gauntlets?|belts?|suspenders|sash|obi|aprons?|armou?r|breastplate|pauldrons?|glasses|eyewear|sunglasses|goggles|monocle|eyepatch|blindfold|masks?|bandages?|bandaids?|sarashi|backpacks?|satchels?|handbags?|purses?|(?:shoulder|school|tote|messenger|hand) bags?|lanyard|epaulettes|harness|holsters?|cufflinks?|cuffs?
(?:arm|leg|wrist|ankle|neck|hand|head|knee|elbow|shoulder|thigh)[- ]?(?:warmers?|cuffs?|guards?|pads?|wraps?|bands?|chains?|straps?|holsters?)
bikinis?|swimsuits?|leotards?|lingerie|underwear|undergarments?|bras?|bralette|pant(?:y|ies)|thongs?|g-strings?|boxers|briefs|loincloth|fundoshi|pajamas|pyjamas|sleepwear|loungewear|negligees?|babydoll|overalls|dungarees|rompers?|onesies?|corsets?|bustiers?|garters?|turtlenecks?|jerseys?|sportswear|activewear|streetwear|clothes|clothing|outfits?|costumes?|attire|garments?|cosplay|towels?
sleeves?|sleeveless|neckline|v[- ]?neck|(?:one|cold|open|off)[- ]shoulder|cleavage cutout|frills?|lace trim|fur trim|plaid|argyle|barefoot|bare feet|bare shoulders|strapless|backless|naked|nude|topless|shirtless|bottomless|undressed|unbuttoned|open-toe
`);
// 몸의 생김새: 다음 그림에는 등록된 외형이 대신 들어갑니다.
const BODY=words(`hair|(?:bob|pixie|hime|buzz|under) ?cut|eyes?|pupils|iris|heterochromia|eyelashes|eyebrows?|bangs|ahoge|sidelocks|skin|tan|freckles|mole|scars?|tattoos?|breasts?|cleavage|chest|abs|muscles?|muscular|thighs?|hips?|waist|navel|midriff|belly|stomach|collarbones?|armpits?|petite|slim|slender|curvy|plump|chubby|tall|short|mature|aged up|young|teen(?:age)?r?|adult|old|elderly|beard|stubble|mustache|goatee|ears|tails?|horns?|wings|fangs?|halo|makeup|lipstick|eyeliner|fingernails|toenails|nails|nail polish`);
// 표정 · 자세 · 동작. ~ing는 아래에서 따로 봅니다.
const POSE=words(`
smiles?|grins?|smirk|frown|pout|scowl|glare|blush|tears?|sobs?|laugh|sigh|yawn|wink|stare|gaze|expression(?:less)?|ahegao|emotionless|(?:open|closed|parted|wavy) (?:mouth|lips|eyes)|(?:one|half-closed|half|wide) eyes? ?(?:closed|open)?|eyes? closed|half-closed eyes|wide-eyed|tongue(?: out)?|teeth|sweat(?:drop|ing)?|nervous|embarrassed|shy|angry|anger|annoyed|sad|happy|joy(?:ful)?|surprised|shocked|scared|afraid|fear|worried|serious|calm|tired|sleepy|asleep|awake|drunk|dazed|confused|determined|disgusted|lonely|excited|relaxed|bored|jealous|smug|pain|ecstasy
hands?|fingers?|fists?|thumbs?|arms?|elbows?|wrists?|palms?|knees?|legs?|feet|foot|head|heads|shoulders?|cheeks?|chin|forehead|back to back|on (?:back|side|stomach|bed|lap|floor|chair|sofa)|all fours|seiza|wariza|indian style|crossed|outstretched|raised|clenched|spread|bent|bent over|arched|tilt(?:ed)?|turned|turns|upside-down|pose|posture|contrapposto|v|peace sign|salute|wave|waves|nod|nods|hugs?|embrace|kiss(?:es)?|cuddle|lap pillow|piggyback|princess carry|handshake|high five|kneel|squat|crouch|jump|run|runs|sits?|stands?|lies|walks?|looks?|holds?|reach(?:es)?|leans?|grabs?|lifts?|tugs?|pulls?|pulled|lifted|removed|undress|from (?:side|behind|above|below|front)|pov|close-?up|upper body|cowboy shot|full body|focus|profile|speech bubble|she|he|they|her|his
`);
// 옷을 만지거나 들추는 말(옷 이름이 들어 있어도 동작). 그 밖의 ~ing로 시작하는 옷(spring dress, running shoes)은 옷입니다.
const VERB=/^(?:hold|adjust|remov|grab|pull|lift|tug|(?:un)?ty|(?:un)?button|(?:un)?zipp|unbuckl|fix|touch|clutch|gripp|bit|carry|tak|putt|open|clos|hid|cover|smooth|straighten|fold|hugg|wav|twirl|spinn|throw|dropp|pick|reach|look|star|gaz|peek|undo|(?:un)?dress|chang|show|offer|giv|hand|receiv|try|wash|iron|sew|knitt|shak|wip|smil|cry|laugh|play|point|tipp|flipp|kiss|lick|smell|sniff|strok|rubb|squeez|tear|ripp|cutt|stepp|stand|sitt|lean|ly|kneel|liv|us|wrapp|draw|wring|hang|help|mak|buy|sell|search|stuff)ing$/;
const TOUCH=/\b(?:hands?|fingers?|arms?|head|face) (?:on|in|under|over|around|through|behind)\b|\b(?:in|over|under) (?:(?:her|his|their|own|one|both|the) )*(?:hands?|arms?|mouth|teeth)$|\b(?:lift|tug|pull|grab|hold|adjust|bite|peek|flip|shot|slip)$|\b(?:on|from|at|mountain|hill|table|roof) ?top\b|\b(?:polite|deep) bow\b|\bbows? (?:to|at)\b|^watches\b|\bblown\b|\baside$|\bpantyshot\b/;
const NOUN=/(?:^|-| )(?:(?:ear)?ring|piercing|(?:body-?)?stocking|(?:g-)?string|clothing|legging|lining)$/;
const plain=tag=>String(tag??'').toLowerCase().replace(/_/g,' ').replace(/-?\d*\.?\d+::|::/g,'').replace(/[{}[\]()]/g,'').replace(/\s+/g,' ').trim();
const STANCE=/^(?:standing|sitting|walking|lying|posing|dancing|running|dressed|clad) (?=in )/i,IN=/^in (?:an? |the |her |his |their |own )?/i;
// 옷 이름 뒤에 움직임(scarf fluttering in the wind). 뒤에 또 옷이 오면(dress with matching gloves) 옷입니다.
const moving=list=>{if(list.some(x=>x==='and'||x==='while'))return false;const at=list.findIndex((x,i)=>i&&/ing$/.test(x)&&!NOUN.test(x));return at>0&&WEAR.test(list.slice(0,at).join(' '))&&!WEAR.test(list.slice(at+1).join(' '));};
// 'wear' | 'body' | 'pose' | ''(모름)
export function tagKind(tag){
    const text=plain(tag).replace(STANCE,'');if(!text)return'';
    const list=text.split(' '),first=list[0],wear=WEAR.test(text)||HAIR.test(text);
    const verb=/^[a-z-]+ing$/.test(first)&&!NOUN.test(first)&&(!wear||VERB.test(first)||list.length>1&&/^(?:her|his|their|own|the|an?|at|on|with)$/.test(list[1])&&first!=='wearing');
    const act=verb||TOUCH.test(text)||/^(?:she|he|they)\b/.test(text)&&!/\b(?:wears?|wearing|dressed|has)\b/.test(text)||list.length>1&&/ing$/.test(text)&&!NOUN.test(text)&&!/ (?:and|while) /.test(text)||moving(list);
    return act?'pose':wear?'wear':POSE.test(text)||/^[a-z-]{2,}ing$/.test(text)&&!NOUN.test(text)?'pose':BODY.test(text)?'body':'';
}
// 한 태그에 옷과 동작을 같이 적었으면(blue dress and waving, standing in a blue dress) 옷만 남깁니다.
export function onlyWear(tag){
    const bare=String(tag).replace(STANCE,''),text=bare===String(tag)?bare:bare.replace(IN,''),parts=text.split(/\s+(?:and|while)\s+/i);if(parts.length<2||!parts.some(x=>tagKind(x)==='pose'))return text;
    return parts.filter(x=>tagKind(x)!=='pose').join(' and ')||text;
}
// 옷 이름 뒤에 움직임을 적은 것(red dress fluttering)의 옷 부분. 없으면 ''
export function wearBefore(tag){const own=String(tag).match(/^(.+?)[ _]+(?:[a-z-]+ing|blown)\b/i)?.[1]??'';return own&&tagKind(own)==='wear'?own:'';}
// 무엇인지(마지막 낱말): red ribbon → ribbon. 머리 모양끼리, 안경끼리는 같은 것으로 봅니다.
export const headWord=tag=>{const text=plain(tag);return HAIR.test(text)?'#hair':LENS.test(text)?'#lens':text.split(' ').at(-1)??'';};

// 이야기에서 벗은 것(지금은 안경)을 외형 태그에서 뺍니다. what: ['eyes']
export const plusBare=(look,what)=>what?.includes?.('eyes')?String(look??'').split(',').map(x=>x.trim()).filter(x=>x&&!LENS.test(plain(x))).join(', '):look;
