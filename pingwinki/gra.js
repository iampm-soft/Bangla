{
const $=i=>document.getElementById(i);
// ---------- TRASY ----------
const LEVELS=[
 {name:'Popołudnie',sky:['#4f74b4','#d9a9a0','#ffc48a'],sc:'#ffb46a',sk2:1,cl:.45,st:0,disc:1,dir:[-.72,.3,.6],fogC:'#f0bd98',fog:[45,230],hc:'#cfdcff',gnd:'#b7a9b8',hemi:.35,sun:2.1,sunC:'#ffc48c',lit:.5,halo:.3,pt:0,exp:1,bloom:.28,sk:1,need:26,snow:1},
 {name:'Wieczór',sky:['#0b1638','#27376e','#8a5f86'],sc:'#c9d6ff',sk2:.5,cl:.35,st:1,disc:1.4,dir:[-.5,.55,-.66],fogC:'#4a4672',fog:[35,210],hc:'#7f98e0',gnd:'#4a4a70',hemi:.5,sun:.75,sunC:'#a9c0ff',lit:.95,halo:.85,pt:1.1,exp:1.15,bloom:.55,sk:2,need:28,snow:1},
 {name:'Śnieżyca',sky:['#2c3a5e','#46557e','#7683a8'],sc:'#aab8e0',sk2:.15,cl:1,st:0,disc:0,dir:[-.4,.7,-.5],fogC:'#69769c',fog:[12,88],hc:'#a9b8e6',gnd:'#66708f',hemi:.6,sun:.55,sunC:'#bccaf5',lit:.95,halo:.9,pt:.9,exp:1.05,bloom:.6,sk:3,need:28,snow:3}];
// Co stoi na lodzie: [metry od startu, przesunięcie w bok (- do środka rynku, + do kamienic), rodzaj, od której trasy]
const PROPS=[[15,4.7,'car',0],[26,4.7,'car',0],[35,-2,'bench',0],[45,2.6,'pot',0],[55,-3.2,'pot',1],[65,-4.8,'stall',0],[74,1.2,'snowman',0],[83,4.8,'stall',1],
 [91,-3.4,'pot',2],[100,.3,'bench',0],[111,-3.6,'rack',1],[119,3,'pot',0],[132,-4.6,'cafe',0],[143,4.7,'car',0],[155,-2.6,'snowman',2],[167,1.4,'clock',0],[181,-2,'nepomuk',0],[194,3.4,'bench',1],
 [205,-.8,'pot',0],[216,3.2,'snowman',1],[230,4.6,'car',0],[240,-2.6,'rack',0],[251,1.6,'bench',2],[261,-2.4,'pot',0],[271,-4.6,'car',2],[287,-1.6,'fountain',0],[303,2.4,'couple',0]];
const LAPS=3,WID=6.5,A=44,BZ=40,RR=13;
let save={open:0,best:[],mute:false};
try{Object.assign(save,JSON.parse(localStorage.getItem('pingwinki')||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem('pingwinki',JSON.stringify(save))}catch(e){}};
// ---------- DŹWIĘK ----------
let ac;
const beep=(f,t=.1,type='triangle',to=f,d=0,v=.14)=>{if(save.mute||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+d;
 o.type=type;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(to,s+t);g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+t);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+t)};
const snd={jump:()=>beep(300,.16,'triangle',620),fish:n=>{beep(620+n%8*50,.08);beep(930+n%8*70,.13,'triangle',undefined,.06)},gold:()=>[660,880,1100,1320].forEach((f,i)=>beep(f,.16,'triangle',f,i*.08)),
 hurt:()=>beep(260,.3,'sawtooth',90,0,.08),stomp:()=>beep(180,.14,'square',420,0,.07),spring:()=>beep(220,.3,'sine',900),win:()=>[523,659,784,1047].forEach((f,i)=>beep(f,.25,'triangle',f,i*.12)),flag:()=>{beep(520,.1);beep(780,.18,'triangle',780,.1)}};



// ---------- LINIA TRASY (przeciwnie do zegara, start na południu) ----------
const LEN=4*(A-RR)+4*(BZ-RR)+2*Math.PI*RR;
function at(s,d=0){s=((s%LEN)+LEN)%LEN;const q=Math.PI/2*RR;let x=0,z=BZ,a=Math.PI/2;
 const line=[[A-RR],[q],[2*(BZ-RR)],[q],[2*(A-RR)],[q],[2*(BZ-RR)],[q],[A-RR]];
 for(const[i,[l]]of line.entries()){const u=Math.min(s,l);if(i%2){const cx=x+Math.cos(a)*RR,cz=z-Math.sin(a)*RR,b=a+u/RR;x=cx-Math.cos(b)*RR;z=cz+Math.sin(b)*RR;a=b}else{x+=Math.sin(a)*u;z+=Math.cos(a)*u}s-=u;if(s<=0)break}
 return{x:x-Math.cos(a)*d,z:z+Math.sin(a)*d,a}}
const SMP=540,SP=Array.from({length:SMP},(_,i)=>at(i/SMP*LEN));
function near(x,z,i0){let b=1e9,k=0;const all=i0==null;for(let j=all?0:-12;j<(all?SMP:13);j++){const i=((all?j:i0+j)+SMP)%SMP,q=(SP[i].x-x)**2+(SP[i].z-z)**2;if(q<b){b=q;k=i}}const p=SP[k],dx=x-p.x,dz=z-p.z;return{i:k,s:k/SMP*LEN+dx*Math.sin(p.a)+dz*Math.cos(p.a),d:-dx*Math.cos(p.a)+dz*Math.sin(p.a),a:p.a}}

snd.slide=()=>{beep(190,.35,'sine',70,0,.12);beep(900,.28,'triangle',300,0,.05)};snd.bum=()=>{beep(150,.16,'square',60,0,.09);beep(700,.1,'triangle',1100,.08);beep(1000,.12,'triangle',1500,.16)};
const KIND={car:{r:1.15,h:1.9,off:[-1.25,1.25],n:'zaparkowane auto'},bench:{r:.65,h:.95,off:[-.75,.75],side:1,n:'ławkę'},pot:{r:.95,h:1.1,n:'donicę'},rack:{r:.7,h:1.05,off:[-.8,.8],side:1,n:'stojak rowerowy'},snowman:{r:.95,h:2.3,n:'bałwana'},stall:{r:1.55,h:3,face:1,n:'stragan'},cafe:{r:1.6,h:2.8,n:'ogródek kawiarni'},clock:{r:1.15,h:5,n:'słup z zegarem',tag:'Słup ogłoszeniowy z zegarem'},nepomuk:{r:1.05,h:5,face:1,n:'postument św. Jana Nepomucena',tag:'św. Jan Nepomucen'},fountain:{r:2.05,h:2.6,n:'zamarzniętą fontannę',tag:'Fontanna'},couple:{r:1.25,h:2.9,face:1,n:'Parę Szamotulską',tag:'Para Szamotulska'}};
const START_TXT='Trzy okrążenia rynku po śniadanie. Łap ryby, omijaj przeszkody i podcinaj innych łyżwiarzy ślizgiem na brzuchu.';
// ---------- LEKKI SILNIK: światło jest policzone wcześniej, gra tylko nakłada gotowe obrazy ----------
let renderer;const soft_=()=>{try{const g=renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER))}catch(e){return''}};
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance',alpha:false})}catch(e){$('msg').textContent='Ta przeglądarka nie uruchomiła grafiki 3D (WebGL) albo biblioteka się nie wczytała. Odśwież stronę lub spróbuj w innej przeglądarce.';$('go').textContent='Brak grafiki 3D'}
if(renderer){
const V3=THREE.Vector3,DS=THREE.DoubleSide,PI=Math.PI,scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.2,400),card=soft_(),isSoft=/swiftshader|llvmpipe|software|basic render/i.test(card);
renderer.outputEncoding=THREE.LinearEncoding;renderer.toneMapping=THREE.NoToneMapping;renderer.setClearColor(0x8899bb);renderer.info.autoReset=false;
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const s2l=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4,lin=h=>{const n=parseInt(h.slice(1),16);return new V3(s2l((n>>16)/255),s2l((n>>8&255)/255),s2l((n&255)/255))};
const ACES=`vec3 tone(vec3 c){c*=uExp/.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.432951)+.238081;c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);return pow(c,vec3(.4167))*1.055-.055*step(.0031,c);}`;
const toneJS=(v,x)=>{const k=x/.6,r=v.x*k,g=v.y*k,b=v.z*k,m=[r*.59719+g*.35458+b*.04823,r*.076+g*.90834+b*.01566,r*.0284+g*.13383+b*.83777].map(c=>(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081)),o=[m[0]*1.60475-m[1]*.53108-m[2]*.07367,-m[0]*.10208+m[1]*1.10813-m[2]*.00605,-m[0]*.00327-m[1]*.07276+m[2]*1.07602];return new V3(...o.map(c=>{c=Math.min(1,Math.max(0,c));return c<=.0031308?c*12.92:1.055*c**.4167-.055}))};
const U={uGnd:{value:new V3()},uSky:{value:new V3()},uSun:{value:new V3()},uDir:{value:new V3(0,1,0)},uWarm:{value:new V3()},uLv:{value:new V3(1,0,0)},uExp:{value:1},uEm:{value:1.5},uFog:{value:new V3()},uFr:{value:new THREE.Vector2(40,200)}};
const VS=`attribute vec4 aCol;
#ifndef DYN
attribute vec4 aAux;
#endif
uniform vec3 uGnd,uSky,uSun,uDir,uWarm,uLv;uniform float uExp,uEm,uVis,uLa;varying vec3 vC;varying float vD;
#ifdef TEX
varying vec2 vU;
#endif
${ACES}
void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 N=normalize(mat3(modelMatrix)*normal),c=aCol.rgb*aCol.rgb,o;
#ifdef DYN
float s=uVis,l=uLa*(.6+.4*N.y);
#else
float s=dot(aAux.xyz,uLv),l=aAux.w;
#endif
float a=aCol.a;if(a>.98)o=c*uEm;else{o=c*(mix(uGnd,uSky,N.y*.5+.5)+uSun*max(dot(N,uDir),0.)*s+uWarm*l);if(a>.02){vec3 V=normalize(cameraPosition-w.xyz),R=reflect(-V,N);float f=a*(.05+.55*pow(1.-max(dot(N,V),0.),3.));o=mix(o,mix(uGnd,uSky*1.25,smoothstep(-.3,.6,R.y)),f)+(uSun*s*.8+uWarm*l*.35)*a*a*pow(max(dot(R,uDir),0.),28.);}}
vC=tone(o);
#ifdef TEX
vU=uv;
#endif
vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}`;
const FS=`uniform vec3 uFog;uniform vec2 uFr;varying vec3 vC;varying float vD;
#ifdef TEX
uniform sampler2D tM;varying vec2 vU;
#endif
void main(){vec3 c=vC;
#ifdef FOTO
if(vU.x>=0.)c=texture2D(tM,vU).rgb;
#endif
#ifdef MAPA
c*=texture2D(tM,vU).rgb*1.12;
#endif
gl_FragColor=vec4(mix(c,uFog,smoothstep(uFr.x,uFr.y,vD)),1.);}`;
const mat=(def,extra={},o={})=>new THREE.ShaderMaterial({defines:def,uniforms:{...U,uVis:{value:1},uLa:{value:0},...extra},vertexShader:VS,fragmentShader:FS,...o});
const litM=mat({}),dynM=mat({DYN:1}),blank=new THREE.DataTexture(new Uint8Array([200,200,210,255]),1,1);blank.needsUpdate=true;
// ---------- BRYŁY Z PLIKU swiat.js ----------
const SW=window.SWIAT,raw_=(()=>{const s=atob(SW.b64),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a.buffer})(),PART={},STAT=[],rowTex=[],obsMesh={};SW.b64=null;
const tex1=(img,rep)=>{const t=new THREE.Texture(img);t.anisotropy=isSoft?1:4;t.minFilter=THREE.LinearMipmapLinearFilter;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;return t};
const mapT={};for(const e of SW.meta){const g=new THREE.BufferGeometry(),n=e.v,q=new Int16Array(raw_,e.op,n*3),p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=q[i]/32767*e.s;
 g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(raw_,e.on,n*3),3,true));g.setAttribute('aCol',new THREE.BufferAttribute(new Uint8Array(raw_,e.oc,n*4),4,true));if(e.oa!==undefined)g.setAttribute('aAux',new THREE.BufferAttribute(new Uint8Array(raw_,e.oa,n*4),4,true));if(e.ou!==undefined)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(raw_,e.ou,n*2),2));g.setIndex(new THREE.BufferAttribute(e.w==4?new Uint32Array(raw_,e.oi,e.t):new Uint16Array(raw_,e.oi,e.t),1));g.computeBoundingSphere();g.computeBoundingBox();
 if(e.dyn){PART[e.name]=g;continue}
 let m=litM;if(e.tex!==undefined){m=mat({TEX:1,FOTO:1},{tM:{value:blank}});rowTex[e.tex]=m}else if(e.mapa){m=mat({TEX:1,MAPA:1},{tM:{value:blank}});mapT[e.mapa]=m}
 const o=new THREE.Mesh(g,m);o.matrixAutoUpdate=false;o.userData={far:e.far,small:/^prze/.test(e.name)?85:/^front/.test(e.name)?62:/^dekor/.test(e.name)?72:0,pi:e.pi};scene.add(o);STAT.push(o);if(e.pi!==undefined)obsMesh[e.pi]=o}
