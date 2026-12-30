// Silnik scen: plener (img/t/sN.webp) + głębia + figury + światła. Obsługuje pytania, rozmowę i złe zakończenie.
window.SCENA=(()=>{
const VS='attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
const FS=`precision highp float;varying vec2 v;uniform sampler2D A,Z,C,G;uniform float asp,t,expo,fog,rain,flash,dust,sha,shk,bl,wat;uniform vec3 cam,tint,fogc,amb,rimc;uniform vec2 sun;uniform vec4 L[4];uniform vec3 K[4];uniform vec4 sm[2];
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(.8,.6,-.6,.8)*p*2.03+7.1;a*=.5;}return s;}
vec2 sc(vec2 w){return (w-cam.xy)*cam.z/vec2(asp,1.)*.5+.5;}
void main(){vec2 s=v*vec2(asp,1.)/cam.z+cam.xy;vec2 u=clamp(s/vec2(1.77778,1.)*.5+.5,.001,.999);vec2 z=texture2D(Z,u).rg;
 if(z.g>.4){float w=wat;u+=vec2(ns(vec2(s.x*14.,s.y*30.*(1.+w)+t*(1.5+w*7.)))-.5,ns(vec2(s.x*20.+3.,s.y*12.+t*(1.5+w*9.)))-.5)*(.004+.004*w)*(z.g);}
 vec3 c=texture2D(A,u).rgb;if(bl>.05){vec2 r=vec2(.0016,.0028)*bl;c=(c*2.+texture2D(A,u+r).rgb+texture2D(A,u-r).rgb+texture2D(A,u+r*vec2(1,-1)).rgb+texture2D(A,u-r*vec2(1,-1)).rgb)/6.;}
 c=pow(c,vec3(2.2));if(z.g>.4)c+=c*wat*(ns(vec2(s.x*26.,s.y*5.+t*3.2))-.45)*1.3;
 bool sky=z.r>.985;float d=sky?900.:-60.*log(max(1.-z.r,.0005));vec3 li=vec3(0.);for(int i=0;i<4;i++){vec2 q=s-L[i].xy;q.y*=1.25;li+=K[i]*L[i].w*exp(-dot(q,q)/(L[i].z*L[i].z))*(sky?.12:1.);}
 float base=.1125-1.5/6.75,dy=base-s.y;c*=expo*tint+li*1.6;
 if(dy>-.01&&dy<.5&&!sky){float a=0.,r=.004+dy*.05;for(int i=0;i<5;i++)a+=texture2D(C,sc(vec2(s.x-dy*shk+(float(i)-2.)*r,base+dy*1.9))).a;c*=1.-a*.2*sha*exp(-dy*2.6);}
 float cl=fb(vec2(s.x*1.5-t*.05,s.y*2.6+t*.02));float ff=1.-exp(-min(d,260.)*fog*.012*(.35+1.3*cl));c=mix(c,fogc,clamp(ff,0.,.97));
 vec4 f=texture2D(C,sc(s));if(f.a>.004){vec3 k=f.rgb/f.a;k*=k;vec2 ld=normalize(sun-s)*.0055;float a1=texture2D(C,sc(s+ld)).a,so=(a1+texture2D(C,sc(s+ld*2.6)).a+texture2D(C,sc(s+ld*5.)).a)/3.;k*=(.84+.3*ns(s*vec2(230.,150.)))*mix(1.5,.82,so);
  vec3 q=k*(amb+li*1.5)+max(f.a-a1,0.)*rimc;float g=1.-exp(-15.*fog*.012*(.35+1.3*cl));q=mix(q,fogc,g);c=mix(c,q,f.a);}
 for(int i=0;i<2;i++){float q=sm[i].w;if(q>.01){vec2 r=s-sm[i].xy;float y=r.y/sm[i].z;float x=(r.x-.10*y*y*sm[i].z-.05*sin(y*5.-t))/sm[i].z;float w=.10+.34*max(y,0.);float a=exp(-x*x/(w*w))*smoothstep(-.06,.08,y)*smoothstep(1.7,.4,y)*smoothstep(.25,.75,fb(vec2(x*4.+float(i)*7.,y*3.-t*.7)));c=mix(c,(amb*.62+li)*vec3(.92,.88,.84),clamp(a*q,0.,.92));}}
 vec3 g=texture2D(G,sc(s)).rgb;vec3 b=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;vec2 o=vec2(cos(a),sin(a))*(mod(float(i),2.)<.5?.012:.03);b+=texture2D(G,sc(s+o)).rgb;}c+=g*g*2.6+b*b*.045;
 if(rain>.01){float r=0.;for(int i=0;i<3;i++){float n=float(i);vec2 q=v*vec2(asp,1.)*(1.+n*.7);q.x+=q.y*.14;q*=vec2(75.,2.6);q.y+=t*(9.+n*2.);float cx=floor(q.x);q.y+=h1(vec2(cx,n))*31.;float o=h1(vec2(cx,floor(q.y)+n*7.));r+=step(.80,o)*smoothstep(.5,.1,abs(fract(q.x)-.5))*smoothstep(0.,.8,fract(q.y))*(1.-n*.25);}c=mix(c,vec3(.55,.62,.68)*(.25+amb*.6+flash),clamp(r*.24*rain,0.,.5));}
 if(dust>.01){float a=fb(vec2(s.x*1.4-t*.5,s.y*2.4)),e=smoothstep(.72,.97,ns(vec2(s.x*3.-t*6.,s.y*80.)));c=mix(c,fogc*(.6+.7*a),clamp(dust*(.35+.75*a),0.,.96));c+=fogc*e*dust*.25;}
 c+=flash*vec3(.75,.8,.95)*(sky?1.2:.5);c*=1.-.28*dot(v*.72,v*.72);c=c*(1.+c*.1)/(1.+c*.35)*1.12;c=min(pow(max(c,0.),vec3(.4545)),1.);c=mix(c,c*c*(3.-2.*c),.42);float lu=dot(c,vec3(.3,.59,.11));c=mix(vec3(lu),c,1.16);c+=(h1(gl_FragCoord.xy+fract(t)*91.)-.5)*.028;gl_FragColor=vec4(c,1.);}`;
let gl,cvs,P,U={},tex={},on=false,W=2,H=2,scale=1,s=null,last=0,slow=0,nf=0;
const fc=document.createElement('canvas'),gc=document.createElement('canvas'),c=fc.getContext('2d'),e2=gc.getContext('2d'),F=FIG,O=F.O,sin=Math.sin,cos=Math.cos,mix=F.mix,cl=F.cl,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const HOR=.1125,sk=y=>1/((15+y)*.45),by=y=>HOR-1.5*sk(y);
const tx=()=>{const q=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,q);for(const[k,v]of[[10241,9729],[10240,9729],[10242,33071],[10243,33071]])gl.texParameteri(3553,k,v);gl.texImage2D(3553,0,6408,1,1,0,6408,5121,new Uint8Array([20,14,10,255]));return q};
function init(cv){cvs=cv;gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return false;P=gl.createProgram();for(const[k,q]of[[35633,VS],[35632,FS]]){const o=gl.createShader(k);gl.shaderSource(o,q);gl.compileShader(o);if(!gl.getShaderParameter(o,35713))console.error(gl.getShaderInfoLog(o));gl.attachShader(P,o)}gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);const n=gl.getProgramParameter(P,35718);for(let i=0;i<n;i++){const a=gl.getActiveUniform(P,i).name.replace('[0]','');U[a]=gl.getUniformLocation(P,a)}
 gl.bindBuffer(34962,gl.createBuffer());gl.bufferData(34962,new Float32Array([-1,-1,3,-1,-1,3]),35044);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,5126,false,0,0);for(const k of'AZCG')tex[k]=tx();addEventListener('resize',size);requestAnimationFrame(klatka);return true}
