// Figury w scenach: rysunek w metrach, oś y w górę, światło dokłada shader sceny.
// Wspólne dla wszystkich scen poza burzą. Każda funkcja rysuje w punkcie (0,0) na ziemi, twarzą w prawo.
window.FIG=(()=>{
let g;const mix=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),S=Math.sin,C=Math.cos,PI2=6.2832;
function blob(p,f){g.beginPath();const n=p.length;for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],d=p[(i+2)%n];if(!i)g.moveTo(b[0],b[1]);g.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1])}g.closePath();g.fillStyle=f;g.fill()}
function limb(x1,y1,r1,x2,y2,r2,f){const a=Math.atan2(y2-y1,x2-x1)+Math.PI/2,c=C(a),s=S(a);g.fillStyle=f;g.beginPath();g.moveTo(x1+c*r1,y1+s*r1);g.lineTo(x2+c*r2,y2+s*r2);g.arc(x2,y2,r2,a,a+Math.PI,true);g.lineTo(x1-c*r1,y1-s*r1);g.arc(x1,y1,r1,a+Math.PI,a,true);g.fill()}
const oval=(x,y,a,b,f,r=0)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()},line=(p,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke()};
const poly=(p,f)=>{g.fillStyle=f;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill()};
/* ręka: a1 kąt barku (0 = w dół, + = do przodu), a2 zgięcie łokcia */
function arm(x,y,L,a1,a2,r,c,sk){const ex=x+L*.5*S(a1),ey=y-L*.5*C(a1),hx=ex+L*.5*S(a1+a2),hy=ey-L*.5*C(a1+a2);limb(x,y,r,ex,ey,r*.82,c);limb(ex,ey,r*.8,mix(ex,hx,.72),mix(ey,hy,.72),r*.68,c);limb(mix(ex,hx,.7),mix(ey,hy,.7),r*.48,hx,hy,r*.5,sk);return[hx,hy]}
/* człowiek. o: {h wzrost, ton skóry, szata, spodnie, typ stroju, nakrycie…}  p: {w chód 0–1, t, a:[bark,łokieć], b:[bark,łokieć], lean, sit, look} */
function man(o,p={}){const h=(o.h||1.75),k=h/1.75,t=p.t||0,w=p.w||0,ph=t*(1.05/Math.sqrt(k))+(o.ph||0),sw=S(ph*PI2)*w,br=.008*S(t*1.6+(o.ph||0)*9);g.save();g.scale(k,k);const hip=p.sit?.38:.92;
 g.translate(0,.025*Math.abs(sw));const kid=h<1.6,hs=kid?1.13:1,sk=o.sk,noga=(q,c)=>{if(p.sit){limb(0,.32,.11,.46,.42,.085,c);limb(.46,.42,.08,.50+q*.04,.08,.055,c);oval(.58+q*.04,.05,.12,.05,o.but||'#3a241a');return}
  const a=q*.46,kx=.43*S(a),ky=hip-.43*C(a),b=a-(q<0?.62*w:.08*w);const fx=kx+.43*S(b),fy=ky-.43*C(b);limb(0,hip,.105,kx,ky,.078,c);limb(kx,ky,.074,fx,fy+.07,.046,c);oval(fx+.055,fy+.045,.125,.048,o.but||'#3a241a')};
 const L=.62,A=p.a||[sw*.55+.06,.25+.25*w],B=p.b||[-sw*.55+.06,.25+.25*w],dk=o.szd||o.sz;
 noga(-sw,o.spd||o.sp);g.save();g.translate(0,hip-.92);if(p.lean)(g.translate(0,.95),g.rotate(-p.lean),g.translate(0,-.95));
 const hb=arm(.02,1.40+br,L,B[0],B[1],.062,dk,sk);if(p.wB)p.wB(...hb);
 g.restore();noga(sw,o.sp);g.save();g.translate(0,hip-.92);if(p.lean)(g.translate(0,.95),g.rotate(-p.lean),g.translate(0,-.95));
 const f=.02*S(t*3+(o.ph||0)*5);
 if(p.sit&&(o.typ=='szata'||o.typ=='suk')){limb(0,.86,.17,.42,.90,.13,o.sz);limb(.42,.92,.12,.48,.72,.10,o.sz);blob([[-.16,1.44],[-.19,1.2],[-.17,.95],[-.2,.80],[0,.74],[.2,.80],[.16,.95],[.175,1.2],[.125,1.45],[0,1.5]],o.sz)}
 else if(o.typ=='szata')blob([[-.17,1.44],[-.205,1.2],[-.20,.95],[-.25-sw*.05,.5],[-.30-sw*.1+f,.16],[-.05,.11],[.27+sw*.1+f,.16],[.22+sw*.05,.5],[.18,.95],[.19,1.2],[.13,1.45],[0,1.5]],o.sz);
 else if(o.typ=='suk')blob([[-.13,1.42],[-.16,1.2],[-.13,1.0],[-.25,.66],[-.30+f,.5],[0,.46],[.30+f,.5],[.24,.66],[.14,1.0],[.155,1.2],[.11,1.43],[0,1.48]],o.sz);
 else if(o.typ=='opaska'){blob([[-.17,1.44],[-.20,1.2],[-.155,.98],[-.17,.8],[0,.76],[.17,.8],[.15,.98],[.18,1.22],[.13,1.45],[0,1.5]],o.sz);blob([[-.18,.98],[-.22,.62+f],[-.02,.55],[.22,.62+f],[.17,.98]],o.opa)}
 else{blob([[-.16,1.44],[-.19,1.2],[-.16,.95],[-.175,.80],[0,.77],[.175,.80],[.155,.95],[.175,1.2],[.125,1.45],[0,1.5]],o.sz);if(o.pas)line([[-.165,.93],[.16,.93]],.05,o.pas);if(o.koszula)poly([[.05,1.46],[.155,1.30],[.10,1.06],[.02,1.3]],o.koszula)}
 g.globalAlpha=.22;blob([[-.17,1.42],[-.2,1.15],[-.18,.9],[-.05,.9],[-.09,1.2],[-.08,1.44]],'#1a0d06');g.globalAlpha=1;
 if(o.szal)blob([[-.17,1.45],[-.2,1.34],[0,1.27],[.17,1.33],[.15,1.45],[0,1.53]],o.szal);
 limb(.0,1.43,.058,.02,1.54,.05,sk);
 /* głowa */
 g.save();g.translate(.025,1.655);g.scale(hs,hs);g.rotate(-(p.look||0));
 if(o.wl=='dlugie')blob([[.02,.13],[-.10,.10],[-.15,-.02],[-.19-.02*w,-.22],[-.17+f,-.36],[-.08+f,-.38],[-.04,-.2],[.0,-.02]],o.wc);
 blob([[-.085,.07],[-.03,.125],[.05,.12],[.092,.06],[.095,.02],[.125,-.022],[.098,-.035],[.098,-.075],[.07,-.115],[.02,-.12],[-.02,-.085],[-.07,-.04]],sk);oval(-.012,-.01,.02,.03,sk);oval(.072,.022,.009,.012,'#1c100a');line([[.05,.047],[.088,.05]],.011,o.wc||'#1c100a');line([[.072,-.07],[.096,-.066]],.008,'#5a2a1c');
 if(o.broda)blob([[-.03,-.03],[.0,-.06],[.05,-.055],[.105,-.05],[.11,-.12],[.06,-.19-(o.dl||0)],[-.0,-.15],[-.03,-.09]],o.broda);if(o.was)limb(.075,-.05,.016,.115,-.066,.008,o.was);
 if(o.wl)blob([[-.095,.02],[-.115,.08],[-.05,.15],[.04,.152],[.10,.10],[.085,.07],[.0,.075],[-.03,.02],[-.055,-.05],[-.085,-.05]],o.wc);if(o.wl=='krete')for(let i=0;i<9;i++)oval(-.09+i*.021,.075+.055*S(i*.42),.034,.032,o.wc);
 if(o.turban){blob([[-.105,.03],[-.13,.10],[-.07,.185],[.03,.20],[.11,.14],[.115,.065],[.02,.05]],o.turban);g.globalAlpha=.28;line([[-.12,.09],[.02,.085],[.11,.11]],.012,'#2a1809');line([[-.09,.15],[.02,.13],[.09,.155]],.012,'#2a1809');g.globalAlpha=1;if(o.ogon)blob([[-.09,.06],[-.13,-.05],[-.17+f,-.24],[-.10+f,-.27],[-.05,-.08],[-.04,.03]],o.turban)}
 if(o.kap){blob([[-.22,.075],[.0,.105],[.24,.075],[.0,.05]],o.kap);blob([[-.105,.08],[-.09,.17],[.0,.205],[.09,.17],[.105,.08]],o.kap);if(o.wst)line([[-.1,.095],[.1,.095]],.024,o.wst)}
 if(o.fez){blob([[-.10,.07],[-.085,.20],[.0,.215],[.075,.20],[.10,.08],[0,.06]],o.fez);line([[0,.21],[-.1,.17],[-.12,.08]],.014,'#1a1010')}
 if(o.czapka){blob([[-.10,.06],[-.105,.13],[.0,.17],[.09,.13],[.105,.075]],o.czapka);blob([[.06,.085],[.20,.055],[.19,.04],[.06,.055]],o.czapka)}
 if(o.pioro){line([[-.02,.14],[-.09,.34]],.022,'#efe2c4');line([[.02,.15],[.0,.38]],.022,'#c33a22')}
 g.restore();const ha=arm(-.01,1.385+br,L,A[0],A[1],.068,o.sz,sk);if(p.wA)p.wA(...ha);g.restore();g.restore()}
