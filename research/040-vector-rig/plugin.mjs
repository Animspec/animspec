/**
 * Vector character spike: one original character drawn from parts on a
 * skeleton, in draw order, every frame a closed form of time and the signal.
 * Proves roadmap 040 and the parts proposals (#251 draw order, #252 swap
 * slots, #254 attachments) fit animspec's limits. Not a package.
 */
const W0 = 768, H0 = 1376, CX = 384, HIP_Y = 650, TAU = Math.PI * 2;
const n = (l, k, d) => (typeof l[k] === "number" && Number.isFinite(l[k]) ? l[k] : d);
const e = (l, k, d) => (typeof l[k] === "string" ? l[k] : d);
const deg = (a) => (a * Math.PI) / 180;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const params = {
  armR: { type: "number", min: -180, max: 180, default: 0, desc: "upper arm on the picture's right, degrees, positive clockwise" },
  foreR: { type: "number", min: -150, max: 150, default: 0, desc: "forearm, right" },
  handR: { type: "number", min: -90, max: 90, default: 0, desc: "hand, right" },
  armL: { type: "number", min: -180, max: 180, default: 0, desc: "upper arm on the picture's left" },
  foreL: { type: "number", min: -150, max: 150, default: 0, desc: "forearm, left" },
  handL: { type: "number", min: -90, max: 90, default: 0, desc: "hand, left" },
  head: { type: "number", min: -30, max: 30, default: 0, desc: "head tilt, degrees" },
  lean: { type: "number", min: -15, max: 15, default: 0, desc: "body lean, degrees" },
  breathe: { type: "number", min: 0, max: 0.1, default: 0, desc: "chest stretch" },
  mouth: { type: "number", min: 0, max: 1, default: 0, desc: "mouth open, added to the signal" },
  spread: { type: "number", min: 0, max: 1, default: 0.3, desc: "finger spread" },
  drive: { type: "enum", values: ["level", "none"], default: "level", desc: "level: talk with the signal" },
  blink: { type: "enum", values: ["on", "off"], default: "on", desc: "blink every few seconds" },
  sway: { type: "number", min: 0, max: 1, default: 0.5, desc: "hair and skirt sway" },
  swayHz: { type: "number", min: 0, max: 3, default: 0.5, desc: "sway frequency" },
  x: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "centre x" },
  y: { type: "number", min: -0.5, max: 1.5, default: 0.5, desc: "centre y" },
  size: { type: "number", min: 0.05, max: 2, default: 0.95, desc: "height, frame fraction" },
};

