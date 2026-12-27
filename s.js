const W=960,H=540,cv=document.querySelector('canvas');let g=cv.getContext('2d');
let S=1;function fit(){S=Math.min(innerWidth/W,innerHeight/H);const d=devicePixelRatio||1;cv.width=W*S*d;cv.height=H*S*d;cv.style.width=W*S+'px';cv.style.height=H*S+'px';g.setTransform(S*d,0,0,S*d,0,0);g.imageSmoothingQuality='high'}onresize=fit;fit();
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
// grafika: automatyczne cieniowanie, kontury i warstwy rysowane raz w 2x
function mix(c,k){let h=c.slice(1);if(h.length<5)h=[...h].map(x=>x+x).join('');const v=[0,2,4].map(i=>parseInt(h.substr(i,2),16)),t=k>0?255:10;return`rgb(${v.map(x=>x+(t-x)*Math.abs(k)|0)})`}
function paint(c,x,y,w,h){if((c.length==4||c.length==7)&&w>7&&h>7){const q=g.createRadialGradient(x+w*.3,y+h*.2,1,x+w*.5,y+h*.55,Math.max(w,h)*.8);q.addColorStop(0,mix(c,.38));q.addColorStop(.5,c);q.addColorStop(1,mix(c,-.38));g.fillStyle=q;g.fill();g.strokeStyle='#160f3066';g.lineWidth=1.4;g.stroke()}else{g.fillStyle=c;g.fill()}}
function E(x,y,rx,ry,c){g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);paint(c,x-rx,y-ry,rx*2,ry*2)}
function R(x,y,w,h,c,r=0){g.beginPath();g.roundRect(x,y,w,h,r);paint(c,x,y,w,h)}
function P(c,...p){g.beginPath();const X=[],Y=[];for(let i=0;i<p.length;i+=2){g.lineTo(p[i],p[i+1]);X.push(p[i]);Y.push(p[i+1])}g.closePath();const x=Math.min(...X),y=Math.min(...Y);paint(c,x,y,Math.max(...X)-x,Math.max(...Y)-y)}
function text(s,x,y,z=26,al='center'){g.font=`800 ${z}px Trebuchet MS,sans-serif`;g.textAlign=al;g.lineWidth=6;g.lineJoin='round';g.strokeStyle='#14204a';g.strokeText(s,x,y);g.fillStyle='#fff';g.fillText(s,x,y)}
function bake(w,h,f){const c=document.createElement('canvas'),o=g;c.width=w*2;c.height=h*2;g=c.getContext('2d');g.scale(2,2);f();g=o;return c}
function glow(x,y,r,c){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,c.slice(0,7)+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
function bricks(x,y,w,h){g.fillStyle='#00000022';for(let j=0;j<h/9;j++)for(let i=(j%2)*9;i<w-12;i+=18)g.fillRect(x+i+2,y+j*9,13,1.5)}
function win(x,y,w,h,on){if(on)glow(x+w/2,y+h/2,w*1.4,'#ffb34766');R(x-3,y-3,w+6,h+6,'#f3e6d0',w/2+3);R(x,y,w,h,on?'#ffc95c':'#2c3a6b',w/2);g.fillStyle='#5a3a30';g.fillRect(x+w/2-1,y,2,h);g.fillRect(x,y+h*.45,w,2);R(x-5,y+h+2,w+10,5,'#ffffff',3)}
function pine(x,y,z){for(let i=0;i<3;i++){const b=y-i*z*.55,r=z*(1-i*.23);P('#1f5c58',x-r,b,x+r,b,x,b-z);P('#e8f2ff',x-r*.35,b-z*.65,x+r*.35,b-z*.65,x,b-z)}}
let SKY,FAR,MID;
function layers(){
SKY=bake(W,H,()=>{const q=g.createLinearGradient(0,0,0,H);['#070d2e','#1d2a6b','#6a5aa8','#f3a6a0'].forEach((c,i)=>q.addColorStop(i/3,c));g.fillStyle=q;g.fillRect(0,0,W,H);glow(820,85,170,'#fff1c066');E(820,85,38,38,'#fff0bd');for(let i=0;i<160;i++)E((i*137.5)%W,(i*71.3)%290,i%9?.7:1.7,i%9?.7:1.7,'#ffffffcc');for(let i=0;i<3;i++){g.strokeStyle='#5affc314';g.lineWidth=45-i*12;g.beginPath();g.moveTo(0,170+i*25);g.bezierCurveTo(250,40+i*30,600,260,960,90+i*40);g.stroke()}});
FAR=bake(W,H,()=>{for(let i=0;i<16;i++){const x=i*60,y=360+(i*47)%50;g.globalAlpha=.75;R(x,y,54,180,'#413d7c');P('#b9bdea',x-4,y,x+27,y-34,x+58,y);g.fillStyle='#ffd98a';for(let k=0;k<3;k++)g.fillRect(x+10+k*13,y+18+(i+k)%3*14,5,8)}});
MID=bake(620,H,()=>{
// Baszta Halszki
R(70,200,104,340,'#9a4b41');bricks(70,200,104,340);R(62,190,120,16,'#c9a48a',3);P('#5b3350',60,192,122,100,184,192);P('#f4f8ff',94,142,122,100,150,142,136,136,122,148,108,136);g.fillStyle='#ffd54a';g.fillRect(121,78,2,24);P('#e8404a',123,78,146,85,123,92);for(let i=0;i<6;i++)win(90+(i%2)*46,232+(i>>1)*66,18,30,i%3!=1);
// bazylika kolegiacka
R(270,310,180,230,'#8a4a55');bricks(270,310,180,230);P('#dfe7fb',260,314,360,214,460,314);P('#8a4a55',286,312,360,238,434,312);glow(360,354,60,'#ffc95c55');E(360,354,26,26,'#f3e6d0');E(360,354,19,19,'#ffc95c');for(let a=0;a<6;a++){g.strokeStyle='#5a3a30';g.beginPath();g.moveTo(360,354);g.lineTo(360+19*Math.cos(a),354+19*Math.sin(a));g.stroke()}for(let i=0;i<4;i++)win(286+i*40,400,16,60,1);R(440,230,56,310,'#96515a');bricks(440,230,56,310);P('#3f8f86',434,235,468,128,502,235);g.fillStyle='#ffd54a';g.fillRect(466,108,4,24);g.fillRect(459,113,18,4);win(458,262,20,40,1);
for(const[x,z]of[[30,44],[215,56],[245,36],[560,62]])pine(x,500,z)})}
function sky(t,cam){if(!SKY)layers();g.drawImage(SKY,0,0,W,H);for(const[L,w,k]of[[FAR,W,.1],[MID,620,.3]])for(let x=-((cam*k)%w);x<W;x+=w)g.drawImage(L,x,0,w,H);
const q=g.createLinearGradient(0,380,0,H);q.addColorStop(0,'#b9a8e000');q.addColorStop(1,'#b9a8e088');g.fillStyle=q;g.fillRect(0,380,W,160);
for(let i=0;i<130;i++){const r=i%17?1+i%3*.7:5;E(((i*97+Math.sin(t+i)*25-cam*.5)%W+W)%W,(i*53+t*(18+i%5*11))%H,r,r,r>4?'#ffffff33':'#ffffffdd')}}
const HC={};
function house(x,y,w,i){const k=[w,y,i],h=H-y+40;HC[k]=HC[k]||bake(w+24,h,()=>{const c=['#d9825b','#e0a83f','#5f9c80','#c45f70','#6c83bd','#a874ad'][i%6];g.translate(12,20);R(0,0,w,h,c);bricks(0,20,w,h-20);R(0,20,7,h,'#f3e6d0');R(w-7,20,7,h,'#f3e6d0');R(-4,15,w+8,11,'#f3e6d0',3);for(let b=48;b<h-60;b+=64){for(let a=20;a<w-36;a+=50)win(a,b,24,34,(a+b+i)%3);R(0,b+49,w,5,'#f3e6d0')}
g.beginPath();g.moveTo(-8,10);g.quadraticCurveTo(w/2,-10,w+8,10);for(let a=w+8;a>-8;a-=22)g.quadraticCurveTo(a-11,22+(a%5)*2,Math.max(-8,a-22),12);paint('#eef4ff',-8,-10,w+16,36);for(let a=8;a<w;a+=23)P('#d7ecff',a,17,a+6,17,a+3,26+a%11)});g.drawImage(HC[k],x-12,y-20,w+24,h)}
// bohater z latającymi dłońmi i stopami
function hero(x,y,d,t,run,santa,burnt){g.save();g.translate(x,y);g.scale(d,1);E(0,1,24,5,'#14204a44');const s=run?Math.sin(t*14)*9:Math.sin(t*3)*2,shoe=santa?'#222':'#f6c32c';E(-10+s,-5,11,7,shoe);E(12-s,-5,11,7,shoe);E(0,-27,17,18,santa?'#d3202f':'#6b3fc0');if(santa){R(-17,-25,34,6,'#222');R(-5,-26,10,8,'#f6c32c')}else E(0,-30,8,8,'#f6c32c');E(-24,-27-s/2,8,8,'#fff');E(25,-27+s/2,8,8,'#fff');E(2,-52,15,15,burnt?'#4a3a36':'#ffd2b0');E(-3,-55,2.5,3,'#111');E(9,-55,2.5,3,'#111');E(10,-50,5,4,burnt?'#222':'#f08a80');if(santa){E(4,-41,15,10,burnt?'#666':'#fff');P('#d3202f',-14,-61,17,-61,-24,-86);R(-16,-66,35,8,'#fff',4);E(-24,-86,6,6,'#fff')}else{P('#ff7a2f',-10,-63,-22,-84,0,-68,8,-88,12,-64);E(5,-44,6,3,'#933')}g.restore()}
function gift(x,y){R(x-13,y-13,26,26,'#2fa66a',4);R(x-3,y-13,6,26,'#ffd54a');R(x-13,y-3,26,6,'#ffd54a');E(x-6,y-16,6,4,'#ffd54a');E(x+6,y-16,6,4,'#ffd54a')}
function loop(f){let last=0;requestAnimationFrame(function a(ms){const t=ms/1000,dt=Math.min(t-last,.033);last=t;poll();music();f(t,dt);requestAnimationFrame(a)})}
