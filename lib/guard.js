/* 틈새 오락실 · 온라인 방 채팅 신고 · 차단 (두뇌 서바이벌 · 첨벙 대작전 · 잇기 승부 공용)
   GUARD.note(id,nick,글)  받은 글을 이 화면에만 기억(신고할 때 최근 5줄)  · GUARD.blocked(id)  차단한 사람인지
   GUARD.open(게임)        사람 고르기 → 차단 / 신고                      · GUARD.agree(cb)    처음 글을 쓸 때 한 번 약속 확인
   신고는 의견과 같은 표(feedback)의 text 칸으로 간다. 보내지 못하면 못 보냈다고 알린다. */
(function(){
  "use strict";
  var LG=(function(){try{var v=JSON.parse(localStorage.getItem("hanpan.lang")||"null");if(v)return v}catch(e){}return(navigator.language||"ko").slice(0,2)})();
  var D={
    ko:["신고 · 차단","이 방에서 글을 쓴 사람이에요","아직 글을 쓴 사람이 없어요","차단","차단 풀기","신고","닫기","차단했어요. 이 사람의 글과 이모티콘이 안 보여요","차단을 풀었어요","신고했어요. 이 사람의 글은 안 보이게 했어요","신고를 보내지 못했어요. 인터넷을 확인하고 다시 눌러 주세요","최근에 쓴 글을 운영자에게 보낼까요?","보내기","채팅 약속","욕설 · 혐오 · 음란한 말, 전화번호 같은 개인정보는 쓰지 않아요. 신고가 들어오면 운영자가 확인해요.","이용약관","동의하고 쓰기","신고했어요"],
    en:["Report · block","People who have written in this room","No one has written anything yet","Block","Unblock","Report","Close","Blocked. You won't see their messages or emotes","Unblocked","Reported. Their messages are now hidden","Couldn't send the report. Check your connection and try again","Send their recent messages to the operator?","Send","Chat rules","No insults, hate or sexual content, and no personal details such as phone numbers. The operator reviews reports.","Terms of use","Agree and write","Reported"],
    ja:["通報・ブロック","この部屋で発言した人","まだ発言した人はいません","ブロック","ブロック解除","通報","閉じる","ブロックしました。この人の発言とスタンプは表示されません","ブロックを解除しました","通報しました。この人の発言は非表示にしました","通報を送れませんでした。通信を確認してもう一度押してください","最近の発言を運営者に送りますか？","送る","チャットの約束","悪口・差別・わいせつな言葉や、電話番号などの個人情報は書きません。通報は運営者が確認します。","利用規約","同意して書く","通報済み"],
    zh:["举报 · 屏蔽","在这个房间发过言的人","还没有人发言","屏蔽","取消屏蔽","举报","关闭","已屏蔽。不再显示此人的发言和表情","已取消屏蔽","已举报。此人的发言已隐藏","举报未能发送，请检查网络后重试","把此人最近的发言发给运营者吗？","发送","聊天约定","不发辱骂、仇恨、色情内容，也不写电话号码等个人信息。运营者会核实举报。","使用条款","同意并发言","已举报"],
    es:["Denunciar · bloquear","Personas que han escrito en esta sala","Nadie ha escrito todavía","Bloquear","Desbloquear","Denunciar","Cerrar","Bloqueado. Ya no verás sus mensajes ni emoticonos","Desbloqueado","Denunciado. Sus mensajes quedan ocultos","No se pudo enviar la denuncia. Revisa tu conexión e inténtalo de nuevo","¿Enviar sus mensajes recientes al operador?","Enviar","Normas del chat","Sin insultos, odio ni contenido sexual, y sin datos personales como teléfonos. El operador revisa las denuncias.","Términos de uso","Aceptar y escribir","Denunciado"]};
  var S=D[LG]||D.en,PPL={},DONE={},BK="hanpan.chat.block",OK="hanpan.chat.ok",box;
  function get(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
  function put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  var BL=get(BK)||[];if(!Array.isArray(BL))BL=[];
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function blocked(id){return BL.indexOf(String(id))>=0}
  function setBlock(id,on){id=String(id);BL=BL.filter(function(x){return x!==id});if(on)BL.push(id);BL=BL.slice(-200);put(BK,BL);try{window.dispatchEvent(new Event("guardchange"))}catch(e){}}
  function css(){if(document.getElementById("gdcss"))return;var st=document.createElement("style");st.id="gdcss";st.textContent=
    ".gd{position:fixed;inset:0;z-index:200;background:rgba(13,22,64,.55);display:flex;align-items:center;justify-content:center;padding:18px;font-family:inherit}"+
    ".gd-c{width:min(400px,100%);max-height:80vh;overflow:auto;background:#fff;color:#1C2B6E;border:3px solid #1C2B6E;border-radius:20px;box-shadow:0 6px 0 #1C2B6E;padding:18px;word-break:keep-all;overflow-wrap:break-word;text-align:left}"+
    ".gd-c h3{margin:0 0 4px;font-size:19px;font-weight:900;color:#1C2B6E}.gd-c p{margin:0 0 12px;font-size:14.5px;line-height:1.55;color:#4a5684}.gd-c a{color:#1C2B6E;font-weight:800}"+
    ".gd-r{border-top:2px dashed #dcd9cd;padding:10px 0}.gd-r b{display:block;font-size:15.5px;color:#1C2B6E}.gd-r small{display:block;font-size:13px;line-height:1.45;color:#5a648c;margin:2px 0 8px;overflow-wrap:anywhere}"+
    ".gd-b{display:flex;gap:8px;flex-wrap:wrap}.gd-c button{font:inherit;font-weight:800;font-size:14.5px;min-height:44px;padding:0 16px;border-radius:12px;border:2.5px solid #1C2B6E;background:#fff;color:#1C2B6E;cursor:pointer}.gd-c button.p{background:#2f7de1;color:#fff}.gd-c button.d{background:#e8434e;color:#fff}.gd-c button:disabled{opacity:.5;cursor:default}"+
    ".gd-m{min-height:20px;margin:10px 0 0!important;font-weight:800;color:#1C2B6E!important}.gd-f{margin-top:10px}"+
    ".gdb{display:block;margin:2px auto 0;min-height:40px;padding:0 14px;border:0;background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:800;text-decoration:underline;text-underline-offset:3px;cursor:pointer}";document.head.appendChild(st)}
  function show(h){css();hide();box=document.createElement("div");box.className="gd";box.innerHTML='<div class="gd-c" role="dialog" aria-modal="true">'+h+"</div>";document.body.appendChild(box);box.addEventListener("pointerdown",function(e){e.stopPropagation();if(e.target===box)hide()});return box}
  function hide(){if(box){box.remove();box=null}}
  function send(game,id){var p=PPL[id],dev=get("hanpan.dev"),me=get("hanpan.me.nick");
    if(typeof SB_URL==="undefined"||typeof SB_KEY==="undefined")return Promise.reject(new Error("no server"));
    return fetch(SB_URL+"/rest/v1/feedback",{method:"POST",headers:{apikey:SB_KEY,"Content-Type":"application/json",Prefer:"return=minimal"},
      body:JSON.stringify({game:game,name:String(me||"").slice(0,12),text:("[방 채팅 신고] "+p.n+" ("+id+") | "+p.s.join(" / ")).slice(0,480),ua:navigator.userAgent.slice(0,120),device:typeof dev==="string"?dev:""})}).then(function(r){if(!r.ok)throw new Error("http "+r.status)})}
  function open(game,msg){var ids=Object.keys(PPL);
    var h="<h3>"+esc(S[0])+"</h3><p>"+esc(ids.length?S[1]:S[2])+"</p>"+ids.map(function(id){var p=PPL[id];return'<div class="gd-r"><b>'+esc(p.n||"?")+"</b><small>"+esc(p.s.slice(-2).join(" / "))+'</small><div class="gd-b"><button type="button" data-gb="'+esc(id)+'">'+esc(blocked(id)?S[4]:S[3])+'</button><button type="button" class="d" data-gr="'+esc(id)+'"'+(DONE[id]?" disabled":"")+">"+esc(DONE[id]?S[17]:S[5])+"</button></div></div>"}).join("")+
      '<p class="gd-m" role="status">'+esc(msg||"")+'</p><div class="gd-b gd-f"><button type="button" data-gx="1">'+esc(S[6])+"</button></div>";
    var b=show(h);b.querySelector("[data-gx]").onclick=hide;
    b.querySelectorAll("[data-gb]").forEach(function(x){x.onclick=function(){var id=x.dataset.gb,on=!blocked(id);setBlock(id,on);open(game,on?S[7]:S[8])}});
    b.querySelectorAll("[data-gr]").forEach(function(x){x.onclick=function(){ask(game,x.dataset.gr)}})}
  function ask(game,id){var p=PPL[id],b=show("<h3>"+esc(S[5])+" · "+esc(p.n||"?")+"</h3><p>"+esc(S[11])+'</p><p><small>'+esc(p.s.join(" / "))+'</small></p><div class="gd-b"><button type="button" class="d" data-gs="1">'+esc(S[12])+'</button><button type="button" data-gx="1">'+esc(S[6])+"</button></div>");
    b.querySelector("[data-gx]").onclick=function(){open(game)};
    b.querySelector("[data-gs]").onclick=function(e){e.currentTarget.disabled=true;send(game,id).then(function(){DONE[id]=1;setBlock(id,true);open(game,S[9])}).catch(function(){open(game,S[10])})}}
  function agree(cb){if(get(OK))return cb();var b=show("<h3>"+esc(S[13])+"</h3><p>"+esc(S[14])+' <a href="/terms/" target="_blank" rel="noopener">'+esc(S[15])+'</a></p><div class="gd-b"><button type="button" class="p" data-go="1">'+esc(S[16])+'</button><button type="button" data-gx="1">'+esc(S[6])+"</button></div>");
    b.querySelector("[data-gx]").onclick=hide;b.querySelector("[data-go]").onclick=function(){put(OK,1);hide();cb()}}
  css();
  window.GUARD={label:S[0],blocked:blocked,open:open,agree:agree,
    note:function(id,n,s){if(id==null||!s)return;id=String(id);var p=PPL[id]||(PPL[id]={n:"",s:[]});if(n)p.n=String(n).slice(0,12);p.s.push(String(s).slice(0,60));p.s=p.s.slice(-5)}};
})();
