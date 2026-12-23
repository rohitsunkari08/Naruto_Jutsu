import * as THREE from "three";
import type { Art } from "./core";
const tau = Math.PI * 2;
export function sparks(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    preserveDrawingBuffer: true,
  });
  if (!gl) return { draw(..._: any[]) {}, dispose() {} };
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(0, 1, 1, 0, 0.01, 4);
  camera.position.z = 2;
  const g = new THREE.BufferGeometry(),
    a = new Float32Array(240 * 3);
  g.setAttribute("position", new THREE.BufferAttribute(a, 3));
  const mat = new THREE.PointsMaterial({
    transparent: true,
    size: 3,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  scene.add(points);
  return {
    draw(
      w: number,
      h: number,
      x: number,
      y: number,
      u: number,
      color: string,
      low: boolean,
    ) {
      if (canvas.width !== w || canvas.height !== h)
        renderer.setSize(w, h, false);
      camera.right = w;
      camera.top = h;
      camera.updateProjectionMatrix();
      mat.color.set(color);
      mat.opacity = 1 - u;
      g.setDrawRange(0, low ? 48 : 240);
      for (let i = 0; i < (low ? 48 : 240); i++) {
        const t = i * 2.4 + u * 1.3,
          r = (0.1 + (i % 31) / 35) * Math.sqrt(u) * Math.min(w, h) * 0.64;
        a[i * 3] = x + Math.cos(t) * r;
        a[i * 3 + 1] = h - y + Math.sin(t) * r + u * u * h * 0.24;
      }
      g.attributes.position.needsUpdate = true;
      renderer.render(scene, camera);
    },
    dispose() {
      g.dispose();
      mat.dispose();
      renderer.dispose();
    },
  };
}
export { tone, unlock, quiet } from "./sound.ts";

type Ink = CanvasRenderingContext2D;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => 1 - (1 - clamp(v)) ** 3;
function rand(i: number) {
  const seed = Math.sin(i * 79.17 + 4.31) * 13758.29;
  return seed - Math.floor(seed);
}
function glow(c: Ink, x: number, y: number, r: number, color: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color + "ba");
  light.addColorStop(0.36, color + "52");
  light.addColorStop(1, color + "00");
  c.fillStyle = light;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function stroke(c: Ink, color: string, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

// Draw in units of the shorter screen dimension, with the origin at the cast.
function bloom(c: Ink, t: number, low: boolean) {
  const open = ease((t - 0.06) * 3.2);
  glow(c, 0, 0, 0.17 + 0.32 * open, "#ff6528");
  for (let ring = 2; ring >= 0; ring--) {
    const count = (low ? 6 : 9) + ring * 3;
    for (let i = 0; i < count; i++) {
      const k = ring * 40 + i;
      const height =
        (0.09 + ring * 0.077) * (0.8 + rand(k) * 0.4) * open + 0.008;
      c.save();
      c.rotate((i * tau) / count + ring * 0.49 + t * (ring % 2 ? -0.4 : 0.4));
      c.translate(0, -height * 0.8 * ease((t - 0.43) * 1.8));
      c.scale(height * (0.55 + 0.23 * rand(k + 86)), height);
      const g = c.createLinearGradient(0, 0, 0, -1);
      g.addColorStop(0, "#fffcc3");
      g.addColorStop(0.4, "#ffb42e");
      g.addColorStop(1, ring === 2 ? "#dd321ede" : "#ff5e19ed");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-0.59, -0.35, -0.32, -0.63, 0.14, -1);
      c.bezierCurveTo(0.07, -0.67, 0.67, -0.49, 0, 0);
      c.fill();
      stroke(c, "#ffdc7eae", 0.014);
      c.restore();
    }
  }
  glow(c, 0, 0, 0.104, "#ffffd4");
  for (let i = 0; i < (low ? 18 : 52); i++) {
    const a = i * 2.4,
      s = clamp((t - rand(i) * 0.22) * 1.25),
      r = (0.16 + 0.43 * rand(i + 70)) * ease(s);
    c.save();
    c.translate(Math.cos(a) * r, Math.sin(a) * r - 0.28 * s * s);
    c.rotate(a + 7 * s);
    c.fillStyle = i % 2 ? "#ff7434" : "#ffed98";
    c.beginPath();
    c.ellipse(0, 0, 0.004, 0.012 * (1 - s), 0, 0, tau);
    c.fill();
    c.restore();
  }
}

function loom(c: Ink, t: number, w: number, h: number, low: boolean) {
  const steps = low ? 42 : 92;
  for (const sign of [-1, 1])
    for (let j = -6; j <= 6; j++) {
      const end = ease((t - 0.016 * Math.abs(j)) * 2.8);
      c.beginPath();
      for (let i = 0; i <= steps; i++) {
        const f = (i / steps) * end;
        const wave = Math.sin(tau * f + t * 4 + j * 0.23);
        const x = (f - 0.5) * w * sign,
          y = (j * 0.084 + 0.22 * wave + 0.04 * Math.cos(12 * f + t * 8)) * h;
        c.lineTo(x, y);
      }
      stroke(c, "#086fb259", 0.014);
      stroke(c, sign === 1 ? "#77e4ff" : "#3196e9", 0.004);
      stroke(c, "#e8fdffcf", 0.0012);
      const bead = ((t * 1.2 + rand(j + 18)) % 1) * end;
      const y =
        (j * 0.084 +
          0.22 * Math.sin(tau * bead + t * 4 + j * 0.23) +
          0.04 * Math.cos(12 * bead + t * 8)) *
        h;
      c.fillStyle = "#e3ffff";
      c.beginPath();
      c.arc((bead - 0.5) * w * sign, y, 0.005, 0, tau);
      c.fill();
    }
  c.beginPath();
  for (let i = 0; i < (low ? 30 : 104); i++) {
    const x = (rand(i) - 0.5) * w,
      y = (((rand(i + 112) + t * (1 + rand(i + 250))) % 1) - 0.5) * h;
    c.moveTo(x, y);
    c.lineTo(x - 0.006, y + 0.023);
  }
  stroke(c, "#a4eaff8c", 0.0016);
}

function storm(c: Ink, t: number, low: boolean) {
  glow(c, 0, -0.12, 0.42, "#397ed2");
  c.lineJoin = "round";
  for (const side of [-1, 1]) {
    const n = Math.floor(32 * ease(t * 3.6));
    const point = (i: number) => {
      const v = i / 32,
        jitter = 0.012 * Math.sin(i * 18.23 + t * 27) * Math.min(i, 1);
      return [
        side * (0.37 * v ** 1.45 + 0.025 * Math.sin(v * 10) + jitter),
        -0.49 * v + jitter,
      ];
    };
    c.beginPath();
    c.moveTo(0, 0);
    for (let i = 1; i <= n; i++) {
      const [x, y] = point(i);
      c.lineTo(x, y);
    }
    if (!low) stroke(c, "#2781fa40", 0.035);
    stroke(c, "#65caff91", 0.014);
    stroke(c, "#f3fdff", 0.0045);
    c.beginPath();
    for (let i = 5; i < n; i += 5) {
      const [x, y] = point(i);
      c.moveTo(x, y);
      for (let j = 1; j <= Math.min(n - i, 11); j++) {
        const a =
            x +
            side *
              (0.001 * j * j -
                0.006 * j +
                0.014 * Math.cos(j * 8 + t * 17 + i)),
          b = y - j * 0.016;
        c.lineTo(a, b);
        if (j === 6) {
          c.lineTo(a - side * 0.042, b - 0.048);
          c.moveTo(a, b);
        }
      }
    }
    stroke(c, "#45bfff86", 0.007);
    stroke(c, "#d9f6ff", 0.0026);
  }
  glow(c, 0, 0, 0.09, "#ddffff");
}

function paper(
  c: Ink,
  t: number,
  mask: HTMLCanvasElement | null,
  w: number,
  h: number,
  low: boolean,
) {
  if (mask) {
    for (const side of [-1, 1]) {
      const shift = 0.27 * ease(t * 2.8) * side;
      const strips = low ? 16 : 36;
      c.save();
      c.globalAlpha *= 0.78;
      for (let j = 0; j < strips; j++) {
        const peel = ease((t - 0.48 - rand(j) * 0.25) * 3);
        c.drawImage(
          mask,
          0,
          (j * mask.height) / strips,
          mask.width,
          mask.height / strips,
          -w / 2 + shift + side * peel * rand(j + 17) * 0.25,
          (j / strips - 0.5) * h - peel * 0.21,
          w,
          h / strips + 0.001,
        );
      }
      c.restore();
    }
  }
  for (let i = 0; i < (low ? 19 : 52); i++) {
    const v = clamp((t - 0.22 * rand(i)) * 1.26);
    const angle = i * 2.4 + v * 1.1,
      r = ease(v) * (0.14 + rand(i + 2) * 0.45);
    c.save();
    c.translate(r * Math.cos(angle), r * Math.sin(angle) - v * v * 0.22);
    c.rotate(angle + v * 4);
    c.scale(0.021 + 0.033 * rand(i + 99), 0.046 * Math.cos(i + v * 9));
    c.fillStyle = "#eee2c5";
    c.fillRect(-0.5, -0.5, 1, 1);
    c.fillStyle = "#bba989";
    c.beginPath();
    c.moveTo(-0.5, 0.5);
    c.lineTo(0.5, 0.5);
    c.lineTo(0.5, -0.5);
    c.fill();
    if (i % 4 === 0) {
      c.fillStyle = "#b3352b";
      c.fillRect(-0.35, -0.36, 0.28, 0.28);
    }
    c.restore();
  }
}

function lantern(c: Ink, t: number, low: boolean) {
  c.translate(0, -0.09 * ease(t * 2));
  glow(c, 0, 0, 0.38, "#57d6b1");
  for (let i = 0; i < (low ? 5 : 10); i++) {
    const angle = t * 5 + i * 0.63;
    c.beginPath();
    c.ellipse(
      0,
      0.12 * Math.sin(angle),
      0.48 - 0.29 * ease(t * 1.8),
      0.065,
      0.22 * Math.sin(i + t * 3),
      angle,
      angle + 4.5,
    );
    stroke(c, "#82ffd93e", 0.009);
    stroke(c, "#c6fff3c9", 0.0017);
  }
  const size = ease((t - 0.08) * 3);
  if (!size) return;
  c.scale(size, size);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 0.165);
  g.addColorStop(0, "#ffffed");
  g.addColorStop(0.6, "#ffdb76");
  g.addColorStop(1, "#e7732a");
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(0, 0, 0.112, 0.156, 0, 0, tau);
  c.fill();
  for (let i = -7; i <= 7; i++) {
    const y = i * 0.018,
      x = 0.112 * Math.sqrt(1 - (y / 0.156) ** 2);
    c.beginPath();
    c.moveTo(-x, y);
    c.quadraticCurveTo(0, y + 0.012, x, y);
    stroke(c, "#a4512559", 0.002);
  }
  for (const side of [-1, 1]) {
    c.fillStyle = "#352022";
    c.fillRect(-0.068, side * 0.139 - 0.012, 0.136, 0.024);
    c.fillStyle = "#ffbb5a";
    c.fillRect(-0.067, side * 0.139 - 0.002, 0.134, 0.004);
  }
  c.beginPath();
  c.arc(0, -0.15, 0.044, Math.PI, tau);
  stroke(c, "#78412a", 0.006);
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(0, 0.15);
    c.lineTo(0.025 * Math.sin(t * 9), 0.19);
    c.lineTo(0.034 * Math.sin(t * 9 - 1) + i * 0.004, 0.25);
    stroke(c, "#be3824", 0.004);
  }
  glow(c, 0, 0, 0.095, "#fffcca");
}

