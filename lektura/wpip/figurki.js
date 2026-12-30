// Figurki bohaterów na mapie (rysunek w metrach, y w górę)
{
const mix=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));let g;
function blob(p,fill){g.beginPath();const n=p.length;for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],d=p[(i+2)%n];if(!i)g.moveTo(b[0],b[1]);g.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1])}g.closePath();g.fillStyle=fill;g.fill()}
function limb(x1,y1,r1,x2,y2,r2,f){const a=Math.atan2(y2-y1,x2-x1)+Math.PI/2,c=Math.cos(a),s=Math.sin(a);g.fillStyle=f;g.beginPath();g.moveTo(x1+c*r1,y1+s*r1);g.lineTo(x2+c*r2,y2+s*r2);g.arc(x2,y2,r2,a,a+Math.PI,true);g.lineTo(x1-c*r1,y1-s*r1);g.arc(x1,y1,r1,a+Math.PI,a,true);g.fill()}
function oval(x,y,a,b,f,r=0){g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()}
function leg(hx,hy,ph,sgn,u,l,r,f,amp,walk){const s=ph%1,st=s<.62,k=st?s/.62:(s-.62)/.38;
  const fx=hx+walk*amp*(st?.5-k:-.5+k*k*(3-2*k)),fy=.05+(st?0:walk*.2*Math.sin(k*Math.PI));
  let dx=fx-hx,dy=fy-hy,d=Math.min(Math.hypot(dx,dy),u+l-.004);const a=Math.atan2(dy,dx),b=Math.acos(cl((u*u+d*d-l*l)/(2*u*d),-1,1));
  const kx=hx+u*Math.cos(a+sgn*b),ky=hy+u*Math.sin(a+sgn*b);
  limb(hx,hy,r*1.7,kx,ky,r*.72,f);oval(kx,ky,r*.82,r*.82,f);limb(kx,ky,r*.66,fx,fy+.05,r*.5,f);oval(fx+.035,fy,.125,.055,f)}
const up=[[-.98,1.5],[-.88,1.74],[-.55,1.86],[-.28,2.02],[-.03,2.26],[.2,2.1],[.42,1.9],[.68,1.8],[.95,1.66],[1.17,1.72],[1.31,1.98],[1.38,2.26],[1.42,2.44],[1.52,2.47],[1.66,2.42],[1.83,2.33],[1.9,2.24],[1.84,2.17],[1.68,2.18],[1.56,2.14],[1.51,1.94],[1.42,1.62],[1.24,1.36],[.98,1.2],[.72,1.1],[.3,1.12],[-.2,1.22],[-.55,1.34],[-.86,1.28]];
const dn=up.map((p,i)=>i<8||i>22?p:[[1.02,1.56],[1.3,1.36],[1.5,1.2],[1.68,1.1],[1.8,1.06],[1.9,1.03],[2.02,.92],[2.12,.76],[2.12,.66],[2.04,.65],[1.93,.76],[1.8,.84],[1.62,.94],[1.4,1.08],[1.18,1.18]][i-8]);
/* jeździec: x,y siodła; s skala */
function rider(x,y,s,o,t,w){g.save();g.translate(x,y);g.scale(s,s);const f=Math.sin(t*7+x*9),lean=o.lean||0;
  g.rotate(-w*.13-lean);
  if(!o.kid){blob([[-.3,-.05],[-.27,.3],[-.17,.62],[-.02,.72],[.15,.62],[.24,.34],[.42,.05],[.52,-.3],[.36,-.36],[.1,-.14]],o.robe);
   blob([[.02,.5],[.14,.52],[.34,.28],[.52,.24],[.52,.17],[.3,.16],[.08,.3]],o.arm||o.robe);oval(.54,.2,.045,.04,'#6b4630');
   blob([[-.18,.6],[-.38-.12*w,.4+f*.03],[-.5-.6*w,.22+f*.05+.26*w],[-.45-.15*w,.06+f*.04],[-.25,.18]],o.robe)}
  else{blob([[-.2,-.05],[-.17,.28],[-.1,.5],[0,.55],[.12,.5],[.17,.25],[.24,0]],o.robe);limb(.12,.02,.085,.4,-.08,.07,o.leg);limb(.4,-.08,.065,.42,-.38,.05,o.leg);oval(.46,-.41,.085,.045,'#3a241a');
   limb(.03,.42,.055,.28,.2,.045,o.robe);oval(.31,.18,.04,.035,'#d9a27c')}
  oval(.05,.86,.115,.14,o.skin);oval(.155,.845,.03,.024,o.skin);limb(.0,.66,.06,.03,.78,.05,o.skin);
  if(o.head=='turban'){blob([[-.1,.86],[-.12,1.0],[.02,1.08],[.16,1.02],[.18,.92],[.04,.94]],o.wrap);blob([[-.08,.93],[-.13,.72],[-.24-.3*w,.6+f*.05+.1*w],[-.3-.4*w,.5+f*.08+.2*w],[-.12,.55],[.0,.66],[.1,.72],[.06,.8]],o.wrap)}
  if(o.head=='cap'){blob([[-.09,.9],[-.09,1.0],[.04,1.05],[.15,.99],[.17,.93]],o.wrap);blob([[.1,.955],[.26,.92],[.25,.9],[.1,.915]],o.wrap);oval(-.03,.87,.05,.07,'#5b3a22')}
  if(o.head=='hat'){blob([[-.07,.82],[-.13,.62],[-.2-.2*w,.5+f*.03],[-.12,.46],[-.03,.6],[.02,.8]],'#e0b25e');blob([[-.21,.9],[.02,.97],[.25,.91],[.02,.92]],o.wrap);blob([[-.08,.94],[-.06,1.06],[.05,1.08],[.13,1.03],[.14,.94]],o.wrap);limb(-.1,.95,.012,.15,.95,.012,'#a03a3a')}
  g.restore()}
