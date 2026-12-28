(()=>{
const I={
diamenty:['⛏️ Kilof & Błysk','Zbierz wszystkie diamenty z dachów. Bałwana przeskocz z góry albo rozbij kilofem.',['← → / gałka: bieg','Spacja / A: skok, przytrzymaj: szybowanie','↓ / X / ⛏: kilof']],
mikolaj:['🎁 Prezent w Komin','Elf rzuca prezent, a Ty wskakujesz do migającego komina. Zdobądź 100 pkt, zanim popełnisz 5 pomyłek.',['← →: bieg po dachach','Spacja / A: skok','↓ / X / 🎁: wskok do komina']],
mikolaj3d:['🚀 Gorący Zrzut 3D','Strzałka i napis pokazują właściwy komin. Zły komin przypieka! Cel: 100 pkt, limit: 5 pomyłek.',['← →: bieg dookoła rynku','Spacja / A: skok','↓ / X / 🎁: wskok do komina']],
'mikolaj-lot':['🛷 Sanie nad Miastem','Leć nad dachami i zrzucaj prezenty do komina z gwiazdą. Po 5 pomyłkach sanie się rozbiją. Cel: 100 pkt.',['← →: wolniej / szybciej','Spacja / A / 🎁: zrzut prezentu','Zrzucaj trochę przed kominem, prezent leci z rozpędu']],
duch:['👻 Czarna Księżniczka','Zbierz 24 łzy Halszki, wspinając się między murami. Nie da się przegrać, liczy się czas.',['← →: ruch','Spacja / A: skok i odbicie od muru','Przytrzymaj skok: powolne opadanie']],
rybobranie:['🐟 Lodowy Połów','Trzy okrążenia rynku na łyżwach. Łap ryby i omijaj przeszkody.',['A D / ← →: skręt','W / ↑: odpychanie, S: hamowanie','Spacja: skok','Na telefonie: drążek i przycisk Skok']]};
const key=location.pathname.includes('rybobranie')?'rybobranie':location.pathname.split('/').pop().replace('.html','');
const css=document.createElement('style');css.textContent=`#hb{position:fixed;left:50%;bottom:1vh;translate:-50%;z-index:99;width:52px;height:52px;border-radius:50%;border:3px solid #fff;background:#7b3ff2;color:#fff;font:900 26px sans-serif}
#hp{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:#060a20cc;font-family:Trebuchet MS,sans-serif}#hp div{width:min(88vw,460px);max-height:86vh;overflow:auto;padding:22px;border-radius:24px;background:linear-gradient(150deg,#2b1d6b,#121a45);border:2px solid #7ef3ff;box-shadow:0 0 40px #7ef3ff66;color:#fff;font-size:17px;line-height:1.4}#hp li{margin:8px 0}#hp button{font:800 18px inherit;padding:10px 26px;border:0;border-radius:30px;background:#ffd54a;color:#14204a}#chip{position:fixed;top:1vh;left:50%;translate:-50%;z-index:9;padding:4px 14px;border-radius:20px;background:#0009;color:#fff;font:700 15px sans-serif;pointer-events:none;white-space:nowrap}`;document.head.append(css);
let box;const close=()=>{box?.remove();box=null;window.paused=false};
window.showHelp=k=>{if(box)return close();const d=I[k];if(!d)return;window.paused=true;box=document.createElement('section');box.id='hp';box.innerHTML=`<div><h2>${d[0]}</h2><p>${d[1]}</p><ul>${d[2].map(x=>'<li>'+x+'</li>').join('')}</ul><button>Gramy!</button></div>`;box.querySelector('button').onclick=close;document.body.append(box)};
if(I[key]){const b=document.createElement('button');b.id='hb';b.textContent='?';b.title='Jak grać';b.onclick=()=>{b.blur();showHelp(key)};document.body.append(b);
addEventListener('keydown',e=>{if(e.code=='KeyH')showHelp(key);if(e.code=='Escape')close()})}
let prev;setInterval(()=>{const P=[...(navigator.getGamepads?.()||[])].filter(p=>p),s=P.some(p=>p.buttons[9]?.pressed);if(s&&!prev){if(I[key])showHelp(key);else if(window.selected)showHelp(window.selected())}if(box&&P.some(p=>p.buttons[1]?.pressed))close();prev=s},80);
// czas i rekord
const done={diamenty:()=>won>0,duch:()=>won>0,mikolaj:()=>score>=100,mikolaj3d:()=>score>=100,'mikolaj-lot':()=>score>=100}[key];
if(done){const c=document.createElement('div');c.id='chip';document.body.append(c);let t=0,was=false,best=0,last='';try{best=+localStorage['rec_'+key]||0}catch(e){}
setInterval(()=>{if(window.paused||document.hidden)return;let d,sig;try{d=done();sig=key.startsWith('mik')?score+miss:key=='duch'?n:got}catch(e){return}if(sig==0&&last>0){t=0;was=false}last=sig;if(!d)t+=.2;else if(!was){was=true;if(!best||t<best){best=t;try{localStorage['rec_'+key]=t.toFixed(1)}catch(e){}}}c.textContent=`⏱ ${t.toFixed(0)} s${best?' · 🏆 '+best.toFixed(0)+' s':''}`},200)}
})();