const D='#5a3824',D2='#6b4630',D3='#432818',J='#e0ab86';
const O={
 stas:{h:1.58,sk:J,typ:'kosz',sz:'#d9c79c',szd:'#a8946c',sp:'#7a6546',spd:'#594830',pas:'#4a2c18',wl:'k',wc:'#4a2f1c',czapka:'#e6d8b8',ph:.1},
 nel:{h:1.22,sk:'#ecbd9c',typ:'suk',sz:'#f6eee0',szd:'#cfc3ad',sp:'#ead8c2',spd:'#c2ac90',wl:'dlugie',wc:'#dcae5c',kap:'#f8f1e2',wst:'#a03a3a',ph:.55},
 tarkowski:{h:1.8,sk:J,typ:'m',sz:'#8d7a58',szd:'#695a40',sp:'#8d7a58',spd:'#645539',koszula:'#f3ecdc',wl:'k',wc:'#5a3b24',was:'#5a3b24',kap:'#e8dcc0',wst:'#4a2c18',ph:.3},
 rawlison:{h:1.83,sk:J,typ:'m',sz:'#4c525a',szd:'#363b42',sp:'#4c525a',spd:'#32363c',koszula:'#f3ecdc',wl:'k',wc:'#a8804e',was:'#a8804e',broda:'#a8804e',ph:.7},
 dinah:{h:1.6,sk:D,typ:'szata',sz:'#4a5480',szd:'#363e60',sp:'#333',turban:'#d9b876',ph:.4},
 chamis:{h:1.72,sk:D2,typ:'szata',sz:'#c3b08a',szd:'#94835f',sp:'#444',turban:'#a03226',was:'#1a100a',ph:.2},
 idrys:{h:1.76,sk:D,typ:'szata',sz:'#ddd2b8',szd:'#a89c80',sp:'#555',turban:'#efe6d0',ogon:1,broda:'#6b625a',szal:'#e4dac2',ph:.6},
 gebhr:{h:1.8,sk:D3,typ:'szata',sz:'#5e4a38',szd:'#43342a',sp:'#332820',turban:'#a8956f',ogon:1,broda:'#15100c',szal:'#6e5842',ph:.9},
 beduin:{h:1.74,sk:'#9a6a46',typ:'szata',sz:'#8a7a5e',szd:'#665a44',sp:'#443a2c',turban:'#d0c09a',ogon:1,broda:'#8a8078',ph:.8},
 mahdi:{h:1.78,sk:D,typ:'szata',sz:'#f1ead8',szd:'#c2b79c',sp:'#aaa',turban:'#f6f0e0',broda:'#15100c',ph:.15},
 straz:{h:1.8,sk:D3,typ:'szata',sz:'#e2d6bc',szd:'#ab9f84',sp:'#554',turban:'#f0e8d4',broda:'#15100c',ph:.35},
 kali:{h:1.68,sk:D3,typ:'opaska',sz:'#432818',szd:'#321d10',sp:'#432818',spd:'#321d10',but:'#432818',opa:'#b06a34',wl:'krete',wc:'#14100d',ph:.45},
 mea:{h:1.62,sk:'#4e3020',typ:'suk',sz:'#cf9640',szd:'#9c6e2c',sp:'#4e3020',spd:'#3a2216',but:'#4e3020',wl:'krete',wc:'#14100d',szal:'#8e2f22',ph:.75},
 nasibu:{h:1.42,sk:D,typ:'opaska',sz:'#d8ccb0',szd:'#a59a80',sp:D,spd:'#432818',but:D,opa:'#a89878',wl:'krete',wc:'#14100d',ph:.25},
 linde:{h:1.8,sk:J,typ:'m',sz:'#f0e8d6',szd:'#c0b6a0',sp:'#d8cdb4',spd:'#a89d86',wl:'k',wc:'#9c7440',broda:'#8e6434',dl:.06,ph:.5},
 glen:{h:1.82,sk:J,typ:'m',sz:'#b09a68',szd:'#86744c',sp:'#b09a68',spd:'#7c6b46',pas:'#4a2c18',wl:'k',wc:'#7c5430',was:'#8a5c32',kap:'#e2d4b0',wst:'#6b5530',ph:.1},
 clary:{h:1.76,sk:J,typ:'m',sz:'#a39470',szd:'#7b6f52',sp:'#8c7c58',spd:'#665a3e',pas:'#4a2c18',wl:'k',wc:'#33221a',broda:'#33221a',kap:'#e2d4b0',wst:'#6b5530',ph:.65},
 kolej:{h:1.74,sk:D2,typ:'m',sz:'#26324a',szd:'#1a2336',sp:'#26324a',spd:'#182032',pas:'#c9a24a',was:'#1a100a',fez:'#a3281c',ph:.4},
 woj:{h:1.82,sk:D3,typ:'opaska',sz:'#432818',szd:'#321d10',sp:'#432818',spd:'#321d10',but:'#432818',opa:'#9c2f1c',wl:'krete',wc:'#14100d',pioro:1,ph:0}};
