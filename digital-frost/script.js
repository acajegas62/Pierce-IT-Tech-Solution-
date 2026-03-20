const yearNode = document.getElementById("year");
const footerYearNode = document.getElementById("footer-year");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.getElementById("nav-links");
const siteNav = document.querySelector(".site-nav");
const siteFooter = document.querySelector(".site-footer");

if (yearNode) {
  yearNode.textContent = String(new Date().getFullYear());
}

if (footerYearNode) {
  footerYearNode.textContent = String(new Date().getFullYear());
}

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const expanded = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!expanded));
    navLinks.classList.toggle("is-open");
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navToggle.setAttribute("aria-expanded", "false");
      navLinks.classList.remove("is-open");
    });
  });
}

function supportsNavSvgFilter() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  const isWebkit = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
  const isFirefox = /Firefox/.test(navigator.userAgent);

  if (isWebkit || isFirefox) {
    return false;
  }

  const probe = document.createElement("div");
  probe.style.backdropFilter = "url(#nav-glass-filter)";
  return probe.style.backdropFilter !== "";
}

if (siteNav) {
  const useSvg = supportsNavSvgFilter();
  siteNav.classList.toggle("glass-surface--svg", useSvg);
  siteNav.classList.toggle("glass-surface--fallback", !useSvg);

  if (siteFooter) {
    siteFooter.classList.toggle("glass-surface--svg", useSvg);
    siteFooter.classList.toggle("glass-surface--fallback", !useSvg);
  }
}