function draw(ctx, d, f, l, p, x) {
  const creative = x.creative === true && x.pixel !== true;
  const t = f.t;
  // ---- colours: the art's own in creative mode, palette roles otherwise ----
  const C = creative
    ? { ink: "#2a1f2d", skin: "#f4cdb0", skin2: "#e9b896", cloth: "#3a6db0", cloth2: "#24497d", clothHi: "#5b93d3", sleeve: "#2f5f9e",
        gold: "#e8c46a", red: "#b5482f", hair: "#4a2318", hair2: "#6b3524", hairHi: "#8a4a30", eye: "#ffffff", iris: "#4b8a3a", iris2: "#24461b",
        lips: "#8a3b3b", mouthIn: "#5a1f26", tongue: "#d2646a", blush: "rgba(226,120,120,0.35)", shoe: "#5b3a24" }
    : { ink: p.fg, skin: p.bg, skin2: p.bg, cloth: p.bg, cloth2: p.bg, clothHi: p.bg, sleeve: p.bg, gold: p.bg, red: p.bg, hair: p.bg, hair2: p.bg,
        hairHi: p.fg, eye: p.bg, iris: p.accent, iris2: p.accent, lips: p.fg, mouthIn: p.accent, tongue: p.bg, blush: null, shoe: p.bg };
  const grad = (x0, y0, x1, y1, a, b) => {
    if (!creative) return a;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };
  const shape = (fill, path, line = 5) => {
    ctx.beginPath();
    path();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (line) { ctx.lineWidth = line; ctx.strokeStyle = C.ink; ctx.stroke(); }
  };
  const stroke = (colour, width, path) => { ctx.beginPath(); path(); ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.stroke(); };

  // ---- pose: params plus closed-form motion ----
  const amp = e(l, "drive", "level") === "level" ? clamp01(((f.amplitude ?? 0) - 0.3) * 2.2) : 0;
  const mouth = clamp01(n(l, "mouth", 0) + amp);
  const blinkOn = e(l, "blink", "on") === "on";
  const bp = (t % 3.7) / 3.7;
  const open = blinkOn && bp < 0.045 ? 1 - Math.sin((Math.PI * bp) / 0.045) : 1;
  const sway = n(l, "sway", 0.5), hz = n(l, "swayHz", 0.5);
  const wave = (phase) => Math.sin(TAU * hz * t + phase);
  const b = n(l, "breathe", 0), lean = deg(n(l, "lean", 0)), headA = deg(n(l, "head", 0));
  const spread = n(l, "spread", 0.3);

  // ---- placement: character space (768 x 1376) to the frame ----
  const s = (n(l, "size", 0.95) * d.height) / H0;
  ctx.save();
  ctx.translate(n(l, "x", 0.5) * d.width, n(l, "y", 0.5) * d.height);
  ctx.scale(s, s);
  ctx.translate(-CX, -H0 / 2);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const base = ctx.getTransform();
  const at = (fn) => { ctx.save(); ctx.setTransform(base); fn(); ctx.restore(); };
  const spineT = () => { ctx.translate(CX, HIP_Y); ctx.rotate(lean); };
  const headT = () => { spineT(); ctx.translate(0, -240 * (1 + b)); ctx.rotate(headA); ctx.translate(0, -98); };

  // 1. Shoes, under the skirt.
  at(() => {
    ctx.translate(CX, HIP_Y);
    for (const sx of [-1, 1]) shape(C.shoe, () => ctx.ellipse(sx * 42, 688, 34, 16, 0, 0, TAU), 4);
  });

  // 2. Back hair: a mass that hangs (counter-rotated against the head tilt) with a swaying edge, then strands.
  at(() => {
    headT();
    ctx.translate(0, -60);
    ctx.rotate(-headA * 0.7);
    ctx.translate(0, 60);
    const hx = [];
    for (let i = 0; i <= 6; i++) hx.push(120 - i * 40);
    shape(grad(0, -140, 0, 330, C.hair2, C.hair), () => {
      ctx.moveTo(0, -137);
      ctx.bezierCurveTo(150, -142, 135, 18, 150, 158);
      ctx.bezierCurveTo(165, 248, 140 + sway * 8 * wave(0.3), 298, 120 + sway * 14 * wave(0.6), 328);
      for (const [i, x0] of hx.entries()) ctx.lineTo(x0 + sway * 14 * wave(0.6 + i * 0.5), 328 + 10 * Math.sin(i * 1.7));
      ctx.bezierCurveTo(-140 + sway * 8 * wave(3.3), 298, -165, 248, -150, 158);
      ctx.bezierCurveTo(-135, 18, -150, -142, 0, -137);
      ctx.closePath();
    });
    for (let i = 0; i < 12; i++) {
      const rx = -118 + i * 21.5, root = -96 + Math.abs(rx) * 0.25, tipX = rx * 1.12 + sway * 16 * wave(i * 0.7), tipY = 318 - Math.abs(rx) * 0.12;
      if (creative) {
        shape(i % 2 ? C.hairHi : C.hair2, () => {
          ctx.moveTo(rx - 6, root);
          ctx.quadraticCurveTo(rx * 1.25 - 6, 120, tipX - 2, tipY);
          ctx.quadraticCurveTo(rx * 1.25 + 6, 120, rx + 6, root);
          ctx.closePath();
        }, 0);
      } else {
        stroke(C.ink, 2, () => { ctx.moveTo(rx, root + 30); ctx.quadraticCurveTo(rx * 1.25, 120, tipX, tipY - 10); });
      }
    }
  });

  // 3. Skirt: one shape whose hem waves, folds that follow it, a patterned trim.
  at(() => {
    ctx.translate(CX, HIP_Y);
    ctx.rotate(lean * 0.3);
    const A = sway * 16, hem = [];
    for (let j = 0; j <= 10; j++) {
      const u = j / 10, hx = 195 - u * 390;
      hem.push([hx + A * wave(1 + j * 0.55) * (0.6 + 0.4 * Math.abs(u - 0.5) * 2), 680 + 20 * Math.sin(Math.PI * u)]);
    }
    shape(grad(0, 0, 0, 700, C.cloth, C.cloth2), () => {
      ctx.moveTo(-70, 0);
      ctx.lineTo(70, 0);
      ctx.bezierCurveTo(120, 210, 175, 450, hem[0][0], hem[0][1]);
      for (const [hx, hy] of hem.slice(1)) ctx.lineTo(hx, hy);
      ctx.bezierCurveTo(-175, 450, -120, 210, -70, 0);
      ctx.closePath();
    });
    for (const j of [2, 3, 5, 7, 8]) {
      const [hx, hy] = hem[j];
      stroke(creative ? "rgba(20,40,80,0.45)" : C.ink, 4, () => { ctx.moveTo(hx * 0.2, 40); ctx.quadraticCurveTo(hx * 0.7, 380, hx, hy - 6); });
    }
    shape(C.gold, () => {
      ctx.moveTo(hem[0][0], hem[0][1] - 30);
      for (const [hx, hy] of hem.slice(1)) ctx.lineTo(hx, hy - 30);
      for (const [hx, hy] of hem.slice().reverse()) ctx.lineTo(hx, hy);
      ctx.closePath();
    }, 4);
    ctx.beginPath();
    for (let j = 0; j < 10; j++) {
      const [ax, ay] = hem[j], [bx, by] = hem[j + 1];
      for (const k of [0.25, 0.75]) {
        const mx = ax + (bx - ax) * k, my = ay + (by - ay) * k - 15;
        ctx.moveTo(mx, my - 9); ctx.lineTo(mx + 7, my); ctx.lineTo(mx, my + 9); ctx.lineTo(mx - 7, my); ctx.closePath();
      }
    }
    ctx.fillStyle = creative ? C.red : C.ink;
    ctx.fill();
  });

  // 4. Bodice, belt, collar (the chest stretches when breathing).
  at(() => {
    spineT();
    ctx.save();
    ctx.scale(1, 1 + b);
    shape(grad(-80, 0, 80, 0, C.clothHi, C.cloth), () => {
      ctx.moveTo(-70, -188);
      ctx.lineTo(70, -188);
      ctx.bezierCurveTo(92, -180, 100, -130, 86, -90);
      ctx.lineTo(72, 4);
      ctx.lineTo(-72, 4);
      ctx.lineTo(-86, -90);
      ctx.bezierCurveTo(-100, -130, -92, -180, -70, -188);
      ctx.closePath();
    });
    stroke(creative ? "rgba(20,40,80,0.4)" : C.ink, 3, () => { ctx.moveTo(-40, -120); ctx.quadraticCurveTo(-34, -60, -44, 0); ctx.moveTo(40, -120); ctx.quadraticCurveTo(34, -60, 44, 0); });
    shape(C.red, () => { ctx.moveTo(-84, -20); ctx.lineTo(84, -20); ctx.lineTo(76, 12); ctx.lineTo(-76, 12); ctx.closePath(); }, 4);
    shape(C.gold, () => ctx.rect(-16, -18, 32, 28), 3);
    shape(C.gold, () => { ctx.moveTo(-52, -188); ctx.lineTo(0, -130); ctx.lineTo(52, -188); ctx.lineTo(36, -188); ctx.lineTo(0, -150); ctx.lineTo(-36, -188); ctx.closePath(); }, 4);
    ctx.beginPath();
    for (let k = 0; k < 7; k++) { const u = k / 6; ctx.moveTo(-44 + u * 88 + 4, -168 + Math.abs(u - 0.5) * -40 + 20); ctx.arc(-44 + u * 88, -168 + Math.abs(u - 0.5) * -40 + 20, 4, 0, TAU); }
    ctx.fillStyle = creative ? C.gold : C.ink;
    ctx.fill();
    ctx.restore();
  });

  // 5. Neck and head: ears, face, eyes (blink), brows, nose, mouth (talk), blush.
  at(() => {
    spineT();
    shape(C.skin2, () => { ctx.moveTo(-26, -250 * (1 + b)); ctx.lineTo(26, -250 * (1 + b)); ctx.lineTo(30, -184 * (1 + b)); ctx.lineTo(-30, -184 * (1 + b)); ctx.closePath(); });
  });
  at(() => {
    headT();
    for (const sx of [-1, 1]) shape(C.skin2, () => ctx.ellipse(sx * 96, 10, 14, 24, 0, 0, TAU), 4);
    shape(creative ? (() => { const g = ctx.createRadialGradient(-20, -20, 10, 0, 0, 130); g.addColorStop(0, "#f9dcc4"); g.addColorStop(1, C.skin); return g; })() : C.skin, () => ctx.ellipse(0, 0, 96, 112, 0, 0, TAU));
    if (C.blush) for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 54, 50, 17, 9, 0, 0, TAU); ctx.fillStyle = C.blush; ctx.fill(); }
    const lift = mouth * 6;
    for (const sx of [-1, 1]) {
      const ex = sx * 36, ey = 10;
      if (open > 0.15) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ex, ey, 19, 22 * open, 0, 0, TAU);
        ctx.fillStyle = C.eye;
        ctx.fill();
        ctx.clip();
        const ig = creative ? ctx.createRadialGradient(ex, ey + 4, 2, ex, ey + 4, 14) : C.iris;
        if (creative) { ig.addColorStop(0, "#9bd17a"); ig.addColorStop(0.6, C.iris); ig.addColorStop(1, C.iris2); }
        ctx.beginPath(); ctx.arc(ex, ey + 4, 13, 0, TAU); ctx.fillStyle = ig; ctx.fill();
        ctx.beginPath(); ctx.arc(ex, ey + 4, 6, 0, TAU); ctx.fillStyle = C.ink; ctx.fill();
        ctx.beginPath(); ctx.arc(ex - 4, ey - 2, 3.5, 0, TAU); ctx.arc(ex + 5, ey + 8, 1.8, 0, TAU); ctx.fillStyle = "#ffffff"; ctx.fill();
        ctx.restore();
        // Upper lid with three lashes, lower line.
        stroke(C.ink, 5, () => {
          ctx.ellipse(ex, ey, 19, 22 * open, 0, Math.PI * 1.05, Math.PI * 1.95);
          ctx.moveTo(ex + sx * 17, ey - 10 * open); ctx.lineTo(ex + sx * 26, ey - 17 * open);
          ctx.moveTo(ex + sx * 11, ey - 17 * open); ctx.lineTo(ex + sx * 17, ey - 26 * open);
        });
        stroke(C.ink, 2.5, () => ctx.ellipse(ex, ey, 19, 22 * open, 0, Math.PI * 0.15, Math.PI * 0.85));
      } else {
        stroke(C.ink, 5, () => { ctx.moveTo(ex - 18, ey + 2); ctx.quadraticCurveTo(ex, ey + 10, ex + 18, ey + 2); ctx.moveTo(ex + sx * 16, ey + 4); ctx.lineTo(ex + sx * 24, ey - 2); });
      }
      stroke(creative ? C.hair : C.ink, 6, () => { ctx.moveTo(ex - sx * 18, -22 - lift); ctx.quadraticCurveTo(ex + sx * 2, -34 - lift * 1.4, ex + sx * 22, -24 - lift); });
    }
    stroke(creative ? "#b07a60" : C.ink, 4, () => { ctx.moveTo(2, 28); ctx.quadraticCurveTo(8, 44, -2, 48); });
    // Mouth: a smile when closed; open, a lip shape with teeth and tongue inside.
    const h = mouth * 30, w = 22 + mouth * 4;
    if (h < 3) {
      stroke(C.lips, 5, () => { ctx.moveTo(-24, 70); ctx.quadraticCurveTo(0, 88, 24, 70); });
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-w, 72);
      ctx.quadraticCurveTo(0, 64, w, 72);
      ctx.quadraticCurveTo(w * 0.8, 74 + h, 0, 76 + h);
      ctx.quadraticCurveTo(-w * 0.8, 74 + h, -w, 72);
      ctx.closePath();
      ctx.fillStyle = C.mouthIn;
      ctx.fill();
      ctx.save();
      ctx.clip();
      if (h > 8) { ctx.fillStyle = "#ffffff"; ctx.fillRect(-w, 62, w * 2, 12); }
      ctx.beginPath(); ctx.ellipse(0, 80 + h, w * 0.6, h * 0.45, 0, 0, TAU); ctx.fillStyle = C.tongue; ctx.fill();
      ctx.restore();
      ctx.lineWidth = 4; ctx.strokeStyle = C.lips; ctx.stroke();
      ctx.restore();
    }
  });

  // 6. Arms, drawn over the body and back hair. Each arm is collected as parts (shape, transform, fill), then
  // drawn outlines first and fills second, so the elbow, wrist and fingers join without seams.
  const capsule = (len, w0, w1) => () => {
    ctx.moveTo(0, -w0 / 2);
    ctx.lineTo(len, -w1 / 2);
    ctx.arc(len, 0, w1 / 2, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(0, w0 / 2);
    ctx.arc(0, 0, w0 / 2, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
  };
  for (const side of [1, -1]) {
    const parts = [];
    let cuff;
    at(() => {
      spineT();
      ctx.translate(side * 70, -170 * (1 + b));
      const rest = side > 0 ? Math.atan2(168, 100) : Math.atan2(168, -100);
      ctx.rotate(rest + deg(side > 0 ? n(l, "armR", 0) : n(l, "armL", 0)));
      parts.push([ctx.getTransform(), capsule(195, 48, 40), grad(0, -24, 0, 24, C.clothHi, C.sleeve)]);
      ctx.translate(195, 0);
      ctx.rotate(deg(side * 6.8) + deg(side > 0 ? n(l, "foreR", 0) : n(l, "foreL", 0)));
      parts.push([ctx.getTransform(), capsule(148, 40, 32), grad(0, -20, 0, 20, C.clothHi, C.sleeve)]);
      cuff = ctx.getTransform();
      ctx.translate(150, 0);
      ctx.rotate(deg(side > 0 ? n(l, "handR", 0) : n(l, "handL", 0)));
      const hand = ctx.getTransform();
      for (let k = 0; k < 4; k++) {
        ctx.setTransform(hand);
        ctx.translate(34, (k - 1.5) * 9);
        ctx.rotate((k - 1.5) * (0.08 + spread * 0.12));
        parts.push([ctx.getTransform(), capsule([32, 38, 36, 28][k], 11, 9), C.skin, true]);
      }
      ctx.setTransform(hand);
      ctx.translate(14, -side * 16);
      ctx.rotate(-side * (0.9 + spread * 0.3));
      parts.push([ctx.getTransform(), capsule(26, 13, 10), C.skin, true]);
      ctx.setTransform(hand);
      parts.push([ctx.getTransform(), () => ctx.ellipse(24, 0, 24, 20, 0, 0, TAU), C.skin, true]);
    });
    // The sleeve (upper arm and forearm) and the hand are two outline groups: the cuff sits between them.
    const pass = (group) => {
      for (const [m, path] of group) { ctx.save(); ctx.setTransform(m); ctx.beginPath(); path(); ctx.lineWidth = 10; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore(); }
      for (const [m, path, fill] of group) { ctx.save(); ctx.setTransform(m); ctx.beginPath(); path(); ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
    };
    pass(parts.filter((q) => !q[3]));
    pass(parts.filter((q) => q[3]));
    ctx.save(); ctx.setTransform(cuff); shape(C.gold, () => ctx.rect(128, -18, 18, 36), 4); ctx.restore();
  }

  // 7. Front hair over everything: the fringe and two locks over the shoulders (in front of the arms).
  at(() => {
    headT();
    shape(grad(0, -140, 0, -30, creative ? C.hairHi : C.hair, C.hair2), () => {
      ctx.moveTo(-98, -12);
      ctx.bezierCurveTo(-104, -112, -50, -120, 0, -120);
      ctx.bezierCurveTo(50, -120, 104, -112, 98, -12);
      ctx.quadraticCurveTo(84, -50, 62, -54);
      ctx.quadraticCurveTo(44, -34, 26, -50);
      ctx.quadraticCurveTo(8, -32, -6, -54);
      ctx.quadraticCurveTo(-22, -32, -40, -50);
      ctx.quadraticCurveTo(-64, -36, -76, -50);
      ctx.quadraticCurveTo(-92, -40, -98, -12);
      ctx.closePath();
    });
    stroke(creative ? C.hair : C.ink, 3, () => { for (const x0 of [-60, -25, 15, 55]) { ctx.moveTo(x0 * 0.6, -112); ctx.quadraticCurveTo(x0, -80, x0 + 4, -56); } });
    ctx.translate(0, -60);
    ctx.rotate(-headA * 0.7);
    ctx.translate(0, 60);
    for (const sx of [-1, 1]) {
      const tip = sway * 12 * wave(sx * 1.3);
      shape(grad(0, 0, 0, 260, C.hair2, C.hair), () => {
        ctx.moveTo(sx * 84, -40);
        ctx.bezierCurveTo(sx * 118, 40, sx * 96 + tip * 0.5, 150, sx * 112 + tip, 250);
        ctx.quadraticCurveTo(sx * 96 + tip, 236, sx * 86 + tip, 252);
        ctx.bezierCurveTo(sx * 74 + tip * 0.5, 150, sx * 90, 40, sx * 66, -30);
        ctx.closePath();
      });
    }
  });
  ctx.restore();
}

export default {
  id: "vecspike",
  version: "0.0.1",
  licence: "Apache-2.0",
  primitives: [{
    type: "character",
    category: "sprite",
    tier: "external",
    description: "a vector character from parts on a skeleton: draw order, blink, talking mouth, swaying hair and skirt (spike)",
    params,
    draw,
  }],
};