const wlocznia=(x,y,a,L=2.3)=>{g.save();g.translate(x,y);g.rotate(a);line([[0,-L*.42],[0,L*.5]],.032,'#6b4526');blob([[0,L*.5+.3],[.055,L*.5+.1],[0,L*.5-.03],[-.055,L*.5+.1]],'#cfc8bb');g.restore()};
const tarcza=(x,y,k=1)=>{g.save();g.translate(x,y);g.scale(k,1);oval(0,0,.27,.52,'#7a3a22');oval(0,0,.20,.43,'#d8c49c');oval(0,0,.13,.33,'#7a3a22');line([[0,-.5],[0,.5]],.04,'#2f1a10');g.restore()};
const strzelba=(x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);blob([[-.42,-.10],[-.40,.03],[-.05,.045],[.06,.0],[-.05,-.03],[-.2,-.05]],'#5e341a');line([[-.05,.02],[.72,.03]],.03,'#26262a');g.restore()};
/* noga zwierzęcia z kolanem */
function leg(hx,hy,ph,sgn,u,l,r,f,amp,w,ft=[.09,.045]){const s=((ph%1)+1)%1,st=s<.6,k=st?s/.6:(s-.6)/.4,fx=hx+w*amp*(st?.5-k:-.5+k*k*(3-2*k)),fy=.05+(st?0:w*.16*S(k*Math.PI));let dx=fx-hx,dy=fy-hy,d=Math.min(Math.hypot(dx,dy),u+l-.004);const a=Math.atan2(dy,dx),b=Math.acos(cl((u*u+d*d-l*l)/(2*u*d),-1,1)),kx=hx+u*C(a+sgn*b),ky=hy+u*S(a+sgn*b);limb(hx,hy,r*1.7,kx,ky,r*.75,f);limb(kx,ky,r*.7,fx,fy+.03,r*.5,f);oval(fx+.025,fy,ft[0],ft[1],f)}
function lew(t,o={}){const w=o.w||0,r=o.ryk||0,l=o.lezy||0,p=t*.8,f='#b98548',d='#8d6233',m='#5f3518';g.save();const y0=-.42*l;
 if(!l){leg(.55,.78,p+.5,1,.42,.42,.085,d,.75,w,[.11,.05]);leg(-.62,.80,p+.05,-1,.44,.44,.095,d,.75,w,[.11,.05])}
 g.translate(0,y0+.02*S(t*1.4));const tl=S(t*1.7)*.12;line([[-.9,.9],[-1.15,.85+tl*.3],[-1.35,.62+tl],[-1.55,.66+tl*1.5]],.05,f);oval(-1.6,.68+tl*1.6,.085,.055,m,.5);
 blob([[-.95,.78],[-.92,1.0],[-.6,1.09],[-.1,1.05],[.35,1.12],[.75,1.12],[.9,.85],[.7,.6],[.35,.54],[-.1,.60],[-.5,.66],[-.8,.58]],f);g.globalAlpha=.25;blob([[-.8,.7],[-.2,.72],[.5,.68],[.7,.6],[.35,.54],[-.1,.6],[-.5,.66]],'#2a1408');g.globalAlpha=1;
 g.save();g.translate(.92,1.14+.05*r);g.rotate(.20*r);blob([[-.46,-.02],[-.44,.24],[-.22,.44],[.06,.46],[.22,.34],[.26,.12],[.24,-.14],[.12,-.40],[-.14,-.58],[-.36,-.42]],m);blob([[-.34,.02],[-.3,.24],[-.1,.36],[.1,.35],[.2,.2],[.2,-.1],[.05,-.32],[-.16,-.42],[-.3,-.26]],'#7a4722');
 oval(-.08,.30,.07,.075,f);blob([[-.1,.16],[.02,.27],[.17,.25],[.27,.15],[.42,.08],[.46,.0],[.42,-.045],[.26,-.06],[.1,-.10],[-.06,-.04]],f);if(r>.05){blob([[.42,-.03],[.26,-.05],[.12,-.08],[.1,-.13-.12*r],[.26,-.13-.17*r],[.37,-.11-.14*r]],'#3d0f0c');blob([[.12,-.08],[.08,-.15-.14*r],[.24,-.17-.19*r],[.37,-.13-.17*r],[.33,-.12-.15*r],[.22,-.12-.14*r]],f);poly([[.36,-.045],[.375,-.12],[.395,-.04]],'#f4ead2');poly([[.29,-.12-.14*r],[.305,-.06-.12*r],[.325,-.12-.13*r]],'#f4ead2')}else blob([[.42,-.03],[.24,-.05],[.1,-.10],[.14,-.15],[.32,-.12]],f);
 oval(.44,.045,.045,.032,'#2a140c');oval(.20,.15,.022,.02,'#1a0d06');oval(.206,.156,.008,.008,'#ffdf90');g.restore();g.translate(0,-y0-.02*S(t*1.4));
 if(l){limb(.6,.30,.13,1.15,.09,.075,f);oval(1.22,.07,.13,.065,f);limb(-.62,.38,.2,-.35,.12,.1,f);oval(-.2,.07,.17,.06,f)}else{leg(.62,.78,p,1,.42,.42,.09,f,.75,w,[.12,.055]);leg(-.68,.80,p+.55,-1,.44,.44,.105,f,.75,w,[.12,.055])}g.restore()}
