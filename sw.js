const V='hanpan-05082676', CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-512m.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('hanpan-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{ const u=new URL(e.request.url); if(e.request.method!=='GET') return;
  // 글꼴: 한 번 받으면 기기에 보관(비행기 · 해외 로밍에서도 글꼴 유지)
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){ e.respondWith(caches.open('hanpanfont').then(c=>c.match(e.request).then(h=>h||fetch(e.request).then(r=>{ if(r.ok||r.type==='opaque') c.put(e.request,r.clone()); return r; })))); return; }
  // 나눠 받는 게임 코드(이름에 해시): 한 번 받으면 기기에서 바로 · 오프라인에서도 열림
  if(u.origin===location.origin&&/\/js\/[a-z0-9_-]+\.[0-9a-f]{10}\.js$/.test(u.pathname)){ e.respondWith(caches.open('hanpanjs').then(c=>c.match(e.request).then(h=>h||fetch(e.request).then(r=>{ if(r.ok) c.put(e.request,r.clone()); return r; })))); return; }
  if(u.origin!==location.origin||u.pathname.startsWith('/castle/')||u.pathname.endsWith('version.json')) return;
  // 페이지: 네트워크 우선(새 버전 바로 반영) · 3.5초 넘게 느리거나 끊기면 기기에 저장된 판으로 바로 열기
  const nav=e.request.mode==='navigate'||u.pathname==='/'||u.pathname.endsWith('.html');
  const net=(nav?fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}):fetch(e.request)).then(r=>{ if(r.ok){ const cp=r.clone(); caches.open(V).then(c=>c.put(e.request,cp)); } return r; });
  const fb=()=>caches.match(e.request,{ignoreSearch:nav}).then(r=>r||(nav?caches.match('./index.html'):null));
  e.respondWith(new Promise(res=>{ let done=0; const tm=setTimeout(()=>fb().then(r=>{ if(r&&!done){ done=1; res(r); } }),nav?7000:8000);
    net.then(r=>{ if(!done){ done=1; clearTimeout(tm); res(r); } }).catch(()=>fb().then(r=>{ if(!done){ done=1; clearTimeout(tm); res(r||Response.error()); } })); })); });

// 미리 받기: 페이지가 'warm' 을 보내면 index.html 에 적힌 게임 조각과 그림을 전부 받아 둔다(데이터 없이도 열리게). 더는 안 쓰는 옛 조각은 지운다
async function warm(){ let t=''; try{ const r=await fetch('./index.html',{cache:'no-cache'}); if(r.ok) t=await r.text(); }catch(e){}
  if(!t){ const h=await caches.match('./index.html'); if(!h) return; t=await h.text(); }
  const cq=/js\/cold\.[0-9a-f]{10}\.js/.exec(t); if(cq) try{ const r=await fetch(new URL(cq[0],self.registration.scope).href); if(r.ok) t+=await r.text(); }catch(e){}
  const abs=u=>new URL(u,self.registration.scope).href, uniq=re=>[...new Set((t.match(re)||[]).map(abs))];
  const js=uniq(/js\/[a-z0-9_-]+\.[0-9a-f]{10}\.js/g), img=uniq(/img\/[0-9a-f]{12}\.webp/g); if(!js.length) return;
  const cj=await caches.open('hanpanjs'), have=new Set((await cj.keys()).map(q=>q.url));
  for(const u of js){ if(have.has(u)) continue; try{ const r=await fetch(u); if(r.ok) await cj.put(u,r); }catch(e){ return; } }
  const want=new Set(js); for(const u of have){ if(!want.has(u)) await cj.delete(u); }
  const ci=await caches.open(V); for(const u of img){ if(await ci.match(u)) continue; try{ const r=await fetch(u); if(r.ok) await ci.put(u,r); }catch(e){ return; } } }
self.addEventListener('message',e=>{ if(e.data==='warm') e.waitUntil(warm()); });
// 알림(p533): 켠 사람에게만 · 서버 없이. 출석이 아직인 날(마지막으로 들어온 다음 날) 낮에 한 번.
self.addEventListener('periodicsync',e=>{ if(e.tag==='bp-att') e.waitUntil(attNote()); });
async function attNote(){ try{ const c=await caches.open('hanpankv'), r=await c.match('/__kv/nt'); if(!r) return; const d=await r.json(); if(!d||!d.att) return;
  const n=new Date(), day=Math.floor(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())/864e5), h=n.getHours();
  if(day!==d.last+1||d.noted===day||h<(d.h0==null?10:d.h0)||h>=(d.h1==null?21:d.h1)) return;
  const cs=await self.clients.matchAll({type:'window'}); if(cs.some(x=>x.visibilityState==='visible')) return;
  d.noted=day; await c.put('/__kv/nt',new Response(JSON.stringify(d),{headers:{'Content-Type':'application/json'}}));
  await self.registration.showNotification(d.t||'BREAK Pocket',{body:d.b||'',icon:'./icon-192.png',tag:'bp-att'}); }catch(_){ } }
self.addEventListener('notificationclick',e=>{ e.notification.close(); e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{ const c=cs.find(x=>'focus' in x); return c?c.focus():self.clients.openWindow('./'); })); });
