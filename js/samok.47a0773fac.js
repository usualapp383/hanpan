(()=>{const C={  thumb(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1A2540"); g.addColorStop(1, "#0E1528");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const cs = Math.min(w / 8.4, h / 6.6), bw = cs * 7, bh = cs * 6,
      ox = (w - bw) / 2, oy = (h - bh) / 2;
    const bg = ctx.createLinearGradient(0, oy, 0, oy + bh);
    bg.addColorStop(0, "#5E6FB0"); bg.addColorStop(1, "#3B4A80");
    const R=(x,y,w,h,r)=>{ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()};
    ctx.fillStyle = bg; R(ox - 8, oy - 8, bw + 16, bh + 16, 14); ctx.fill();
    const demo = [[5, 2, 1], [5, 3, 2], [5, 4, 1], [4, 3, 1], [4, 4, 2], [3, 4, 1], [5, 5, 2], [4, 5, 2], [3, 5, 2], [2, 5, 1]];
    const at = {}; for (const [r, c, v] of demo) at[r + "," + c] = v;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
      const x = ox + (c + .5) * cs, y = oy + (r + .5) * cs, v = at[r + "," + c] || 0;
      ctx.fillStyle = "rgba(10,16,34,.92)"; ctx.beginPath(); ctx.arc(x, y, cs * .4, 0, 7); ctx.fill();
      if (v) this.disc(ctx, x, y, cs * .37, v);
    }
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(ox + 2.5 * cs, oy + 5.5 * cs); ctx.lineTo(ox + 5.5 * cs, oy + 2.5 * cs); ctx.stroke(); ctx.lineCap = "butt";
  },

  COLS: 7, ROWS: 6,

  COLS: 7, ROWS: 6,
  start() {
    if (this.fwin !== C.fwin) Object.assign(this, C);
    this.online = "online" === mode;
    Object.assign(this, {
      b: Array.from({ length: this.ROWS }, () => new Array(this.COLS).fill(0)),
      mv: [], state: "play", win: null, t: 0, cpuT: .55, endT: 0, sent: !1,
      cur: 3, kb: 0, dn: null, msg: "", msgT: 0, anim: null, quiet: !1, flash: 0
    });
    this.D = [3, 6, 10][Math.min(2, api.diff)] || 6;
    this.nodes = 0; this.budget = 4e4;
    api.setScore(store.get(streakKey("samok", api.diff), 0));
    if (this.online) { this.msg = T_("상대를 기다리는 중이에요"); this.msgT = 2 }
  },
  /* ── 판 ── */
  lay() {
    const top = 92, bot = 86,
      cs = Math.min((W - 38) / this.COLS, (H - top - bot - 52) / (this.ROWS + 1.1)),
      bw = cs * this.COLS, bh = cs * this.ROWS,
      ox = (W - bw) / 2,
      oy = Math.max(top + cs * 1.5, top + (H - top - bot - bh) / 2);
    return { cs, bw, bh, ox, oy };
  },
  colOf(p) { const { cs, ox, oy, bh } = this.lay(); if (p.y < oy - cs * 1.3 || p.y > oy + bh + cs * .7) return -1; const c = Math.floor((p.x - ox) / cs); return c >= 0 && c < this.COLS ? c : -1 },
  free(c, b) { b = b || this.b; for (let r = this.ROWS - 1; r >= 0; r--) if (!b[r][c]) return r; return -1 },
  turn() { return this.mv.length % 2 ? 2 : 1 },
  myColor() { return this.online ? NET.seat() + 1 : this.pvp ? this.turn() : 1 },
  lineAt(b, r, c) {
    const v = b[r][c]; if (!v) return null;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const cells = [[r, c]];
      for (const s of [1, -1]) for (let k = 1; k < 4; k++) {
        const nr = r + dr * k * s, nc = c + dc * k * s;
        if (nr < 0 || nc < 0 || nr >= this.ROWS || nc >= this.COLS || b[nr][nc] !== v) break;
        cells.push([nr, nc]);
      }
      if (cells.length >= 4) {
        cells.sort((a, z) => (a[0] - z[0]) || (a[1] - z[1]));
        return { c: v, cells: cells.slice(0, 4) };
      }
    }
    return null;
  },
  wins(b, r, c) {
    const v = b[r][c];
    for (let k = 0; k < 4; k++) {
      const dr = [0, 1, 1, 1][k], dc = [1, 0, 1, -1][k];
      let n = 1;
      for (let s = -1; s <= 1; s += 2) for (let i = 1; i < 4; i++) {
        const nr = r + dr * i * s, nc = c + dc * i * s;
        if (nr < 0 || nc < 0 || nr >= this.ROWS || nc >= this.COLS || b[nr][nc] !== v) break;
        n++;
      }
      if (n >= 4) return !0;
    }
    return !1;
  },
  full(b) { b = b || this.b; for (let c = 0; c < this.COLS; c++) if (!b[0][c]) return !1; return !0 },
  /* ── 두기 ── */
  place(c, quiet) {
    if (this.state !== "play") return !1;
    const r = this.free(c); if (r < 0) return !1;
    const v = this.turn();
    this.b[r][c] = v; this.mv.push(c);
    if (!quiet && !this.quiet) {
      this.anim = { r, c, v, y: -1.2, vy: 0 };
      sfx(v === 1 ? 300 : 380, .06, "triangle", .06, -80);
    }
    const w = this.lineAt(this.b, r, c);
    if (w) { this.state = "end"; this.win = w; this.endT = quiet || this.quiet ? 0 : 1.35; if (!quiet && !this.quiet) { FX.shake(5, .22); sfx(880, .4, "triangle", .07, 500); buzz(24) } }
    else if (this.full()) { this.state = "end"; this.win = { c: 0, cells: [] }; this.endT = quiet || this.quiet ? 0 : 1.1 }
    return !0;
  },
  human(c) {
    if (this.state !== "play") return;
    if (this.online) {
      if (!NET.on) return;
      if (!NET.opp) { this.msg = T_("상대를 기다리는 중이에요"); this.msgT = 1.3; return }
      if (this.turn() !== this.myColor()) { this.msg = T_("상대 차례예요"); this.msgT = 1; return }
      if (this.free(c) < 0) { this.msg = T_("그 줄은 꽉 찼어요"); this.msgT = 1; sfx(180, .07, "square", .04); return }
      this.cur = c;
      if (NET.guest()) { NET.act({ a: "d", c }); sfx(900, .02, "sine", .03); return }
    } else if (!this.pvp && this.turn() !== this.myColor()) return;
    if (this.free(c) < 0) { this.msg = T_("그 줄은 꽉 찼어요"); this.msgT = 1; sfx(180, .07, "square", .04); return }
    if (this.place(c)) { this.cur = c; this.cpuT = .5 }
  },
  /* ── 컴퓨터 ── */
  WIN() {
    if (this._w) return this._w;
    const w = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++)
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const er = r + dr * 3, ec = c + dc * 3;
        if (er < 0 || ec < 0 || er > 5 || ec > 6) continue;
        w.push(r * 7 + c, (r + dr) * 7 + c + dc, (r + dr * 2) * 7 + c + dc * 2, er * 7 + ec);
      }
    const arr = Int16Array.from(w);
    const byCell = [];
    for (let i = 0; i < 42; i++) byCell.push([]);
    for (let i = 0; i < arr.length; i += 4)
      for (let k = 0; k < 4; k++) byCell[arr[i + k]].push(i);
    this._w = { all: arr, by: byCell.map(a => Int16Array.from(a)) };
    return this._w;
  },
  fwin(G, idx) {
    const W4 = this.WIN(), v = G[idx], by = W4.by[idx], all = W4.all;
    for (let i = 0; i < by.length; i++) {
      const o = by[i];
      if (G[all[o]] === v && G[all[o + 1]] === v && G[all[o + 2]] === v && G[all[o + 3]] === v) return !0;
    }
    return !1;
  },
  fscore(G, p) {
    const W4 = this.WIN().all, q = 3 - p, CW = this.CW || (this.CW = Int8Array.from([3, 4, 5, 7, 5, 4, 3]));
    let s = 0;
    for (let i = 0; i < 42; i++) { const v = G[i]; if (v === p) s += CW[i % 7]; else if (v === q) s -= CW[i % 7] }
    for (let i = 0; i < W4.length; i += 4) {
      let a = 0, z = 0;
      for (let k = 0; k < 4; k++) { const v = G[W4[i + k]]; if (v === p) a++; else if (v === q) z++ }
      if (a && z) continue;
      if (a) s += a === 3 ? 60 : a === 2 ? 12 : 2;
      else if (z) s -= z === 3 ? 70 : z === 2 ? 14 : 2;
    }
    return s;
  },
  ORD: [3, 2, 4, 1, 5, 0, 6],
  cpuMove() {
    const me = this.turn(), you = 3 - me;
    const G = new Int8Array(42), Hh = new Int8Array(7);
    for (let c = 0; c < 7; c++) { let n = 0; for (let r = 5; r >= 0; r--) { const v = this.b[r][c]; if (v) { G[r * 7 + c] = v; n++ } } Hh[c] = n }
    const open = this.ORD.filter(c => Hh[c] < 6);
    if (!open.length) return -1;
    const now = (p) => { for (const c of open) { const i = (5 - Hh[c]) * 7 + c; G[i] = p; const w = this.fwin(G, i); G[i] = 0; if (w) return c } return -1 };
    const w1 = now(me); if (w1 >= 0) return w1;
    const b1 = now(you); if (b1 >= 0 && !(this.D <= 3 && api.rng() < .35)) return b1;
    if (this.D <= 3 && api.rng() < .3) return open[Math.floor(api.rng() * open.length)];
    this.nodes = 0; this.budget = [6e3, 4e4, 2e5][Math.min(2, api.diff)] || 3e4;
    let best = open[0];
    for (let d = 2; d <= this.D; d++) {
      let bv = -1e9, alpha = -1e9, pick = best, cut = !1;
      const seq = [best].concat(open.filter(c => c !== best));
      for (const c of seq) {
        const i = (5 - Hh[c]) * 7 + c; G[i] = me; Hh[c]++;
        const v = -this.nega(G, Hh, d - 1, -1e9, -alpha, you);
        Hh[c]--; G[i] = 0;
        if (v > bv) { bv = v; pick = c }
        if (v > alpha) alpha = v;
        if (this.nodes > this.budget) { cut = !0; break }
      }
      best = pick;
      if (cut || bv > 9e4 || bv < -9e4) break;
    }
    return best;
  },
  nega(G, Hh, d, alpha, beta, p) {
    this.nodes++;
    const ORD = this.ORD, leaf = d <= 0 || this.nodes > this.budget;
    let best = -1e9, any = !1;
    for (let k = 0; k < 7; k++) {
      const c = ORD[k]; if (Hh[c] >= 6) continue;
      any = !0;
      const i = (5 - Hh[c]) * 7 + c; G[i] = p;
      if (this.fwin(G, i)) { G[i] = 0; return 100000 + d }
      if (!leaf) {
        Hh[c]++;
        const v = -this.nega(G, Hh, d - 1, -beta, -alpha, 3 - p);
        Hh[c]--; G[i] = 0;
        if (v > best) best = v;
        if (best > alpha) alpha = best;
        if (alpha >= beta) return best;
      } else G[i] = 0;
    }
    if (!any) return 0;
    return leaf ? this.fscore(G, p) : best;
  },
  /* ── 온라인 ── */
  netSnap() { return { mv: this.mv.slice(), st: this.state, w: this.win } },
  netLoad(t) {
    if (!t || !t.mv) return;
    if (t.mv.length === this.mv.length && t.st === this.state) return;
    const grew = t.mv.length > this.mv.length;
    this.quiet = !0;
    this.b = Array.from({ length: this.ROWS }, () => new Array(this.COLS).fill(0));
    this.mv = []; this.state = "play"; this.win = null;
    for (const c of t.mv) this.place(c, !0);
    this.quiet = !1;
    if (grew) { const last = t.mv[t.mv.length - 1], r = this.free(last) + 1; this.anim = { r, c: last, v: this.mv.length % 2 ? 2 : 1, y: -1.2, vy: 0 }; sfx(340, .06, "triangle", .06, -80); buzz(10) }
    if (this.state === "end" && !this.endT) { this.endT = 1.35; FX.shake(5, .22); sfx(880, .4, "triangle", .07, 500) }
  },
  netAct(t) {
    if (!t || t.a !== "d" || this.state !== "play") return;
    if (this.turn() !== 2) return;
    const c = +t.c; if (!(c >= 0 && c < this.COLS) || this.free(c) < 0) return;
    this.place(c);
  },
  netPeer(joined) {
    this.msg = joined ? T_("{0} 님이 들어왔어요!", (NET.opp && NET.opp.nick) || T_("상대")) : T_("상대 연결이 잠깐 끊겼어요");
    this.msgT = 1.8;
    if (joined) sfx(660, .2, "triangle", .06, 300);
  },
  /* ── 입력 ── */
  btns() {
    const r = [];
    if (!this.online && this.mv.length && this.state === "play") r.push({ id: "undo", x: W - 92, y: H - 62, w: 78, h: 40, t: "무르기" });
    return r;
  },
  undo() {
    if (this.online || !this.mv.length || this.state !== "play") return;
    const n = (!this.pvp && this.mv.length > 1) ? 2 : 1;
    this.quiet = !0;
    const keep = this.mv.slice(0, Math.max(0, this.mv.length - n));
    this.b = Array.from({ length: this.ROWS }, () => new Array(this.COLS).fill(0));
    this.mv = []; this.state = "play"; this.win = null;
    for (const c of keep) this.place(c, !0);
    this.quiet = !1; this.anim = null;
    sfx(220, .06, "sine", .04);
  },
  down(p) {
    for (const b of this.btns()) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { this.undo(); return }
    const c = this.colOf(p); if (c < 0) return;
    this.kb = 0;
    if (p.type === "mouse" || this.cur === c) this.human(c);
    else { this.cur = c; sfx(900, .02, "sine", .02) }
    this.dn = { id: p.id, c };
  },
  move(p) {
    const c = this.colOf(p);
    if (c < 0) return;
    if (p.type === "mouse") { if (this.cur !== c) { this.cur = c; this.kb = 0 } }
    else if (this.dn && this.dn.id === p.id && this.cur !== c) { this.cur = c; sfx(900, .015, "sine", .012) }
  },
  up() { this.dn = null },
  key(k, down) {
    if (!down) return !1;
    if (k === "ArrowLeft" || k === "a" || k === "A") { this.cur = (this.cur + this.COLS - 1) % this.COLS; this.kb = 1; sfx(900, .015, "sine", .012); return !0 }
    if (k === "ArrowRight" || k === "d" || k === "D") { this.cur = (this.cur + 1) % this.COLS; this.kb = 1; sfx(900, .015, "sine", .012); return !0 }
    if (k === "Enter" || k === " " || k === "ArrowDown" || k === "s" || k === "S") { this.human(this.cur); return !0 }
    if (k === "Backspace" || k === "u" || k === "U") { this.undo(); return !0 }
    const n = +k; if (n >= 1 && n <= this.COLS) { this.cur = n - 1; this.human(n - 1); return !0 }
    return !1;
  },
  /* ── 진행 ── */
  update(dt) {
    this.t += dt; this.msgT = Math.max(0, this.msgT - dt); this.flash = Math.max(0, this.flash - dt);
    if (this.anim) {
      const a = this.anim; a.vy += 34 * dt; a.y += a.vy * dt;
      if (a.y >= a.r) { if (a.vy > 3.5) { a.y = a.r; a.vy *= -.26; sfx(220, .05, "sine", .05) } else { this.anim = null; this.flash = .3 } }
    }
    if (this.state === "end") { this.endT -= dt; if (this.endT <= 0 && !this.sent && !this.anim) { this.sent = !0; this.finish() } return }
    if (!this.online && !this.pvp && this.turn() !== this.myColor() && !this.anim) {
      this.cpuT -= dt;
      if (this.cpuT <= 0) { const c = this.cpuMove(); if (c >= 0) this.place(c); this.cpuT = .55 }
    }
  },
  finish() {
    const w = this.win ? this.win.c : 0, nm = w === 1 ? T_("빨강") : T_("노랑");
    if (this.online) {
      const mine = w === this.myColor();
      return void api.over({ noRecord: !0, tag: T_("온라인 네 줄 잇기"), title: w ? (mine ? T_("승리!") : T_("패배")) : T_("무승부"), big: w ? T_("{0} 승리", nm) : "", retry: T_("같은 상대와 한 판 더") });
    }
    if (this.pvp) return void api.over({ noRecord: !0, title: w ? T_("{0} 승리!", nm) : T_("무승부"), big: T_("{0}수", this.mv.length) });
    const mine = w === this.myColor(), draw = !w,
      key = streakKey("samok", api.diff),
      n = mine ? store.get(key, 0) + 1 : draw ? store.get(key, 0) : 0;
    store.set(key, n); api.setScore(n);
    api.over({
      title: mine ? T_("승리!") : draw ? T_("무승부") : T_("아쉽게 패배"),
      big: T_("{0}수", this.mv.length),
      lblText: mine ? T_("{0}연승 중", n) : draw ? T_("{0}연승 유지", n) : T_("연승이 끊겼어요"),
      scoreOverride: n
    });
  },
  /* ── 그리기 ── */
  disc(ctx, x, y, r, v, alpha) {
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    const g = ctx.createRadialGradient(x - r * .34, y - r * .36, r * .12, x, y, r);
    if (v === 1) { g.addColorStop(0, "#FF9A8C"); g.addColorStop(1, "#D8402F") }
    else { g.addColorStop(0, "#FFE49A"); g.addColorStop(1, "#E0A416") }
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.arc(x + r * .08, y + r * .12, r, 0, 7); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = v === 1 ? "rgba(120,24,14,.55)" : "rgba(140,92,0,.5)"; ctx.lineWidth = Math.max(1, r * .1);
    ctx.beginPath(); ctx.arc(x, y, r * .93, 0, 7); ctx.stroke();
    ctx.globalAlpha = 1;
  },
  render(ctx) {
    const { cs, ox, oy, bw, bh } = this.lay(), rad = cs * .40, tt = this.t;
    const cx = c => ox + (c + .5) * cs, cy = r => oy + (r + .5) * cs;
    ctx.drawImage(bgCache("samok", (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1A2540"); g.addColorStop(1, "#0E1528");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      const rn = mulberry32(11);
      for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(255,255,255,${.02+.05*rn()})`; const s = 2 + 5 * rn(); c.beginPath(); c.arc(rn() * w, rn() * h, s, 0, 7); c.fill() }
      const v = c.createRadialGradient(w / 2, h * .42, Math.min(w, h) * .2, w / 2, h * .5, Math.max(w, h) * .78);
      v.addColorStop(0, "rgba(140,170,255,.10)"); v.addColorStop(1, "rgba(0,0,0,.5)");
      c.fillStyle = v; c.fillRect(0, 0, w, h);
    }), 0, 0, W, H);

    const my = this.myColor(), playable = this.state === "play" && (this.pvp || this.turn() === my) && (!this.online || (NET.on && NET.opp));
    /* 떨어뜨릴 줄 미리보기 */
    if (playable && !this.anim) {
      const c = this.cur, r0 = this.free(c);
      if (r0 >= 0) {
        ctx.fillStyle = `rgba(255,255,255,${(.05+.04*Math.sin(tt*4)).toFixed(3)})`;
        rr(ctx, ox + c * cs + 2, oy, cs - 4, bh, 10); ctx.fill();
        this.disc(ctx, cx(c), oy - cs * .72, rad, this.turn(), .92);
        ctx.fillStyle = "rgba(255,255,255,.55)";
        const ax = cx(c), ay = oy - cs * .30, aw = cs * .17;
        ctx.beginPath(); ctx.moveTo(ax - aw, ay - aw * .9); ctx.lineTo(ax + aw, ay - aw * .9); ctx.lineTo(ax, ay + aw * .7); ctx.closePath(); ctx.fill();
      }
    }
    /* 판 */
    ctx.fillStyle = "rgba(0,0,0,.35)"; rr(ctx, ox - 9, oy - 5, bw + 18, bh + 20, 18); ctx.fill();
    const bg = ctx.createLinearGradient(0, oy, 0, oy + bh);
    bg.addColorStop(0, "#5E6FB0"); bg.addColorStop(1, "#3B4A80");
    ctx.fillStyle = bg; rr(ctx, ox - 9, oy - 9, bw + 18, bh + 18, 18); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 2; rr(ctx, ox - 9, oy - 9, bw + 18, bh + 18, 18); ctx.stroke();
    /* 구멍과 돌 */
    for (let r = 0; r < this.ROWS; r++) for (let c = 0; c < this.COLS; c++) {
      const v = this.b[r][c], hidden = this.anim && this.anim.r === r && this.anim.c === c;
      ctx.fillStyle = "rgba(10,16,34,.92)"; ctx.beginPath(); ctx.arc(cx(c), cy(r), rad, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx(c), cy(r), rad, 0, 7); ctx.stroke();
      if (v && !hidden) this.disc(ctx, cx(c), cy(r), rad * .94, v);
    }
    if (this.anim) this.disc(ctx, cx(this.anim.c), cy(Math.max(-1.1, this.anim.y)), rad * .94, this.anim.v);
    /* 이긴 줄 */
    if (this.win && this.win.cells && this.win.cells.length) {
      const a = this.win.cells[0], z = this.win.cells[3], p = .55 + .45 * Math.sin(tt * 5);
      for (const [r, c] of this.win.cells) {
        ctx.strokeStyle = `rgba(255,255,255,${(.5*p).toFixed(2)})`; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cx(c), cy(r), rad * 1.0, 0, 7); ctx.stroke();
      }
      ctx.strokeStyle = `rgba(255,255,255,${(.85*p).toFixed(2)})`; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(cx(a[1]), cy(a[0])); ctx.lineTo(cx(z[1]), cy(z[0])); ctx.stroke(); ctx.lineCap = "butt";
    }
    /* 차례 */
    ctx.textAlign = "center";
    if (this.state === "play") {
      const t2 = this.turn(), yy = oy - cs * 1.42;
      let label;
      if (this.online) label = NET.opp ? (t2 === my ? T_("내 차례") : T_("상대 차례")) : T_("상대를 기다리는 중");
      else if (this.pvp) label = t2 === 1 ? T_("빨강 차례") : T_("노랑 차례");
      else label = t2 === my ? T_("내 차례") : T_("컴퓨터가 생각 중");
      ctx.fillStyle = "rgba(0,0,0,.4)"; rr(ctx, W / 2 - 86, yy - 17, 172, 30, 15); ctx.fill();
      this.disc(ctx, W / 2 - 68, yy - 2, 9, t2);
      ctx.fillStyle = "#F3F1EA"; ctx.font = `700 14px ${KR}`; ctx.fillText(label, W / 2 + 9, yy + 3);
    }
    /* 아래 줄 */
    ctx.font = `600 12px ${KR}`; ctx.fillStyle = "rgba(243,241,234,.72)";
    const foot = this.online && NET.code ? T_("{0}수 · 방 {1}", this.mv.length, String(NET.code).toUpperCase()) : T_("{0}수 · 가로 · 세로 · 대각선 넷이면 승리", this.mv.length);
    ctx.fillText(foot, W / 2, oy + bh + 30);
    /* 단추 */
    for (const b of this.btns()) {
      ctx.fillStyle = "rgba(255,255,255,.10)"; rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1.5; rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke();
      ctx.fillStyle = "#F3F1EA"; ctx.font = `700 14px ${KR}`; ctx.fillText(b.t, b.x + b.w / 2, b.y + b.h / 2 + 5);
    }
    /* 알림 */
    if (this.msgT > 0 && this.msg) {
      const a = Math.min(1, this.msgT * 2.5);
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(14,21,40,.92)"; rr(ctx, W / 2 - 128, H - 118, 256, 38, 14); ctx.fill();
      ctx.fillStyle = P.sun; ctx.font = `700 14px ${KR}`; ctx.fillText(this.msg, W / 2, H - 93);
      ctx.globalAlpha = 1;
    }
  }
};return C})()