// Blok kamienic w środku rynku zasłania to, co za nim: takich brył w ogóle nie rysujemy
const IB=[-33.2,16,-29.2,29.2];function hidden(b,c){if(c.x>IB[0]&&c.x<IB[1]&&c.z>IB[2]&&c.z<IB[3])return false;for(const x of[b.min.x,b.max.x])for(const z of[b.min.z,b.max.z]){const dx=x-c.x,dz=z-c.z;let t0=0,t1=1;for(const[o,d,l,h]of[[c.x,dx,IB[0],IB[1]],[c.z,dz,IB[2],IB[3]]]){if(Math.abs(d)<1e-6){if(o<l||o>h)return false;continue}let p=(l-o)/d,q=(h-o)/d;if(p>q)[p,q]=[q,p];t0=Math.max(t0,p);t1=Math.min(t1,q)}if(t1-t0<.02||t1<=0)return false;if(t0>0&&b.max.y-c.y>(8.5-c.y)/t0)return false}return true}
// ---------- ZIEMIA, LÓD, NIEBO ----------
const detail=(()=>{let sd=7;const R=()=>(sd=sd*16807%2147483647)/2147483647;return tex1(cv(512,512,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=R()<.5?0:255;g.fillStyle=`rgba(${v},${v},${v},.07)`;g.fillRect(R()*w,R()*h,1+R()*3,1+R()*3)}for(let i=0;i<120;i++){g.strokeStyle=`rgba(255,255,255,${.12+R()*.4})`;g.lineWidth=.5+R()*1.1;const x=R()*w,y=R()*h,r=60+R()*240,a=R()*6;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){g.beginPath();g.arc(x+ox,y+oy,r,a,a+.3+R()*.01);g.stroke()}}}),true)})();
const refT=new THREE.WebGLRenderTarget(256,256),rc=new THREE.PerspectiveCamera(),gU={tG:{value:blank},tD:{value:detail},tR:{value:refT.texture},tM4:{value:new THREE.Matrix4()},uOn:{value:1}};
const GVS='uniform mat4 tM4;varying vec2 vU,vW;varying float vD;varying vec4 vR;varying vec3 vV;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;vU=vec2(w.x+61.,61.-w.z)/122.;vR=tM4*w;vV=cameraPosition-w.xyz;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}';
const gM=ice=>new THREE.ShaderMaterial({defines:ice?{ICE:1}:{},uniforms:{...U,...gU},vertexShader:GVS,side:DS,fragmentShader:`uniform sampler2D tG,tD,tR;uniform vec3 uFog;uniform vec2 uFr;uniform float uOn;varying vec2 vU,vW;varying float vD;varying vec4 vR;varying vec3 vV;void main(){vec3 c=texture2D(tG,vU).rgb;float d=texture2D(tD,vW*${ice?'.16':'.31'}).r-.5;
#ifdef ICE
c+=d*.34;float f=.12+.62*pow(1.-clamp(normalize(vV).y,0.,1.),2.4);if(uOn>.5){vec2 q=vR.xy/vR.w+vec2(d*.012);float k=.004+.00012*vD;vec3 r=(texture2D(tR,q).rgb*2.+texture2D(tR,q+vec2(0.,k)).rgb+texture2D(tR,q-vec2(0.,k)).rgb+texture2D(tR,q+vec2(0.,k*2.4)).rgb)*.2;c=mix(c,r,f*(1.-smoothstep(.72,.95,c.r)*.6));}else c=mix(c,uFog,f*.45);
#else
c+=d*.13;
#endif
gl_FragColor=vec4(mix(c,uFog,smoothstep(uFr.x,uFr.y,vD)),1.);}`});
const flatG=new THREE.Group();scene.add(flatG);
{const g=new THREE.PlaneGeometry(122,122).rotateX(-PI/2),m=new THREE.Mesh(g,gM(false));m.renderOrder=2;flatG.add(m);
 const p=[],ix=[];for(let i=0;i<=240;i++){const s=i/240*LEN;for(const d of[-WID-.1,WID+.1]){const q=at(s,d);p.push(q.x,.006,q.z)}if(i<240){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.Float32BufferAttribute(p,3));h.setIndex(ix);const o=new THREE.Mesh(h,gM(true));o.renderOrder=1;flatG.add(o);
 const f=new THREE.PlaneGeometry(700,700).rotateX(-PI/2),n=f.attributes.position.count;f.setAttribute('aCol',new THREE.Float32BufferAttribute(Array(n).fill([.86,.9,.97,0]).flat(),4));const fm=mat({DYN:1});fm.uniforms.uVis.value=.35;const w=new THREE.Mesh(f,fm);w.position.y=-.12;w.renderOrder=3;flatG.add(w)}
const skyU={tM:{value:blank}},sky=new THREE.Mesh(new THREE.SphereGeometry(100,40,12,0,2*PI,0,PI/2+.12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:skyU,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D tM;varying vec3 v;void main(){vec3 d=normalize(v);float u=atan(d.z,-d.x)/6.2831853;gl_FragColor=vec4(texture2D(tM,vec2(u<0.?u+1.:u,clamp(1.-acos(clamp(d.y,0.,1.))/1.5707963,.004,.996))).rgb,1.);}'}));sky.frustumCulled=false;sky.renderOrder=9;sky.material.depthTest=true;scene.add(sky);
// ---------- LAMPKI, ŚNIEG, OKRUCHY ----------
const ptM=(vs,uni,add)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{...U,uPx:{value:900},...uni},vertexShader:'uniform float uPx;uniform vec2 uFr;varying vec4 vC;'+vs,fragmentShader:'varying vec4 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-r);gl_FragColor=vec4(vC.rgb,vC.a*'+(add?'(a*a*.75+a*a*a*a)':'smoothstep(0.,.45,a)')+');}'});
const glowM=ptM('attribute vec4 aC;attribute vec2 aS;uniform float uHalo,uLvl;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float f=1.-smoothstep(uFr.x,uFr.y,-m.z);vC=vec4(aC.rgb,aC.a*f*uHalo);gl_Position=projectionMatrix*m;gl_PointSize=min(uPx*aS.x/-m.z,420.);if(aS.y>uLvl)gl_Position=vec4(9.);}',{uHalo:{value:1},uLvl:{value:0}},true);
{const p=[],c=[],s=[];for(const g of SW.gl){p.push(g[0],g[1],g[2]);c.push(g[3]/255,g[4]/255,g[5]/255,.8);s.push(.5,g[6]>=0?PROPS[g[6]][3]:0)}for(const[x,z,a]of SW.lamps)for(const q of[-1,1]){p.push(x+Math.cos(a+PI/2)*.6*q,4.1,z-Math.sin(a+PI/2)*.6*q);c.push(1,.72,.4,.62);s.push(3,0)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(c,4));g.setAttribute('aS',new THREE.Float32BufferAttribute(s,2));const o=new THREE.Points(g,glowM);o.renderOrder=20;scene.add(o)}
const snowM=ptM('attribute float aR;uniform float uT,uW;uniform vec3 uO;void main(){vec3 v=vec3(uW>1.?6.:.5,-(1.2+uW+aR),uW>1.?1.5:.2);vec3 q=mod(position*vec3(40.,22.,40.)+v*uT-uO,vec3(40.,22.,40.))+uO+vec3(-20.,0.,-20.);q.x+=sin(uT*1.3+aR*30.)*.25;vec4 m=viewMatrix*vec4(q,1.);vC=vec4(.95,.97,1.,.85);gl_Position=projectionMatrix*m;gl_PointSize=min(uPx*.1/-m.z,26.);}',{uT:{value:0},uW:{value:1},uO:{value:new V3()}},false);
const snow=(()=>{const n=1600,p=new Float32Array(n*3),r=new Float32Array(n);for(let i=0;i<n;i++){p.set([Math.random(),Math.random(),Math.random()],i*3);r[i]=Math.random()}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aR',new THREE.BufferAttribute(r,1));const o=new THREE.Points(g,snowM);o.frustumCulled=false;o.renderOrder=22;scene.add(o);return o})();
const BN=160,bP=new Float32Array(BN*3).fill(-99),bC=new Float32Array(BN*4),bV=Array.from({length:BN},()=>({l:0,x:0,y:0,z:0}));let bI=0;const bG=new THREE.BufferGeometry();bG.setAttribute('position',new THREE.BufferAttribute(bP,3));bG.setAttribute('aC',new THREE.BufferAttribute(bC,4));const bits=new THREE.Points(bG,ptM('attribute vec4 aC;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vC=aC;gl_Position=projectionMatrix*m;gl_PointSize=uPx*.24/-m.z;}',{},false));bits.frustumCulled=false;bits.renderOrder=21;scene.add(bits);
const M={white:[.96,.98,1],gold:[1,.8,.2],fin:[1,.55,.2]};
function puff(x,y,z,n,c){for(let i=0;i<n;i++){const k=bI=(bI+1)%BN,b=bV[k];b.l=.6;b.x=(Math.random()-.5)*5;b.y=2+Math.random()*3;b.z=(Math.random()-.5)*5;bP.set([x,y+.1,z],k*3);bC.set([...c,1],k*4)}}
function bitsStep(dt){let any=false;for(let k=0;k<BN;k++){const b=bV[k];if(b.l<=0)continue;any=true;b.l-=dt;b.y-=12*dt;bP[k*3]+=b.x*dt;bP[k*3+1]+=b.y*dt;bP[k*3+2]+=b.z*dt;bC[k*4+3]=Math.max(0,Math.min(1,b.l*3));if(b.l<=0)bP[k*3+1]=-99}if(any)bG.attributes.position.needsUpdate=bG.attributes.aC.needsUpdate=true}
// ---------- PINGWINY I RYBY ----------
const shT=tex1(cv(64,64,g=>{const k=g.createRadialGradient(32,32,0,32,32,32);k.addColorStop(0,'rgba(16,24,56,.62)');k.addColorStop(.5,'rgba(16,24,56,.42)');k.addColorStop(1,'rgba(16,24,56,0)');g.fillStyle=k;g.fillRect(0,0,64,64)})),shG=new THREE.PlaneGeometry(1,1).rotateX(-PI/2),shM=new THREE.MeshBasicMaterial({map:shT,transparent:true,depthWrite:false,fog:false});
const shade=()=>{const o=new THREE.Mesh(shG,shM);o.renderOrder=12;scene.add(o);return o};
function penguin(nm){const m=dynM.clone();m.uniforms={...U,uVis:{value:1},uLa:{value:0}};const g=new THREE.Group(),b=new THREE.Group(),add=(p,n)=>{const o=new THREE.Mesh(PART[nm+'_'+n],m);p.add(o);return o};g.add(b);b.position.y=.12;add(b,'cialo');const tail=new THREE.Group();tail.position.set(.2,1.1,-.45);b.add(tail);add(tail,'ogon');
 const wings=[-1,1].map((q,i)=>{const w=new THREE.Group();w.position.set(q*.47,1.05,0);b.add(w);add(w,'skrzydlo'+i);return w}),feet=[-1,1].map((q,i)=>{const f=new THREE.Group();f.position.x=q*.2;g.add(f);add(f,'noga'+i);return f});scene.add(g);return{g,b,wings,feet,tail,m,sh:shade(),w:Math.random()*6,sl:0}}
function skate(o,dt,time,v,lean,air,slide){o.w+=dt*(2.2+v*.28)*(v>.5&&!slide?1:0);const k=Math.min(1,v/6)*(air||slide?0:1),q=Math.sin(o.w);o.sl+=((slide?1:0)-o.sl)*Math.min(1,dt*(slide?16:9));const S=o.sl;
 o.b.rotation.set(.05+v*.016*(1-S)+S*1.42,q*.1*k,lean+q*.13*k);o.b.position.set(-q*.1*k,.12+Math.abs(Math.cos(o.w))*.03*k+(v<.5?Math.sin(time*2.2+o.w)*.012:0)+S*.44,-S*.8);
 o.feet.forEach((f,i)=>{const s=i?1:-1,p=Math.max(0,q*s);f.position.set(s*(.18+p*.09*k),p*.05*k+(air?.14:0)+S*.5,-p*.22*k+(air?(i?.22:-.18):0)-S*.95);f.rotation.set(p*.25*k+S*1.5,s*.3*p*k,0)});
 const fl=air?1.5:S>.4?1.05+Math.sin(time*22)*.12:.35+k*.45;o.wings.forEach((g,i)=>{const s=i?1:-1;g.rotation.z+=(s*(fl+q*s*.3*k)-g.rotation.z)*.3;g.rotation.x+=((S>.4?.5:q*s*.35*k)-g.rotation.x)*.3});o.tail.rotation.x=.12+v*.09*(1-S*.7)+Math.sin(time*9)*.07*Math.min(1,.3+v/6);o.tail.rotation.z=Math.sin(time*6)*.08}
// zderzony łyżwiarz: leży na plecach i się kręci
function dazed(o,time,spin){o.sl=0;o.b.rotation.set(-1.45,0,0);o.b.position.set(0,.5,.8);o.wings.forEach((g,i)=>{g.rotation.set(0,0,(i?1:-1)*(1.7+Math.sin(time*7+i)*.25))});o.feet.forEach((f,i)=>{f.position.set((i?1:-1)*.2,.55+Math.sin(time*8+i*2)*.08,.95);f.rotation.set(-1.4,0,0)});o.tail.rotation.x=.1}
const pA=penguin('czerwony'),pB=penguin('niebieski');let me=pA;pB.g.visible=pB.sh.visible=false;const SKP=[0,1,2].map(i=>penguin('lyzwiarz'+i));SKP.forEach(o=>o.g.visible=o.sh.visible=false);
const fishMat=dynM.clone();fishMat.uniforms={...U,uVis:{value:.6},uLa:{value:.5}};const mkFish=g=>new THREE.Mesh(PART[g?'zlota':'ryba'],fishMat);
// czy słońce świeci w tym miejscu, ile daje latarnia
const visAt=(x,z)=>{const d=U.uDir.value,y=.8;for(const b of SW.boxes){let t0=.02,t1=200;for(const[o,q,l,h]of[[x,d.x,b[0],b[1]],[y,d.y,-1,b[2]],[z,d.z,b[3],b[4]]]){if(Math.abs(q)<1e-6){if(o<l||o>h){t1=-1;break}continue}let a=(l-o)/q,c=(h-o)/q;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c)}if(t1>t0)return 0}return 1},lampAt=(x,z)=>{let s=0;for(const p of SW.lamps){const d=(p[0]-x)**2+(p[1]-z)**2+9;if(d<220)s+=.8/(1+d/9)}return Math.min(1,s)};
let vt=0;function light(o,x,y,z,yaw,force){const u=o.m.uniforms;if(force||o.lt===undefined||((vt+(o.id=o.id??Math.random()*9|0))%9==0)){o.lv=visAt(x,z);o.lt=lampAt(x,z)}u.uVis.value+=(o.lv-u.uVis.value)*(force?1:.12);u.uLa.value+=(o.lt-u.uLa.value)*(force?1:.12);const S=o.sl,k=1/(1+y*.3);o.sh.position.set(x+Math.sin(yaw)*S*.1,.025,z+Math.cos(yaw)*S*.1);o.sh.rotation.y=yaw;o.sh.scale.set((1.45+S*.1)*k,1,(1.45+S*1.1)*k);o.sh.visible=o.g.visible}
// ---------- WCZYTYWANIE TRASY ----------
const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>i.decode?i.decode().then(()=>ok(i),()=>ok(i)):ok(i);i.onerror=()=>no(new Error(u));i.src=u});
let loaded=-1,loading=null;const small=matchMedia('(pointer:coarse)').matches||renderer.capabilities.maxTextureSize<4096;
const fit=i=>{const k=Math.min(1,(small?2048:4096)/Math.max(i.width,i.height));return k<1?cv(i.width*k|0,i.height*k|0,(g,w,h)=>{g.imageSmoothingQuality='high';g.drawImage(i,0,0,w,h)}):i};
function loadLevel(n,prog){if(loaded==n)return Promise.resolve();if(loading?.n==n){loading.prog=prog||loading.prog;return loading.p}const job={n,prog};job.p=(async()=>{const names=['ziemia','niebo',...SW.rows.map((_,i)=>'r'+i)];let k=0;const im=await Promise.all(names.map(async a=>{const i=await loadImg('dane/'+n+'_'+a+'.webp');k++;job.prog?.(k/names.length);return i}));if(loading!==job)return loading?.p;
  const set=(u,i,f)=>{const o=u.value;u.value=tex1(f?i:fit(i));if(o!==blank)o.dispose()};set(gU.tG,im[0]);set(skyU.tM,im[1]);skyU.tM.value.minFilter=THREE.LinearFilter;skyU.tM.value.generateMipmaps=false;for(let i=0;i<SW.rows.length;i++){if(!rowTex[i].uniforms.tM)continue;set(rowTex[i].uniforms.tM,im[i+2])}for(const t of[gU.tG,skyU.tM,...rowTex.map(m=>m.uniforms.tM)])renderer.initTexture(t.value);loaded=n;loading=null})().catch(e=>{if(loading===job)loading=null;throw e});loading=job;return job.p}
