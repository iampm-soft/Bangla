const W=960,H=540,cv=document.querySelector('canvas'),g=cv.getContext('2d');
let S=1;function fit(){S=Math.min(innerWidth/W,innerHeight/H);const d=devicePixelRatio||1;cv.width=W*S*d;cv.height=H*S*d;cv.style.width=W*S+'px';cv.style.height=H*S+'px';g.setTransform(S*d,0,0,S*d,0,0)}onresize=fit;fit();
try{navigator.gamepadInputEmulation='gamepad'}catch(e){}
// sterowanie
const K={},T={},now={},old={},MAP={l:['ArrowLeft','KeyA'],r:['ArrowRight','KeyD'],j:['Space','ArrowUp','KeyW'],a:['ArrowDown','KeyS','Enter','KeyE'],m:['KeyM'],q:['Escape']},PAD={l:[14],r:[15],j:[0,12],a:[2,1,13],m:[3],q:[8]};
onkeydown=e=>{K[e.code]=1;snd();if(/Arrow|Space/.test(e.code))e.preventDefault()};onkeyup=e=>K[e.code]=0;onblur=()=>{for(let k in K)K[k]=0};
function poll(){const P=[...(navigator.getGamepads?.()||[])].filter(p=>p);for(const n in MAP){old[n]=now[n];now[n]=T[n]||MAP[n].some(k=>K[k])||P.some(p=>PAD[n].some(b=>p.buttons[b]?.pressed)||(n=='l'&&p.axes[0]<-.4)||(n=='r'&&p.axes[0]>.4))}if(hit('j')||hit('a'))snd();if(hit('m'))mute=!mute;if(hit('q'))location.href='index.html'}
const hit=n=>now[n]&&!old[n];
if('ontouchstart'in window)for(const[n,t,x]of[['l','◀','left:2vw'],['r','▶','left:22vw'],['j','⤒','right:2vw'],['a','🎁','right:22vw']]){const b=document.createElement('button');b.textContent=t;b.style.cssText='position:fixed;bottom:3vh;width:17vw;max-width:90px;height:64px;font-size:28px;border:0;border-radius:32px;background:#fff6;touch-action:none;'+x;b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);T[n]=1;snd()};b.onpointerup=b.onpointercancel=()=>T[n]=0;document.body.append(b)}
// dźwięk: syntezator, a pliki sfx/*.mp3 (ho, laugh, fire) mają pierwszeństwo
let ac,mute=false,note=0,next=0;const F={};
for(const n of['ho','laugh','fire']){const a=new Audio('sfx/'+n+'.mp3');a.oncanplaythrough=()=>F[n]=a}
function snd(){ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume()}
function tone(f,t,d,type='triangle',v=.1,f2=f,cut){const o=ac.createOscillator(),a=ac.createGain();t+=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(v,t+.03);a.gain.exponentialRampToValueAtTime(.001,t+d);let n=o;if(cut){n=ac.createBiquadFilter();n.type='bandpass';n.frequency.value=cut;o.connect(n)}n.connect(a);a.connect(ac.destination);o.start(t);o.stop(t+d)}
function noise(t,d,f,v){const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=(Math.random()*2-1)*(1-i/c.length);const s=ac.createBufferSource(),q=ac.createBiquadFilter(),a=ac.createGain();s.buffer=b;q.type='bandpass';q.frequency.value=f;a.gain.value=v;s.connect(q);q.connect(a);a.connect(ac.destination);s.start(ac.currentTime+t)}
function sfx(n){if(!ac||mute)return;if(F[n]){F[n].currentTime=0;F[n].play();return}
if(n=='ho')for(let i=0;i<3;i++)tone(150-i*12,i*.32,.25,'sawtooth',.6,95,500);
if(n=='laugh')for(let i=0;i<7;i++)tone(720+(i%2)*90-i*15,i*.13,.1,'sawtooth',.3,520,1100);
if(n=='fire'){noise(0,1.4,250,1.2);for(let i=0;i<45;i++)noise(.2+Math.random()*1.6,.04,3000+Math.random()*4000,.5)}
if(n=='gem'){tone(1320,0,.15);tone(1980,.07,.25)}if(n=='jump')tone(300,0,.18,'sine',.08,600)}
// Jingle Bells (domena publiczna), cicho i z oddechem
const N=[4,4,4,0,4,4,4,0,4,7,0,2,4,0,0,0,5,5,5,5,5,4,4,4,4,2,2,4,2,0,7,0],HZ=[262,0,294,0,330,349,0,392];
function music(){if(!ac||mute||ac.currentTime<next)return;const i=note++%48;next=ac.currentTime+.3;if(i<32){const x=i==3||i==7||i==11||i==14||i==15?0:HZ[N[i]];if(x){tone(x*2,0,.5,'sine',.035)}if(i%4==0)tone(HZ[N[i]]/2||131,0,.9,'sine',.04)}}
// grafika
function E(x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()}
function R(x,y,w,h,c,r=0){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function P(c,...p){g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.fill()}
function text(s,x,y,z=26,al='center'){g.font=`800 ${z}px Trebuchet MS,sans-serif`;g.textAlign=al;g.lineWidth=5;g.lineJoin='round';g.strokeStyle='#14204a';g.strokeText(s,x,y);g.fillStyle='#fff';g.fillText(s,x,y)}
function sky(t,cam){const s=g.createLinearGradient(0,0,0,H);s.addColorStop(0,'#0b1644');s.addColorStop(.6,'#3c4a92');s.addColorStop(1,'#e59a9a');g.fillStyle=s;g.fillRect(0,0,W,H);for(let i=0;i<70;i++)E((i*137)%W,(i*71)%250,1+Math.sin(t*2+i)*.6,1,'#fff');E(820,80,38,38,'#fff3c4');
for(let k=-1;k<4;k++){const x=k*620-(cam*.25)%620;
// Baszta Halszki
R(x+60,200,100,300,'#8d4a45');P('#e8eefc',x+50,205,x+110,120,x+170,205);for(let i=0;i<8;i++)R(x+78+(i%2)*44,225+(i>>1)*55,18,28,'#ffd873',9);
// bazylika
R(x+260,310,170,200,'#70405c');P('#dfe6fa',x+250,315,x+345,215,x+440,315);R(x+420,230,50,280,'#80465f');P('#4f8f86',x+415,235,x+445,150,x+475,235);E(x+345,340,22,22,'#ffd873')}
for(let i=0;i<90;i++)E((i*97+Math.sin(t+i)*20-cam*.5%W+W)%W,(i*53+t*(20+i%4*9))%H,1+i%3,1+i%3,'#fffc')}
function house(x,y,w,i){const c=['#d9825b','#e3b04b','#6fa58a','#c96673','#7a8fc4','#b98bb5'][i%6];R(x,y,w,H-y,c);R(x-6,y-4,w+12,18,'#fff',9);for(let a=x+8;a<x+w-8;a+=18)E(a,y+14,4,7+a%7,'#fff');for(let b=y+40;b<H-30;b+=62)for(let a=x+18;a<x+w-35;a+=50){R(a-3,b-3,30,40,'#fff8ea',15);R(a,b,24,34,(a+b+i)%3?'#ffd873':'#33406e',12);R(a+11,b,2,34,'#fff8ea')}}
// bohater z latającymi dłońmi i stopami
function hero(x,y,d,t,run,santa,burnt){g.save();g.translate(x,y);g.scale(d,1);const s=run?Math.sin(t*14)*9:Math.sin(t*3)*2,shoe=santa?'#222':'#f6c32c';E(-10+s,-5,11,7,shoe);E(12-s,-5,11,7,shoe);E(0,-27,17,18,santa?'#d3202f':'#6b3fc0');if(santa){R(-17,-25,34,6,'#222');R(-5,-26,10,8,'#f6c32c')}else E(0,-30,8,8,'#f6c32c');E(-24,-27-s/2,8,8,'#fff');E(25,-27+s/2,8,8,'#fff');E(2,-52,15,15,burnt?'#4a3a36':'#ffd2b0');E(-3,-55,2.5,3,'#111');E(9,-55,2.5,3,'#111');E(10,-50,5,4,burnt?'#222':'#f08a80');if(santa){E(4,-41,15,10,burnt?'#666':'#fff');P('#d3202f',-14,-61,17,-61,-24,-86);R(-16,-66,35,8,'#fff',4);E(-24,-86,6,6,'#fff')}else{P('#ff7a2f',-10,-63,-22,-84,0,-68,8,-88,12,-64);E(5,-44,6,3,'#933')}g.restore()}
function gift(x,y){R(x-13,y-13,26,26,'#2fa66a',4);R(x-3,y-13,6,26,'#ffd54a');R(x-13,y-3,26,6,'#ffd54a');E(x-6,y-16,6,4,'#ffd54a');E(x+6,y-16,6,4,'#ffd54a')}
function loop(f){let last=0;requestAnimationFrame(function a(ms){const t=ms/1000,dt=Math.min(t-last,.033);last=t;poll();music();f(t,dt);requestAnimationFrame(a)})}