function camel(c,t,walk,storm){const hide=c.hide,far=c.far,ph=t*.62+c.ph,bob=walk*.035*Math.sin(ph*4*Math.PI),dnK=c.dn;
  g.save();g.translate(0,0);
  leg(.62,1.34+bob,ph+.72,1,.68,.68,.105,far,.95,walk);leg(-.66,1.42+bob,ph+.5,-1,.72,.74,.115,far,.95,walk);
  g.translate(0,bob);
  const hb=walk*.06*Math.sin(ph*4*Math.PI+1);
  blob(up.map((p,i)=>{const k=dnK*(i>7&&i<23?1:0),w=i>9&&i<21?1:0;return[mix(p[0],dn[i][0],k)+hb*w,mix(p[1],dn[i][1],k)+hb*.4*w]}),hide);
  const tl=Math.sin(t*2+c.ph*9)*.05-storm*.12;blob([[-.93,1.62],[-1.02+tl,1.4],[-1.05+tl*2,1.05],[-1.0+tl*2,.98],[-.96+tl,1.3]],far);
  const e=dnK>.5?[1.76,1.05]:[1.44+hb,2.42];oval(e[0],e[1]+.05,.035,.075,far,-.5);
  const ey=dnK>.5?[1.93,.95]:[1.6+hb,2.36];oval(ey[0],ey[1],.022,.018,'#1a0f0a');
  /* cieniowanie brzucha i szyi */
  g.globalAlpha=.35;blob([[-.8,1.38],[-.2,1.4],[.35,1.34],[.62,1.24],[.7,1.12],[.3,1.13],[-.2,1.23],[-.6,1.33]],'#2a1509');g.globalAlpha=1;
  blob([[-.56,1.88],[-.05,2.3],[.42,1.94],[.46,1.45],[.3,1.36],[-.4,1.4],[-.58,1.5]],c.cloth);
  g.strokeStyle=c.trim;g.lineWidth=.045;g.beginPath();g.moveTo(-.55,1.56);g.lineTo(.44,1.52);g.stroke();
  g.lineWidth=.018;g.beginPath();for(let i=0;i<13;i++){const x=-.5+i*.075;g.moveTo(x,1.42);g.lineTo(x-storm*.05+.012*Math.sin(t*5+i),1.28)}g.stroke();
  if(c.load){blob([[-.72,1.7],[-.7,2.25],[-.3,2.55],[.15,2.5],[.5,2.15],[.52,1.65],[.1,1.5],[-.4,1.5]],'#7a5c3c');blob([[-.5,2.4],[-.35,2.78],[.05,2.8],[.2,2.5],[-.1,2.42]],'#5f3426');oval(-.42,1.55,.2,.27,'#3c2618');oval(.2,1.52,.19,.26,'#46301f');g.strokeStyle='#2c1a10';g.lineWidth=.025;g.beginPath();g.moveTo(-.4,2.5);g.lineTo(-.5,1.5);g.moveTo(.12,2.5);g.lineTo(.2,1.5);g.stroke()}
  if(c.basket)rider(-.22,2.2,.92,c.who[0],t,storm);else for(const r of c.who||[])rider(r.x,r.y,r.s,r,t,storm);
  if(c.basket){rider(.27,2.24,.78,c.who[1],t,storm);blob([[-.66,2.42],[-.6,2.0],[-.1,1.92],[.45,1.98],[.6,2.4],[.5,2.44],[0,2.38],[-.56,2.46]],'#8b6238');g.strokeStyle='#5c3d20';g.lineWidth=.02;g.beginPath();for(let i=0;i<4;i++){g.moveTo(-.6,2.06+i*.09);g.quadraticCurveTo(0,1.98+i*.1,.54,2.05+i*.09)}for(let i=0;i<11;i++){g.moveTo(-.56+i*.108,2.4);g.lineTo(-.5+i*.095,2)}g.stroke()}
  g.strokeStyle='#3a2015';g.lineWidth=.018;g.beginPath();g.moveTo(.45,2.2);const m=dnK>.5?[2.0,.8]:[1.72+hb,2.24];g.quadraticCurveTo(mix(.45,m[0],.5),mix(2.2,m[1],.5)-.3,m[0],m[1]);g.stroke();
  g.translate(0,-bob);
  leg(.56,1.32+bob,ph+.22,1,.68,.68,.11,hide,.95,walk);leg(-.7,1.42+bob,ph,-1,.72,.74,.125,hide,.95,walk);
  g.restore()}