function kon(o,t,w=0){const p=t*.75+(o.ph||0),f=o.f,d=o.d;leg(.55,1.02,p+.5,1,.52,.52,.085,d,.85,w);leg(-.62,1.06,p+.05,-1,.55,.55,.1,d,.85,w);g.save();g.translate(0,.02*S(p*12.5)*w);const n=.03*S(p*12.5)*w+.02*S(t*1.3);
 blob([[-.88,1.42],[-1.02,1.3],[-1.1+S(t*2)*.04,.9],[-1.04,.62],[-.96,.9],[-.84,1.2]],o.g);blob([[-.9,1.1],[-.88,1.4],[-.55,1.52],[-.1,1.42],[.3,1.46],[.58,1.6],[.86,1.92+n],[1.02,2.12+n],[1.1,2.14+n],[1.14,2.04+n],[1.36,1.82+n],[1.4,1.72+n],[1.3,1.66+n],[1.1,1.78+n],[.98,1.7+n],[.86,1.3],[.72,.98],[.3,.88],[-.2,.92],[-.6,.96]],f);
 blob([[1.02,2.14+n],[.88,2.0+n],[.6,1.66],[.42,1.52],[.52,1.5],[.74,1.68],[.94,1.92+n]],o.g);oval(1.15,1.94+n,.018,.02,'#120a06');if(o.siodlo)blob([[-.38,1.5],[-.36,1.05],[.18,1.02],[.22,1.48],[-.05,1.5]],o.siodlo);g.restore();leg(.62,1.02,p,1,.52,.52,.09,f,.85,w);leg(-.68,1.06,p+.55,-1,.55,.55,.11,f,.85,w)}
