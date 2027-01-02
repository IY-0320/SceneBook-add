// 누를 곳에 빨간 테두리. ring(로케이터, 여백) → 끄기는 off(p)
exports.ring=async(l,pad=3)=>{await l.evaluate((n,pad)=>{for(const[k,v]of[['outline','4px solid #e5484d'],['outline-offset',pad+'px'],['z-index','5']])n.style.setProperty(k,v,'important');if(getComputedStyle(n).borderRadius==='0px')n.style.borderRadius='12px';n.dataset.ring='1';},pad);};
exports.off=p=>p.evaluate(()=>document.querySelectorAll('[data-ring]').forEach(n=>{for(const k of['outline','outline-offset','z-index'])n.style.removeProperty(k);delete n.dataset.ring;}));
exports.hideVer=p=>p.addStyleTag({content:'.ap2-plus-version,[class*="plus-ver"]{visibility:hidden!important}'});