const mapsReady=Promise.all(Object.keys(mapT).map(async k=>{mapT[k].uniforms.tM.value=tex1(await loadImg('dane/'+k+'.webp'))}));
function applySky(v,i){const a=lin(v.sky[0]),m=lin(v.sky[1]),b=lin(v.sky[2]),h=lin(v.hc),g=lin(v.gnd),mx=(...p)=>p.reduce((s,[c,k])=>s.addScaledVector(c,k),new V3());U.uSky.value=mx([h,v.hemi],[a,.35],[m,.35],[b,.25]);U.uGnd.value=mx([g,v.hemi],[g,.45],[b,.3]);U.uSun.value=lin(v.sunC).multiplyScalar(v.sun);const d=new V3(...v.dir).normalize();if(d.y<.32){d.y=.32;d.normalize()}U.uDir.value=d;U.uWarm.value=lin('#ffb466').multiplyScalar(v.halo*1.5);U.uLv.value=new V3(i==0,i==1,i==2);U.uExp.value=v.exp;U.uFog.value=toneJS(lin(v.fogC),v.exp);U.uFr.value.set(...v.fog);cam.far=Math.min(v.fog[1]+12,260);sky.scale.setScalar(cam.far*.0095);cam.updateProjectionMatrix();renderer.setClearColor(new THREE.Color(...U.uFog.value.toArray()));glowM.uniforms.uHalo.value=.35+v.halo*.65;glowM.uniforms.uLvl.value=i;snowM.uniforms.uW.value=v.snow;snow.geometry.setDrawRange(0,v.snow>1?1600:450);fishMat.uniforms.uLa.value=.35;fishMat.uniforms.uVis.value=i?.8:.35}
// ---------- RYSOWANIE ----------
const fru=new THREE.Frustum(),mm=new THREE.Matrix4();let fr=0,refl=true;
function render3d(){fr++;renderer.info.reset();cam.updateMatrixWorld();fru.setFromProjectionMatrix(mm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const far2=cam.far+30;
 for(const o of STAT){const u=o.userData;if(u.off){o.visible=false;continue}const b=o.geometry.boundingSphere,d=b.center.distanceTo(cam.position)-b.radius;u.d=d;o.visible=d<far2&&(!u.small||d<u.small)&&fru.intersectsSphere(b)&&(u.far||!hidden(o.geometry.boundingBox,cam.position))}
 gU.uOn.value=refl?1:0;if(refl&&(fr%2||fr<4)){rc.near=cam.near;rc.far=cam.far;rc.projectionMatrix.copy(cam.projectionMatrix);rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);rc.position.set(cam.position.x,-cam.position.y,cam.position.z);rc.up.set(0,-1,0);rc.lookAt(camL.x,-camL.y,camL.z);rc.updateMatrixWorld();gU.tM4.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  flatG.visible=snow.visible=false;const hid=[];for(const o of STAT)if(o.visible&&o.userData.small&&o.userData.d>20){o.visible=false;hid.push(o)}renderer.setRenderTarget(refT);renderer.clear();renderer.render(scene,rc);renderer.setRenderTarget(null);for(const o of hid)o.visible=true;flatG.visible=snow.visible=true}
 renderer.render(scene,cam)}