/* słoń bez jeźdźca: tr = uniesienie trąby 0–1 */
function slon(t,w=0,tr=0,o={}){const p=t*.42,f='#7d7469',d='#5d564e',n=(x,q,c)=>{const s=S((p+q)*PI2)*w*.32;limb(x,1.5,.30,x+s*.5,.8,.23,c);limb(x+s*.5,.8,.22,x+s,.16,.21,c);oval(x+s+.03,.1,.25,.1,c)};n(.72,.5,d);n(-.85,0,d);g.save();g.translate(0,.02*S(p*12.56)*w);
 blob([[-1.35,1.5],[-1.3,2.15],[-.85,2.55],[-.2,2.6],[.4,2.5],[.85,2.55],[1.15,2.75],[1.5,2.72],[1.72,2.4],[1.75,2.0],[1.6,1.7],[1.2,1.6],[1.0,1.3],[.5,1.08],[-.2,1.05],[-.85,1.15],[-1.2,1.2]],f);g.globalAlpha=.28;blob([[-1.2,1.5],[-.6,1.5],[.3,1.45],[1,1.5],[.5,1.08],[-.2,1.05],[-.85,1.15],[-1.2,1.2]],'#1d1712');g.globalAlpha=1;
 /* trąba jako łańcuch */
 let x=1.66,y=2.12,a=-1.25+S(t*1.1)*.04,r=.24;const P=[[x,y]];for(let i=0;i<13;i++){a+=mix(.055+.03*S(t*1.4+i*.3),i<4?.05:.27,tr)+(i>8?mix(.12,.05,tr):0);x+=.155*C(a);y+=.155*S(a);P.push([x,y])}for(let i=0;i<13;i++)limb(P[i][0],P[i][1],r-i*.0135,P[i+1][0],P[i+1][1],r-(i+1)*.0135,f);o.nos=P[13];
 blob([[1.55,1.72],[1.85,1.5],[2.2,1.52],[2.38,1.68],[2.18,1.62],[1.86,1.62],[1.6,1.84]],'#f1e6cc');const e=S(t*(o.ucho||2))*.05*(o.ucho?1.8:1);blob([[1.12,2.62],[.75+e,2.6],[.52+e,2.2],[.62+e,1.7],[.92,1.5],[1.15,1.75],[1.22,2.2]],'#6d655b');oval(1.52,2.22,.04,.035,'#1b1510');limb(-1.33,2.0,.045,-1.42+.04*S(t*1.5),1.3,.02,d);
 if(o.siodlo){blob([[-.75,2.5],[-.7,1.75],[-.2,1.6],[.35,1.75],[.4,2.5],[-.2,2.7]],'#8d3324');line([[-.7,1.95],[-.2,1.8],[.36,1.95]],.05,'#e0b25e')}g.restore();n(.85,0,f);n(-.72,.5,f);if(o.nel){g.save();g.translate(-.15,2.36+.02*S(p*12.56)*w);man(O.nel,{t,sit:1,...o.nel});g.restore()}}
