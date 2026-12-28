/* 틈새 오락실 · 게임 중 이모티콘 · 빠른 말 · 짧은 채팅 (방 사람에게만 · 저장 안 함)
   쓰는 법: TALK.mount({send:p=>…, me:()=>({id,nick}), active:()=>bool, anchor:id=>Element|null, bots:()=>[{id,nick}], pos:"bottom"|"top"})
            받은 메시지는 TALK.recv(p) (p.k === "emo" | "chat") */
(function(){
  "use strict";
  var EMOS=["👍","😂","😱","🔥","🤔","😈","👏","🙏"];
  var QUICK=["잘 부탁해요","좋은 수네요 👏","어렵다 🤔","빨리요 ⏱","GG","한 판 더? 🔁"];
  var REPLY={"👍":["👍","😈"],"😂":["😂","😈"],"😱":["😂","🤔"],"🔥":["🔥","😈"],"🤔":["🤔","😈"],"😈":["😱","😈"],"👏":["👏","🙏"],"🙏":["👍","🙏"]};
  var NG=/(시발|씨발|ㅅㅂ|ㅆㅂ|병신|ㅂㅅ|좆|존나|섹스|자지|보지|창녀|fuck|shit|bitch|sex|porn)/gi;
  function clean(s){return String(s||"").replace(/[<>`]/g,"").replace(/\s+/g," ").trim().slice(0,40).replace(NG,function(m){return "*".repeat(m.length)}).replace(/https?:\S+|www\.\S+/gi,"***").replace(/\d[\d\s-]{6,}\d/g,"***")}
  function T(s){try{return window.trS?window.trS(s):s}catch(e){return s}}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  var O=null,fab,sheet,fx,lastE=0,lastC=0,botT=0,seen={};
  var css=".tk-fab{position:fixed;right:14px;z-index:60;width:48px;height:48px;border-radius:50%;border:0;background:#2C2550;color:#fff;font-size:22px;box-shadow:0 6px 18px rgba(0,0,0,.35);display:none;align-items:center;justify-content:center;cursor:pointer}.tk-fab.on{display:flex}.tk-fab.b{bottom:calc(16px + env(safe-area-inset-bottom))}.tk-fab.t{top:calc(58px + env(safe-area-inset-top))}.tk-fab.m{left:50%;transform:translateX(-50%);bottom:calc(40px + env(safe-area-inset-bottom));width:44px;height:44px;font-size:20px;background:rgba(44,37,80,.85)}.tk-fab.n{display:none!important}"+
  ".tk-sh{position:fixed;left:50%;transform:translateX(-50%);z-index:61;width:min(440px,calc(100% - 24px));background:#211C3D;color:#fff;border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:10px;box-shadow:0 14px 40px rgba(0,0,0,.45);display:none}.tk-sh.on{display:block}.tk-sh.b{bottom:calc(72px + env(safe-area-inset-bottom))}.tk-sh.t{top:calc(112px + env(safe-area-inset-top))}.tk-sh.m{bottom:calc(96px + env(safe-area-inset-bottom))}.tk-sh.n{top:calc(56px + env(safe-area-inset-top))}"+
  ".tk-em{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.tk-em button{height:42px;border-radius:12px;border:0;background:rgba(255,255,255,.08);font-size:22px;cursor:pointer}.tk-em button:active{transform:scale(.9)}"+
  ".tk-q{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.tk-q button{border:1px solid rgba(255,255,255,.16);background:transparent;color:#fff;border-radius:999px;padding:6px 11px;font-size:13px;font-weight:700;cursor:pointer;min-height:34px}"+
  ".tk-f{display:flex;gap:6px}.tk-f input{flex:1;min-width:0;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.25);color:#fff;padding:0 12px;font-size:15px}.tk-f button{height:40px;border-radius:12px;border:0;background:#7B5CFF;color:#fff;font-weight:800;padding:0 14px;cursor:pointer}.tk-n{font-size:11.5px;opacity:.6;margin:6px 2px 0;text-align:center}.tk-g{display:block;margin:4px auto 0;min-height:40px;padding:0 14px;border:0;background:transparent;color:#fff;font:inherit;font-size:13px;font-weight:800;text-decoration:underline;text-underline-offset:3px;cursor:pointer}"+
  ".tk-x{position:fixed;inset:0;pointer-events:none;z-index:70}.tk-e{position:fixed;font-size:34px;animation:tkUp 1.6s ease-out forwards;transform:translate(-50%,0)}.tk-e i{display:block;font-style:normal;font-size:11px;font-weight:800;color:#fff;background:rgba(0,0,0,.55);border-radius:999px;padding:1px 7px;text-align:center;margin-top:-4px;white-space:nowrap}@keyframes tkUp{0%{opacity:0;transform:translate(-50%,10px) scale(.6)}15%{opacity:1;transform:translate(-50%,-6px) scale(1.15)}100%{opacity:0;transform:translate(-50%,-70px) scale(1)}}"+
  ".tk-b{position:fixed;transform:translateX(-50%);max-width:min(260px,80vw);background:#fff;color:#1B1630;border-radius:14px;padding:7px 12px;font-size:14px;font-weight:700;line-height:1.4;box-shadow:0 8px 22px rgba(0,0,0,.3);word-break:keep-all;animation:tkB 3.6s ease forwards}.tk-b small{display:block;font-size:11px;color:#6A6480;font-weight:800}@keyframes tkB{0%{opacity:0;margin-top:8px}8%{opacity:1;margin-top:0}85%{opacity:1}100%{opacity:0}}";
  function build(){if(fab)return;var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
    fab=document.createElement("button");fab.type="button";fab.className="tk-fab";fab.setAttribute("aria-label",T("이모티콘 · 채팅"));fab.textContent="💬";document.body.appendChild(fab);
    sheet=document.createElement("div");sheet.className="tk-sh";document.body.appendChild(sheet);
    fx=document.createElement("div");fx.className="tk-x";document.body.appendChild(fx);
    fab.onclick=function(){toggle()};
    document.addEventListener("pointerdown",function(e){if(sheet.classList.contains("on")&&!sheet.contains(e.target)&&e.target!==fab)toggle(false)},true);
  }
  function drawSheet(){sheet.innerHTML='<div class="tk-em">'+EMOS.map(function(e){return'<button type="button" data-tke="'+e+'">'+e+'</button>'}).join("")+'</div><div class="tk-q">'+QUICK.map(function(q){return'<button type="button" data-tkq="'+esc(q)+'">'+esc(T(q))+'</button>'}).join("")+'</div><form class="tk-f"><input maxlength="40" autocomplete="off" placeholder="'+esc(T("짧은 말 (40자)"))+'"><button>'+esc(T("보내기"))+'</button></form><p class="tk-n">'+esc(T("이 방 사람에게만 보여요 · 저장되지 않아요"))+'</p>'+(window.GUARD?'<button type="button" class="tk-g">'+esc(GUARD.label)+'</button>':'');var gb=sheet.querySelector(".tk-g");if(gb)gb.onclick=function(){toggle(false);GUARD.open((location.pathname.split("/")[1]||"room"))};
    sheet.querySelectorAll("[data-tke]").forEach(function(b){b.onclick=function(){emo(b.dataset.tke)}});
    sheet.querySelectorAll("[data-tkq]").forEach(function(b){b.onclick=function(){say(b.dataset.tkq);toggle(false)}});
    var f=sheet.querySelector("form"),i=f.querySelector("input");f.onsubmit=function(e){e.preventDefault();var v=i.value;if(!v.trim())return;toggle(false);window.GUARD?GUARD.agree(function(){say(v)}):say(v)}}
  function toggle(v){var on=v==null?!sheet.classList.contains("on"):v;if(on)drawSheet();sheet.classList.toggle("on",on)}
  function pos(id){var el=O&&O.anchor?O.anchor(id):null;if(el){var r=el.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<innerHeight)return{x:r.left+r.width/2,y:r.top+r.height/2,tag:false}}return{x:innerWidth/2,y:Math.min(150,innerHeight*.25),tag:true}}
  function nickOf(id){try{var m=O.me();if(m.id===id)return m.nick;var b=(O.bots&&O.bots()||[]).find(function(x){return x.id===id});return b?b.nick:(seen[id]||"")}catch(e){return ""}}
  function fly(id,e,nick){if(EMOS.indexOf(e)<0||!fx)return;while(fx.children.length>12)fx.firstChild.remove();var p=pos(id),s=document.createElement("span");s.className="tk-e";s.style.left=Math.round(p.x+Math.random()*16-8)+"px";s.style.top=Math.round(p.y-20)+"px";s.innerHTML=e+(p.tag&&nick?"<i>"+esc(nick)+"</i>":"");fx.appendChild(s);setTimeout(function(){s.remove()},1700)}
  function bubble(id,nick,txt){if(!fx)return;var old=fx.querySelector('[data-tkb="'+id+'"]');if(old)old.remove();var p=pos(id),b=document.createElement("div");b.className="tk-b";b.dataset.tkb=id;b.style.left=Math.round(Math.max(90,Math.min(innerWidth-90,p.x)))+"px";b.style.top=Math.round(p.y+(p.tag?0:24))+"px";b.innerHTML="<small>"+esc(nick||"")+"</small>"+esc(txt);fx.appendChild(b);setTimeout(function(){b.remove()},3700)}
  function emo(e){var n=Date.now();if(n-lastE<350)return;lastE=n;var m=O.me();fly(m.id,e,m.nick);O.send({k:"emo",id:m.id,e:e,n:m.nick});botReply(e)}
  function say(s){s=clean(s);if(!s)return;var n=Date.now();if(n-lastC<1200)return;lastC=n;var m=O.me();bubble(m.id,m.nick,s);O.send({k:"chat",id:m.id,n:m.nick,s:s});if(/한 판 더|GG|잘 부탁/.test(s))botReply("👍")}
  function botReply(e){var bs=O&&O.bots?O.bots():[];if(!bs.length)return;var n=Date.now();if(n<botT||Math.random()>.65)return;botT=n+1500;var b=bs[Math.floor(Math.random()*bs.length)],r=REPLY[e]||EMOS;setTimeout(function(){fly(b.id,r[Math.floor(Math.random()*r.length)],b.nick)},500+Math.random()*900)}
  window.TALK={
    mount:function(o){O=o;build();TALK.sync()},
    toggle:function(){if(sheet)toggle()},
    sync:function(){if(!O||!fab)return;var on=false,ps="bottom";try{on=!!O.active();ps=typeof O.pos==="function"?O.pos():(O.pos||"bottom")}catch(e){}var c={top:"t",mid:"m",none:"n"}[ps]||"b";if(fab.dataset.p!==c){fab.dataset.p=c;fab.className="tk-fab "+c;sheet.className="tk-sh "+c}fab.classList.toggle("on",on);if(!on)sheet.classList.remove("on")},
    recv:function(p){if(!p||!O||window.GUARD&&GUARD.blocked(p.id)&&(p.k!=="chat"||(GUARD.note(p.id,clean(p.n).slice(0,8),clean(p.s)),true)))return;if(p.n)seen[p.id]=clean(p.n).slice(0,8);if(p.k==="emo")fly(p.id,p.e,seen[p.id]);if(p.k==="chat"){var s=clean(p.s);if(s&&window.GUARD)GUARD.note(p.id,seen[p.id],s);if(s)bubble(p.id,seen[p.id]||"",s)}}
  };
})();
