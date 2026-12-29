// Łączy gry 3D z własnym menu (kapibary, pingwinki, kry, Lodowy Połów) z platformą:
// pomoc zatrzymuje grę, przyciski w menu, pad. Wczytywać po grze, a help.js przed grą.
(()=>{
const $=i=>document.getElementById(i),panel=$('panel'),hud=$('hud'),go=$('go'),hb=$('hb');
const css=document.createElement('style');css.textContent=`#hud #hb{position:static;translate:none;flex:none;width:44px;justify-content:center;border:0;background:#7b3ff2;color:#fff;font:900 22px sans-serif}
#rynek{display:flex;gap:8px;margin-top:10px}#rynek>*{flex:1;display:flex;align-items:center;justify-content:center;min-height:44px;padding:4px 8px;border-radius:14px;background:#7b3ff2;color:#fff;font-weight:700;font-size:15px;text-align:center;text-decoration:none}
@media(max-width:480px){#hud #hb{display:none!important}}`;document.head.append(css);
const row=document.createElement('div');row.id='rynek';row.innerHTML='<button>Jak grać</button><a href="../index.html">Rynek Graczy</a>';
row.firstChild.onclick=e=>{e.currentTarget.blur();showHelp(helpKey)};go.after(row);
if(hb)hud.insertBefore(hb,$('muz')||$('mute'));
// pomoc: zdarzenie blur pauzuje grę solo, a we dwoje tylko puszcza klawisze
let resume=false;
window.onHelp=open=>{if(open){const w=panel.hidden&&!hud.hidden;dispatchEvent(new Event('blur'));resume=w&&!panel.hidden}else if(resume){resume=false;go.click()}};
addEventListener('keydown',e=>{if(window.paused&&e.code!='KeyH'&&e.code!='Escape')e.stopImmediatePropagation()},true);
// pad: udaje klawisze
const key=(t,code)=>dispatchEvent(new KeyboardEvent(t,{code,cancelable:true})),old={};
const MAP={ArrowLeft:p=>p.axes[0]<-.35||p.buttons[14]?.pressed,ArrowRight:p=>p.axes[0]>.35||p.buttons[15]?.pressed,
ArrowUp:p=>p.axes[1]<-.45||p.buttons[12]?.pressed||p.buttons[7]?.pressed,ArrowDown:p=>p.axes[1]>.6||p.buttons[13]?.pressed||p.buttons[6]?.pressed,
Space:p=>p.buttons[0]?.pressed,KeyE:p=>p.buttons[1]?.pressed||p.buttons[2]?.pressed,KeyP:p=>p.buttons[8]?.pressed};
setInterval(()=>{const P=[...(navigator.getGamepads?.()||[])].filter(p=>p);
for(const c in MAP){const n=P.some(MAP[c]),was=old[c];old[c]=n;if(!!n==!!was)continue;if(!n){key('keyup',c);continue}if(window.paused)continue;
if(panel.hidden||c=='KeyP'){key('keydown',c);continue}
if(c=='Space'&&!go.disabled)go.click();
const L=[...$('levels').querySelectorAll('button:not(:disabled)')],i=L.findIndex(b=>b.getAttribute('aria-pressed')=='true');
if(c=='ArrowLeft'||c=='ArrowRight')L[i+(c=='ArrowLeft'?-1:1)]?.click()}},30);
})();