function size(){if(!gl)return;const w=innerWidth,h=innerHeight,k=Math.min(Math.min(devicePixelRatio||1,2),1500/Math.max(w,h))*scale;W=Math.max(2,Math.round(w*k));H=Math.max(2,Math.round(h*k));cvs.width=fc.width=W;cvs.height=fc.height=H;gc.width=W>>1;gc.height=H>>1}
const img={};function obraz(n){return img[n]||(img[n]=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='img/t/'+n}))}
function wgraj(k,i){gl.bindTexture(3553,tex[k]);gl.pixelStorei(37440,1);gl.pixelStorei(37441,0);gl.texImage2D(3553,0,6408,6408,5121,i)}
/* ---------- pomocnicy scen ---------- */
let E,pos;
const T=k=>s.cue[k]==null?-1:s.t-s.cue[k],val=(k,r=1.2)=>s.cue[k]==null?0:1-Math.exp(-T(k)*r);
/* idź: [x, chód] od a do b w czasie d od znaku k */
const idz=(k,a,b,d,o=0)=>{const q=T(k)-o;if(q<0)return[a,0];const u=cl(q/d),z=u*u*(3-2*u);return[mix(a,b,z),u<1?Math.min(1,u*6,(1-u)*6):0]};
function put(x,y,f,fl=1,ctx=c){const m=sk(y)*H/2*s.cam.z,nx=(x*sk(y)-s.cam.x)*H/2*s.cam.z+W/2,ny=H/2-(by(y)-s.cam.y)*H/2*s.cam.z;ctx.setTransform(m*fl,0,0,-m,nx,ny);F.ctx(ctx);f()}
const cien=(r,a=.42)=>{const q=c.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(15,8,4,${a})`);q.addColorStop(1,'rgba(15,8,4,0)');c.save();c.scale(r,r*.16);c.fillStyle=q;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.restore()};
/* postać: sama gestykuluje, gdy mówi */
function P_(n,x,o={}){const k=o.o||n,f=o.f||1,y=o.y||0,m=s.kto===n&&!o.cicho,q={t:s.t+(O[k].ph*7),w:o.w||0,...o};if(m&&!q.a)q.a=[.85+.22*sin(s.t*3.1),.95+.25*sin(s.t*2.3)];if(m)q.look=.05*sin(s.t*2.7);pos[n]=[x,y,(O[k].h||1.75)*(o.sit?.62:1)];put(x,y,()=>{cien(.55);F.man(O[k],q)},f)}
function lezy(n,x,y=0,f=1){pos[n]=[x,y,.6];put(x,y,()=>{cien(1.1);c.save();c.translate(-.75,.2);c.rotate(-1.5);F.man(O[n],{t:s.t*.4,a:[.2,.2],b:[.1,.1]});c.restore()},f)}
const swiatlo=(x,y,z,r,i,col)=>{E.L.push([x*sk(y),by(y)+z*sk(y),r,i,...col])};
const iskra=(x,y,z,r,col,a=1)=>put(x,y,()=>{const q=e2.createRadialGradient(0,z,0,0,z,r);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(.25,`rgba(${col},${a*.8})`);q.addColorStop(1,`rgba(${col},0)`);e2.fillStyle=q;e2.fillRect(-r,z-r,2*r,2*r)},1,e2);
function ogien(x,y,h,i){if(i<.03)return;put(x,y,()=>{e2.globalCompositeOperation='lighter';for(let k=0;k<11;k++){const q=((s.t*1.3+k*.37)%1),xx=.22*sin(k*2.4+s.t*2.2)*(1-q)*h,yy=q*h*1.15+.1,r=h*.26*(1-q*.8)*i,g=e2.createRadialGradient(xx,yy,0,xx,yy,r);g.addColorStop(0,`rgba(255,${190-q*110|0},${80-q*70|0},${.55*(1-q)})`);g.addColorStop(1,'rgba(255,60,0,0)');e2.fillStyle=g;e2.fillRect(xx-r,yy-r,2*r,2*r)}e2.globalCompositeOperation='source-over'},1,e2);swiatlo(x,y,.7*h,.75*sk(y)/sk(0),(y>20?.25:1)*(.9+.18*sin(s.t*11)+.12*sin(s.t*17.3))*i,[1,.45,.13])}
/* raca: wznosi się i rozpryskuje */
function raca(k,x,y,h,col='255,190,90',o=0,ile=26){const q=T(k)-o;if(q<0||q>5.5)return;const u=cl(q/1.5),z=.8+h*(1-(1-u)*(1-u)),kr=.6*sin(u*3)*sk(y)*4;if(q<1.55){for(let i=0;i<7;i++)iskra(x+kr-i*.04,y,z-i*.24*(1-u),(.32-.035*i)*(1+y/30),col,1-i*.13);swiatlo(x,y,z,.8,y>10?.10:.3,[1,.7,.35])}else{const b=q-1.55,a=Math.exp(-b*1.1);if(b<.12)graj('rac');for(let i=0;i<ile;i++){const an=i*2.399,r=(1-Math.exp(-b*2.2))*(1.2+1.5*((i*.618)%1))*(1+y/14);iskra(x+kr+r*cos(an),y,z+r*sin(an)-b*b*.45*(1+y/14),.24*(1+y/16)*a+.05,col,a)}swiatlo(x,y,z,y>10?1:1.7,(y>10?.35:1.0)*a,[1,.72,.42])}}
const noc=(k,col=[.42,.50,.78],e=.35)=>{E.expo*=mix(1,e,k);E.tint=E.tint.map((v,i)=>mix(v,col[i],k*.9));E.amb=E.amb.map((v,i)=>v*mix(1,e*1.15*col[i]*1.5,k));E.rimc=E.rimc.map(v=>v*mix(1,.25,k));E.sha*=1-.8*k};
const KON={g1:{f:'#6b4226',d:'#452a18',g:'#1d120c',siodlo:'#7a2f20'},g2:{f:'#93846e',d:'#695d4c',g:'#3a322a',siodlo:'#33404a',ph:.4}};
const kon=(k,x,y,f,w=0)=>put(x,y,()=>{cien(1.3);F.kon(KON[k],s.t,w)},f),slon=(x,y,f,w,tr,o)=>{pos.king=[x,y,2.6];if(o&&o.nel)pos.nel=[x-.15*f,y,3.2];put(x,y,()=>{cien(2.1);F.slon(s.t,w,tr,o||{})},f)},saba=(x,y,f,w=0,o)=>put(x,y,()=>{cien(.8);F.pies(s.t,w,o)},f);
/* ---------- sceny ---------- q pytania, p postęp, d błędy (0–1), f złe zakończenie */
const SC=[
{bg:'s1',ton:'ranek',sun:[-1.7,.75],shk:.75,amb:[1.0,.86,.68],rimc:[1.5,1.05,.6],haze:[.80,.62,.44],hz:.25,
 r(q,p,d,f){noc(Math.max(d*.38,f*.75),[1,.55,.38],.5);const op=q?p*.75:f?0:1,jed=f?T('zle')*1.6-4:val('rusza')*0;
  put(0,4.6,()=>{c.save();c.beginPath();c.moveTo(-1.8,0);c.lineTo(-1.8,2.3);c.arc(0,2.3,1.8,Math.PI,0,true);c.lineTo(1.8,0);c.closePath();c.clip();c.translate(f?Math.max(0,jed):0,0);for(let i=-3;i<2;i++){F.poly([[i*3.1,.7],[i*3.1+2.95,.7],[i*3.1+2.95,2.9],[i*3.1,2.9]],'#2e4a38');F.poly([[i*3.1-.05,2.85],[i*3.1+3,2.85],[i*3.1+2.8,3.1],[i*3.1+.15,3.1]],'#1f2f26');for(let j=0;j<3;j++)F.poly([[i*3.1+.35+j*.85,1.6],[i*3.1+.9+j*.85,1.6],[i*3.1+.9+j*.85,2.4],[i*3.1+.35+j*.85,2.4]],'#e9c98a');for(const k of[.6,2.3]){F.oval(i*3.1+k,.42,.38,.38,'#1a1512');F.oval(i*3.1+k,.42,.2,.2,'#4a4038')}}c.restore();
   for(const g of[-1,1]){const w=1.8*(1-.86*op);c.save();c.translate(g*1.8,0);c.scale(-g,1);for(let i=0;i<=6;i++){const x=w*i/6,xx=1.8-1.8*i/6,h=2.3+Math.sqrt(Math.max(0,3.24-xx*xx));F.line([[x,.05],[x,Math.max(2.3,h)-.12]],.055,'#1d1a18')}for(const y of[.25,1.3,2.35])F.line([[0,y],[w,y]],.07,'#1d1a18');c.restore()}});
  E.S.push([.5*sk(5),by(5)+3.4*sk(5),.5,f?.9:.55]);const r=idz('rusza',0,1,5),y=r[0]*5.6,m=(x,o)=>[mix(x,o,r[0])];const wl=(n,x,o,g,z={})=>{if(r[0]<.985)P_(n,mix(x,o,r[0]),{y:y+(z.y||0),f:g,w:r[1],...z})};
  if(!q&&!f){wl('rawlison',2.7,.5,-1,{y:.5+y});wl('tarkowski',1.5,.2,-1)}wl('nel',f?-2.0:-.7,-.3,1);wl('stas',f?-2.9:-1.7,-.6,1);if(r[0]<.05)P_('kolej',f?1.1:q?1.1:4.3,{f:-1,y:1.6,a:q?[1.1,.6]:undefined})}},
{bg:'s2',ton:'wieczor',sun:[-1.1,.25],shk:.7,amb:[.80,.52,.40],rimc:[1.5,.72,.32],haze:[.62,.30,.20],hz:.35,
 r(q,p,d,f){const j=val('jada',.5);noc(Math.max(q?d*.55:.12,j*.8,f*.85));const k0=(n,y)=>f?-1+T('zle')*1.0+n:n;
  if(q){const x=mix(-5.6,1.2,p),w=Math.abs(p-(s.pp||0))*30;P_('dinah',x-1.9,{w:cl(w)});P_('nel',x-1.0,{w:cl(w)});P_('stas',x,{w:cl(w)});return}
  if(j>0||f){const u=f?0:1-Math.exp(-T('jada')/8),o=f?-3+(T('zle')*1.2):-9+11.5*u,w=f?1:Math.max(.0,1-u*1.02);const K=[['g1',7.4,['idrys']],['g2',3.4,f?['nel','dinah']:['stas','gebhr']],['',-.4,f?['gebhr']:['nel','dinah']],['j',-4,0]];
   K.forEach(([n,x,kto],i)=>{const X=o+x,Y=f?1+T('zle')*.9:0;kto&&kto.forEach(z=>pos[z]=[X,Y,3.2]);put(X,Y,()=>{cien(1.6);F.wielblad({ph:i*.31,hide:['#ae8353','#b99262','#a37848','#96703f'][i],derka:['#6b2d1f','#33404a','#7b4a2a','#444'][i],juki:n=='j',kto:kto&&(kto.length>1?[[kto[1],-.36,2.12],[kto[0],.14,2.2]]:[[kto[0],-.05,2.22]])},s.t,w,0)},1)});if(f)P_('stas',Math.min(1.2,-5+T('zle')*2.4),{w:T('zle')<2.6?1:0,a:T('zle')>2.6?[2.5,.3]:undefined});return}
  put(3.2,1.2,()=>{cien(1.7);F.wielblad({},s.t,0,1)},-1);put(6.6,2.0,()=>{cien(1.7);F.wielblad({juki:1,hide:'#96703f',ph:.4},s.t,0,1)},-1);P_('idrys',5.0,{f:-1,y:1});P_('gebhr',4.4,{f:-1});P_('chamis',1.5,{f:-1,look:s.kto=='chamis'?-.25:0});P_('dinah',-1.9);P_('nel',-1.0);P_('stas',-.1)}},
null,
{bg:'s4',ton:'oboz',sun:[1.6,.9],shk:-.6,amb:[.98,.84,.68],rimc:[1.3,1.0,.68],haze:[.74,.56,.40],hz:.5,
 r(q,p,d,f){noc(Math.max(d*.35,f*.8),[1,.6,.42],.45);E.S.push([-6*sk(9),by(9)+.5*sk(9),.55,.55]);E.S.push([7*sk(16),by(16)+.5*sk(16),.4,.5]);E.dust=.05+d*.12+f*.15;const ot=q?p:f?0:1,m=val('mahdi',.9);
  if(m>0)P_('mahdi',mix(.2,1.9,m),{f:-1,y:mix(4,1.0,m),w:m<.93?1:0});
  for(const g of[-1,1])put(g*mix(1.15,2.7,ot*.6+(m>0?.4:0)),2.9,()=>{cien(.6);F.man(O.straz,{t:s.t+g,b:[1.0,.5],wB:(x,y)=>F.wlocznia(x+.05,y,mix(-.62,.0,ot),2.5)})},-g);
  if(f){for(let i=0;i<5;i++){const x=idz('zle',i%2?-10-i:10+i,(i-2)*1.7,2.4,i*.2);put(x[0],1.5+(i%3)*.5,()=>{cien(.6);F.man(O.straz,{t:s.t+i,w:x[1],b:[1.3,.3],wB:(a,b)=>F.wlocznia(a,b,-.5)})},i<2?1:-1)}}
  if(!q&&!f){P_('kaliopuli',m>0?-3.7:-2.2,{o:'kaliopuli',f:m>0?1:1,y:.4});P_('idrys',-5,{y:.8})}const x=q?mix(-4.2,-1.2,p):f?-.4:-.6;const w=q?cl(Math.abs(p-(s.pp||0))*30):0;P_('nel',x-1.0,{w});P_('stas',x,{w})}},
{bg:'s5',ton:'wawoz',sun:[.9,1.0],shk:-.45,amb:[.92,.70,.54],rimc:[1.5,1.0,.6],haze:[.80,.56,.38],hz:.3,
 r(q,p,d,f){const po=val('po',.8);noc(Math.max(d*.4,po*.42,f*.45),[1,.62,.46],.5);const strz=T('strzal')>=0,L=val('lew',2);
  if(!q&&!strz&&!f){pos.lew=[5.2,7.2,3];put(5.3,7.0,()=>{c.translate(0,2.0);F.lew(s.t,{lezy:1,ryk:cl(sin(s.t*.9)*1.6-.6)})},-1)}
  if(f){const x=idz('zle',5.2,2.6,1.2,.3),h=x[1]*1.4;put(x[0],mix(5,0,cl(T('zle')-.3)),()=>{cien(1.4);c.translate(0,Math.max(0,h));F.lew(s.t,{w:x[1],ryk:.55+.45*sin(s.t*2.2)})},-1)}
  if(d>0||f)for(let i=0;i<9;i++){const u=(s.t*.55+i*.29)%1;if(i<9*Math.max(d,f))put(-6+((i*37)%30)/10,5,()=>{c.translate(u*.8,6*(1-u*u));c.fillStyle='#6b3d22';c.beginPath();c.arc(0,0,.05+.05*((i*7)%3),0,7);c.fill()})}
  const u=f?idz('zle',0,-9,3.2,.6):[0,0];if(po<.1){kon('g1',-6.4+u[0],1.6,f?-1:1,u[1]);kon('g2',-8.6+u[0],.8,f?-1:1,u[1]);P_('beduin',-7.4+u[0],{y:2.4,f:f?-1:1,w:u[1]});if(!q){P_('chamis',-5.0+u[0],{f:f?-1:1,w:u[1],y:.8})}P_('gebhr',-3.9+u[0],{f:f?-1:1,w:u[1],y:.3})}
  const k=q?-1.6:-2.4;P_('kali',k-.4+u[0],{f:f?-1:po>.1?1:1,w:u[1],y:.4,...(po>.1?{sit:0}:{})});P_('mea',k-1.4+u[0],{y:1,f:f?-1:1,w:u[1]});const b=T('bron')>=0,x=idz('bron',-1.0,1.2,3.5,1);P_('nel',(po>.1?-.4:-1.9)+u[0],{f:f?-1:1,w:u[1]});
  if(po>.1)P_('stas',.7,{sit:1,lean:.35,look:-.45,f:-1,cicho:1});else P_('stas',(q?mix(-1.4,.6,p):x[0])+u[0],{f:f?-1:1,w:u[1]||x[1],...(b?{a:[T('bron')>4?1.42:.6,.15],b:[1.2,.45],wA:(a,z)=>F.strzelba(a+.05,z,T('bron')>4?.12:-.5)}:{})})}},
{bg:'s6',ton:'deszcz',sun:[-1.6,.9],shk:.6,amb:[.66,.68,.58],rimc:[.7,.72,.58],haze:[.46,.50,.46],hz:.35,
 r(q,p,d,f){const la=val('lampa',.7),dy=val('dym',.8)*(1-la);E.fog=q?mix(9.5,7.5,p):f?1.8:.35+.4*la;E.rain=q?d*.55:f?1:la*.75;noc(Math.max(q?d*.3:0,la*.86,f*.7));
  if(f&&(s.t*.37%1)<.012){E.flash=.8;graj('grzmot')}
  if(!q&&!f){if(dy>.02){E.S.push([2.0*sk(4.2),by(4.2)+1.5*sk(4.2),.62,dy*1.3]);E.S.push([2.9*sk(4.6),by(4.6)+4.8*sk(4.6),.42,dy]);ogien(1.6,3.4,.7,dy);for(let i=0;i<14;i++){const u=((T('dym')*.35-i*.07)%1+1)%1;if(T('dym')>i*.2)put(2.6,4.3,()=>{c.translate(-6*u*cos(i*.5)*(i%2?1:-.6),1.6+u*(4+i%4)+.3*sin(s.t*5+i));const w=.24*sin(s.t*22+i);F.poly([[0,0],[-.26,.1+w],[-.12,-.02],[0,-.08],[.12,-.02],[.26,.1+w]],'#1a1512')})}}
   if(la>.02){swiatlo(2.9,4.4,4.9,.34,la*1.5,[1,.66,.26]);swiatlo(2.0,4,1.1,.5,la*.9,[1,.55,.2]);iskra(2.9,4.6,4.9,.75,'255,180,80',la);for(let i=-3;i<4;i++)put(2.0+i*.26,4.2,()=>F.line([[0,0],[.1*(i%2),2.2-Math.abs(i)*.3]],.05,'#241a10'))}}
  const X=q?mix(-4.5,-.6,p):-.6,w=q?cl(Math.abs(p-(s.pp||0))*30):0,h=f?{lean:.35,a:[2.2,1.4],b:[1.9,1.4]}:{};if(la<.5||f){P_('mea',X-3.2,{w,...h});P_('kali',f?X+1.4:q?X+1:X+2.0,{w,f:q||f?1:-1,...h});saba(X-1.9,.5,1,w*.5)}else P_('mea',-2.6);P_('nel',X-1.0+la*1.6,{w,...h,...(la>.5?{sit:1,lean:.2}:{})});P_('stas',X+la*.4,{w,...h})}},
{bg:'s7',ton:'noc',sun:[-.05,-.1],shk:-.1,amb:[.10,.12,.18],rimc:[.9,.42,.14],haze:[.04,.05,.08],hz:.4,
 r(q,p,d,f){const sw=val('swit',.45),i=q?cl(.30+.55*p-.28*d):f?Math.max(0,1-T('zle')*.7):1;E.expo=mix(.20,1.05,i);E.sha=.4;if(sw>0){E.expo=mix(E.expo,1.9,sw);E.tint=[1,mix(1,.95,sw),mix(1,1.05,sw)];E.amb=E.amb.map((v,k)=>mix(v,[.55,.46,.44][k],sw));E.fog=mix(.4,1.3,sw);E.fogc=E.fogc.map((v,k)=>mix(v,[.42,.32,.30][k],sw))}ogien(-.3,2.2,1.05,i*(1-.6*sw));
  if(f)for(let k=0;k<7;k++){const a=cl(T('zle')-1.6-k*.35),b=sin(s.t*.8+k*2.1)>.96?0:1;for(const g of[-.09,.09])iskra(-6.5+k*2.1+g+.1*sin(s.t*.5+k),4+k%3,.8+(k%2)*.15,.075,'190,240,120',a*b)}
  const x=q?mix(-6,-3.0,p):f?-2.2:-1.9;if(!q&&!f){for(const[a,b]of[[-6.4,4.6],[-7.6,3.6],[7.6,1.6]])put(a,b,()=>{cien(1);F.blob([[-.9,.02],[-.75,.3],[-.2,.36],[.4,.3],[.85,.22],[1.05,.1],[1,.0]],'#7d6a50');F.oval(.98,.17,.13,.12,'#432818')});if(sw<.5){P_('linde',1.7,{f:-1,sit:1,lean:-.22,y:.6});P_('nasibu',-3.3,{y:1.3,f:1})}else P_('nel',-.6,{sit:1,f:-1,y:.2})}P_('stas',x,{w:q?cl(Math.abs(p-(s.pp||0))*30):0,...(f?{lean:.15}:{})})}},
{bg:'s8',ton:'woda',sun:[-1.3,1.1],shk:.4,amb:[.74,.74,.60],rimc:[1.0,1.0,.72],haze:[.46,.52,.46],hz:.35,wat:1,
 r(q,p,d,f){noc(Math.max(d*.35,f*.6),[.7,.8,1],.5);const b=T('huk'),w=idz('huk',7.3,3.6,4,2.6),wy=val('huk')>0;
  if(!q){const o={ucho:3,siodlo:0};slon(wy?w[0]:7.3,mix(4.6,.8,cl((b-2.6)/4)),-1,wy?w[1]:0,wy?cl((b-6)/2)*.55:f?.0:.5+.4*sin(s.t*.8),o)}
  if((b<0||b<.12)&&s.glaz){put(6.4,3.2,()=>{cien(2.6,.6);c.scale(1,-1);c.drawImage(s.glaz,-3.9,-5.1,7.8,7.8*s.glaz.height/s.glaz.width)})}
  if(b>=0&&b<4){E.flash=Math.max(E.flash,Math.exp(-b*5)*1.6);swiatlo(5.8,3,1.6,1.1,3*Math.exp(-b*3),[1,.6,.25]);for(let i=0;i<34;i++){const a=.4+i*.71%2.4,v=4+(i*13)%6,x=6.2+cos(a)*v*b*(i%2?1:-.4)*.8,z=1.5+sin(a)*v*b-4.9*b*b;if(z>-.2)put(x,2.5,()=>{c.translate(0,Math.max(0,z));c.rotate(b*(3+i%5));const r=.10+.32*((i*.37)%1);F.poly([[-r,0],[-r*.3,r*.8],[r*.7,r*.6],[r,-r*.3],[0,-r*.8]],i%2?'#6d604a':'#4e4534')})}}
  if(b>=0){const a=Math.exp(-b*.33);E.S.push([5.6*sk(3),by(3),.95,2.2*a]);E.S.push([7.4*sk(3),by(3),.8,1.8*a]);E.shake=.02*Math.exp(-b*2.5);for(let i=0;i<0;i++);}
  if(f){for(let i=0;i<0;i++);}
  const mi=T('mina')>=0,ro=idz('mina',-.2,-4.4,2.6,2),x=q?mix(-3.6,1.6,p):f?1.6:ro[0];if(mi&&b<0){const u=cl(T('mina')/14);iskra(mix(1.2,3.6,u),2.4,.12,.28+.08*sin(s.t*40),'255,190,90',1);swiatlo(mix(1.2,3.6,u),2.4,.1,.12,.8,[1,.6,.25])}
  P_('kali',mi?ro[0]-2.6:q?-5:-3.2,{f:mi&&ro[1]?-1:1,w:ro[1],y:.5});const nx=wy?idz('huk',-3.2,1.2,3,5):[mi?ro[0]+1.2-2.2:x-1.1,ro[1]];P_('nel',nx[0],{f:mi&&ro[1]?-1:1,w:q?cl(Math.abs(p-(s.pp||0))*30):nx[1],...(wy&&b>6?{a:[2.0,.2]}:{}),...(f?{look:-.4,lean:.1}:{})});P_('stas',x,{f:mi&&ro[1]?-1:1,w:q?cl(Math.abs(p-(s.pp||0))*30):ro[1]})}},
{bg:'s9',ton:'wiatr',sun:[1.7,.6],shk:-.7,amb:[.98,.84,.66],rimc:[1.5,1.05,.65],haze:[.74,.68,.62],hz:.32,
 r(q,p,d,f){E.fog=.32+d*1.6+f*2.6;noc(Math.max(d*.2,f*.4),[.8,.85,1],.6);const l=T('leci'),m=T('lat')>=0;if(m&&l<0&&!f){put(1.15,-.1,()=>F.latawiec(.1,1.25,.75,s.t*.6))}
  if(l>=0&&!f)for(let i=0;i<3;i++){const u=l-i*1.6;if(u>0){const g=1-Math.exp(-u*.16),x=1.1+g*(9+i*2.4)+.4*sin(u*1.3+i),y=g*46,z=1.4+u*.75*(1-g*.35)+g*13+.25*sin(u*2.1+i);put(x,y,()=>{F.latawiec(0,z,.9,s.t+i);if(u<3&&i==0)F.line([[0,z-.9],[-.6,z-1.6],[-(x-.9),1.4]],.012,'#e9ddc2')})}}
  if(f){const u=T('zle');for(let i=0;i<3;i++){const v=u-i*.7;if(v>0)put(-1+i*2.6+v*.7+.8*sin(v*2+i),4+v*.6,()=>{c.translate(0,Math.max(-1,6.8-v*1.3-v*v*.12));c.rotate(sin(v*3+i)*1.2);F.latawiec(0,0,.9,s.t*2)})}}
  saba(-4.3,.4,1,0);P_('nasibu',-3.2,{y:.7});P_('kali',q?-2.2:-1.9,{y:.3,...(l>0?{a:[2.3,.2]}:{})});P_('nel',-.5,{...(l>0?{a:[2.5,.15],look:.35}:{})});P_('stas',.6,{...(m&&!f?{a:l<0?[1.1,.7]:[2.2,.3],look:l>0?.3:0}:{})})}},
{bg:'s10',ton:'bebny',sun:[-1.5,.35],shk:.75,amb:[.92,.66,.48],rimc:[1.6,.92,.46],haze:[.76,.48,.32],hz:.32,
 r(q,p,d,f){const no=val('noc',.7)*(1-val('krol',1.2)),kr=T('krol')>=0,a=val('aka',2)*(1-val('krol',1));noc(Math.max(d*.3,no*.93,f*.6),[.42,.50,.78],no>.05?.17:.35);const kr2=q?-d*1.3:f?-3.4*cl(T('zle')/2.5):a*1.1;
  if(!kr||true)for(let i=0;i<13;i++){const x=2.9+(i%7)*1.35+(i>6?.6:0)+kr2+(kr?.4:0),y=i>6?2.2:.6,h=q?mix(-1.15,-.05,p-d*.35):f?-1.2:kr||no?-.02:a?-.35:-.05,sit=kr;put(x,y,()=>{cien(.6);F.man(O.woj,{t:s.t+i*1.7,w:f?cl(3-T('zle')):0,sit,lean:a>.1&&!kr?-.12:0,b:[h<-.6?1.35:.95,.35],wB:(X,Y)=>F.wlocznia(X,Y,h+.03*sin(s.t+i)),a:[.7+(kr?.5*Math.max(0,sin(s.t*5)):0),1.1],wA:(X,Y)=>F.tarcza(X+.06,Y,.85)})},-1)}
  if(no>.05){[[4,60,15,0],[-3,70,18,1.1],[9,64,13,2.2],[1,75,20,3.4]].forEach(r=>raca('noc',r[0]*4,r[1],r[2]*2,'255,170,80',r[3],20));for(let i=0;i<9;i++)ogien(8+i*2.4,38+i%3*4,1.6,.35*no)}
  const o={siodlo:1,ucho:2,nel:{...(s.cue.reka!=null?{a:[2.4,.25+.3*sin(s.t*4)]}:{})}},b=f?-1.6*cl(T('zle')/2.5):0;slon(-4.6+b,1.4,1,0,q?.1:a>.1?.9:.25,o);saba(-1.9+b,.9,1,0,{szczek:a>.1&&!kr?1:0});P_('stas',(kr?-1.4:-1.1)+b);P_('kali',(kr?.9:q?0:.3)+b,{f:kr?-1:1,...(kr&&s.kto=='kali'?{a:[2.4,.3]}:{})})}},
{bg:'s11',ton:'noc2',sun:[1.2,1.2],shk:-.5,amb:[.17,.20,.32],rimc:[.42,.5,.75],haze:[.05,.07,.13],hz:.3,
 r(q,p,d,f){const dom=val('dom',.6),wo=T('woda')>=0;E.expo=q?1-.35*d+.12*p:mix(1,.45,f);if(dom>0){E.expo=mix(1,2.3,dom);E.tint=[mix(1,1.55,dom),1,mix(1,.72,dom)];E.amb=E.amb.map((v,k)=>mix(v,[.85,.62,.46][k],dom))}
  raca('raca',.9,.2,8.5);if(f){for(let i=0;i<3;i++){const u=T('zle')-i*1.3;if(u>0&&u<2.2){const z=1+3*sin(Math.min(u,1.6));iskra(.9+u*.3+i*.5,.2,z,.3*(1-u/2.3),'255,150,70',1-u/2.3)}}E.dust=.1*f}
  raca('druga',22,80,30,'150,255,170',.5,18);raca('druga',30,85,34,'255,220,120',2.6,18);
  if(dom<.3){const k=wo?idz('woda',12,4.6,4,.2):[14,0];if(wo){kon('g1',k[0]+1,1.4,-1,k[1]);kon('g2',k[0]+3.4,2.2,-1,k[1]);P_('clary',k[0]-.2,{f:-1,w:k[1],y:.6});P_('glen',k[0]-1.3,{f:-1,w:k[1]})}slon(-5.4,2.2,1,0,wo||T('druga')>1?.9:.0,{siodlo:1,ucho:1});saba(-2.6,.9,1,0,{szczek:s.cue.saba!=null&&!wo?1:0});lezy('kali',-3.6,.1);P_('mea',-4.4,{sit:1,y:.4,f:1});const z=wo?idz('woda',.4,2.0,3,1):[.4,0];P_('nel',z[0]-1.0,{sit:wo?0:1,w:z[1],lean:.12});P_('stas',z[0],{w:z[1],lean:.08,...(T('raca')>=0&&T('raca')<2?{a:[2.7,.1]}:{})})}
  else{P_('rawlison',1.5,{f:-1,a:[1.0,.5],lean:.12});P_('nel',.75,{a:[1.6,.3]});P_('stas',-.9,{f:-1,a:[1.3,.3]});P_('tarkowski',-1.7,{a:[1.1,.4],lean:.08});saba(3.0,.4,-1,0);slon(-5.2,2,1,0,.6,{siodlo:1})}}},
{bg:'s12',ton:'morze',sun:[-.35,.22],shk:.35,amb:[.92,.68,.54],rimc:[1.7,1.0,.52],haze:[.80,.52,.38],hz:.22,
 r(q,p,d,f){const v=val('wiwat',1),m=(i,k)=>s.kto===k||v>.3?{a:[2.55+.0*i,.25+.38*sin(s.t*6+i*1.3)]}:{},n=val('wiwat',.35);noc(n*.8,[.5,.5,.85],.22);
  slon(-4.2,1.2,1,0,.35+.6*v,{siodlo:1,ucho:3});P_('rawlison',5.6,{f:-1,y:1,...m(1,'rawlison')});P_('tarkowski',4.7,{f:-1,y:.6,...m(2,'tarkowski')});P_('clary',7.5,{f:-1,y:1.2,...m(3,'clary')});P_('glen',6.6,{f:-1,y:.7,...m(4,'glen')});P_('mea',2.7,{f:-1,y:.4,...m(5,'mea')});P_('nasibu',3.6,{f:-1,y:.3,...m(6,'nasibu')});P_('kali',1.8,{f:-1,...m(7,'kali')});saba(-1.5,.3,1,0,{szczek:v>.3?1:0});P_('nel',.75,{f:-1,...m(8,'nel')});P_('stas',-.1,{...m(9,'stas')});
  if(v>.1)for(let i=0;i<12;i++)raca('wiwat',-8+((i*47)%17),20+i%4*4,9+(i*7)%7,['255,190,90','255,120,90','150,220,255','190,255,150'][i%4],i*.85,22)}}];
O.kaliopuli={h:1.72,sk:'#c08c66',typ:'szata',sz:'#d8cdb2',szd:'#a69b80',sp:'#665',turban:'#efe6d0',broda:'#6b625a',szal:'#5b86a8',ph:.3};
/* ---------- dźwięk ---------- */
let ac,mas,nb,ch={},cisza=false,osl=0;
function dzwiek(){if(ac){ac.resume();return}try{ac=new AudioContext();mas=ac.createGain();mas.gain.value=cisza?0:.7;mas.connect(ac.destination);nb=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);const d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=.94*b+.06*(Math.random()*2-1);d[i]=b*4}
 for(const[k,f,ty,q]of[['wiatr',340,'lowpass',.6],['deszcz',2600,'highpass',.4],['woda',900,'lowpass',.3],['swierszcz',4300,'bandpass',18]]){const n=ac.createBufferSource();n.buffer=nb;n.loop=true;const l=ac.createBiquadFilter();l.type=ty;l.frequency.value=f;l.Q.value=q;const a=ac.createGain();a.gain.value=0;n.connect(l);l.connect(a);a.connect(mas);n.start(0,Math.random()*3);ch[k]=a.gain}}catch(x){ac=null}}
function szum(f,len,vol,ty='lowpass',o=0){const n=ac.createBufferSource();n.buffer=nb;const l=ac.createBiquadFilter();l.type=ty;l.frequency.value=f;const a=ac.createGain(),t=ac.currentTime+o;a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+len);n.connect(l);l.connect(a);a.connect(mas);n.start(t,Math.random()*2);n.stop(t+len)}
function tonik(f0,f1,len,vol,ty='sawtooth',lf=900,o=0){const n=ac.createOscillator();n.type=ty;const l=ac.createBiquadFilter();l.frequency.value=lf;const a=ac.createGain(),t=ac.currentTime+o;n.frequency.setValueAtTime(f0,t);n.frequency.linearRampToValueAtTime(f1,t+len*.4);n.frequency.linearRampToValueAtTime(f0*.8,t+len);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(vol,t+len*.15);a.gain.linearRampToValueAtTime(0,t+len);n.connect(l);l.connect(a);a.connect(mas);n.start(t);n.stop(t+len)}
let ost={};function graj(n){if(!ac||cisza)return;const t=ac.currentTime;if(t-(ost[n]||-9)<.4)return;ost[n]=t;({huk:()=>{szum(180,3.2,3);szum(900,.5,1.5)},grzmot:()=>szum(130,3.5,2.4),strzal:()=>{szum(2400,.18,2.4);szum(420,1.4,1.4);szum(420,1.2,.5,'lowpass',.5)},rac:()=>{szum(700,.5,.8);szum(3000,.7,.25,'highpass',.1)},syk:()=>szum(3000,1.4,.35,'highpass'),trab:()=>{tonik(330,620,1.3,.16,'sawtooth',1500);tonik(334,628,1.3,.12,'square',1300)},ryk:()=>{tonik(75,115,1.8,.5,'sawtooth',420);szum(380,1.6,.9)},hau:()=>{tonik(220,330,.16,.3,'sawtooth',900);tonik(220,320,.16,.3,'sawtooth',900,.28)},beben:()=>{for(let i=0;i<6;i++)tonik(95,60,.3,.55,'sine',400,i*.28)},gwizd:()=>{tonik(740,760,1.2,.10,'square',2400);tonik(590,600,1.2,.10,'square',2400)},brama:()=>szum(1200,.35,.8),dobrze:()=>{tonik(523,523,.22,.12,'sine',3000);tonik(784,784,.4,.12,'sine',3000,.12)},zle:()=>{tonik(196,185,.5,.16,'triangle',900)}})[n]?.()}
/* ---------- pętla ---------- */
function klatka(ms){requestAnimationFrame(klatka);let dt=Math.min((ms-last)/1000,.05)||0;const raw=ms-last;last=ms;if(!on||!s||!s.gotowe)return;
 nf++;if(nf>25&&raw<400){slow=slow*.95+raw*.05;if(slow>32&&scale>.5&&nf%40==0){scale*=.8;size()}}
 s.t+=dt*(calm?.5:1);s.pp=s.p;s.p+=(s.cp-s.p)*(1-Math.exp(-dt*1.3));s.d+=(s.cd-s.d)*(1-Math.exp(-dt*1.6));s.f+=(s.cf-s.f)*(1-Math.exp(-dt*1.4));
 const D=SC[s.i],asp=W/H;E={expo:1,tint:[1,1,1],fog:D.hz,fogc:[...D.haze],amb:[...D.amb],rimc:[...D.rimc],rain:0,flash:0,dust:0,sha:.8,L:[],S:[],shake:0};pos={};
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);e2.setTransform(1,0,0,1,0,0);e2.clearRect(0,0,W,H);const w0=W,h0=H;
 /* świecące elementy rysuję na mniejszym płótnie */
 const oput=e2.setTransform.bind(e2);D.r(s.q,s.p,s.d,s.f,oput);E.flash+=s.bl;s.bl*=Math.exp(-dt*5);
 const zm=Math.max(asp/1.7778,1),z=s.kto&&pos[s.kto]?pos[s.kto]:null;let tz=1.12,tx=0,ty=-.03;const waski=asp<1;
 if(s.q){tz=1.32;const a=pos.stas||[0,0];tx=a[0]*.148*.5;ty=-.22}else if(s.f>.02){tz=waski?1.1:1.16;ty=-.06;if(waski&&pos.stas)tx=pos.stas[0]*.1}else if(z){tz=z[2]>2.2?1.45:2.0;tx=z[0]*sk(z[1])-(waski?0:.22/tz*asp*.5);ty=by(z[1])+z[2]*sk(z[1])*.62-(waski?.40:.20)/tz}else if(waski)tx=(D.fx||0);if(!s.q&&!s.f)for(const n in SZER)if(T(n)>=0&&T(n)<SZER[n][0]){tz=SZER[n][1];tx=SZER[n][2]*.148;ty=SZER[n][3]||-.04}if(s.ujecie){const u=s.ujecie;tx=u[0]*.148;tz=u[1];ty=-.05}
 tz=Math.max(tz,zm*1.02);const lx=1.7778-asp/tz,ly=1-1/tz;tx=cl(tx,-lx,lx);ty=cl(ty,-ly,ly);if(s.nowa){Object.assign(s.cam,{x:tx,y:ty,z:tz});s.nowa=0}const k=1-Math.exp(-dt*(calm?9:1.7));s.cam.z+=(tz-s.cam.z)*k;s.cam.x+=(tx-s.cam.x)*k;s.cam.y+=(ty-s.cam.y)*k;const mx=1.7778-asp/s.cam.z,my=1-1/s.cam.z;s.cam.x=cl(s.cam.x,-mx,mx);s.cam.y=cl(s.cam.y,-my,my);
 gl.viewport(0,0,W,H);gl.useProgram(P);const T2=(n,k,cv)=>{gl.activeTexture(33984+n);gl.bindTexture(3553,tex[k]);if(cv){gl.pixelStorei(37440,1);gl.pixelStorei(37441,1);gl.texImage2D(3553,0,6408,6408,5121,cv)}gl.uniform1i(U[k],n)};T2(0,'A');T2(1,'Z');T2(2,'C',fc);T2(3,'G',gc);
 const f1=(n,v)=>gl.uniform1f(U[n],v),f3=(n,v)=>gl.uniform3fv(U[n],v);f1('asp',asp);f1('t',s.t);f1('expo',E.expo);f1('fog',E.fog);f1('rain',E.rain);f1('flash',calm?0:E.flash);f1('dust',E.dust);f1('sha',E.sha);f1('shk',D.shk);f1('bl',cl((s.cam.z-1.25)*1.6));f1('wat',D.wat||0);const sh=calm?0:E.shake;f3('cam',[s.cam.x+sh*sin(s.t*61),s.cam.y+sh*sin(s.t*73),s.cam.z]);f3('tint',E.tint);f3('fogc',E.fogc);f3('amb',E.amb);f3('rimc',E.rimc);gl.uniform2fv(U.sun,D.sun);
 const L=new Float32Array(16),K=new Float32Array(12),S=new Float32Array(8);E.L.sort((a,b)=>b[3]-a[3]).slice(0,4).forEach((l,i)=>{L.set(l.slice(0,4),i*4);K.set(l.slice(4),i*3)});for(let i=0;i<4;i++)if(!L[i*4+2])L[i*4+2]=1;E.S.slice(-2).forEach((q,i)=>S.set(q,i*4));gl.uniform4fv(U.L,L);gl.uniform3fv(U.K,K);gl.uniform4fv(U.sm,S);gl.drawArrays(4,0,3);
 if(ac&&ch.wiatr){const t=ac.currentTime,n=D.ton;ch.wiatr.setTargetAtTime(({wiatr:.35,deszcz:.2,noc2:.16}[n]||.07)*(.7+.3*sin(s.t*.6))+E.dust*.5,t,.4);ch.deszcz.setTargetAtTime(E.rain*.8,t,.4);ch.woda.setTargetAtTime(n=='woda'?.5:n=='morze'?.28*(1+sin(s.t*.8)):0,t,.4);ch.swierszcz.setTargetAtTime(n=='noc'?.5*(.5+.5*sin(s.t*21)):0,t,.05)}}
/* płótno świateł ma połowę rozdzielczości: skaluję przekształcenia */
{const o=e2.setTransform.bind(e2);e2.setTransform=(a,b,d,f,x,y)=>o(a/2,b/2,d/2,f/2,x/2,y/2)}
const SZER={raca:[6,1.12,1,0],huk:[5.5,1.15,1.5],leci:[99,1.12,1.5,.05],rusza:[99,1.3,0,.0],dym:[4.5,1.25,1.5,.05],lampa:[99,1.35,1.5,.05],noc:[99,1.12,1],lew:[4,1.35,3,.1],bron:[99,1.5,2.6,.05],woda:[5,1.35,3],jada:[5,1.2,0]};
const ZN={huk:'huk',strzal:'strzal',raca:'syk',druga:'rac',aka:'trab',noc:'grzmot',lew:'ryk',saba:'hau',krol:'beben',rusza:'gwizd',wiwat:'trab',kingo:'trab'};
return{init,dzwiek,graj,
 wycisz(v){cisza=v;if(mas)mas.gain.value=v?0:.7},przycisz(v){if(mas&&!cisza)mas.gain.setTargetAtTime(v?.22:.7,ac.currentTime,.15)},
 stop(){on=false;if(ac)for(const k in ch)ch[k].setTargetAtTime(0,ac.currentTime,.2)},
 laduj:i=>{const D=SC[i];if(D){obraz(D.bg+'.webp');obraz(D.bg+'z.png');if(D.bg=='s8')obraz('glaz.webp')}},
 async start(i,q){const D=SC[i];if(!gl||!D)return;on=true;const n={i,q,t:0,p:0,d:0,f:0,cp:0,cd:0,cf:0,bl:0,cue:{},kto:null,cam:{x:0,y:0,z:1.2},nowa:1,pp:0,gotowe:false};s=n;size();cvs.style.opacity=0;const[a,z,g]=await Promise.all([obraz(D.bg+'.webp'),obraz(D.bg+'z.png'),D.bg=='s8'?obraz('glaz.webp'):null]);if(s!==n||!a||!z)return;wgraj('A',a);wgraj('Z',z);n.glaz=g;n.gotowe=true;cvs.style.opacity=1},
 stan(p,d){if(s){s.cp=p;s.cd=d}},rozmowa(){if(s){s.q=false;s.cd=0;s.d=0;s.cue={}}},
 kwestia(kto,cue,ile){if(!s)return;s.kto=kto;for(const k of cue||[])if(s.cue[k]==null){s.cue[k]=s.t;if(k=='strzal')s.bl=1.6;if(ZN[k])graj(ZN[k])}},
 zeruj(){if(s)s.cue={}},porazka(){if(s){s.q=false;s.kto=null;s.cue={zle:s.t};s.cf=1;graj('zle')}},
 dbg:()=>s}})();