/* Onboarding: layer 3 — unique white particle model per card (hover to disperse) */
(function initOnboardingCardParticleCanvases() {
  const cards = document.querySelectorAll(".onboarding-card");
  if (!cards.length) {
    return;
  }

  const MODEL_DEFAULT = "gather";

  const MODEL_PARAMS = {
    gather: { repelR: 78, repelS: 2.45, spring: 0.021, friction: 0.936, r: 1.1 },
    spark: { repelR: 86, repelS: 2.35, spring: 0.024, friction: 0.912, r: 1.02 },
    path: { repelR: 70, repelS: 3.05, spring: 0.026, friction: 0.928, r: 1.05 },
    burst: { repelR: 102, repelS: 6.4, spring: 0.013, friction: 0.868, r: 1.58 },
    network: { repelR: 80, repelS: 3.2, spring: 0.0195, friction: 0.922, r: 2.08 },
  };

  /**
   * @typedef {{ x: number; y: number; bx: number; by: number; vx: number; vy: number; shape?: number; phase?: number; tangentX?: number; tangentY?: number }} Particle
   * @typedef {{ card: Element; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; particles: Particle[]; links: [number, number][] | null; model: string; w: number; h: number; mx: number; my: number }} Inst
   */

  /** @type {Inst[]} */
  const instances = [];

  function cubicBezier(t, p0, p1, p2, p3) {
    const u = 1 - t;
    const uu = u * u;
    const uuu = uu * u;
    const tt = t * t;
    const ttt = tt * t;
    return {
      x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
      y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
    };
  }

  function pathBezierPoints(w, h) {
    return {
      p0: { x: w * 0.1, y: h * 0.86 },
      p1: { x: w * 0.32, y: h * 0.14 },
      p2: { x: w * 0.68, y: h * 0.86 },
      p3: { x: w * 0.9, y: h * 0.18 },
    };
  }

  function tangentCubic(t, p0, p1, p2, p3) {
    const u = 1 - t;
    const uu = u * u;
    const tt = t * t;
    const tx =
      3 * uu * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * tt * (p3.x - p2.x);
    const ty =
      3 * uu * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * tt * (p3.y - p2.y);
    const len = Math.hypot(tx, ty) || 1;
    return { x: tx / len, y: ty / len };
  }

  /** @param {string} model @param {number} w @param {number} h */
  function initParticles(model, w, h) {
    /** @type {Particle[]} */
    const out = [];
    const rng = (a, b) => a + Math.random() * (b - a);

    switch (model) {
      case "gather": {
        const cx = w * 0.52;
        const cy = h * 0.36;
        const count = 44;
        for (let i = 0; i < count; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          const r = Math.random() * Math.random() * Math.min(w, h) * 0.3;
          const bx = cx + Math.cos(angle) * r;
          const by = cy + Math.sin(angle) * r;
          out.push({ x: bx, y: by, bx, by, vx: 0, vy: 0, shape: 0 });
        }
        break;
      }
      case "spark": {
        const count = 38;
        for (let i = 0; i < count; i += 1) {
          const bx = rng(0.05, 0.95) * w;
          const by = rng(0.05, 0.95) * h;
          out.push({
            x: bx,
            y: by,
            bx,
            by,
            vx: 0,
            vy: 0,
            shape: i % 4,
            phase: Math.random() * Math.PI * 2,
          });
        }
        break;
      }
      case "path": {
        const { p0, p1, p2, p3 } = pathBezierPoints(w, h);
        const count = 46;
        for (let i = 0; i < count; i += 1) {
          const t = (i + 0.5) / count;
          const pt = cubicBezier(t, p0, p1, p2, p3);
          const tan = tangentCubic(t, p0, p1, p2, p3);
          const nx = -tan.y;
          const ny = tan.x;
          const spread = (Math.random() - 0.5) * Math.min(w, h) * 0.065;
          const bx = pt.x + nx * spread;
          const by = pt.y + ny * spread;
          out.push({
            x: bx,
            y: by,
            bx,
            by,
            vx: 0,
            vy: 0,
            tangentX: tan.x,
            tangentY: tan.y,
          });
        }
        break;
      }
      case "burst": {
        const count = 26;
        for (let i = 0; i < count; i += 1) {
          const bx = rng(0.08, 0.92) * w;
          const by = rng(0.08, 0.92) * h;
          out.push({ x: bx, y: by, bx, by, vx: 0, vy: 0 });
        }
        break;
      }
      case "network": {
        const cols = 3;
        const rows = 3;
        const padX = w * 0.16;
        const padY = h * 0.18;
        const gw = cols > 1 ? (w - 2 * padX) / (cols - 1) : 0;
        const gh = rows > 1 ? (h - 2 * padY) / (rows - 1) : 0;
        for (let row = 0; row < rows; row += 1) {
          for (let col = 0; col < cols; col += 1) {
            const bx = padX + col * gw;
            const by = padY + row * gh;
            out.push({ x: bx, y: by, bx, by, vx: 0, vy: 0 });
          }
        }
        break;
      }
      default:
        return initParticles(MODEL_DEFAULT, w, h);
    }
    return out;
  }

  /** @param {number} n */
  function buildNetworkLinks(n) {
    const cols = 3;
    /** @type {[number, number][]} */
    const links = [];
    for (let i = 0; i < n; i += 1) {
      const col = i % cols;
      if (col < cols - 1 && i + 1 < n) {
        links.push([i, i + 1]);
      }
      if (i + cols < n) {
        links.push([i, i + cols]);
      }
    }
    if (n >= 9) {
      links.push([0, 4], [2, 4], [4, 6], [4, 8], [1, 3], [1, 5], [3, 7], [5, 7]);
    }
    return links;
  }

  /**
   * @param {CanvasRenderingContext2D} c
   * @param {Particle} p
   * @param {number} dpr
   * @param {string} model
   * @param {number} radius
   */
  function drawParticle(c, p, dpr, model, radius) {
    const r = radius;

    if (model === "spark") {
      c.save();
      c.translate(p.x, p.y);
      const ph = p.phase ?? 0;
      if (p.shape === 0) {
        c.fillStyle = "rgba(255,255,255,0.92)";
        c.beginPath();
        c.arc(0, 0, r, 0, Math.PI * 2);
        c.fill();
      } else if (p.shape === 1) {
        c.rotate(ph + performance.now() * 0.0012);
        c.fillStyle = "rgba(255,255,255,0.82)";
        c.fillRect(-r * 1.35, -r * 1.35, r * 2.7, r * 2.7);
      } else if (p.shape === 2) {
        c.strokeStyle = "rgba(255,255,255,0.88)";
        c.lineWidth = 0.8 * dpr;
        c.beginPath();
        c.moveTo(-r * 2.2, 0);
        c.lineTo(r * 2.2, 0);
        c.moveTo(0, -r * 2.2);
        c.lineTo(0, r * 2.2);
        c.stroke();
      } else {
        c.rotate(ph * 0.5);
        c.strokeStyle = "rgba(255,255,255,0.78)";
        c.lineWidth = 0.65 * dpr;
        const s = r * 2.5;
        c.strokeRect(-s / 2, -s / 2, s, s);
      }
      c.restore();
      return;
    }

    c.fillStyle = "rgba(255,255,255,0.9)";
    c.beginPath();
    c.arc(p.x, p.y, r, 0, Math.PI * 2);
    c.fill();
  }

  cards.forEach((card) => {
    const canvas = card.querySelector(".onboarding-card-canvas");
    if (!canvas || typeof canvas.getContext !== "function") {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    /** @type {Inst} */
    const inst = {
      card,
      canvas,
      ctx,
      particles: [],
      links: null,
      model: MODEL_DEFAULT,
      w: 0,
      h: 0,
      mx: -1e6,
      my: -1e6,
    };
    instances.push(inst);

    function pointerToCard(clientX, clientY) {
      const rect = card.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      return {
        x: (clientX - rect.left) * dpr,
        y: (clientY - rect.top) * dpr,
      };
    }

    card.addEventListener(
      "pointermove",
      (e) => {
        const pt = pointerToCard(e.clientX, e.clientY);
        inst.mx = pt.x;
        inst.my = pt.y;
      },
      { passive: true },
    );

    card.addEventListener("pointerleave", () => {
      inst.mx = -1e6;
      inst.my = -1e6;
    });

    function resizeInstance() {
      const rect = card.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const nextW = Math.max(1, Math.floor(rect.width * dpr));
      const nextH = Math.max(1, Math.floor(rect.height * dpr));

      if (nextW !== inst.w || nextH !== inst.h) {
        inst.w = nextW;
        inst.h = nextH;
        canvas.width = nextW;
        canvas.height = nextH;
        let model = card.getAttribute("data-particle-model") || MODEL_DEFAULT;
        if (!MODEL_PARAMS[model]) {
          model = MODEL_DEFAULT;
        }
        inst.model = model;
        inst.particles = initParticles(model, nextW, nextH);
        inst.links = model === "network" ? buildNetworkLinks(inst.particles.length) : null;
      }
    }

    const ro = new ResizeObserver(() => {
      resizeInstance();
    });
    ro.observe(card);
    resizeInstance();
  });

  function tick() {
    const dpr = window.devicePixelRatio || 1;

    for (let i = 0; i < instances.length; i += 1) {
      const inst = instances[i];
      const c = inst.ctx;
      if (!inst.w || !inst.h) {
        continue;
      }

      const par = MODEL_PARAMS[inst.model] || MODEL_PARAMS[MODEL_DEFAULT];
      const repelRadius = par.repelR * dpr;
      const repelStrength = par.repelS * dpr;
      const spring = par.spring;
      const friction = par.friction;
      const radiusPx = par.r * dpr;

      c.clearRect(0, 0, inst.w, inst.h);

      if (inst.model === "network" && inst.links) {
        c.lineCap = "round";
        for (let L = 0; L < inst.links.length; L += 1) {
          const [a, b] = inst.links[L];
          const pa = inst.particles[a];
          const pb = inst.particles[b];
          if (!pa || !pb) {
            continue;
          }
          const drift =
            Math.hypot(pa.x - pa.bx, pa.y - pa.by) + Math.hypot(pb.x - pb.bx, pb.y - pb.by);
          const alpha = Math.max(0.06, 0.42 - drift * 0.0018);
          c.strokeStyle = `rgba(255,255,255,${alpha})`;
          c.lineWidth = 0.75 * dpr;
          c.beginPath();
          c.moveTo(pa.x, pa.y);
          c.lineTo(pb.x, pb.y);
          c.stroke();
        }
      }

      for (let j = 0; j < inst.particles.length; j += 1) {
        const p = inst.particles[j];
        const dx = p.x - inst.mx;
        const dy = p.y - inst.my;
        const dist = Math.hypot(dx, dy) || 1;

        if (dist < repelRadius) {
          const push = ((repelRadius - dist) / repelRadius) * repelStrength;
          p.vx += (dx / dist) * push;
          p.vy += (dy / dist) * push;

          if (inst.model === "path" && p.tangentX !== undefined && p.tangentY !== undefined) {
            const swirl = push * 0.22;
            p.vx += p.tangentX * swirl;
            p.vy += p.tangentY * swirl;
          }
        }

        p.vx += (p.bx - p.x) * spring;
        p.vy += (p.by - p.y) * spring;
        p.vx *= friction;
        p.vy *= friction;
        p.x += p.vx;
        p.y += p.vy;

        if (inst.model === "spark" && typeof p.phase === "number") {
          p.phase += 0.018 + Math.sin(j * 0.31) * 0.004;
        }
      }

      for (let j = 0; j < inst.particles.length; j += 1) {
        const p = inst.particles[j];
        if (inst.model === "burst") {
          const sp = Math.hypot(p.vx, p.vy);
          if (sp > 0.85) {
            c.strokeStyle = `rgba(255,255,255,${Math.min(0.32, sp * 0.028)})`;
            c.lineWidth = 0.85 * dpr;
            c.beginPath();
            c.moveTo(p.x - p.vx * 5, p.y - p.vy * 5);
            c.lineTo(p.x, p.y);
            c.stroke();
          }
        }
        drawParticle(c, p, dpr, inst.model, radiusPx);
      }
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