function pies(t,run=0,o={}){const p=t*2.5,s=S(p*PI2),f='#a8743f',d='#7a4f28',ln=run*.1*s;g.save();g.translate(0,.05*run*Math.abs(s)+(o.skok||0));if(o.siad)(g.translate(-.1,-.02),g.rotate(.0));const L=(x,y,a,c)=>{const k=run*a,kx=x+.3*S(k),ky=y-.3*C(k);limb(x,y,.13,kx,ky,.062,c);const q=k*.6-(run*.5),fx=kx+.3*S(q),fy=ky-.3*C(q);limb(kx,ky,.058,fx,fy,.045,c);oval(fx+.03,fy,.06,.03,c)};L(.36,.62,.95*s-.1,d);L(-.38,.62,-.95*s+.1,d);
 blob([[-.56,.7],[-.46,.88],[-.1,.88+ln],[.24,.93],[.42,1.06],[.56,1.19],[.7,1.2],[.8,1.11],[.95,1.07],[.98,.93],[.84,.85],[.7,.82],[.58,.62],[.38,.43],[.05,.47+ln],[-.26,.56],[-.5,.5]],f);const sz=o.szczek?Math.max(0,S(t*16))*.08:0;blob([[.83,1.07],[.96,1.06],[.98,.93-sz],[.85,.87-sz]],'#3a2417');blob([[.54,1.16],[.64,1.13],[.63,.94],[.53,.96]],'#5a3820');oval(.76,1.10,.014,.014,'#120a06');const w=S(t*14)*.1*(1-run);limb(-.5,.78,.045,-.74,.72+w,.03,f);limb(-.74,.72+w,.03,-.92,.84+w*2,.015,f);L(.42,.62,.95*S(p*PI2+.6),f);L(-.44,.62,-.95*S(p*PI2+.5),f);g.restore()}