function dog(t,run,jump){const p=t*2.5,s=Math.sin(p*2*Math.PI),f='#a8743f',d='#7a4f28',ln=run*.1*s;g.save();g.translate(0,.05*run*Math.abs(s)+jump);g.rotate(run*.07*Math.cos(p*2*Math.PI)+jump*.5);
  const L=(x,y,a,c)=>{const k=run*a;const kx=x+.3*Math.sin(k),ky=y-.3*Math.cos(k);limb(x,y,.13,kx,ky,.062,c);const q=k*.6-(run*.5);const fx=kx+.3*Math.sin(q),fy=ky-.3*Math.cos(q);limb(kx,ky,.058,fx,fy,.045,c);oval(fx+.03,fy,.06,.03,c)};
  L(.36,.62,.95*s-.1,d);L(-.38,.62,-.95*s+.1,d);
  blob([[-.56,.7],[-.46,.88],[-.1,.88+ln],[.24,.93],[.42,1.06],[.56,1.19],[.7,1.2],[.8,1.11],[.95,1.07],[.98,.93],[.84,.85],[.7,.82],[.58,.62],[.38,.43],[.05,.47+ln],[-.26,.56],[-.5,.5]],f);
  blob([[.83,1.07],[.96,1.06],[.98,.93],[.85,.87]],'#3a2417');blob([[.54,1.16],[.64,1.13],[.63,.94],[.53,.96]],'#5a3820');
  const w=Math.sin(t*14)*.1*(1-run);limb(-.5,.78,.045,-.74,.72+w,.03,f);limb(-.74,.72+w,.03,-.92,.84+w*2,.015,f);
  L(.42,.62,.95*Math.sin(p*2*Math.PI+.6),f);L(-.44,.62,-.95*Math.sin(p*2*Math.PI+.5),f);g.restore()}
const T1='turban',H='#ae8353';
const NEL={robe:'#f2e9da',leg:'#e8d6c0',wrap:'#f7f0df',skin:'#e6b795',head:'hat',kid:1},STAS={robe:'#c9b48c',leg:'#7d6b4d',wrap:'#e6d8b8',skin:'#d9a27c',head:'cap',kid:1};
const wielblad=(o,x)=>({ph:x*.37%1,hide:H,far:'#5f4229',dn:0,cloth:'#6b2d1f',trim:'#d9a751',...o});
function dziecko(o,x,t,w,s){const nel=o===NEL;g.save();g.translate(x,0);g.scale(s,s);const p=t*1.1+x,sw=Math.sin(p*6.28)*w;
 const noga=(q,c)=>{const a=q*.5,kx=.02+.3*Math.sin(a),ky=.66-.3*Math.cos(a),b=a-(q<0?.7*w:.12);const fx=kx+.3*Math.sin(b),fy=ky-.3*Math.cos(b);limb(.02,.68,.065,kx,ky,.05,c);limb(kx,ky,.048,fx,fy+.05,.035,c);oval(fx+.04,fy+.03,.075,.035,'#3a241a')};
 const reka=(q,c)=>{const a=q*.55;limb(0,1.08,.05,.24*Math.sin(a),1.08-.24*Math.cos(a),.04,c);limb(.24*Math.sin(a),1.08-.24*Math.cos(a),.036,.24*Math.sin(a)+.2*Math.sin(a+.35),1.08-.24*Math.cos(a)-.2*Math.cos(a+.35),.03,o.skin)};
 g.translate(0,.03*Math.abs(sw));noga(-sw,nel?'#cdb394':'#5b4630');reka(sw,nel?'#d8cdb9':'#a8946c');noga(sw,nel?'#e8d6c0':'#6d5a3e');
 blob([[-.15,.68],[-.14,.95],[-.1,1.13],[0,1.18],[.1,1.13],[.14,.95],[nel?.22:.15,.58],[nel?-.22:-.14,.58]],o.robe);reka(-sw,nel?'#fffaf0':'#d6c49c');
 limb(0,1.14,.045,.02,1.24,.04,o.skin);oval(.03,1.36,.115,.135,o.skin);oval(.14,1.34,.025,.022,o.skin);oval(.085,1.38,.012,.016,'#2a1a10');
 if(nel){blob([[-.06,1.44],[-.13,1.3],[-.17-.03*w,1.08],[-.1,1.02],[-.04,1.15],[-.01,1.3]],'#e0b25e');blob([[-.23,1.42],[0,1.49],[.25,1.43],[.02,1.44]],o.wrap);blob([[-.1,1.45],[-.08,1.57],[.03,1.6],[.12,1.55],[.13,1.45]],o.wrap);limb(-.1,1.47,.013,.13,1.47,.013,'#a03a3a')}
 else{oval(-.04,1.39,.075,.09,'#4a2f1c');blob([[-.1,1.41],[-.1,1.5],[.02,1.55],[.13,1.5],[.15,1.44]],o.wrap);blob([[.08,1.465],[.24,1.43],[.23,1.41],[.08,1.43]],o.wrap)}
 g.restore()}
