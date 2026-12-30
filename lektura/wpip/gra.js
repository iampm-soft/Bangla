{
const $=i=>document.getElementById(i),N=SCENY.length;
const NA_ETAP=8,ZALICZA=6,POMYLKI=NA_ETAP-ZALICZA; // tylko do paska postępu; zasad pilnuje serwer (api.php)
/* ---------- rozmowa z serwerem ---------- */
const PODGLAD=!!window.SERWER_PODGLADU,KEY='wpwp-gra-3';let st=null,id=null,nazwy=[],pod=false,zajety=false;
try{id=localStorage.getItem(KEY)}catch(e){}
const pamietaj=v=>{id=v;try{v?localStorage.setItem(KEY,v):localStorage.removeItem(KEY)}catch(e){}};
const BEZ_PHP='Gra jest wgrana, ale serwer nie uruchamia PHP, więc nie może losować pytań ani zapisywać wyników. Administrator musi włączyć PHP 8.1 lub nowsze (plik INSTRUKCJA.txt, część „Gdy gra nie działa”).';
async function api(co,d={}){const m={co,id,...d};let o;if(PODGLAD)o=await SERWER_PODGLADU(m);else{let x;try{x=await fetch(window.API||'api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(m)})}catch(e){throw new Error('Brak połączenia z serwerem. Sprawdź internet i spróbuj jeszcze raz.')}
  try{o=await x.json()}catch(e){throw new Error(window.API?'Serwer gry nie odpowiada pod adresem '+window.API+'. Sprawdź punkt „Sprawdzian” w pliku INSTRUKCJA-VERCEL.txt.':BEZ_PHP)}if(!x.ok)throw Object.assign(new Error(o.blad||'Coś poszło nie tak.'),{kod:x.status})}
 if(o.stan)st=o.stan;if(o.nazwy)nazwy=o.nazwy;return o}
/* wykonuje jedną akcję naraz i pokazuje błąd zamiast się zacinać */
async function akcja(f){if(zajety)return;zajety=true;try{await f()}catch(e){console.warn(e);$('blad').hidden=false;$('bt').textContent=e.message;$('bz').onclick=()=>{$('blad').hidden=true;akcja(f)};$('bz').focus()}finally{zajety=false}}
/* ---------- mapa ---------- */
const K=50,XY=([lo,la])=>[lo*K,(35-la)*K],pts=SCENY.map(s=>XY(s.geo));
function gladka(p){let d=`M${p[0]}`;for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;d+=`C${b[0]+(c[0]-a[0])/6} ${b[1]+(c[1]-a[1])/6} ${c[0]-(e[0]-b[0])/6} ${c[1]-(e[1]-b[1])/6} ${c}`}return d}
const NS='http://www.w3.org/2000/svg',seg=[];
[...SCENY.slice(1),KONIEC].forEach((s,i)=>{const d=gladka([pts[i],...s.trasa.map(XY),XY(s.geo)]);const mk=(c,w,o,da)=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',d);p.style.stroke=c;p.style.strokeWidth=w;p.style.opacity=o;if(da)p.style.strokeDasharray=da;$('svg').append(p);return p};
 const f=mk('#2a160c',3,i<N-1?.45:0,'2 9'),a=mk('#2a160c',8,0),b=mk('#ffcf7d',4.5,0);seg.push({f,a,b,L:b.getTotalLength(),p:-1})});
const gora=[];seg.forEach(s=>gora.push(s.b));
function postep(i,p){const s=seg[i];if(s.p===p)return;s.p=p;for(const e of[s.a,s.b]){e.style.opacity=p>0?1:0}
 /* odcinek rysowany punktami, żeby grubość linii nie zależała od zbliżenia */
 if(p>0&&p<1){let d='';const n=Math.max(2,Math.ceil(60*p));for(let k=0;k<=n;k++){const q=s.f.getPointAtLength(s.L*p*k/n);d+=(k?'L':'M')+q.x.toFixed(1)+' '+q.y.toFixed(1)}s.a.setAttribute('d',d);s.b.setAttribute('d',d)}
 else if(p>=1){const d=s.f.getAttribute('d');s.a.setAttribute('d',d);s.b.setAttribute('d',d)}}
const mk=[];SCENY.forEach((s,i)=>{const b=document.createElement('button');b.className='pt';b.onclick=()=>{if(i===st.etap&&(st.faza=='punkt'||st.faza=='rozmowa')&&!jazda)akcja(wejdz);else if(i<zdobyte()&&!jazda)akcja(()=>powtorka(i))};const l=document.createElement('div');l.className='lab';l.hidden=true;$('pts').append(l,b);mk.push({b,l})});
const zdobyte=()=>st?st.etap+(st.faza=='zdobyty'||st.faza=='koniec'?1:0):0;
function znaki(){const z=zdobyte(),e=st?st.etap:0;mk.forEach(({b,l},i)=>{const d=i<z,n=i===e&&!d&&!jazda;b.className='pt '+(d?'done':n?'now':'far');b.textContent=d||n?i+1:'?';b.disabled=!d&&!n;b.setAttribute('aria-label',d?`Punkt ${i+1}: ${nazwy[i]}`:`Punkt ${i+1}, nieodkryty`);l.hidden=!d;l.textContent=nazwy[i]||''});
 $('stat').textContent=st&&grano?`${st.nick||'Podgląd'}: punkty ${z} z ${N}`:'Mapa podróży';if(st&&grano&&!pod){const x=document.createElement('div');x.textContent=`Poznane pytania: ${st.widziane} z ${N*10}`;const y=document.createElement('div');y.textContent=st.tryb=='trudny'?'Tryb trudny':'Tryb łatwy';$('stat').append(x,y)}}
let cam={x:1700,y:900,s:.5},cel={...cam},tok={x:pts[0][0],y:pts[0][1],d:-1},jazda=null,caly=false,grano=false,drag=null;
const vw=()=>innerWidth,vh=()=>innerHeight;
function caloscs(){const x0=27.2*K,x1=42.5*K,y0=0,y1=40.5*K;return{x:(x0+x1)/2,y:(y0+y1)/2,s:Math.min(vw()/(x1-x0),(vh()*.93)/(y1-y0))}}
const blisko=()=>Math.max(1.15,Math.min(1.7,vw()/760));
function ogr(c){const s=Math.max(c.s,vw()/3500,vh()/2100),hw=vw()/2/s,hh=vh()/2/s;return{s,x:Math.min(3500-hw,Math.max(hw,c.x)),y:Math.min(2100-hh,Math.max(hh,c.y))}}
let last=0,ruch=0;const cx=$('tok').getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function klatka(ms){requestAnimationFrame(klatka);const dt=Math.min((ms-last)/1000,.05)||0;last=ms;if(!$('stage').hidden)return;
 if(jazda){jazda.t+=dt/jazda.T*(calm?4:1);const u=Math.min(jazda.t,1),e=u<.5?2*u*u:1-2*(1-u)*(1-u),s=seg[jazda.i],p=s.f.getPointAtLength(s.L*e),q=s.f.getPointAtLength(Math.min(s.L,s.L*e+4));if(Math.abs(q.x-p.x)>.3)tok.d=q.x>p.x?1:-1;tok.x=p.x;tok.y=p.y;postep(jazda.i,Math.max(e,.001));ruch=1;if(u>=1){const f=jazda.f;postep(jazda.i,1);jazda=null;f()}}
 else ruch*=Math.exp(-dt*6);
 if(!grano||caly)cel=caloscs();else if(!drag&&!reczna){const z=blisko();cel={x:tok.x,y:tok.y+(vh()*.06)/z,s:jazda?Math.min(z,Math.max(.62,z*(1.25-.0011*seg[jazda.i].L*Math.sin(Math.min(1,jazda.t)*Math.PI)))):z}}
 const c=ogr(cel),k=1-Math.exp(-dt*(jazda?3.2:2.6)*(calm?50:1));cam.x+=(c.x-cam.x)*k;cam.y+=(c.y-cam.y)*k;cam.s+=(c.s-cam.s)*k;const g=ogr(cam);cam=g;
 const ox=vw()/2-cam.x*cam.s,oy=vh()/2-cam.y*cam.s,P=(x,y)=>[x*cam.s+ox,y*cam.s+oy];$('world').style.transform=`translate(${ox}px,${oy}px) scale(${cam.s})`;
 const mal=cam.s<.8;mk.forEach(({b,l},i)=>{const[x,y]=P(...pts[i]);b.style.transform=`translate(${x}px,${y}px)${mal?' scale(.72)':''}`;const lw=l.offsetWidth,prawo=mal?![0,2,4,5,7,10].includes(i):1;if(!l.hidden)l.style.transform=`translate(${prawo?x+(mal?20:28):x-lw-20}px,${y-13}px)${mal?' scale(.86)':''}`;l.style.transformOrigin=prawo?'0 50%':'100% 50%'});
 const e=st?st.etap+(st.faza=='droga'||st.faza=='koniec'?1:0):0,tryb=e<2?0:e<5?1:e<8?2:3,[x,y]=P(tok.x,tok.y);const sk=mal?.62:1;$('tok').style.transform=`translate(${x-150}px,${y-150}px) translateY(-${mal?6:16}px) scale(${sk})`;$('tok').style.transformOrigin='150px 150px';
 cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,600,360);cx.translate(300,300);cx.fillStyle='#1b0d0655';cx.beginPath();cx.ellipse(0,4,[70,150,95,165][tryb],[9,12,10,14][tryb],0,0,7);cx.fill();cx.scale(tok.d,1);figurka(cx,tryb,ms/1000,ruch,[64,46,62,46][tryb])}
/* przesuwanie mapy palcem lub myszą */
let reczna=0;$('map').addEventListener('pointerdown',e=>{if(e.target.closest('button,#low>*')||!grano||jazda)return;drag={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y}});
addEventListener('pointermove',e=>{if(!drag)return;reczna=1;caly=false;$('ov').setAttribute('aria-pressed',false);$('ov').textContent='Cała mapa';cel={x:drag.cx-(e.clientX-drag.x)/cam.s,y:drag.cy-(e.clientY-drag.y)/cam.s,s:cam.s};cam.x=cel.x;cam.y=cel.y});addEventListener('pointerup',()=>drag=null);addEventListener('pointercancel',()=>drag=null);
$('map').addEventListener('wheel',e=>{if(!grano||jazda)return;reczna=1;caly=false;cel={x:cam.x,y:cam.y,s:Math.min(2.2,cam.s*Math.exp(-e.deltaY*.0015))}},{passive:true});
$('ov').onclick=()=>{caly=!caly;reczna=0;$('ov').setAttribute('aria-pressed',caly);$('ov').textContent=caly?'Wróć do bohaterów':'Cała mapa'};
/* ---------- przebieg na mapie ---------- */
function cta(t,b,f){$('title').hidden=true;$('cta').hidden=false;$('ct').textContent=t;$('go').textContent=b;$('go').hidden=!b;$('go').onclick=()=>akcja(async()=>f());if(b)$('go').focus({preventScroll:true})}
function ustaw(){grano=true;reczna=0;const z=zdobyte();seg.forEach((s,i)=>postep(i,i<st.etap||st.faza=='koniec'?1:0));const g=st.faza=='koniec'?XY(KONIEC.geo):pts[st.etap];tok.x=g[0];tok.y=g[1];znaki();
 if(st.faza=='koniec')final();else if(st.faza=='zdobyty')cta(`Punkt ${st.etap+1} zdobyty: ${nazwy[st.etap]}.`,st.etap<N-1?'Ruszaj dalej':'Do domu',ruszaj);else cta(st.faza=='rozmowa'?`Punkt ${st.etap+1}: droga wolna. Zobacz, co się wydarzyło.`:st.res.length?`Punkt ${st.etap+1} czeka. Za Tobą już ${st.res.length} z ${NA_ETAP} pytań.`:`Punkt ${st.etap+1}. Co się tu wydarzy? Przekonaj się.`,'Wejdź',wejdz)}
async function ruszaj(){caly=false;reczna=0;$('ov').textContent='Cała mapa';const i=st.etap;if(pod)Object.assign(st,i<N-1?{etap:i+1,faza:'punkt',res:[]}:{faza:'koniec'});else await api('dalej');
 const nowy=st;st={...nowy,etap:i,faza:'droga'};cta('Bohaterowie są w drodze…','');jazda={i,t:0,T:Math.min(7,2.6+seg[i].L*.006),f:()=>{st=nowy;ustaw()}};znaki()}
function final(){caly=true;$('ov').textContent='Wróć do bohaterów';
 cta(pod?'Koniec podglądu. Tak wygląda cała trasa.':`Brawo, ${st.nick}! Ukończona podróż w trybie ${st.tryb=='trudny'?'trudnym':'łatwym'}. Dobre odpowiedzi: ${st.dobre}, błędne: ${st.bledne}. Złe zakończenia: ${st.proby}.`,'Pożegnaj się z bohaterami',pozegnanie)}
function wTytul(){caly=false;grano=false;pod=false;st=null;nazwy=[];$('ov').textContent='Cała mapa';$('start').hidden=true;$('cta').hidden=true;$('title').hidden=false;tok.x=pts[0][0];tok.y=pts[0][1];seg.forEach((_,i)=>postep(i,0));znaki()}
/* ---------- scena ---------- */
let maGL=false,burzaOk=false;const film=()=>$('film').contentWindow,doB=m=>{if(!$('film').hidden&&burzaOk)film().postMessage({dzwiek:1,...m},'*')};
let ostB=null;const burza=m=>{ostB=m;doB(m)};
addEventListener('message',e=>{if(e.source===film()&&e.data&&e.data.burza){burzaOk=true;if(ostB)doB(ostB)}});
function scena(i,pyt){const s=SCENY[i]||{barwa:'#2a160c'};$('stage').hidden=false;$('bg').style.background=s.barwa;const b=!!s.film;$('gl').hidden=b;if(b){SCENA.stop();if($('film').hidden){$('film').hidden=false;burzaOk=false;$('film').src='burza.html'}}else{$('film').hidden=true;$('film').src='about:blank';if(maGL)SCENA.start(i,pyt)}if(i<N)SCENA.laduj(i+1)}
const zleN=()=>st.res.filter(x=>!x).length;
const stan=nowaS=>{const z=zleN(),p=(st.res.length-z)/ZALICZA,d=z/(POMYLKI+1);if(SCENY[st.etap].film)burza({pyt:1,p,d,nowa:nowaS});else SCENA.stan(Math.min(1,p),d)};
function widok(k){GLOS.stop();for(const x of['quiz','talk','zle'])$(x).hidden=x!==k}
async function wejdz(){const i=st.etap;SCENA.dzwiek();if(pod||st.faza=='rozmowa'){await rozmowa(i);return}if(st.faza=='porazka'){scena(i,true);return porazka()}const o=await api('pytanie');scena(i,true);widok('quiz');$('et').textContent=`Punkt ${i+1}`;$('ws').textContent=SCENY[i].wstep;stan(1);pokaz(o.pytanie)}
function pasek(){$('szanse').replaceChildren(...Array.from({length:POMYLKI+1},(_,k)=>{const i=document.createElement('i');i.className=k<zleN()?'zg':'';return i}));$('szanse').setAttribute('aria-label',`Pozostałe szanse: ${POMYLKI+1-zleN()}`);
 $('path').replaceChildren(...Array.from({length:NA_ETAP},(_,k)=>{const i=document.createElement('i');i.className=k<st.res.length?(st.res[k]?'ok':'no'):k===st.res.length?'on':'';return i}))}
function pokaz(q){const nr=st.res.length;pasek();$('nr').textContent=`Pytanie ${nr+1} z ${NA_ETAP}`;$('qt').textContent=q.tresc;$('ft').textContent='';$('dal').hidden=true;
 $('opts').replaceChildren(...q.odp.map((o,k)=>{const b=document.createElement('button');b.textContent=o;b.onclick=()=>akcja(()=>odp(k,nr));return b}))}
async function odp(k,nr){const o=await api('odp',{wybor:k,nr}),b=$('opts').children,s=SCENY[st.etap];for(const x of b)x.disabled=true;b[o.poprawna].className='ok';if(!o.dobrze)b[k].className='no';SCENA.graj(o.dobrze?'dobrze':'zle');pasek();stan();
 const f=st.faza;$('ft').textContent=o.dobrze?`Dobrze! ${s.dobrze}`:`Nie tym razem. ${s.zle}`;$('dal').hidden=false;$('dal').textContent=f=='rozmowa'?'Zobacz, co się wydarzyło':f=='porazka'?'Co się stało?':'Dalej';
 $('dal').onclick=()=>akcja(f=='rozmowa'?()=>rozmowa(st.etap,false,true):f=='porazka'?porazka:async()=>pokaz((await api('pytanie')).pytanie));$('dal').focus({preventScroll:true})}
/* złe zakończenie */
async function porazka(){const e=st.etap,trud=st.tryb=='trudny',o=await api('porazka');widok('zle');if(SCENY[e].film)burza({zasyp:1});else SCENA.porazka();$('zt').textContent=o.tekst;if(!cicho)GLOS.czytaj(null,o.tekst+' Ta opowieść nie tak się skończyła. Próbuj dalej!');$('zi').textContent=trud?'W trybie trudnym podróż zaczyna się od początku.':'Spróbuj tej sceny jeszcze raz. Najpierw wrócą pytania, które sprawiły kłopot.';const b=$('zb');b.textContent=trud?'Wróć na początek':'Spróbuj jeszcze raz';b.onclick=()=>akcja(async()=>{if(st.faza=='porazka')await api('dalej');if(trud)zamknijS();else await wejdz()});b.focus({preventScroll:true})}
/* rozmowa z portretami */
let rz=null;const zdj=n=>`img/p/${n}.webp`,bufor={};
async function rozmowa(i,wraca,trwa){const s=bufor[i]||(await api(pod?'calosc':'scena',{ktora:i})).scena;bufor[i]=s;if(!trwa)scena(i,false);widok('talk');$('nz').textContent=s.nazwa;$('ms').textContent=s.miejsce===s.nazwa?'':s.miejsce;for(const[w]of s.rozmowa)if(OSOBY[w])new Image().src=zdj(w);rz={i,k:0,wraca,s,film:!!(SCENY[i]||{}).film};SCENA.rozmowa();kwestia()}
function kwestia(){const r=rz.s.rozmowa,[w,t,z]=r[rz.k],o=OSOBY[w];$('say').className=o?'':'solo';$('por').hidden=!o;$('txt').className=w=='*'?'big':'';if(o){const p=$('por');if(p.dataset.n!==w){p.dataset.n=w;p.src=zdj(w);p.alt=`Portret: ${o}`;p.style.animation='none';p.offsetWidth;p.style.animation=''}}else $('por').dataset.n='';
 $('kto').textContent=o||(w=='*'?'':'Narrator');$('co').textContent=t;if(!cicho)GLOS.czytaj(o?w:null,t);$('wst').hidden=!rz.k;$('nx').textContent=rz.k<r.length-1?'Dalej':rz.i<N?'Na mapę':'Zakończ';$('nx').focus({preventScroll:true});
 if(rz.film)burza({krok:z});else SCENA.kwestia(o?w:null,Array.isArray(z)?z:[])}
$('nx').onclick=()=>{if(rz.k<rz.s.rozmowa.length-1){rz.k++;kwestia()}else akcja(()=>zamknij(true))};
$('wst').onclick=()=>{rz.k--;if(!rz.film){SCENA.zeruj();const r=rz.s.rozmowa;for(let i=0;i<rz.k;i++)SCENA.kwestia(null,(Array.isArray(r[i][2])?r[i][2]:[]).filter(k=>k!='strzal'&&k!='huk'))}kwestia()};
function zamknijS(){GLOS.stop();SCENA.stop();rz=null;ostB=null;$('film').src='about:blank';$('film').hidden=true;$('stage').hidden=true;const c=caly;ustaw();return c}
async function zamknij(kon){const w=rz&&rz.wraca,fin=rz&&rz.i===N;if(!w&&!fin&&rz&&kon){if(pod){st.faza='zdobyty';nazwy[st.etap]=rz.s.nazwa}else if(st.faza=='rozmowa')await api('dalej')}if(!rz&&st.faza=='porazka')await api('dalej');if(fin&&kon){zamknijS();if(!pod)pamietaj(null);return wTytul()}const c=zamknijS();if(w)caly=c}
$('x').onclick=()=>akcja(()=>zamknij(false));const powtorka=async i=>{SCENA.dzwiek();await rozmowa(i,true)};
async function pozegnanie(){SCENA.dzwiek();await rozmowa(N)}
let cicho=false;$('gl_').onclick=()=>{cicho=!cicho;SCENA.wycisz(cicho);doB({wycisz:cicho});if(cicho)GLOS.stop();$('gl_').textContent=cicho?'Włącz dźwięk':'Wycisz';$('gl_').setAttribute('aria-pressed',cicho)};
GLOS.naZmiane(()=>{$('lek').hidden=!GLOS.jest();$('lek').textContent=GLOS.wlaczony()?'Wyłącz lektora':'Włącz lektora'});$('lek').onclick=()=>{if(cicho)$('gl_').click();GLOS.przelacz()};GLOS.naMowe(v=>{SCENA.przycisz(v);doB({przycisz:v})});
/* ---------- start ---------- */
maGL=SCENA.init($('gl'));if(PODGLAD&&$('dlan'))$('dlan').hidden=false;
const nowaGra=tryb=>akcja(async()=>{$('nb').textContent='';pod=false;const n=$('nick').value.trim();try{const o=await api('nowa',{nick:n,tryb,stara:id});pamietaj(o.id)}catch(e){if(e.kod!=422)throw e;$('nb').textContent=e.message;$('nick').focus();return}ustaw()});
$('nick').oninput=()=>{const v=$('nick').value,c=[...v.replace(/[^A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż]/g,'')].slice(0,10).join('');$('nb').textContent=c!==v?'Tylko litery i cyfry, najwyżej 10 znaków.':'';if(c!==v)$('nick').value=c};
$('tf').onsubmit=e=>{e.preventDefault();nowaGra('latwy')};$('trudny').onclick=()=>nowaGra('trudny');
$('start').onclick=()=>akcja(async()=>{const o=await api('stan');ustaw();if(st.faza=='rozmowa'||st.faza=='porazka')await wejdz()});
if($('prev'))$('prev').onclick=()=>{pod=true;nazwy=[];st={etap:0,faza:'punkt',res:[],widziane:0,proby:0};ustaw()};
/* od razu po otwarciu sprawdza, czy serwer odpowiada */
if(!PODGLAD&&!id)akcja(async()=>{try{await api('stan')}catch(e){if(!e.kod)throw e}});
if(id)akcja(async()=>{try{await api('stan');$('start').textContent=`Kontynuuj: ${st.nick}, tryb ${st.tryb=='trudny'?'trudny':'łatwy'}`;$('start').hidden=false;$('nick').value=st.nick;st=null;nazwy=[]}catch(e){if(e.kod==404)pamietaj(null);else throw e}});
znaki();cam=ogr(caloscs());requestAnimationFrame(klatka);
}