/* wielbłąd: k = klęczenie 0–1 */
function wielblad(o,t,w=0,kl=0){const hide=o.hide||'#ae8353',far='#5f4229',ph=t*.62+(o.ph||0),bob=w*.035*S(ph*12.56);g.save();const dy=-.98*kl;const cleg=(hx,hy,q,sg,f)=>{if(kl>.5){limb(hx,hy+dy,.17,hx+(sg>0?.42:-.1),.14,.1,f);limb(hx+(sg>0?.42:-.1),.12,.09,hx+(sg>0?-.05:.45),.08,.06,f)}else leg(hx,hy,ph+q,sg,.68+(sg<0?.04:0),.68+(sg<0?.06:0),.105,f,.95,w,[.125,.055])};
 cleg(.62,1.34,.72,1,far);cleg(-.66,1.42,.5,-1,far);g.save();g.translate(0,bob+dy);const hb=w*.06*S(ph*12.56+1);
 blob([[-.98,1.5],[-.88,1.74],[-.55,1.86],[-.28,2.02],[-.03,2.26],[.2,2.1],[.42,1.9],[.68,1.8],[.95+hb,1.66],[1.17+hb,1.72],[1.31+hb,1.98],[1.38+hb,2.26],[1.42+hb,2.44],[1.52+hb,2.47],[1.66+hb,2.42],[1.83+hb,2.33],[1.9+hb,2.24],[1.84+hb,2.17],[1.68+hb,2.18],[1.56+hb,2.14],[1.51+hb,1.94],[1.42,1.62],[1.24,1.36],[.98,1.2],[.72,1.1],[.3,1.12],[-.2,1.22],[-.55,1.34],[-.86,1.28]],hide);
 const tl=S(t*2)*.05;blob([[-.93,1.62],[-1.02+tl,1.4],[-1.05+tl*2,1.05],[-1.0+tl*2,.98],[-.96+tl,1.3]],far);oval(1.44+hb,2.47,.035,.075,far,-.5);oval(1.6+hb,2.36,.022,.018,'#1a0f0a');blob([[-.56,1.88],[-.05,2.3],[.42,1.94],[.46,1.45],[.3,1.36],[-.4,1.4],[-.58,1.5]],o.derka||'#6b2d1f');line([[-.55,1.56],[.44,1.52]],.045,'#d9a751');
 if(o.kto){for(const[k,x,y]of o.kto){g.save();g.translate(x,y-.36);man(O[k],{t,sit:1,a:[.7,.6],b:[.6,.6]});g.restore()}}
 if(o.juki){blob([[-.72,1.7],[-.7,2.25],[-.3,2.5],[.15,2.45],[.5,2.15],[.52,1.65],[.1,1.5],[-.4,1.5]],'#7a5c3c');oval(-.42,1.55,.2,.27,'#3c2618');oval(.2,1.52,.19,.26,'#46301f')}g.restore();cleg(.56,1.32,.22,1,hide);cleg(-.7,1.42,0,-1,hide);g.restore()}