// ---------- STAN GRY ----------
const P={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,i:0,u:0,d:0,air:false,buf:0,coy:0,inv:0,hearts:3,time:0,lean:0,back:0,sp:0,sl:0,slc:0};
const SLT=.95,SLC=2.4; // ślizg na brzuchu: czas trwania i odstęp między ślizgami

let frozen=0;const trP=[],inp={f:0,t:0,jump:false};let V=null,mode='menu',W=null,L=0,camYaw=0;const camP=new THREE.Vector3(),camL=new THREE.Vector3();
function build(i){if(W){W.fish.forEach(f=>scene.remove(f.g));W.sk.forEach(k=>k.o.g.visible=k.o.sh.visible=false)}
 L=i;const v=LEVELS[i];applySky(v,i);W={obs:[],fish:[],sk:[],lap:1,n:0,gold:0,down:0,seen:new Set()};
 PROPS.forEach(([s,d,k,min],n)=>{if(obsMesh[n])obsMesh[n].userData.off=min>i;if(min>i)return;const K=KIND[k],p=at(s,d);let r=p.a;if(K.side)r+=Math.PI/2;if(K.face)r+=k=='stall'?(d<0?-Math.PI/2:Math.PI/2):Math.PI;W.obs.push({s,d,k,K,cs:(K.off||[0]).map(q=>({x:p.x+Math.sin(r)*q,z:p.z+Math.cos(r)*q})),r:K.r})});
 for(let n=0;n<v.sk;n++){const o=SKP[n];o.g.visible=true;o.lt=undefined;W.sk.push({o,s:45+n*(LEN-60)/v.sk,d:0,ph:n*1.7,dir:n%2?1:-1,v:n%2?4.5:3.2,x:0,z:0,ko:false,kv:0,kr:0,rot:0,side:1})}
 P.hearts=3;P.time=0;vt=0;place(-4);spawnFish();hud()}
function place(s,d=0){const p=at(s,d);P.x=p.x;P.z=p.z;P.y=0;P.vx=P.vy=P.vz=0;P.yaw=camYaw=p.a;P.u=s;P.i=near(p.x,p.z).i;P.d=d;P.air=false;P.back=P.sl=P.slc=0;trP.length=0;snap()}
function spawnFish(){W.fish.forEach(f=>scene.remove(f.g));W.fish=[];const add=(s,d,y,gold)=>{for(const o of W.obs){if(gold)break;const ds=Math.abs(o.s-s),w=o.r+1.15;if(ds<w+(o.K.off?1.2:0)&&Math.abs(d-o.d)<w)d=o.d+(o.d>0?-1:1)*w}d=Math.max(-5.3,Math.min(5.3,d));const p=at(s,d),g=mkFish(gold);g.position.set(p.x,y,p.z);scene.add(g);W.fish.push({g,x:p.x,z:p.z,y,s,d,gold,ph:Math.random()*6})};
 const rf=V?seeded(V.seed+V.wave*7919):Math.random,G=6,step=(LEN-30)/G;for(let i=0;i<G;i++){const s=16+i*step+rf()*(step-22),d=(rf()*2-1)*4,k=(rf()*2-1)*1.1;for(let n=0;n<4;n++)add(s+n*3.2,Math.max(-5,Math.min(5,d+k*n)),.95,false)}
 const b=W.obs.filter(o=>o.K.h<1.2);const o=b[((V?V.wave:W.lap)*3+L)%b.length];add(o.s,o.d,2.1,true);}
