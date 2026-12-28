const W=960,H=540,cv=document.querySelector('canvas');let g=cv.getContext('2d');
let S=1,RES=1;function fit(){S=Math.min(innerWidth/W,innerHeight/H);const d=Math.min(devicePixelRatio||1,1600/(W*S))*RES;cv.width=W*S*d;cv.height=H*S*d;cv.style.width=W*S+'px';cv.style.height=H*S+'px';g.setTransform(S*d,0,0,S*d,0,0);g.imageSmoothingQuality='high'}onresize=fit;fit();
try{navigator.gamepadInputEmulation='gamepad'}catch(e){}
// sterowanie
const K={},T={},now={},old={},MAP={l:['ArrowLeft','KeyA'],r:['ArrowRight','KeyD'],j:['Space','ArrowUp','KeyW'],a:['ArrowDown','KeyS','Enter','KeyE'],m:['KeyM'],q:['Escape']},PAD={l:[14],r:[15],j:[0,12],a:[2,1,13],m:[3],q:[8]};
onkeydown=e=>{K[e.code]=1;snd();if(/Arrow|Space/.test(e.code))e.preventDefault()};onkeyup=e=>K[e.code]=0;onblur=()=>{for(let k in K)K[k]=0};
function poll(){const P=[...(navigator.getGamepads?.()||[])].filter(p=>p);for(const n in MAP){old[n]=now[n];now[n]=T[n]||MAP[n].some(k=>K[k])||P.some(p=>PAD[n].some(b=>p.buttons[b]?.pressed)||(n=='l'&&p.axes[0]<-.4)||(n=='r'&&p.axes[0]>.4))}if(hit('j')||hit('a'))snd();if(hit('m'))mute=!mute;if(hit('q'))location.href='index.html'}
const hit=n=>now[n]&&!old[n];
if('ontouchstart'in window)for(const[n,t,x]of[['l','◀','left:2vw'],['r','▶','left:22vw'],['j','⤒','right:2vw'],...(/mikolaj|diamenty/.test(location.pathname)?[['a',location.pathname.includes('mikolaj')?'🎁':'⛏','right:22vw']]:[])]){const b=document.createElement('button');b.textContent=t;b.style.cssText='position:fixed;bottom:3vh;width:17vw;max-width:90px;height:64px;font-size:28px;border:0;border-radius:32px;background:#fff6;touch-action:none;'+x;b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);T[n]=1;snd()};b.onpointerup=b.onpointercancel=()=>T[n]=0;document.body.append(b)}
// dźwięk: syntezator, a pliki sfx/*.mp3 (ho, laugh, fire) mają pierwszeństwo
let ac,out,mute=false,note=0,next=0;const F={};
for(const n of['ho','laugh','fire']){const a=new Audio('sfx/'+n+'.mp3');a.oncanplaythrough=()=>F[n]=a}
function snd(){if(!ac){ac=new(window.AudioContext||webkitAudioContext)();out=ac.createDynamicsCompressor();out.connect(ac.destination);const v=ac.createConvolver(),b=ac.createBuffer(2,ac.sampleRate*1.2,ac.sampleRate),q=ac.createGain();for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3}v.buffer=b;q.gain.value=.18;out.connect(v);v.connect(q);q.connect(ac.destination)}ac.resume()}
function env(t,d,v,att=.02){const a=ac.createGain();a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(v,t+att);a.gain.exponentialRampToValueAtTime(.0001,t+d);a.connect(out);return a}
function filt(type,f,to,q=1){const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(to);return b}
function osc(type,f,t,d,to,f2=f){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(to);o.start(t);o.stop(t+d);return o}
function noise(t,d,v,type,f,att){const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;s.connect(filt(type,f,env(t,d,v,att)));s.start(t)}
// głos: drgające źródło przez trzy formanty samogłoski
function voice(t,d,f,f2,fm,v){const e=env(t,d,v,.04),o=osc('sawtooth',f,t,d,e,f2),l=ac.createOscillator(),lg=ac.createGain();o.disconnect();fm.forEach((x,i)=>o.connect(filt('bandpass',x,e,7+i*2)));l.frequency.value=6;lg.gain.value=f*.03;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+d)}
function bell(f,t,v,d=1){[[1,1],[2.76,.35],[5.4,.12]].forEach(([m,k])=>osc('sine',f*m,t,d/m**.5,env(t,d/m**.5,v*k,.004)))}
function sfx(n){if(!ac||mute)return;if(F[n]){F[n].currentTime=0;F[n].play();return}const t=ac.currentTime;
if(n=='ho')for(let i=0;i<3;i++){const u=t+i*.36;noise(u,.1,.12,'bandpass',600,.04);voice(u+.05,.28,135-i*8,95-i*6,[430,800,2500],2.2)}
if(n=='laugh')for(let i=0;i<8;i++){const u=t+i*.14+(i>4?.05:0);noise(u,.05,.05,'highpass',2500,.02);voice(u+.02,.11,460+(i<3?i*40:120-i*14),380,[950,1500,3100],.9)}
if(n=='fire'){noise(t,1.8,1,'lowpass',500,.12);noise(t,.5,.5,'bandpass',1400,.2);for(let i=0;i<60;i++)noise(t+.2+Math.random()*1.8,.015+Math.random()*.03,Math.random()*.35,'highpass',2500,.002)}
if(n=='fry'){noise(t,2.2,.22,'highpass',3200,.08);for(let i=0;i<90;i++)noise(t+Math.random()*2.1,.012+Math.random()*.02,Math.random()*.3,'highpass',1800,.002)}
if(n=='gem'){bell(1568,t,.12,.5);bell(2349,t+.08,.1,.7)}if(n=='jump')osc('sine',260,t,.2,env(t,.2,.12),620)}
// Jingle Bells (domena publiczna): dzwonki, miękki bas i janczary
const N=[4,4,4,0,4,4,4,0,4,7,0,2,4,0,0,0,5,5,5,5,5,4,4,4,4,2,2,4,2,0,7,0],HZ=[262,0,294,0,330,349,0,392];
function music(){if(!ac||mute||ac.currentTime<next)return;const i=note++%40,t=ac.currentTime;next=t+.28;if(i>31)return;if(![3,7,11,13,14,15].includes(i))bell(HZ[N[i]]*2,t,.05,1.1);if(i%4==0){const f=[131,131,131,131,175,131,147,196][i/4];osc('triangle',f,t,1,env(t,1,.07,.05))}if(i%2)noise(t,.06,.035,'highpass',7000,.005)}
// grafika: automatyczne cieniowanie, kontury i warstwy rysowane raz w 2x
function mix(c,k){let h=c.slice(1);if(h.length<5)h=[...h].map(x=>x+x).join('');const v=[0,2,4].map(i=>parseInt(h.substr(i,2),16)),t=k>0?255:10;return`rgb(${v.map(x=>x+(t-x)*Math.abs(k)|0)})`}
function paint(c,x,y,w,h){if((c.length==4||c.length==7)&&w>16&&h>16){const q=g.createRadialGradient(x+w*.3,y+h*.2,1,x+w*.5,y+h*.55,Math.max(w,h)*.8);q.addColorStop(0,mix(c,.38));q.addColorStop(.5,c);q.addColorStop(1,mix(c,-.38));g.fillStyle=q;g.fill();g.strokeStyle='#160f3066';g.lineWidth=1.4;g.stroke()}else{g.fillStyle=c;g.fill()}}
function E(x,y,rx,ry,c){g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);paint(c,x-rx,y-ry,rx*2,ry*2)}
function R(x,y,w,h,c,r=0){g.beginPath();g.roundRect(x,y,w,h,r);paint(c,x,y,w,h)}
function P(c,...p){g.beginPath();const X=[],Y=[];for(let i=0;i<p.length;i+=2){g.lineTo(p[i],p[i+1]);X.push(p[i]);Y.push(p[i+1])}g.closePath();const x=Math.min(...X),y=Math.min(...Y);paint(c,x,y,Math.max(...X)-x,Math.max(...Y)-y)}
function text(s,x,y,z=26,al='center'){g.font=`800 ${z}px Trebuchet MS,sans-serif`;g.textAlign=al;g.lineWidth=6;g.lineJoin='round';g.strokeStyle='#14204a';g.strokeText(s,x,y);g.fillStyle='#fff';g.fillText(s,x,y)}
function bake(w,h,f){const c=document.createElement('canvas'),o=g;c.width=w*Q;c.height=h*Q;g=c.getContext('2d');g.scale(Q,Q);f();g=o;return c}
function glow(x,y,r,c){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,c.slice(0,7)+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
function bricks(x,y,w,h){g.fillStyle='#00000022';for(let j=0;j<h/9;j++)for(let i=(j%2)*9;i<w-12;i+=18)g.fillRect(x+i+2,y+j*9,13,1.5)}
function win(x,y,w,h,on){if(on)glow(x+w/2,y+h/2,w*1.4,'#ffb34766');R(x-3,y-3,w+6,h+6,'#f3e6d0',w/2+3);R(x,y,w,h,on?'#ffc95c':'#2c3a6b',w/2);g.fillStyle='#5a3a30';g.fillRect(x+w/2-1,y,2,h);g.fillRect(x,y+h*.45,w,2);R(x-5,y+h+2,w+10,5,'#ffffff',3)}
function pine(x,y,z){for(let i=0;i<3;i++){const b=y-i*z*.55,r=z*(1-i*.23);P('#1f5c58',x-r,b,x+r,b,x,b-z);P('#e8f2ff',x-r*.35,b-z*.65,x+r*.35,b-z*.65,x,b-z)}}
let SKY,FAR,MID,Q=2;
function layers(){
SKY=bake(W,H,()=>{const q=g.createLinearGradient(0,0,0,H);['#070d2e','#1d2a6b','#6a5aa8','#f3a6a0'].forEach((c,i)=>q.addColorStop(i/3,c));g.fillStyle=q;g.fillRect(0,0,W,H);glow(820,85,170,'#fff1c066');E(820,85,38,38,'#fff0bd');for(let i=0;i<160;i++)E((i*137.5)%W,(i*71.3)%290,i%9?.7:1.7,i%9?.7:1.7,'#ffffffcc');for(let i=0;i<3;i++){g.strokeStyle='#5affc314';g.lineWidth=45-i*12;g.beginPath();g.moveTo(0,170+i*25);g.bezierCurveTo(250,40+i*30,600,260,960,90+i*40);g.stroke()}});
FAR=bake(W,H,()=>{for(let i=0;i<16;i++){const x=i*60,y=360+(i*47)%50;g.globalAlpha=.75;R(x,y,54,180,'#413d7c');P('#b9bdea',x-4,y,x+27,y-34,x+58,y);g.fillStyle='#ffd98a';for(let k=0;k<3;k++)g.fillRect(x+10+k*13,y+18+(i+k)%3*14,5,8)}});
MID=bake(1100,H,()=>{
// bryła 3D: front, ciemniejszy bok i cień
const box=(x,y,w,h,d,c)=>{P(mix(c,-.45),x+w,y,x+w+d,y-d*.6,x+w+d,y+h,x+w,y+h);R(x,y,w,h,c);if(c!='#e9dcc0')bricks(x,y,w,h)};
const roof=(x,y,w,h,d,c,in_)=>{P(mix(c,-.35),x+w-in_,y-h,x+w-in_+d,y-h-d*.5,x+w+d+6,y-d*.6,x+w+6,y);P(c,x-6,y,x+in_,y-h,x+w-in_,y-h,x+w+6,y);g.strokeStyle='#00000033';for(let k=1;k<7;k++){const q=k/7,l=x-6+(in_+6)*q,r=x+w+6-(in_+6)*q;g.beginPath();g.moveTo(l,y-h*q);g.lineTo(r,y-h*q);g.stroke()}g.strokeStyle='#f4f8ff';g.lineWidth=5;g.beginPath();g.moveTo(x+in_,y-h);g.lineTo(x+w-in_,y-h);g.stroke();g.lineWidth=1};
const arch=(x,y,w,h,c)=>P(c,x,y+h,x,y+w*.6,x+w*.3,y+w*.15,x+w/2,y-w*.25,x+w*.7,y+w*.15,x+w,y+w*.6,x+w,y+h);
const sign=(t,x,y)=>{R(x-62,y-12,124,19,'#3a2340',6);g.fillStyle='#ffe9b0';g.font='700 12px Trebuchet MS';g.textAlign='center';g.fillText(t,x,y+2)};
// Baszta Halszki: cegła, nadwieszone piętro z arkadowym fryzem, blendy
box(60,205,110,335,34,'#a4503e');box(52,150,126,62,36,'#b05a45');for(let x=54;x<174;x+=14){arch(x,206,11,14,'#5a2630')}
roof(52,150,126,70,36,'#8e3b32',34);for(const y of[165,235,290])for(const x of[74,104,134]){arch(x,y,21,36,'#d9a58c');if(x==104)win(x+4,y+8,13,24,1);else arch(x+4,y+6,13,28,'#6e2f30')}
// Zamek Górków
box(215,300,170,240,28,'#e9dcc0');roof(215,300,170,62,28,'#a5452f',30);for(let y=318;y<460;y+=48)for(let x=232;x<370;x+=36)win(x,y,17,28,(x+y)%3);
// bazylika: schodkowy szczyt z blendami, szkarpy, portale
box(455,285,200,255,46,'#99463a');P('#7d3229',655,285,701,257,640,190,600,190);
for(let i=0;i<5;i++){const x=455+i*20,y=265-i*27,w=200-i*40;box(x,y,w,28,10,'#99463a');for(let k=x+6;k<x+w-10;k+=20)arch(k,y+6,9,20,'#e9dcc0');for(const e of[x,x+w-7]){R(e,y-14,7,16,'#99463a');P('#f4f8ff',e-2,y-13,e+3.5,y-25,e+9,y-13)}}
g.fillStyle='#ffd54a';g.fillRect(553,112,4,30);g.fillRect(545,120,20,4);
for(const x of[455,512,586,643])box(x,300,13,240,9,'#83382f');for(const x of[476,540,610]){arch(x-4,312,32,92,'#e9dcc0');arch(x,318,24,84,'#ffc95c');g.fillStyle='#5a3a30';g.fillRect(x+11,316,2,86);arch(x-6,440,36,80,'#c97a4a');arch(x,450,24,70,'#4a2418')}
box(694,230,24,80,10,'#99463a');P('#3f8f86',690,232,706,172,722,232);
// kamieniczki przy Rynku
['#e3b04b','#c96673','#7fa88f','#d9825b','#8fa0d0'].forEach((c,i)=>{const x=750+i*68,y=320+i%3*22;box(x,y,56,540-y,12,c);roof(x,y,56,40+i%2*16,12,'#8e3b32',26);for(let b=y+14;b<470;b+=44)for(const a of[x+8,x+32])win(a,b,14,24,(b+i)%3)});
pine(30,500,36);pine(420,505,48);pine(735,505,42);
})}
function sky(t,cam){const q2=Math.max(1,Math.min(2,cv.width/W));if(!SKY||Q!=q2){Q=q2;for(const k in HC)delete HC[k];layers()}g.drawImage(SKY,0,0,W,H);for(const[L,w,k]of[[FAR,W,.1],[MID,1100,.3]])for(let x=-((cam*k)%w);x<W;x+=w)g.drawImage(L,x,0,w,H);
const q=g.createLinearGradient(0,380,0,H);q.addColorStop(0,'#b9a8e000');q.addColorStop(1,'#b9a8e088');g.fillStyle=q;g.fillRect(0,380,W,160);
for(let i=0;i<70;i++){const r=i%17?1+i%3*.7:5;E(((i*97+Math.sin(t+i)*25-cam*.5)%W+W)%W,(i*53+t*(18+i%5*11))%H,r,r,r>4?'#ffffff33':'#ffffffdd')}}
const HC={};
function house(x,y,w,i){const k=[w,y,i],h=H-y+40;HC[k]=HC[k]||bake(w+24,h,()=>{const c=['#d9825b','#e0a83f','#5f9c80','#c45f70','#6c83bd','#a874ad'][i%6];g.translate(12,20);P(mix(c,-.45),w,0,w+11,-9,w+11,h,w,h);R(0,0,w,h,c);bricks(0,20,w,h-20);R(0,20,7,h,'#f3e6d0');R(w-7,20,7,h,'#f3e6d0');R(-4,15,w+8,11,'#f3e6d0',3);for(let b=48;b<h-60;b+=64){for(let a=20;a<w-36;a+=50)win(a,b,24,34,(a+b+i)%3);R(0,b+49,w,5,'#f3e6d0')}
g.beginPath();g.moveTo(-8,10);g.quadraticCurveTo(w/2,-10,w+8,10);for(let a=w+8;a>-8;a-=22)g.quadraticCurveTo(a-11,22+(a%5)*2,Math.max(-8,a-22),12);paint('#eef4ff',-8,-10,w+16,36);for(let a=8;a<w;a+=23)P('#d7ecff',a,17,a+6,17,a+3,26+a%11)});g.drawImage(HC[k],x-12,y-20,w+24,h)}
// postacie w stylu kreskówki: tusz + dwutonowe cieniowanie
let swing=0;
function ink(d,c,w=2.6){const p=new Path2D(d);g.save();g.fillStyle=mix(c,-.28);g.fill(p);g.clip(p);g.translate(-4,-4);g.fillStyle=c;g.fill(p);g.restore();g.strokeStyle='#2a1530';g.lineWidth=w;g.lineJoin=g.lineCap='round';g.stroke(p)}
const O=(x,y,rx,ry=rx)=>`M${x-rx} ${y}a${rx} ${ry} 0 1 0 ${rx*2} 0a${rx} ${ry} 0 1 0 ${-rx*2} 0Z`;
function at(x,y,a,f){g.save();g.translate(x,y);g.rotate(a);f();g.restore()}
function eyes(y,t){const b=t%3.5<.12?.6:4.5;for(const x of[-2,10]){ink(O(x,y,4.5,b),'#ffffff',1.6);if(b>1){E(x+1.5,y+.5,2.2,2.8,'#1b0f22');E(x+2.3,y-1,.9,.9,'#fff')}}}
function hero(x,y,d,t,run,santa,burnt){const w=run?Math.sin(t*13):0,br=Math.sin(t*3),boot=santa?'#33252e':'#7a4a2a',suit=santa?'#d92535':'#3567b5',sh=santa?'#d92535':'#c8483c',skin=burnt?'#5a4038':'#ffc79c';g.save();g.translate(x,y);g.scale(d,1);E(0,1,26,5,'#14204a44');
for(const k of[-1,1])at(k*7,-22,k*w*.55,()=>{ink('M-7 -2L7 -2L6 16L-6 16Z',suit);ink('M-8 13Q-9 23 0 22L14 22Q16 13 5 12Z',boot)});
g.translate(0,br-Math.abs(w)*2);
at(-14,-44,.35+w*.6,()=>{ink('M-6 -4Q6 -8 6 2L4 20L-7 19Z',sh);ink(O(-1,23,6.5),santa?'#2f8f55':skin)});
ink(santa?'M-19 -48Q0 -58 19 -48Q30 -20 18 -14Q0 -8 -18 -14Q-30 -22 -19 -48Z':'M-16 -48Q0 -55 16 -48L18 -18Q0 -10 -18 -18Z',sh);
if(santa){ink('M-22 -19Q0 -10 22 -19L20 -11Q0 -3 -20 -11Z','#ffffff');ink('M-24 -30Q0 -22 24 -30L24 -23Q0 -15 -24 -23Z','#33252e');ink('M-2 -28h12v11h-12Z','#ffcb3d')}else{ink('M-12 -36L12 -36L17 -18Q0 -10 -17 -18Z',suit);ink('M-13 -49L-7 -50L-6 -35L-11 -35Z',suit);ink('M13 -49L7 -50L6 -35L11 -35Z',suit);E(-8,-34,2.5,2.5,'#ffd54a');E(8,-34,2.5,2.5,'#ffd54a')}
ink(O(3,-63,18,17),skin);ink(O(-13,-61,5,6),skin,2);
if(santa)ink('M-15 -62Q-24 -46 -12 -44Q-14 -32 0 -35Q6 -24 15 -34Q28 -32 24 -46Q32 -54 21 -62Q12 -50 3 -54Q-8 -50 -15 -62Z',burnt?'#77706c':'#ffffff');else ink('M-13 -61Q-18 -40 4 -32Q26 -38 22 -61Q14 -51 5 -55Q-4 -50 -13 -61Z','#8a4f2a');
ink('M7 -56Q-4 -59 -6 -50Q3 -48 8 -53Q14 -47 23 -51Q18 -60 7 -56Z',santa?'#f4f0ee':'#6e3b1e',2);eyes(-67,t);ink(O(11,-59,6,5),burnt?'#3a2a26':'#f79a86',2);
g.strokeStyle=santa?'#d8d2d6':'#4a2814';g.lineWidth=3.5;for(const k of[-2,10]){g.beginPath();g.moveTo(k-5,-73);g.quadraticCurveTo(k,-78,k+5,-74);g.stroke()}
if(santa){const p=br*3+w*4;ink(`M-16 -76Q-8 -102 14 -96Q-12 -94 -26 ${-72+p}L-30 ${-76+p}Q-24 -90 -16 -76Z`,'#d92535');ink(`M-16 -76Q-8 -102 14 -96Q22 -88 22 -76Z`,'#d92535');ink('M-19 -80Q3 -87 24 -79Q28 -71 22 -71Q3 -78 -17 -71Q-24 -73 -19 -80Z','#ffffff');ink(O(-29,-72+p,7),'#ffffff')}else{ink('M-16 -74Q-15 -97 4 -97Q23 -97 24 -74Z','#ffc62e');ink('M-21 -76Q4 -83 30 -75L29 -70Q4 -77 -20 -70Z','#e8a818');glow(30,-86,26,'#fff3a099');ink(O(17,-85,6.5),'#fff6b0')}
at(13,-43,santa?-.5-w*.5:swing>0?-2.6+Math.sin((.35-swing)*9)*2:-.9-w*.3,()=>{if(!santa){ink('M-3 8L3 8L3 52L-3 52Z','#a86b35',2);ink('M-26 50Q0 34 28 52Q2 45 -26 50Z','#b9c4d4')}ink('M-6 -4Q6 -8 7 2L6 18L-6 18Z',sh);if(santa)ink('M-7 16h14v5h-14Z','#ffffff',2);ink(O(0,24,7),santa?'#2f8f55':skin)});g.restore()}
function elf(x,y,t,up){at(x,y,0,()=>{g.scale(.8,.8);ink('M-13 0L-9 -26Q0 -32 9 -26L13 0Z','#2f9e5b');ink('M-11 -26L0 -18L11 -26L8 -30L-8 -30Z','#d92535',2);for(const k of[-1,1])at(k*9,-23,k*(up?-2.7+Math.sin(t*14)*.15:-.5),()=>{ink('M-4 0L4 0L3 20L-3 20Z','#2f9e5b',2);ink(O(0,22,4.5),'#ffc79c',2)});ink('M-12 -42L-27 -52L-12 -34Z','#ffc79c',2);ink('M12 -42L27 -52L12 -34Z','#ffc79c',2);ink(O(0,-41,13),'#ffc79c');eyes(-43,t+1);g.beginPath();g.arc(3,-36,5,.2,2.9);g.strokeStyle='#8a2f3a';g.lineWidth=2;g.stroke();ink('M-13 -49Q-4 -76 18 -66Q4 -66 13 -49Q0 -55 -13 -49Z','#2f9e5b');ink(O(19,-66,4),'#ffcb3d',2)})}
function gift(x,y){R(x-13,y-13,26,26,'#2fa66a',4);R(x-3,y-13,6,26,'#ffd54a');R(x-13,y-3,26,6,'#ffd54a');E(x-6,y-16,6,4,'#ffd54a');E(x+6,y-16,6,4,'#ffd54a')}
function loop(f){let last=0,acc=0,fr=0;requestAnimationFrame(function a(ms){const t=ms/1000,dt=Math.min(t-last,.05);if(last&&!document.hidden){acc+=Math.min(t-last,.2);if(++fr==60){if(acc/fr>.022&&RES>.5){RES-=.25;dispatchEvent(new Event('resize'))}acc=fr=0}}last=t;poll();if(!window.paused){music();f(t,dt)}requestAnimationFrame(a)})}

const full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();addEventListener('dblclick',full);addEventListener('keydown',e=>e.code=='KeyF'&&full());
function ghost(x,y,d,t,happy){const w=Math.sin(t*5)*4;g.save();g.translate(x,y+Math.sin(t*3)*3);g.scale(d,1);glow(0,-40,70,'#a9d8ff55');g.globalAlpha=.93;
ink(`M-13 -46Q-28 -20 -30 ${2+w}Q-20 -8 -10 ${3-w}Q0 -8 10 ${3+w}Q20 -8 30 ${1-w}Q28 -20 13 -46Z`,'#2b2342');ink('M-20 -68Q-24 -90 0 -90Q24 -90 21 -66L26 -40Q12 -48 14 -60L-14 -60Q-12 -46 -25 -40Z','#3a2430');ink(O(1,-64,15,16),'#e8eefc');ink('M-16 -48Q0 -56 17 -48Q10 -38 0 -44Q-9 -38 -16 -48Z','#ffffff',2);ink('M-13 -82L-12 -96L-5 -87L1 -99L7 -87L14 -96L15 -82Z','#ffcb3d',2);
g.strokeStyle='#2a1530';g.lineWidth=2;for(const k of[-4,9]){g.beginPath();g.arc(k,-66,3.5,happy?3.3:.2,happy?6.1:2.9);g.stroke()}g.beginPath();g.arc(3,happy?-58:-52,4,happy?.3:3.5,happy?2.8:5.9);g.stroke();if(!happy)E(-5,-59+(t*14)%9,2,3,'#7fd4ff');ink(O(-22,-32+w,5.5),'#e8eefc',2);ink(O(23,-32-w,5.5),'#e8eefc',2);g.restore()}
