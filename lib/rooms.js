/* 틈새 오락실 — 방 목록 · 방 만들기 · 비밀번호 방 (여럿이 하는 페이지 공용)
   window.ROOMS = { key, title, create, ask, list, badge }
   서버 변경 없음: 목록은 각 페이지의 전 세계 대기실(presence)에 실린 방 정보를 그린다. */
(function(){
  "use strict";
  var KO=function(){return /^ko/i.test(document.documentElement.lang||"ko")};
  var T=function(ko,en){return KO()?ko:en};
  var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
  var NG=/씨발|시발|ㅅㅂ|병신|ㅂㅅ|좆|존나|개새|새끼|지랄|fuck|shit|bitch|cunt|nigg/gi;
  var IC={
    lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    door:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 20V5.5A1.5 1.5 0 0 1 7.5 4h9A1.5 1.5 0 0 1 18 5.5V20"/><path d="M4 20h16"/><path d="M14.5 12.5v.01"/></svg>',
    globe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/></svg>'
  };
  function css(){
    if(document.getElementById("rk-css"))return;
    var st=document.createElement("style");st.id="rk-css";
    st.textContent=
    ".rk{margin-top:16px;word-break:keep-all}.rk.busy{opacity:.55;pointer-events:none}"+
    ".rk-h{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 2px 8px}.rk-h b{font-size:15.5px}.rk-h small{font-size:12px;opacity:.7}"+
    ".rk-l{display:grid;gap:8px}"+
    ".rk-r{display:flex;align-items:center;gap:10px;width:100%;min-height:62px;padding:10px 12px;border:0;border-radius:16px;background:#fff;color:#1A1A22;font:inherit;text-align:left;cursor:pointer;box-shadow:0 8px 24px rgba(10,10,30,.14);transition:transform .12s}"+
    ".rk-r:active{transform:scale(.985)}"+
    ".rk-i{flex:0 0 38px;height:38px;border-radius:12px;display:grid;place-items:center;background:#F1EDFF;color:#5B3FD9}.rk-r.lk .rk-i{background:#FFF3D6;color:#9A6A00}.rk-i svg{width:19px;height:19px}"+
    ".rk-t{flex:1;min-width:0}.rk-t b{display:block;font-size:14.5px;line-height:1.35;overflow-wrap:anywhere}.rk-t small{display:block;font-size:12px;color:#6B6880;line-height:1.4;margin-top:1px}"+
    ".rk-n{flex:0 0 auto;text-align:right}.rk-p{display:flex;gap:3px;justify-content:flex-end}.rk-p i{width:7px;height:7px;border-radius:50%;background:#E4E1EE}.rk-p i.f{background:#5B3FD9}.rk-n em{display:block;font-style:normal;font-size:11.5px;color:#6B6880;margin-top:4px;font-variant-numeric:tabular-nums}"+
    ".rk-e{margin:0;padding:14px;border-radius:16px;border:1.5px dashed rgba(140,130,200,.4);text-align:center;font-size:13.5px;line-height:1.5;opacity:.8}.rk-e small{display:block;font-size:12px}"+
    ".rk-b{text-align:center;margin:8px 0 10px;word-break:keep-all}.rk-b b{display:block;font-size:19px;line-height:1.35;overflow-wrap:anywhere}.rk-b span{display:inline-flex;align-items:center;gap:5px;margin-top:6px;padding:4px 10px;border-radius:999px;background:rgba(140,120,255,.18);font-size:12.5px;font-weight:700}.rk-b span.lk{background:#FFF3D6;color:#8A5E00}.rk-b svg{width:14px;height:14px}"+
    ".rk-s{position:fixed;inset:0;z-index:90;background:#0009;display:flex;align-items:flex-end;justify-content:center}"+
    ".rk-s .sb{width:min(480px,100%);background:#fff;color:#1A1A22;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));font-family:'Noto Sans KR',system-ui,sans-serif;word-break:keep-all;text-align:left}"+
    ".rk-s h3{margin:0 0 4px;font-size:18px}.rk-s p{margin:0 0 14px;color:#666;font-size:13.5px;line-height:1.5}"+
    ".rk-s label{display:block;font-size:12.5px;color:#666;margin:0 0 6px;font-weight:700}"+
    ".rk-s input{width:100%;box-sizing:border-box;min-height:50px;border-radius:14px;border:1.5px solid #D9D6E4;background:#fff;color:#1A1A22;font:inherit;font-size:17px;font-weight:700;text-align:center;padding:0 12px;outline:0}.rk-s input:focus{border-color:#5B3FD9}"+
    ".rk-s input.pw:not(:placeholder-shown){letter-spacing:.3em}"+
    ".rk-o{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0 4px}"+
    ".rk-o button{border:1.5px solid #E4E1EE;background:#fff;border-radius:14px;padding:10px 4px;font:inherit;cursor:pointer;min-height:68px;color:#1A1A22}"+
    ".rk-o button b{display:block;font-size:14px}.rk-o button small{display:block;font-size:11.5px;color:#777;line-height:1.35;margin-top:3px}"+
    ".rk-o button.on{border-color:#5B3FD9;background:#F1EDFF}.rk-o button.on b{color:#5B3FD9}"+
    ".rk-pw{margin-top:12px}"+
    ".rk-s .go,.rk-s .cl{margin-top:14px;width:100%;min-height:50px;border-radius:14px;border:0;font:inherit;font-weight:800;font-size:15.5px;cursor:pointer}.rk-s .go{background:#1A1A22;color:#fff}.rk-s .cl{margin-top:8px;background:#F1F1F4;color:#333}"+
    ".rk-m{margin:8px 0 0;color:#C0392B;font-size:13px;font-weight:700;min-height:18px;text-align:center}";
    document.head.appendChild(st);
  }
  function key(code,pw){var h=2166136261,g=5381,t=String(code).toUpperCase()+":"+pw;for(var i=0;i<t.length;i++){var c=t.charCodeAt(i);h=Math.imul(h^c,16777619);g=Math.imul(g,33)^c}return((h>>>0).toString(36)+(g>>>0).toString(36)).slice(0,10)}
  function title(t){return String(t||"").replace(/[<>"'`]/g,"").replace(NG,"").replace(/\s+/g," ").trim().slice(0,14)}
  function name(r){var hn=r.hn||T("손님","Guest");return r.ti||(r.q?T("전 세계 빠른 방","Quick world room"):T(hn+"님의 방",hn+"’s room"))}
  function sheet(html){css();var w=document.createElement("div");w.className="rk-s";w.innerHTML='<div class="sb" role="dialog" aria-modal="true">'+html+"</div>";document.body.appendChild(w);return w}
  function digits(i){i.addEventListener("input",function(){i.value=i.value.replace(/\D/g,"").slice(0,4)})}
  function create(nick,cb){
    var vis="open";try{var v=localStorage.getItem("rooms.vis");if(/^(open|lock|link)$/.test(v||""))vis=v}catch(e){}
    var w=sheet("<h3>"+T("방 만들기","Make a room")+"</h3><p>"+T("방을 열고 친구를 부르거나, 목록에서 사람을 기다려요","Open a room and invite friends, or wait for people from the list")+"</p>"+
      "<label>"+T("방 이름","Room name")+'</label><input class="ti" maxlength="14" autocomplete="off" value="'+esc(T(nick+"님의 방",nick+"’s room"))+'">'+
      '<div class="rk-o"><button type="button" data-v="open"><b>'+T("누구나","Anyone")+"</b><small>"+T("방 목록에 보여요","Shown in the list")+'</small></button><button type="button" data-v="lock"><b>'+T("비밀번호","Password")+"</b><small>"+T("아는 사람만 들어와요","Only those who know it")+'</small></button><button type="button" data-v="link"><b>'+T("링크로만","Link only")+"</b><small>"+T("목록에 안 보여요","Hidden from the list")+"</small></button></div>"+
      '<div class="rk-pw"><label>'+T("비밀번호","Password")+'</label><input class="pw" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="'+T("숫자 4자리","4 digits")+'"></div><div class="rk-m"></div>'+
      '<button type="button" class="go" data-s="ok">'+T("방 만들기","Make a room")+'</button><button type="button" class="cl" data-s="x">'+T("닫기","Close")+"</button>");
    var ti=w.querySelector(".ti"),pi=w.querySelector(".pw"),sp=w.querySelector(".rk-pw"),msg=w.querySelector(".rk-m");digits(pi);
    function set(v){vis=v;[].forEach.call(w.querySelectorAll(".rk-o button"),function(b){b.classList.toggle("on",b.dataset.v===v)});sp.hidden=v!=="lock";msg.textContent="";if(v==="lock")setTimeout(function(){pi.focus()},40)}
    set(vis);
    function done(o){w.remove();cb(o)}
    w.addEventListener("click",function(e){if(e.target===w)return done(null);var o=e.target.closest("[data-v]");if(o)return set(o.dataset.v);var b=e.target.closest("[data-s]");if(!b)return;if(b.dataset.s!=="ok")return done(null);
      if(vis==="lock"&&pi.value.length!==4){msg.textContent=T("비밀번호 숫자 4자리를 넣어 주세요","Enter a 4-digit password");pi.focus();return}
      try{localStorage.setItem("rooms.vis",vis)}catch(x){}done({title:title(ti.value),vis:vis,pw:vis==="lock"?pi.value:""})});
  }
  function ask(r,cb,wrong){
    var w=sheet("<h3>"+T("비밀번호 방","Password room")+"</h3><p>"+esc(name(r))+'</p><input class="pw" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="'+T("숫자 4자리","4 digits")+'"><div class="rk-m">'+(wrong?T("비밀번호가 맞지 않아요","Wrong password"):"")+'</div><button type="button" class="go" data-s="ok">'+T("들어가기","Join")+'</button><button type="button" class="cl" data-s="x">'+T("닫기","Close")+"</button>");
    var i=w.querySelector(".pw"),msg=w.querySelector(".rk-m");digits(i);setTimeout(function(){i.focus()},50);
    function ok(){if(i.value.length!==4){msg.textContent=T("비밀번호 숫자 4자리를 넣어 주세요","Enter a 4-digit password");return}var v=i.value;w.remove();cb(v)}
    i.addEventListener("keydown",function(e){if(e.key==="Enter")ok()});
    w.addEventListener("click",function(e){if(e.target===w){w.remove();return cb(null)}var b=e.target.closest("[data-s]");if(!b)return;if(b.dataset.s==="ok")ok();else{w.remove();cb(null)}});
  }
  /* el: 목록을 그릴 칸 · rooms: [{room,ti,hn,n,lk,st,q}] · o: {max, pick(room객체)} */
  function list(el,rooms,o){
    if(!el)return;css();o=o||{};var max=o.max||6,L=(rooms||[]).slice(0,12);el.classList.add("rk");
    var h='<div class="rk-h"><b>'+T("열린 방","Open rooms")+"</b><small>"+(L.length?T(L.length+"개 · 눌러서 들어가요",L.length+" · tap to join"):T("골라서 들어가는 방 목록","Pick a room and jump in"))+"</small></div>";
    if(!L.length)h+='<p class="rk-e">'+T("지금 열린 방이 없어요","No open rooms right now")+"<small>"+T("방을 만들면 여기에 보여요","Make one and it shows up here")+"</small></p>";
    else{h+='<div class="rk-l">';L.forEach(function(r,ix){var n=Math.max(1,Math.min(max,r.n|0)),pp="";for(var i=0;i<max;i++)pp+="<i"+(i<n?' class="f"':"")+"></i>";
      h+='<button type="button" class="rk-r'+(r.lk?" lk":"")+'" data-ix="'+ix+'"><span class="rk-i">'+(r.lk?IC.lock:r.q?IC.globe:IC.door)+'</span><span class="rk-t"><b>'+esc(name(r))+"</b><small>"+(r.lk?T("비밀번호 방 · ","Password · "):"")+(r.st?T("게임 중 · 끝나면 바로 들어가요","In game · you join when it ends"):T("대기 중","Waiting"))+'</small></span><span class="rk-n"><span class="rk-p">'+pp+"</span><em>"+n+"/"+max+"</em></span></button>"});h+="</div>"}
    el.innerHTML=h;el.onclick=function(e){var b=e.target.closest("[data-ix]");if(b&&o.pick)o.pick(L[+b.dataset.ix])};
  }
  /* 대기실 머리: 방 이름 + 공개 범위 */
  function badge(r){css();if(!r||(!r.title&&!r.vis))return"";return'<div class="rk-b"><b>'+esc(r.title||"")+'</b><span class="'+(r.vis==="lock"?"lk":"")+'">'+(r.vis==="lock"?IC.lock+T("비밀번호 ","Password ")+esc(r.pw||""):r.vis==="open"?IC.door+T("방 목록에 보이는 방","Listed in open rooms"):T("링크로만 들어오는 방","Link-only room"))+"</span></div>"}
  window.ROOMS={key:key,title:title,name:name,create:create,ask:ask,list:list,badge:badge};
})();