function hurt(what){if(P.inv>0)return;if(V){const k=Math.min(2,W.n);W.n-=k;P.inv=1.8;snd.hurt();hud();toast('Uwaga na '+what+'!'+(k?' Tracisz ryby: '+k:''));return}P.hearts--;W.hit=true;P.inv=1.8;snd.hurt();hud();if(P.hearts<=0){mode='lost';panel('Koniec jazdy','Ostatnie zderzenie: '+what+'. Złapane ryby: '+W.n+'. Spróbuj jeszcze raz.','Od nowa')}else toast('Uwaga na '+what+'!')}
// ---- ślizg na brzuchu i podcinanie łyżwiarzy ----
function slide(){if(P.air||P.slc>0||mode!='play')return;P.sl=SLT;P.slc=SLC;const s=Math.sin(P.yaw),c=Math.cos(P.yaw),f=P.vx*s+P.vz*c,g=Math.max(12,Math.min(18,f+4));P.vx+=s*(g-f);P.vz+=c*(g-f);puff(P.x,0,P.z,8,M.white);snd.slide()}
// Podcięty łyżwiarz odjeżdża pod bandę i nie przeszkadza do końca okrążenia
function knock(k,dir){if(k.ko)return;k.ko=true;k.kv=dir*9;k.kr=13;k.rot=0;k.side=k.d>=0?1:-1}
function revive(){W.sk.forEach((k,i)=>{if(!k.ko)return;k.ko=false;k.rot=0;k.s=P.u+LEN*(.35+.2*i);k.d=0})}
function gotSk(k){const i=W.sk.indexOf(k),dir=Math.sin(k.a+(k.dir<0?Math.PI:0))*P.vx+Math.cos(k.a+(k.dir<0?Math.PI:0))*P.vz>0?1:-1;knock(k,dir);if(V){k.kt=V.now;if(!V.host)send({t:'ko',i,d:dir})}W.n+=2;W.down++;puff(k.x,.8,k.z,12,M.white);puff(k.x,1,k.z,6,M.gold);snd.bum();toast('Bęc! Zgubił 2 ryby');if(!V&&W.n>=LEVELS[L].need&&!W.ok){W.ok=true;toast('Bęc! Masz dość na śniadanie')}hud()}
function moveSk(k,dt){if(k.ko){if(!V||V.host){k.s+=k.kv*dt;k.kv*=Math.exp(-1.7*dt);k.d+=(k.side*5.4-k.d)*Math.min(1,dt*2)}else{const t=V.sk?.[W.sk.indexOf(k)];if(t){k.s+=(t.s-k.s)*Math.min(1,dt*8);k.d+=(t.d-k.d)*Math.min(1,dt*8);if(!t.ko&&V.now-k.kt>1.5)k.ko=false}}k.rot+=k.kr*dt;k.kr*=Math.exp(-1.1*dt);const p=at(k.s,k.d);k.x=p.x;k.z=p.z;k.a=p.a+(k.dir<0?Math.PI:0);return}k.s+=k.dir*k.v*dt;if(V&&!V.host){const t=V.sk?.[W.sk.indexOf(k)];if(t){if(t.ko)knock(k,1);k.s+=(t.s-k.s)*Math.min(1,dt*4);k.d+=(t.d-k.d)*Math.min(1,dt*6)}}else{const ms=((k.s%LEN)+LEN)%LEN;let td=Math.sin(W.t*.5+k.ph)*3.6;for(const o of W.obs){let ds=(o.s-ms)*k.dir;if(ds>-3&&ds<8&&Math.abs(td-o.d)<o.r+1.4)td=o.d+(o.d>0?-1:1)*(o.r+1.4)}if(!V){let g=P.u%LEN-ms;if(g>LEN/2)g-=LEN;if(g<-LEN/2)g+=LEN;if(Math.abs(g)<14&&Math.abs(td-P.d)<2.2)td=Math.max(-5.2,Math.min(5.2,P.d+(k.d>P.d?2.4:-2.4)))}k.d+=(td-k.d)*Math.min(1,dt*1.3);}const p=at(k.s,k.d);k.x=p.x;k.z=p.z;k.a=p.a+(k.dir<0?Math.PI:0);}
function step(dt){P.time+=dt;P.inv-=dt;P.buf-=dt;P.coy-=dt;P.sl-=dt;P.slc-=dt;W.t=(W.t||0)+dt;
 let fx=Math.sin(P.yaw),fz=Math.cos(P.yaw),fw=P.vx*fx+P.vz*fz;
 P.yaw+=inp.t*(P.air?1.5:P.sl>0?1.25:2.35)*dt;fx=Math.sin(P.yaw);fz=Math.cos(P.yaw);fw=P.vx*fx+P.vz*fz;let lx=P.vx-fx*fw,lz=P.vz-fz*fw;
 if(!P.air){const g=Math.exp(-dt*(P.sl>0?1.5:2.6));lx*=g;lz*=g;if(P.sl>0)fw*=Math.exp(-dt*.12);else if(inp.f>0)fw+=(14*inp.f-fw)*Math.min(1,dt*(fw<14*inp.f?.95:.3));else if(inp.f<0)fw+=((fw>.3?0:-2.5)-fw)*dt*2.6;else fw*=Math.exp(-dt*.28)}
 P.vx=fx*fw+lx;P.vz=fz*fw+lz;P.sp=Math.hypot(P.vx,P.vz);P.slip=Math.hypot(lx,lz);
 P.lean+=(-inp.t*Math.min(1,P.sp/9)*.38-P.lean)*Math.min(1,dt*7);
 P.x+=P.vx*dt;P.z+=P.vz*dt;
 if(P.buf>0&&P.coy>0&&P.sl<=0){P.vy=9.6;P.air=true;P.buf=P.coy=0;snd.jump()}
 if(P.air){P.vy-=24*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.air=false;puff(P.x,0,P.z,6,M.white)}}else P.coy=.12;
 // bandy ze śniegu
 let q=near(P.x,P.z,P.i);const lim=WID-.55;if(Math.abs(q.d)>lim){const s=Math.sign(q.d),nx=-Math.cos(q.a)*s,nz=Math.sin(q.a)*s,o=Math.abs(q.d)-lim;P.x-=nx*o;P.z-=nz*o;const vn=P.vx*nx+P.vz*nz;if(vn>0){P.vx-=nx*vn*1.25;P.vz-=nz*vn*1.25;const k=Math.exp(-dt*.9);P.vx*=k;P.vz*=k;if(vn>3)puff(P.x,.2,P.z,5,M.white);let e=q.a-P.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));if(Math.abs(e)<1.7)P.yaw+=e*dt*3}q=near(P.x,P.z,q.i)}
 P.i=q.i;P.d=q.d;let du=q.s-((P.u%LEN)+LEN)%LEN;if(du>LEN/2)du-=LEN;if(du<-LEN/2)du+=LEN;P.u+=du;
 P.back=du<-.012?P.back+dt:0;if(P.back>1.4){P.back=0;toast('Zawróć, jedziesz pod prąd')}
 if(P.u>=W.lap*LEN){if(W.lap>=LAPS)return V?vFinish():finish();W.lap++;if(V)return vLap();revive();const hp=P.hearts<3;if(hp)P.hearts++;spawnFish();snd.flag();toast((W.lap==LAPS?'Ostatnie okrążenie!':'Okrążenie '+W.lap)+(hp?' Serce odzyskane':''));hud()}
 // przeszkody
 for(const o of W.obs){if(P.y>o.K.h-.12)continue;for(const c of o.cs){const dx=P.x-c.x,dz=P.z-c.z,l=Math.hypot(dx,dz),m=o.r+.38;if(l<m&&l>0){const nx=dx/l,nz=dz/l;P.x=c.x+nx*m;P.z=c.z+nz*m;const vn=P.vx*nx+P.vz*nz;if(vn<0){P.vx-=nx*vn*1.6;P.vz-=nz*vn*1.6;if(vn<-3.2){puff(c.x+nx*o.r,.8,c.z+nz*o.r,8,M.white);hurt(o.K.n);if(mode!='play')return}}}}
  if(o.K.tag&&!W.seen.has(o.k)&&Math.abs(o.s-q.s)<11){W.seen.add(o.k);if(P.inv<=0)toast(o.K.tag)}}
 bump();for(const k of W.sk){moveSk(k,dt);
  if(k.ko)continue;const dx=P.x-k.x,dz=P.z-k.z,l=Math.hypot(dx,dz);if(P.sl>-.12&&l<1.35&&P.y<1){gotSk(k);continue}if(l<.95&&P.y<1.6&&l>0){P.x=k.x+dx/l*.95;P.z=k.z+dz/l*.95;P.vx=P.vx*.35+dx/l*4;P.vz=P.vz*.35+dz/l*4;hurt('innego łyżwiarza');if(mode!='play')return}}
 for(const f of W.fish)if(!f.got){const x=f.x-P.x,y=f.y-P.y-.85,z=f.z-P.z;if(x*x+y*y+z*z<(f.gold?1.5:1.7)){if(V){grab(f);continue}f.got=true;f.g.visible=false;puff(f.x,f.y,f.z,7,f.gold?M.gold:M.fin);if(f.gold){W.gold++;W.n+=5;snd.gold();toast('Złota ryba! 5 ryb naraz')}else{W.n++;snd.fish(W.n)}if(W.n>=LEVELS[L].need&&!W.ok){W.ok=true;toast('Masz dość na śniadanie! Dojedź do mety')}hud()}}
}
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function finish(){const need=LEVELS[L].need,ok=W.n>=need;mode='won';const s=ok?1+(W.n>=need+14)+!W.hit:0;if(ok){snd.win();save.open=Math.max(save.open,Math.min(L+1,2))}save.best[L]=Math.max(save.best[L]||0,W.n);store();const l=L==2;
 if(ok){sel=l?0:L+1;panel(l?'Śniadanie zdobyte!':'Trasa zaliczona!',`Ryby: ${W.n}, złote: ${W.gold}, podcięci łyżwiarze: ${W.down}. Czas ${mmss(P.time)}. Gwiazdki: ${s} z 3.`+(s<3?` Pełne trzy są za ${need+14} ryb i jazdę bez utraty serca.`:''),l?'Zagraj od początku':'Następna trasa')}
 else{sel=L;panel('Za mało na śniadanie',`Masz ${W.n}, a potrzeba ${need}. Złota ryba liczy się za 5, a podcięty łyżwiarz gubi 2.`,'Jeszcze raz')}}
// ---------- EFEKTY I RYSOWANIE ----------
const TN=70,trG=new THREE.BufferGeometry(),trA=new Float32Array(TN*6);{const ix=[];for(let i=0;i<TN-1;i++){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}trG.setIndex(ix)}trG.setAttribute('position',new THREE.BufferAttribute(trA,3));
{const o=new THREE.Mesh(trG,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.42,side:DS,depthWrite:false}));o.frustumCulled=false;o.position.y=.018;o.renderOrder=11;flatG.add(o)}
let tt;function toast(s){$('toast').textContent=s;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),1700)}
const heart=o=>`<svg viewBox="0 0 24 22"><path d="M12 21C-6 9 5-3 12 5c7-8 18 4 0 16z" fill="${o?'#ff5a4e':'#e5d3c8'}"/></svg>`;
function hud(){if(V?.on){$('fc').textContent='Ty '+W.n;$('fish').setAttribute('aria-label','Twoje ryby: '+W.n);$('hearts').textContent='Rywal '+V.n;$('hearts').setAttribute('aria-label','Ryby rywala: '+V.n);$('lap').textContent='Okr. '+W.lap+'/'+LAPS;return}const n=LEVELS[L].need;$('fc').textContent=W.n+' / '+n;$('fish').setAttribute('aria-label','Ryby '+W.n+', potrzeba '+n);$('hearts').innerHTML=[1,2,3].map(i=>heart(i<=P.hearts)).join('');$('hearts').setAttribute('aria-label','Serca: '+P.hearts);$('lap').textContent='Okr. '+W.lap+'/'+LAPS}
const mc=$('map').getContext('2d');
function mini(){const X=x=>116+x*1.75,Z=z=>92+z*1.75,g=mc;g.clearRect(0,0,232,184);g.lineJoin='round';g.strokeStyle='#8fc4e8';g.lineWidth=WID*3.5;g.beginPath();for(let i=0;i<SMP;i+=6)g.lineTo(X(SP[i].x),Z(SP[i].z));g.closePath();g.stroke();
 const dot=(x,z,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(X(x),Z(z),r,0,7);g.fill()};W.obs.forEach(o=>dot(o.cs[0].x,o.cs[0].z,3.4,'#5a4a55'));W.fish.forEach(f=>f.got||dot(f.x,f.z,3.6,f.gold?'#ffb800':'#ff5a4e'));W.sk.forEach(k=>k.ko||dot(k.x,k.z,4,'#2f6bb5'));if(V?.on){dot(V.x,V.z,8.5,'#fff');dot(V.x,V.z,6.5,V.host?'#2f6bb5':'#e2453c')}dot(P.x,P.z,8.5,'#fff');dot(P.x,P.z,6.5,V?.on?(V.host?'#e2453c':'#2f6bb5'):'#1c2350')}