function gate(c: Ink, t: number, w: number, h: number) {
  const rise = ease(t * 2.7);
  c.translate(0, h * (1 - rise) * 0.88);
  const span = Math.min(0.31 * w, 0.48);
  for (const side of [-1, 1]) {
    const x = span * side;
    const g = c.createLinearGradient(x - 0.045, 0, x + 0.045, 0);
    g.addColorStop(0, "#4a2118");
    g.addColorStop(0.32, "#c55029");
    g.addColorStop(0.83, "#91311d");
    g.addColorStop(1, "#431918");
    c.fillStyle = g;
    c.fillRect(x - 0.045, -h * 0.32, 0.09, h * 0.86);
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(x + i * 0.011, -h * 0.29);
      c.bezierCurveTo(
        x + i * 0.01 + 0.012,
        0,
        x + i * 0.01 - 0.01,
        0.18,
        x + i * 0.011,
        h * 0.5,
      );
      stroke(c, "#441c144a", 0.002);
    }
    for (const y of [-0.21, 0.32, 0.39]) {
      c.fillStyle = "#211c1a";
      c.fillRect(x - 0.05, h * y, 0.1, 0.035);
      c.fillStyle = "#d19554";
      c.fillRect(x - 0.05, h * y, 0.1, 0.004);
    }
  }
  c.fillStyle = "#a73c22";
  c.fillRect(-span - 0.11, -h * 0.236, 2 * span + 0.22, 0.034);
  for (const [y, color] of [
    [0.024, "#b64522"],
    [0, "#241b1c"],
  ] as const) {
    const edge = span + 0.18;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-edge, y - h * 0.4);
    c.quadraticCurveTo(0, y - h * 0.28, edge, y - h * 0.4);
    c.lineTo(edge - 0.04, y - h * 0.35);
    c.quadraticCurveTo(0, y - h * 0.23, -edge + 0.04, y - h * 0.35);
    c.fill();
  }
  c.beginPath();
  c.moveTo(-span, -h * 0.195);
  c.quadraticCurveTo(0, -h * 0.06, span, -h * 0.195);
  stroke(c, "#d1a56b", 0.006);
  for (let i = -3; i <= 3; i++) {
    const v = i / 4;
    c.save();
    c.translate(v * span, -h * (0.1275 + 0.0675 * v * v));
    c.rotate(0.14 * Math.cos(t * 12 + i));
    c.fillStyle = "#f7e4bd";
    c.fillRect(-0.012, 0, 0.024, 0.054);
    c.fillStyle = "#ae3f26";
    c.fillRect(-0.006, 0.01, 0.012, 0.013);
    c.restore();
  }
}

export function paint(
  c: Ink,
  a: Art,
  u: number,
  x: number,
  y: number,
  mask: HTMLCanvasElement | null,
  reduce: boolean,
  low = false,
) {
  const { width, height } = c.canvas,
    d = Math.min(width, height);
  const full = [1, 3, 5].includes(a.effect);
  if (full) {
    x = width / 2;
    y = height / 2;
  }
  const t = reduce ? 0.49 : clamp(u);
  c.save();
  c.globalAlpha = clamp(Math.min(u * 8, (1 - u) * 5));
  c.lineCap = "round";
  c.translate(x, y);
  c.scale(d, d);
  glow(c, 0, 0, 0.72, a.color);
  switch (a.effect) {
    case 0:
      bloom(c, t, low);
      break;
    case 1:
      loom(c, t, width / d, height / d, low);
      break;
    case 2:
      storm(c, t, low);
      break;
    case 3:
      paper(c, t, mask, width / d, height / d, low);
      break;
    case 4:
      lantern(c, t, low);
      break;
    case 5:
      gate(c, t, width / d, height / d);
  }
  c.restore();
}