function slon(t,w){const p=t*.45,f='#7d7469',d='#5d564e';const n=(x,q,c)=>{const s=Math.sin((p+q)*6.28)*w*.32;limb(x,1.5,.30,x+s*.5,.8,.23,c);limb(x+s*.5,.8,.22,x+s,.16,.21,c);oval(x+s+.03,.1,.25,.1,c)};
 n(.72,.5,d);n(-.85,.0,d);const b=.02*Math.sin(p*12.56)*w;g.save();g.translate(0,b);
 blob([[-1.35,1.5],[-1.3,2.15],[-.85,2.55],[-.2,2.6],[.4,2.5],[.85,2.55],[1.15,2.75],[1.5,2.72],[1.72,2.4],[1.75,2.0],[1.6,1.7],[1.2,1.6],[1.0,1.3],[.5,1.08],[-.2,1.05],[-.85,1.15],[-1.2,1.2]],f);
 const s=Math.sin(t*1.5)*.12;blob([[1.45,2.45],[1.72,2.3],[1.86,1.8],[1.9+s*.5,1.2],[2.02+s,.65],[2.16+s*1.2,.5],[2.1+s*1.2,.38],[1.88+s,.5],[1.68+s*.5,1.1],[1.55,1.6]],f);
 blob([[1.55,1.72],[1.85,1.5],[2.2,1.52],[2.38,1.68],[2.18,1.62],[1.86,1.62],[1.6,1.84]],'#f1e6cc');
 const e=Math.sin(t*2)*.05;blob([[1.12,2.62],[.75+e,2.6],[.52+e,2.2],[.62+e,1.7],[.92,1.5],[1.15,1.75],[1.22,2.2]],'#6d655b');oval(1.52,2.22,.04,.035,'#1b1510');limb(-1.33,2.0,.045,-1.42+s*.3,1.3,.02,d);
 blob([[-.75,2.5],[-.7,1.75],[-.2,1.6],[.35,1.75],[.4,2.5],[-.2,2.7]],'#7d2f22');rider(-.15,2.6,1.05,NEL,t,0);g.restore();n(.85,0,f);n(-.72,.5,f)}
/* tryb: 0 dzieci w porcie, 1 karawana, 2 pieszo z Sabą, 3 ze słoniem */
window.figurka=(ctx,tryb,t,ruch,m)=>{g=ctx;g.save();g.scale(m,-m);
 if(tryb==0){dziecko(STAS,.35,t,ruch,1.55);dziecko(NEL,-.55,t,ruch,1.25)}
 if(tryb==1){g.translate(-1.5,0);camel(wielblad({basket:1,who:[{robe:'#4b3a56',wrap:'#c2563b',skin:'#573722',head:T1},NEL]},1),t,ruch,0);g.translate(3.1,0);camel(wielblad({hide:'#a67c4f',cloth:'#33404a',who:[{x:-.3,y:2.12,s:.92,...STAS},{x:.12,y:2.2,s:1,robe:'#e4dccb',wrap:'#f3ecdc',skin:'#573722',head:T1}]},2),t,ruch,0)}
 if(tryb==2){dziecko(STAS,.75,t,ruch,1.55);dziecko(NEL,-.1,t,ruch,1.25);g.translate(-1.35,0);dog(t,ruch*.55,0)}
 if(tryb==3){slon(t,ruch);g.translate(2.9,0);dziecko(STAS,0,t,ruch,1.55);g.translate(-5.2,0);g.scale(1.05,1.05);dog(t,ruch*.55,0)}
 g.restore()};
}