function latawiec(x,y,k,t,al=1){g.save();g.translate(x,y);g.scale(k,k);g.rotate(.12*S(t*2.2)-.25);g.globalAlpha=al;poly([[0,.95],[.62,.12],[0,-.95],[-.62,.12]],'#f8efd8');poly([[0,.95],[.62,.12],[0,.12]],'#e6d7b4');line([[0,.95],[0,-.95]],.03,'#8a6236');line([[-.62,.12],[.62,.12]],.03,'#8a6236');for(let i=0;i<4;i++)line([[-.34,-.02-i*.13],[.3-i*.07,-.02-i*.13]],.028,'#4a3a2c');const P=[];for(let i=0;i<16;i++)P.push([.13*S(t*4-i*.55)*(i/6),-.95-i*.16]);line(P,.03,'#d8c49c');for(let i=3;i<16;i+=4)poly([[P[i][0]-.12,P[i][1]+.07],[P[i][0]+.12,P[i][1]-.07],[P[i][0]+.12,P[i][1]+.07],[P[i][0]-.12,P[i][1]-.07]],'#b5402a');g.restore()}
return{O,man,lew,kon,slon,pies,wielblad,latawiec,wlocznia,tarcza,strzelba,blob,limb,oval,line,poly,ctx:c=>g=c,mix,cl}})();
