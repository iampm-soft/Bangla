// Lektor: czyta dialogi polskim głosem z przeglądarki lub systemu. Bez polskiego głosu gra działa jak dotąd, tylko z napisami.
window.GLOS=(()=>{const S=window.speechSynthesis,KL='wpwp-lektor';let pl=[],wl=true,nr=0,zegar=0,ost=null,zmiana=()=>{},mowi=()=>{};
try{wl=localStorage.getItem(KL)!=='0'}catch(e){}
// płeć głosu, wysokość (1 = zwykła), tempo
const KTO={nel:['k',1.45,1.02],dinah:['k',.8,.92],mea:['k',1.1,.97],stas:['m',1.3,1.05],nasibu:['m',1.45,1.05],kali:['m',1.12,1],tarkowski:['m',.95,1.02],rawlison:['m',.85,.94],chamis:['m',1.08,1.04],idrys:['m',.75,.88],gebhr:['m',.6,1.05],beduin:['m',.7,.98],mahdi:['m',.8,.82],kaliopuli:['m',1,.92],linde:['m',.9,.84],glen:['m',.88,1],clary:['m',1.02,1],wojownik:['m',.65,1.1]},NARR=['k',1,.96];
const K=/zofia|zosia|paulina|ewa|maja|agnieszka|krzywdzia|female|google/i,M=/marek|adam|jacek|jan\b|krzysztof|\bmale/i,DOBRY=/natural|neural|premium|enhanced|google/i;
function wczytaj(){pl=S?S.getVoices().filter(v=>/^pl\b/i.test(v.lang.replace('_','-'))).sort((a,b)=>DOBRY.test(b.name)-DOBRY.test(a.name)):[];zmiana()}
const plec=v=>K.test(v.name)?'k':M.test(v.name)?'m':'';
function stop(){nr++;clearTimeout(zegar);if(S)S.cancel();mowi(false)}
function czytaj(kto,tekst){ost=[kto,tekst];stop();if(!wl||!pl.length)return;const[p,w,t]=KTO[kto]||NARR,v=pl.find(x=>plec(x)===p)||pl[0],ja=nr;
 // gdy jest tylko głos drugiej płci, różnicę robi wysokość
 const h=plec(v)&&plec(v)!==p?(p=='m'?Math.max(.4,w*.72):Math.min(2,w*1.3)):w;
 zegar=setTimeout(()=>{const u=new SpeechSynthesisUtterance(tekst);u.lang='pl-PL';u.voice=v;u.pitch=h;u.rate=t;u.onstart=()=>ja===nr&&mowi(true);u.onend=u.onerror=()=>ja===nr&&mowi(false);window.__u=u;S.resume();S.speak(u)},90)}
if(S){wczytaj();S.addEventListener?S.addEventListener('voiceschanged',wczytaj):S.onvoiceschanged=wczytaj;addEventListener('pagehide',stop)}
return{czytaj,stop,jest:()=>pl.length>0,wlaczony:()=>wl,przelacz(){wl=!wl;try{localStorage.setItem(KL,wl?'1':'0')}catch(e){}if(wl&&ost)czytaj(...ost);else stop();zmiana()},naZmiane(f){zmiana=f;f()},naMowe(f){mowi=f}}})();