function snap(){camP.set(P.x-Math.sin(camYaw)*7,P.y+3.7,P.z-Math.cos(camYaw)*7);camL.set(P.x,1.2,P.z)}
let mt=0,slW=-1;
function draw(dt,time){vt++;const force=vt<3||mode=='count';me.g.position.set(P.x,P.y,P.z);me.g.rotation.y=P.yaw;me.g.visible=mode!='play'||P.inv<=0||Math.floor(P.inv*12)%2==0;skate(me,dt,time,mode=='play'?P.sp:0,P.lean,P.air,P.sl>0&&mode=='play');light(me,P.x,P.y,P.z,P.yaw,force);drawRival(dt,time);
 for(const k of W.sk){if(mode!='play'&&!k.x){const p=at(k.s,k.d);k.x=p.x;k.z=p.z;k.a=p.a}k.o.g.position.set(k.x,0,k.z);k.o.g.rotation.y=(k.a||0)+(k.ko?k.rot:0);if(k.ko){dazed(k.o,time);if(Math.random()<dt*2.5)puff(k.x+(Math.random()-.5)*.6,1.1,k.z+(Math.random()-.5)*.6,1,M.gold)}else skate(k.o,dt,time,k.v*1.6,0,false,false);light(k.o,k.x,0,k.z,k.o.g.rotation.y,force)}
 for(const f of W.fish)if(!f.got){f.g.visible=(f.x-camP.x)**2+(f.z-camP.z)**2<5600;f.g.position.y=f.y+Math.sin(time*2.5+f.ph)*.12;f.g.rotation.y=time*1.8+f.ph}
 bitsStep(dt);if(mode=='play'&&!P.air&&(P.slip>3.2||P.sl>0)&&Math.random()<dt*(P.sl>0?50:25))puff(P.x,0,P.z,1,M.white);
 trP.unshift([P.x,P.z,P.yaw,P.air,P.sl>0?.42:.16]);if(trP.length>TN)trP.pop();for(let i=0;i<TN;i++){const p=trP[Math.min(i,trP.length-1)],w=p[3]?0:p[4]*(1-i/TN),j=i*6,c=Math.cos(p[2])*w,s=Math.sin(p[2])*w;trA[j]=p[0]-c;trA[j+2]=p[1]+s;trA[j+3]=p[0]+c;trA[j+5]=p[1]-s}trG.attributes.position.needsUpdate=true;
 if(mode=='menu'){const wide=innerWidth>=860,tall=innerHeight>innerWidth,a=P.yaw+.42+Math.sin(time*.22)*.12,r=tall?6.4:4.9;camP.set(P.x+Math.sin(a)*r,1.55,P.z+Math.cos(a)*r);const o=wide?1.35:0;camL.set(P.x-Math.cos(a)*o,wide?1.2:tall?-.55:-.35,P.z+Math.sin(a)*o)}
 else{camYaw+=(P.yaw-camYaw)*(1-Math.exp(-dt*4.5));const s=Math.sin(camYaw),c=Math.cos(camYaw),r=7+P.sp*.09;camP.set(P.x-s*r,camP.y+(P.y*.5+3.3-camP.y)*Math.min(1,dt*6),P.z-c*r);camL.set(P.x+s*4,1.45+P.y*.4,P.z+c*4)}
 cam.position.copy(camP);cam.lookAt(camL);sky.position.set(camP.x,0,camP.z);snowM.uniforms.uT.value=time%1000;snowM.uniforms.uO.value.set(P.x,-1,P.z);
 render3d();if((mt+=dt)>.1&&mode=='play'){mt=0;mini();const w=Math.round((1-Math.max(0,P.slc)/SLC)*20)*5;if(w!=slW){slW=w;$('slz').style.setProperty('--p',w+'%');$('dive').style.opacity=w<100?.5:1}}}
// Rozdzielczość: pełna, a gdy klatek jest mniej niż ok. 33 na sekundę, stopniowo niższa. Wygląd zostaje ten sam.
const RES=[1,.85,.72,.6,.5];let stage=isSoft?2:Number.isInteger(save.st)?Math.max(0,Math.min(5,save.st)):0,res=1;
function setQ(){if(save.q==1){res=1;refl=true}else if(save.q==0){res=.6;refl=false}else{res=RES[Math.min(stage,4)];refl=stage<5}size()}
function size(){const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,1.75,Math.sqrt(2.1e6/(w*h)))*res;renderer.setPixelRatio(pr);renderer.setSize(w,h,false);refT.setSize(Math.max(64,w*pr*.42|0),Math.max(64,h*pr*.42|0));cam.aspect=w/h;cam.fov=w<h?74:62;cam.updateProjectionMatrix();for(const o of[glowM,snowM,bits.material])o.uniforms.uPx.value=h*pr/2/Math.tan(cam.fov*PI/360);frozen=0;fr=0}
let tT=0,tN=0,tWait=1.2,tPrev=0,tEnd=false,fps=0,fT=0,fN=0;
function tune(raw){if(raw<=0||raw>2||document.hidden)return;fT+=raw;fN++;if(fT>.5){fps=Math.round(fN/fT);fT=fN=0;if(!$('fps').hidden)$('fps').textContent=fps+' klatek/s · '+renderer.domElement.width+'×'+renderer.domElement.height+' · '+Math.round(renderer.info.render.triangles/1000)+' tys. trójkątów · '+(card||'karta nieznana')}
 if(save.q!=null||tEnd||mode!='play'&&mode!='menu')return;if(tWait>0){tWait-=Math.min(raw,.3);return}tT+=raw;tN++;if(tN<5||tT<1)return;const a=tT/tN;tT=tN=0;if(a<.030){tPrev=0;return}if(tPrev&&a>tPrev*.95&&a<.036){tEnd=true;return}if(stage>=5){tEnd=true;return}stage++;tPrev=a;tWait=.5;save.st=stage;store();setQ()}
addEventListener('resize',size);setQ();if(isSoft)$('msg').textContent+=' Uwaga: przeglądarka nie używa karty graficznej. Włącz akcelerację sprzętową w jej ustawieniach.';
const qb=()=>{$('q').textContent='Grafika: '+(save.q==null?'automatyczna':['lekka','pełna'][save.q])};qb();$('q').onclick=()=>{save.q=save.q==null?1:save.q==1?0:null;tT=tN=0;tWait=.8;tPrev=0;tEnd=false;if(save.q==null&&!isSoft)stage=0;store();qb();setQ()};
// ---------- MENU ----------
let sel=Math.min(save.open,2);
function levels(){$('levels').innerHTML=LEVELS.map((l,i)=>`<button id="lv${i}" ${i>save.open?'disabled':''} aria-pressed="${i==sel}">${l.name}<small>${i>save.open?'zamknięta':save.best[i]?'rekord: '+(save.best[i]|0):'cel: '+l.need+' ryb'}</small></button>`).join('');
 LEVELS.forEach((l,i)=>$('lv'+i).onclick=()=>{sel=i;mode='menu';pick(i);$('ttl').textContent='Pingwinków ślizganie po śniadanie';$('msg').textContent='Trzy okrążenia, cel: '+l.need+' ryb.';levels()})}
// wczytuje trasę w tle; przycisk pokazuje postęp
let pickN=0;function pick(i){const n=++pickN,g=$('go');g.disabled=true;g.textContent='Wczytuję trasę…';return Promise.all([mapsReady,loadLevel(i,p=>{if(n==pickN)g.textContent='Wczytuję trasę… '+Math.round(p*100)+'%'})]).then(()=>{if(n!=pickN||V?.on)return;build(i);warm();g.disabled=false;g.textContent='Jedź'},()=>{if(n!=pickN)return;g.disabled=false;g.textContent='Spróbuj ponownie';$('msg').textContent='Nie udało się wczytać trasy. Sprawdź internet.';g.onclick=()=>{g.onclick=play;pick(i)}})}
// pierwszy obraz ze wszystkim naraz, żeby gra nie przycinała się w trakcie jazdy
function warm(){const c=[];scene.traverse(o=>{if(o.isMesh&&o.frustumCulled){c.push([o,o.visible]);o.frustumCulled=false;o.visible=true}});renderer.setScissorTest(true);renderer.setScissor(0,0,2,2);renderer.render(scene,cam);renderer.setScissorTest(false);c.forEach(([o,v])=>{o.frustumCulled=true;o.visible=v})}
const show=on=>{$('panel').hidden=on;$('hud').hidden=$('touch').hidden=$('map').hidden=!on};
function panel(t,m,b){$('ttl').textContent=t;$('msg').textContent=m;$('go').textContent=b;levels();show(false);inp.f=inp.t=0;inp.jump=false;held.clear();stick.reset()}
function play(){if(mode!='pause'&&loaded!=sel){pick(sel).then(()=>{if(loaded==sel&&!V)play()});return}try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}
 if(mode!='pause'){build(sel);trP.length=0;toast('Złap na śniadanie '+LEVELS[L].need+' ryb')}
 mode='play';snap();show(true);mini();document.activeElement?.blur()}
