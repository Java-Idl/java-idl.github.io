function normalizeSafeUrl(e) {
  if (!e || typeof e != "string") return null;
  try {
    const n = new URL(e, window.location.href);
    return n.protocol === "http:" || n.protocol === "https:" ? n.href : null;
  } catch {
    return null;
  }
}
const clamp = (e, n) => Math.min(n, Math.max(-n, e));
class SphereEngine {
  constructor({ canvas: n, sceneEl: i, projects: t, decorate: s, onSelect: o, connectionColor: r, onMotion: l }) {
    this.tick = (n2) => {
      this.frame = 0;
      const i2 = this.last ? Math.min(this.turn ? 0.065 : 0.033, (n2 - this.last) / 1e3) : 0;
      if (this.last = n2, this.turn) {
        const turn=this.turn;
        const t=turn.t=Math.min(1,turn.t+i2/turn.duration);
        // Closed-form damped spring. Apply its angular increment to every node.
        const phase=8*t;
        const progress=this.mediaQuery.matches ? t*t*(3-2*t) :
          t===1 ? 1 : 1-Math.exp(-phase)*(Math.cos(phase)+Math.sin(phase));
        this.rotate(turn.x,turn.y,turn.angle*(progress-turn.previous));
        turn.previous=progress;
        if(t===1)this.turn=null;
      } else if (!this.paused && !this.drag) {
        let t2 = 0.155;
        if (this.steer && this.boost < 0.02) {
          const s2 = Math.max(0, 1 - (n2 - this.steer.time) / 1250), o2 = this.steer.angle - this.heading;
          this.heading += Math.atan2(Math.sin(o2), Math.cos(o2)) * (1 - Math.exp(-i2 * 6 * s2)), t2 += this.steer.power * s2 * 0.48, s2 || (this.steer = null);
        }
        this.rotate(Math.sin(this.heading), Math.cos(this.heading), i2 * (t2 + this.boost) * this.direction), this.boost *= Math.exp(-3.4 * i2);
      }
      this.draw(i2), this.turn || !this.paused && !this.drag ? this.wake() : this.last = 0;
    };
    this.canvas = n, this.ctx = n.getContext("2d"), this.color = r, this.mediaQuery = matchMedia("(prefers-reduced-motion: reduce)"), this.manualPause = this.mediaQuery.matches, this.onMotion = l, this.heading = Math.PI, this.direction = 1, this.boost = 0;
    const u = t.length - 1;
    this.points = t.map((c, d) => {
      const a = c.profile ? 1.03 : Math.acos(1 - 2 * (d + 0.5) / u), m = c.profile ? 6.05 : Math.PI * (1 + Math.sqrt(5)) * (d + 0.5), h = document.createElement("a");
      h.className = "node-link node-link--" + (c.importance || "medium"), h.href = c.safeUrl || "#about-panel", h.textContent = c.text, s(h, c);
      const f = { id: d, element: h, x: Math.sin(a) * Math.cos(m), y: Math.sin(a) * Math.sin(m), z: Math.cos(a), dx: 0, dy: 0 };
      return h.onclick = (p) => {
        p.preventDefault(), o(f);
      }, h.onfocus = () => {
        !this.suppressFocus && h.matches(":focus-visible") && this.setActive(d);
      }, i.append(h), f;
    }), this.order = this.points.slice(), this.edges = [];
    for (const c of this.points) for (const d of this.points) c.id < d.id && c.x * d.x + c.y * d.y + c.z * d.z > 0.908 && this.edges.push([c, d]);
    this.input(n.parentElement), this.resize(), new ResizeObserver(() => this.resize()).observe(n), document.fonts.ready.then(() => this.resize()), document.addEventListener("visibilitychange", () => {
      document.hidden ? (cancelAnimationFrame(this.frame), this.frame = 0, this.last = 0) : this.wake();
    });
  }
  get paused() {
    return !!this.focus || this.manualPause;
  }
  setPaused(n) {
    this.manualPause = n, this.setActive(null);
  }
  // The cross product with +Z is (y, -x, 0). Use this axis for the shortest turn.
  setActive(n) {
    const i = this.points[n];
    if (!(i && this.focus === i)) {
      if (this.focus?.element.classList.remove("is-active"), this.focus = i, this.steer = this.turn = null, this.boost = 0, i) {
        i.element.classList.add("is-active");
        const t = Math.hypot(i.x, i.y), s = Math.atan2(t, i.z);
        this.turn = { x: t > 1e-9 ? i.y / t : 0, y: t > 1e-9 ? -i.x / t : 1, angle: s, t: 0, previous: 0, duration: this.mediaQuery.matches ? .44 : .93 + .68*s/Math.PI };
      }
      this.onMotion?.(), this.wake();
    }
  }
  // Apply one axis-angle matrix to all points.
  rotate(n, i, t) {
    if (!t) return;
    const s = Math.cos(t), o = Math.sin(t), r = 1 - s, l = s + n * n * r, u = s + i * i * r, c = n * i * r, d = n * o, a = i * o;
    for (const m of this.points) {
      const { x: h, y: f, z: p } = m;
      m.x = l * h + c * f + a * p, m.y = c * h + u * f - d * p, m.z = d * f - a * h + s * p;
    }
  }
  wake() {
    !this.frame && !document.hidden && (this.frame = requestAnimationFrame(this.tick));
  }
  resize() {
    const { canvas: n, ctx: i } = this, t = n.clientWidth, s = n.clientHeight;
    if (!t || !s) return;
    const o = n.closest(".shell--list-open"), r = Math.min(devicePixelRatio, 1.5);
    this.w = t, this.h = s, this.radius = Math.min(t, s) * (t < 600 ? 0.29 : 0.36), this.spread = o ? Math.min(2.1, Math.max(1.42, t / s * 0.49)) : 1, this.stretch = Math.min(2.25, Math.max(1, s / t)), this.labelScale = o && t < 600 ? Math.max(0.69, Math.min(0.86, s / 425)) : 1, n.width = t * r, n.height = s * r, i.setTransform(r, 0, 0, r, t * r / 2, s * r / 2);
    for (const l of this.points) l.width = l.element.offsetWidth, l.height = l.element.offsetHeight;
    this.wake();
  }
  // Sweep occupied rows to find the nearest space for each label.
  draw(n) {
    const { order: i, ctx: t, w: s, h: o, radius: r } = this, l = r / Math.max(600, r * 2.4), u = 1 - Math.exp(-n * 22), c = [];
    i.sort((d, a) => d === this.focus ? -1 : a === this.focus ? 1 : a.z - d.z);
    for (let d = 0; d < i.length; d++) {
      const a = i[d], m = 1 / (1 - l * a.z), h = m * this.labelScale;
      a.hw = a.width * h / 2 + 3, a.hh = a.height * h / 2 + 3;
      const f = Math.max(0, s / 2 - a.hw), p = Math.max(0, o / 2 - a.hh), b = clamp(a.x * r * m * this.spread, f), y = clamp(a.y * r * m * this.stretch, p);
      let L = b, v = y, w = 1 / 0;
      for (const D of [0, -1, 1, -2, 2]) {
        const C = clamp(b + D * a.hw, f), I = 1.6 * (C - b) ** 2;
        if (I >= w) continue;
        let x = -p;
        for (let M = 0; M <= c.length; M++) {
          const g = c[M];
          if (g && Math.abs(C - g.tx) >= a.hw + g.hw) continue;
          const S = g ? g.top - a.hh : p;
          if (x <= S) {
            const k = Math.min(S, Math.max(x, y)), B = I + (k - y) ** 2;
            if (B < w && (w = B, L = C, v = k), S >= y) break;
          }
          g && (x = Math.max(x, g.ty + g.hh + a.hh));
        }
        if (w < 1) break;
      }
      a.tx = L, a.ty = v, a.top = v - a.hh;
      let E = c.length;
      for (; E && c[E - 1].top > a.top; ) E--;
      c.splice(E, 0, a);
      const P = this.turn ? a === this.focus ? Math.max(u, this.turn.t) : u : this.paused ? 1 : u || 1;
      a.dx += (L - b - a.dx) * P, a.dy += (v - y - a.dy) * P, a.sx = b + a.dx, a.sy = y + a.dy;
      const A = a.element.style;
      A.transform = "translate3d(" + a.sx + "px," + a.sy + "px,0) translate(-50%,-50%) scale(" + h + ")", A.opacity = ((0.77 + 0.23 * a.z) * (a.element.activity || 1)).toFixed(3), A.zIndex = String(100 + i.length - d);
    }
    if (this.edges.length) {
      t.clearRect(-s / 2, -o / 2, s, o), t.beginPath(), t.strokeStyle = this.color;
      for (const [d, a] of this.edges) d.z > -0.4 && a.z > -0.4 && (t.moveTo(d.sx, d.sy), t.lineTo(a.sx, a.sy));
      t.stroke();
    }
  }
  input(n) {
    const i = this.canvas;
    let t = 0;
    n.addEventListener("wheel", (s) => {
      if (s.ctrlKey || s.metaKey) return;
      const o = (Math.abs(s.deltaY) >= Math.abs(s.deltaX) ? s.deltaY : s.deltaX) * (s.deltaMode === 1 ? 16 : s.deltaMode === 2 ? this.h : 1);
      if (!o) return;
      s.preventDefault();
      const r = performance.now(), l = Math.sign(o), u = this.direction === l ? this.boost * 0.78 : 0, c = Math.abs(o) / Math.max(12, Math.min(65, r - t));
      t = r, this.setPaused(false), this.direction = l, this.boost = Math.min(3.3, u + c * 0.72);
    }, { passive: false }), i.onpointerdown = (s) => {
      s.button !== 0 || !s.isPrimary || (this.setPaused(false), this.drag = s, i.setPointerCapture(s.pointerId));
    }, i.onpointerup = i.onlostpointercapture = i.onpointercancel = () => {
      this.drag = null, this.wake();
    }, n.onpointermove = (s) => {
      if (this.drag && this.drag.pointerId === s.pointerId) {
        const o = s.clientX - this.drag.clientX, r = s.clientY - this.drag.clientY, l = Math.hypot(o, r);
        if (!l) return;
        this.drag = s, this.heading = Math.atan2(r, -o), this.direction = 1, this.rotate(r / l, -o / l, l * 3e-3), this.boost = Math.min(2.3, l * 0.102), this.wake();
      } else if (!this.paused && s.pointerType === "mouse" && s.target === i && !s.buttons && this.boost < 0.02) {
        const o = i.getBoundingClientRect(), r = (s.clientX - o.left) * 2 / o.width - 1, l = (s.clientY - o.top) * 2 / o.height - 1, u = Math.min(1, r * r + l * l);
        this.steer = u < 0.017 ? null : { angle: Math.atan2(l * this.direction, -r * this.direction), power: u, time: performance.now() };
      }
    }, n.onpointerleave = () => {
      this.steer = null;
    };
  }
}
export { SphereEngine, normalizeSafeUrl };