function pause(){if(V){held.clear();sync();stick.reset();return}if(mode=='play'){mode='pause';sel=L;panel('Pauza','Ryby: '+W.n+' z potrzebnych '+LEVELS[L].need+'. Okrążenie '+W.lap+' z '+LAPS+'.','Jedź dalej')}}
$('go').onclick=play;$('pause').onclick=()=>V?askLeave():pause();
const mu=()=>{$('mute').innerHTML='<svg viewBox="0 0 26 22" fill="none" stroke="#1c2350" stroke-width="2.5" stroke-linecap="round"><path d="M2 8h4l6-5v16l-6-5H2z" fill="#1c2350"/><path d="'+(save.mute?'M17 8l6 6M23 8l-6 6':'M17 8q3 3 0 6M20 4q7 7 0 14')+'"/></svg>';$('mute').setAttribute('aria-label',save.mute?'Włącz dźwięk':'Wyłącz dźwięk')};mu();$('mute').onclick=()=>{save.mute=!save.mute;store();mu();$('mute').blur()};
// ---------- STEROWANIE ----------
const held=new Set(),K={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',Space:'j',KeyE:'x',KeyX:'x',Enter:'x'};
const sync=()=>{inp.t=held.has('l')-held.has('r');inp.f=held.has('u')-held.has('d');inp.jump=held.has('j')};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if((e.code=='KeyP'||e.code=='Escape')&&!e.repeat){V?.on?mode!='menu'&&!V.over&&askLeave():mode=='play'?pause():mode=='pause'&&play();return}const k=K[e.code];if(!k||mode!='play')return;e.preventDefault();if(k=='x'){if(!e.repeat)slide();return}if(k=='j'&&!e.repeat)P.buf=.15;held.add(k);sync()});
addEventListener('keydown',e=>{if(e.code=='KeyF'&&!e.repeat&&e.target.tagName!='INPUT')$('fps').hidden=!$('fps').hidden});
addEventListener('keyup',e=>{const k=K[e.code];if(k&&held.delete(k))sync()});
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>document.hidden&&pause());
const touchOn=()=>document.body.classList.add('t');if(matchMedia('(pointer:coarse)').matches)touchOn();addEventListener('touchstart',touchOn,{passive:true});
const stick={id:null,reset(){this.id=null;$('nub').style.transform=''}};
const mv=e=>{if(e.pointerId!==stick.id)return;const b=$('stick').getBoundingClientRect();let x=(e.clientX-b.left-66)/50,y=(e.clientY-b.top-66)/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}$('nub').style.transform=`translate(${x*40}px,${y*40}px)`;inp.t=Math.abs(x)<.15?0:-x;inp.f=y>.6?-1:y<-.1?Math.min(1,-y*1.6):.55};
$('stick').onpointerdown=e=>{stick.id=e.pointerId;$('stick').setPointerCapture(e.pointerId);mv(e)};$('stick').onpointermove=mv;
$('stick').onpointerup=$('stick').onpointercancel=()=>{stick.reset();inp.f=inp.t=0};
$('jump').onpointerdown=e=>{e.preventDefault();P.buf=.15};
$('dive').onpointerdown=e=>{e.preventDefault();slide()};
// ---------- GRA WE DWOJE PRZEZ INTERNET ----------
// Przeglądarki łączą się bezpośrednio (WebRTC). Serwer PeerJS służy tylko do odnalezienia się po kodzie pokoju.
// Własny serwer PeerJS lub TURN można podać w pliku lib/siec.js.
// Gospodarz rozstrzyga: kto złapał rybę, kiedy pojawiają się nowe, kto był pierwszy i kiedy koniec.
const TITLE='Pingwinków ślizganie po śniadanie',BONUS=5,CODE=/^[A-HJ-NP-Z2-9]{6}$/,ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',PFX='pingwinki-1-';
const seeded=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const num=(v,lo,hi)=>typeof v=='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):0;
const send=m=>{if(V?.conn?.open)V.conn.send(m)};
const tag=(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex1(cv(256,80,(g,w,h)=>{g.fillStyle='#1c2350';g.beginPath();g.moveTo(40,4);g.arcTo(252,4,252,76,34);g.arcTo(252,76,4,76,34);g.arcTo(4,76,4,4,34);g.arcTo(4,4,252,4,34);g.fill();g.fillStyle='#fff8f0';g.font='700 44px "Baloo 2","Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Rywal',w/2,h/2+3)})),fog:false,depthWrite:false}));s.scale.set(1.35,.42,1);s.visible=false;s.renderOrder=30;scene.add(s);return s})();

function duo(title,text,buttons,extra){const D=$('duo');D.replaceChildren();const add=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;D.append(e);return e};add('h1','',title);add('p','',text);extra?.(add,D);for(const[l,f,c]of buttons){const b=add('button',c||'big',l);b.onclick=f}$('panel').hidden=true;D.hidden=false}
const wake=()=>{try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}};
function closeNet(){const v=V;V=null;if(!v)return;clearInterval(v.iv);clearTimeout(v.to);clearTimeout(v.endT);v.dead=true;try{v.conn?.close()}catch(e){}try{v.peer?.destroy()}catch(e){}}
function leave(){closeNet();me=pA;pB.g.visible=tag.visible=false;$('duo').hidden=true;mode='menu';build(loaded<0?sel:loaded);panel(TITLE,START_TXT,'Jedź');pick(sel)}
const back=['Wróć do menu',leave,'soft'];
function fail(t,m){closeNet();mode='menu';me=pA;pB.g.visible=tag.visible=false;show(false);duo(t,m,[['Spróbuj jeszcze raz',duoMenu],back])}

function duoMenu(code){closeNet();mode='menu';const given=typeof code=='string'?code:'';
 duo('Gra we dwoje','Jedna osoba tworzy pokój i wysyła link, druga wchodzi. Ścigacie się przez 3 okrążenia o te same ryby. Zderzenie zabiera 2 ryby, ślizg na brzuchu podcina innych, a pierwsza osoba na mecie dostaje 5.',
  given?[['Dołącz do gry',()=>join(given)],['Utwórz własny pokój',host,'soft'],back]:[['Utwórz pokój',host],back],
  given?null:add=>{const l=add('label','','Masz kod od drugiej osoby?');l.htmlFor='kod';const r=add('div','wiersz'),i=document.createElement('input'),b=document.createElement('button');i.id='kod';i.maxLength=6;i.autocomplete='off';i.placeholder='np. K7RYBA';i.spellcheck=false;b.textContent='Dołącz';const go=()=>{const c=i.value.trim().toUpperCase();CODE.test(c)?join(c):(i.setAttribute('aria-invalid','true'),i.focus())};b.onclick=go;i.onkeydown=e=>{e.stopPropagation();if(e.key=='Enter')go()};r.append(i,b)})}

function open_(isHost,id){wake();closeNet();if(!window.Peer||!window.RTCPeerConnection){fail('Brak połączenia','Ta przeglądarka nie obsługuje gry we dwoje albo biblioteka się nie wczytała.');return null}
 const v=V={host:isHost,on:false,L:Math.min(sel,2),wave:1,seed:1,buf:[],n:0,lap:1,sk:null,seen:0};
 v.peer=id?new Peer(id,window.SIEC||{}):new Peer(window.SIEC||{});
 v.peer.on('error',e=>{if(v.dead||v.conn?.open)return;if(e.type=='unavailable-id')return host();
  if(e.type=='peer-unavailable')return fail('Nie ma takiego pokoju','Sprawdź kod. Pokój działa tylko wtedy, gdy druga osoba ma otwartą stronę z czekającą grą.');
  fail('Nie udało się połączyć','Serwer, który łączy graczy, nie odpowiada albo sieć go blokuje. Spróbuj ponownie za chwilę.')});
 v.peer.on('disconnected',()=>{if(!v.dead&&!v.conn?.open)setTimeout(()=>{if(!v.dead&&v.peer.disconnected&&!v.peer.destroyed)v.peer.reconnect()},1500)});return v}

function link(code){let u=new URL(location.href);u.hash='pokoj-'+code;try{if(parent!==window){const p=new URL(parent.location.href);if(p.searchParams.has('gra')){p.searchParams.set('pokoj',code);u=p}}}catch(e){}return u.href}
function host(){const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>ABC[b%32]).join(''),v=open_(true,PFX+code);if(!v)return;
 duo('Tworzę pokój…','To potrwa chwilę.',[back]);
 v.peer.on('open',()=>{if(v.dead||v.conn)return;const url=link(code);duo('Zaproś drugą osobę','Wyślij link albo podyktuj kod. Nie zamykaj tej strony, gra zacznie się, gdy ktoś dołączy.',[back],add=>{add('div','kod',code);const r=add('div','wiersz'),i=document.createElement('input'),b=document.createElement('button');i.readOnly=true;i.value=url;i.id='link';i.setAttribute('aria-label','Link do pokoju');b.textContent=navigator.share?'Wyślij':'Kopiuj';b.onclick=async()=>{try{if(navigator.share)await navigator.share({title:TITLE,url});else{await navigator.clipboard.writeText(url);b.textContent='Skopiowano'}}catch(e){if(e.name=='AbortError')return;i.focus();i.select();b.textContent='Skopiuj ręcznie'}};r.append(i,b);add('p','czeka','Czekam na drugą osobę…')})});
 v.peer.on('connection',c=>{if(v.conn){c.on('open',()=>{c.send({t:'full'});setTimeout(()=>c.close(),500)});return}v.conn=c;wire(v,c)})}
function join(code){const v=open_(false);if(!v)return;duo('Łączę…','Szukam pokoju '+code+'.',[back]);
 v.to=setTimeout(()=>{if(!v.dead&&!v.conn?.open)fail('Nie udało się połączyć','Wasze sieci nie pozwalają na bezpośrednie połączenie. Najczęściej pomaga zmiana sieci, np. domowe Wi-Fi zamiast internetu komórkowego.')},20000);
 v.peer.on('open',()=>{if(v.dead||v.conn)return;v.conn=v.peer.connect(PFX+code,{reliable:true,serialization:'json'});wire(v,v.conn)})}

function wire(v,c){c.on('open',()=>{if(v.dead)return;clearTimeout(v.to);v.seen=performance.now();v.iv=setInterval(()=>tick(v),50);lobby()});
 c.on('data',m=>{if(!v.dead&&m&&typeof m=='object'){v.seen=performance.now();recv(v,m)}});
 const gone=()=>{if(v.dead)return;if(v.host&&!v.iv){v.conn=null;return}lost()};c.on('close',gone);c.on('error',gone)}
const lost=()=>fail('Rywal się rozłączył','Druga osoba zamknęła grę albo straciła internet.');
function lobby(){const v=V;v.rdy=-1;if(v.host)pre(v.L);me=v.host?pA:pB;show(false);mode='menu';if(v.host)duo('Połączono!','Wybierz trasę i zacznijcie. Jedziesz w czerwonym szaliku.',[['Start',startMatch],['Zakończ',leave,'soft']],routes);else duo('Połączono!','Druga osoba wybiera trasę i zaraz wystartujecie. Jedziesz w niebieskim szaliku.',[['Zakończ',leave,'soft']])}
function routes(add){const r=add('div','trasy');LEVELS.forEach((l,i)=>{const b=document.createElement('button');b.textContent=l.name;b.setAttribute('aria-pressed',i==V.L);b.onclick=()=>{V.L=i;pre(i);[...r.children].forEach((x,k)=>x.setAttribute('aria-pressed',k==i))};r.append(b)})}
// obie strony wczytują trasę przed startem
function pre(n){send({t:'pre',L:n});loadLevel(n).catch(()=>{})}
async function startMatch(){const v=V;if(!v?.host||!v.conn?.open||v.wait)return;v.wait=true;const b=$('duo').querySelector('.big');if(b){b.disabled=true;b.textContent='Wczytuję trasę…'}send({t:'pre',L:v.L});try{await Promise.all([mapsReady,loadLevel(v.L)]);while(!v.dead&&v.rdy!=v.L)await new Promise(r=>setTimeout(r,100))}catch(e){v.wait=false;if(!v.dead)fail('Nie udało się wczytać trasy','Sprawdź internet i spróbuj jeszcze raz.');return}v.wait=false;if(v.dead||!v.conn?.open)return;const seed=crypto.getRandomValues(new Uint32Array(1))[0]%1e9;send({t:'start',L:V.L,seed});begin(V.L,seed)}
function begin(l,seed){const v=V;clearTimeout(v.endT);Object.assign(v,{on:true,L:l,seed,wave:1,buf:[],n:0,lap:1,sk:null,first:null,fin:[false,false],over:false,go:performance.now()+3200,cnt:4});
 me=v.host?pA:pB;v.o=v.host?pB:pA;wake();build(l);warm();place(-4,v.host?-1.5:1.5);const p=at(-4,v.host?1.5:-1.5);Object.assign(v,{x:p.x,y:0,z:p.z,yaw:p.a,sp:0,lean:0,air:false});P.inv=0;$('duo').hidden=true;show(true);mode='count';hud();mini();document.activeElement?.blur()}
// Wywoływane 20 razy na sekundę
function tick(v){if(v.dead)return;if(performance.now()-v.seen>12000)return lost();
 if(!v.on)return send({t:'hi'});const r=x=>Math.round(x*1000)/1000,m={t:'s',p:[P.x,P.y,P.z,P.yaw,P.sp,P.lean].map(r),a:P.air?1:P.sl>0?2:0,n:W.n,l:W.lap};if(v.host)m.k=W.sk.map(k=>[r(k.s),r(k.d),k.ko?1:0]);send(m)}
function recv(v,m){switch(m.t){
 case's':if(!v.on||!Array.isArray(m.p))return;{const q=m.p;v.buf.push({t:performance.now(),x:num(q[0],-99,99),y:num(q[1],0,9),z:num(q[2],-99,99),yaw:num(q[3],-1e4,1e4),sp:num(q[4],0,40),lean:num(q[5],-1,1),air:m.a==1,sl:m.a==2});if(v.buf.length>30)v.buf.shift();const n=num(m.n,0,999)|0,l=num(m.l,1,LAPS)|0;if(n!=v.n||l!=v.lap){v.n=n;v.lap=l;hud()}if(!v.host&&Array.isArray(m.k))v.sk=m.k.map(k=>({s:num(k?.[0],-1e5,1e5),d:num(k?.[1],-6,6),ko:!!k?.[2]}))}break;
 case'pre':if(!v.host){const n=num(m.L,0,2)|0;Promise.all([mapsReady,loadLevel(n)]).then(()=>{if(!v.dead)send({t:'rdy',L:n})},()=>{if(!v.dead)fail('Nie udało się wczytać trasy','Sprawdź internet i spróbuj jeszcze raz.')})}break;
 case'rdy':if(v.host)v.rdy=num(m.L,0,2)|0;break;
 case'ko':if(v.host&&v.on){const k=W.sk[num(m.i,0,9)|0];if(k)knock(k,m.d>0?1:-1)}break;
 case'bec':if(v.on&&mode=='play'&&P.inv<=0)hurt('brzuch rywala');break;
 case'start':if(!v.host)begin(num(m.L,0,2)|0,num(m.seed,0,1e9)|0);break;
 case'claim':if(v.host&&v.on)award(1,num(m.w,0,9)|0,num(m.i,0,99)|0);break;
 case'take':if(!v.host&&v.on)taken(m.by?1:0,num(m.w,0,9)|0,num(m.i,0,99)|0);break;
 case'lap':if(v.host&&v.on)newWave(num(m.l,1,LAPS)|0);break;
 case'wave':if(!v.host&&v.on)setWave(num(m.w,1,LAPS)|0);break;
 case'fin':if(v.host&&v.on)finished(1);break;
 case'first':if(!v.host&&v.on)setFirst(m.by?1:0);break;
 case'end':if(!v.host&&v.on)result(num(m.g,0,999)|0,num(m.h,0,999)|0);break;
 case'full':fail('Pokój jest zajęty','W tym pokoju grają już dwie osoby. Utwórz własny.')}}
// ryby
function grab(f){const i=W.fish.indexOf(f);f.got=true;f.g.visible=false;puff(f.x,f.y,f.z,7,f.gold?M.gold:M.fin);f.gold?snd.gold():snd.fish(W.n+1);if(V.host)award(0,V.wave,i);else send({t:'claim',w:V.wave,i})}
function award(by,w,i){const f=w==V.wave&&W.fish[i];if(!f||f.by!=null)return;f.by=by;send({t:'take',w,i,by});if(by==0)gain(f);else if(!f.got){f.got=true;f.g.visible=false;puff(f.x,f.y,f.z,5,M.fin)}}
function taken(by,w,i){const f=w==V.wave&&W.fish[i];if(!f)return;if(by==1)gain(f);if(!f.got){f.got=true;f.g.visible=false;puff(f.x,f.y,f.z,5,M.fin)}}
function gain(f){W.n+=f.gold?5:1;if(f.gold){W.gold++;toast('Złota ryba! 5 ryb naraz')}hud()}
function newWave(n){if(V.wave<n){send({t:'wave',w:n});setWave(n)}}
function setWave(n){V.wave=n;if(V.host)revive();spawnFish()}
function vLap(){if(V.host)newWave(W.lap);else send({t:'lap',l:W.lap});snd.flag();toast(W.lap==LAPS?'Ostatnie okrążenie!':'Okrążenie '+W.lap+'. Nowe ryby!');hud()}
// meta
function vFinish(){mode='wait';inp.f=inp.t=0;P.sp=0;snd.win();toast('Meta! Czekamy na rywala');if(V.host)finished(0);else send({t:'fin'})}
function finished(by){const v=V;if(v.fin[by]||v.over)return;v.fin[by]=true;if(v.first==null){send({t:'first',by});setFirst(by)}clearTimeout(v.endT);v.endT=setTimeout(()=>{if(v.dead||v.over)return;send({t:'end',h:W.n,g:v.n});result(W.n,v.n)},v.fin[0]&&v.fin[1]?700:20000)}
function setFirst(by){const mine=by==(V.host?0:1);V.first=by;if(mine){W.n+=BONUS;hud()}else toast('Rywal na mecie! Masz 20 sekund')}
function result(a,b){const v=V;if(v.over)return;v.over=true;mode='wait';held.clear();stick.reset();inp.f=inp.t=0;show(false);if(a>b)snd.win();
 duo(a>b?'Wygrywasz!':a<b?'Rywal wygrywa':'Remis!',`Twoje ryby: ${a}. Ryby rywala: ${b}. `+(v.first==null?'':'Premia za pierwsze miejsce na mecie (5 ryb): '+(v.first==(v.host?0:1)?'Ty.':'rywal.')),v.host?[['Rewanż',startMatch],['Zakończ',leave,'soft']]:[['Zakończ',leave,'soft']],v.host?routes:add=>add('p','czeka','Rewanż może zacząć druga osoba.'))}
function askLeave(){held.clear();sync();duo('Wychodzisz?','Gra toczy się dalej, rywal nie czeka.',[['Wracam na lód',()=>{$('duo').hidden=true}],['Zakończ grę',leave,'soft']])}
// drugi pingwin: płynny ruch z lekkim opóźnieniem 0,12 s
function drawRival(dt,time){const v=V,on=!!(v&&v.on);{const q=me==pA?pB:pA;q.g.visible=q.sh.visible=on}if(v)v.now=time;tag.visible=on;if(!on)return;
 const T=performance.now()-120,b=v.buf;let i=b.length-1;while(i>0&&b[i-1].t>T)i--;if(b.length){const q=b[i],p=b[Math.max(0,i-1)],k=q.t>p.t?Math.max(0,Math.min(1.5,(T-p.t)/(q.t-p.t))):1,m=(a,c)=>a+(c-a)*k;v.x=m(p.x,q.x);v.y=Math.max(0,m(p.y,q.y));v.z=m(p.z,q.z);v.yaw=m(p.yaw,q.yaw);v.sp=q.sp;v.lean=q.lean;v.air=q.air;v.sl=q.sl}
 v.o.g.position.set(v.x,v.y,v.z);v.o.g.rotation.y=v.yaw;skate(v.o,dt,time,v.sp,v.lean,v.air,v.sl);light(v.o,v.x,v.y,v.z,v.yaw);tag.position.set(v.x,v.y+2.75,v.z);
 if(mode=='count'){const left=Math.ceil((v.go-performance.now())/1000);if(left!=v.cnt){v.cnt=left;if(left>0){toast(String(left));beep(440,.12)}}if(left<=0){mode='play';toast('Start!');beep(880,.3)}}}
function bump(){if(!V?.on)return;const dx=P.x-V.x,dz=P.z-V.z,l=Math.hypot(dx,dz);if(l>0&&l<.95&&Math.abs(P.y-V.y)<1.4){const nx=dx/l,nz=dz/l;if(P.sl>0&&!V.sl&&!(V.bt>W.t)){V.bt=W.t+2;send({t:'bec'});snd.bum();puff(V.x,.8,V.z,10,M.white);toast('Podcinasz rywala! Traci do 2 ryb')}P.x=V.x+nx*.95;P.z=V.z+nz*.95;const vn=P.vx*nx+P.vz*nz;if(vn<0){P.vx-=nx*vn*1.2;P.vz-=nz*vn*1.2}P.vx+=nx*1.2;P.vz+=nz*1.2}}
if(!window.Peer||!window.RTCPeerConnection)$('we2').hidden=true;$('we2').onclick=()=>duoMenu();addEventListener('pagehide',()=>closeNet());
const invited=()=>{const m=/^#pokoj-(.{6})$/.exec(location.hash);if(m&&CODE.test(m[1])){show(false);duoMenu(m[1])}};
// ---------- START ----------
const H=1/120;let last=0,acc=0;
function loop(ms){requestAnimationFrame(loop);const raw=(ms-last)/1000||0,dt=Math.min(.1,raw);last=ms;if(mode=='play'){acc+=dt;while(acc>=H&&mode=='play'){step(H);acc-=H}}else if(mode=='wait'&&V?.on){W.t+=dt;for(const k of W.sk)moveSk(k,dt)}tune(raw);if(mode!='pause'){frozen=0;draw(dt,ms/1000)}else if(frozen!=1){frozen=1;render3d();render3d()}}
pick(sel).then(()=>{if(!W)return;levels();invited();requestAnimationFrame(loop)});levels();
/*TEST*/
}

}
