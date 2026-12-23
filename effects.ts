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
      for (let i = 0; i < 240; i++) {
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
export function paint(
  c: CanvasRenderingContext2D,
  a: Art,
  u: number,
  x: number,
  y: number,
  mask: HTMLCanvasElement | null,
  reduce: boolean,
) {
  const { width: w, height: h } = c.canvas,
    d = Math.min(w, h),
    r = d * 0.38;
  if (a.effect === 1 || a.effect === 5) {
    x = w / 2;
    y = h / 2;
  }
  c.save();
  c.globalAlpha = Math.min(1, u * 9, (1 - u) * 4);
  if (reduce) u = 0.5;
  const light = c.createRadialGradient(x, y, 0, x, y, d * 0.8);
  light.addColorStop(0, a.color + "64");
  light.addColorStop(1, a.color + "00");
  c.fillStyle = light;
  c.fillRect(0, 0, w, h);
  c.translate(x, y);
  c.strokeStyle = c.fillStyle = a.color;
  c.lineWidth = d * 0.005;
  c.lineCap = "round";
  c.shadowBlur = reduce ? 0 : 10;
  c.shadowColor = a.color;
  const grow = Math.min(1, u * 3);
  switch (a.effect) {
    case 0:
      for (let i = 0; i < 42; i++) {
        c.save();
        c.rotate(i * 2.4 + u * 1.7);
        c.translate(0, -r * (0.15 + (i % 9) / 10) * Math.sqrt(u) * 1.5);
        c.rotate(u * 4 + i);
        const s =
          d * (0.018 + 0.028 * Math.sin(u * Math.PI)) * (1 + (i % 3) * 0.23);
        c.fillStyle = ["#fff3b6", "#ffac48", "#f44822"][i % 3];
        c.beginPath();
        c.moveTo(0, s);
        c.bezierCurveTo(-s, -s * 0.4, 0, -s, 0, -s * 1.6);
        c.bezierCurveTo(s * 0.84, -s * 0.2, s * 0.6, 0, 0, s);
        c.fill();
        c.restore();
      }
      break;
    case 1:
      for (let i = -7; i <= 7; i++)
        for (const k of [-1, 1]) {
          c.beginPath();
          c.strokeStyle = k > 0 ? "#a9ebff" : "#359de3";
          for (let j = 0; j <= 100 * grow; j++) {
            let v = j / 100;
            c.lineTo(
              (v - 0.5) * w,
              h * (i * 0.089 + k * 0.32 * Math.sin(v * 4 + u * 5 + i * 0.24)),
            );
          }
          c.stroke();
        }
      break;
    case 2:
      for (let i = -4; i <= 4; i++) {
        c.beginPath();
        c.moveTo(0, 0);
        c.strokeStyle = i % 2 ? "#fff" : "#81ccff";
        for (let j = 1; j < 24 * grow; j++) {
          const dx =
              r *
              ((i * j) / 74 +
                0.06 * Math.sin(i * 72 + j * 9 + Math.floor(u * 12))),
            dy = (-r * j) / 16;
          c.lineTo(dx, dy);
          if (j % 6 === 0) {
            c.lineTo(dx + Math.cos(i + j) * r * 0.24, dy - r * 0.16);
            c.moveTo(dx, dy);
          }
        }
        c.stroke();
      }
      break;
    case 3:
      if (mask)
        for (let i of [-2, -1, 1, 2]) {
          c.save();
          c.globalAlpha *= 0.75 / Math.abs(i);
          c.translate(-x, -y);
          for (let j = 0; j < 22; j++) {
            const z = h / 22;
            c.drawImage(
              mask,
              0,
              j * z,
              w,
              z,
              i * d * 0.25 * grow + Math.sin(j + u * 5) * u * d * 0.08,
              j * z - u * u * j,
              w,
              z,
            );
          }
          c.restore();
        }
      else
        for (let i = 0; i < 42; i++) {
          c.rotate(2.4);
          c.fillRect(r * u * (1 + (i % 3)), 0, d * 0.035, d * 0.06);
        }
      break;
    case 4:
      for (let i = 0; i < 10; i++) {
        c.beginPath();
        c.ellipse(0, 0, r * (1.2 - u), r * 0.25, i * 0.34 + 4 * u, 0, 4.9);
        c.stroke();
      }
      c.fillStyle = "#fff2ab";
      c.beginPath();
      c.ellipse(0, 0, r * 0.26 * grow, r * 0.37 * grow, 0, 0, tau);
      c.fill();
      for (let s of [-1, 1])
        c.fillRect(-r * 0.17, s * r * 0.34, r * 0.34, r * 0.05);
      break;
    case 5:
      c.shadowBlur = 0;
      c.translate(0, h * 0.53);
      c.scale(1, grow);
      for (const s of [-1, 1]) {
        c.fillStyle = "#693525";
        c.fillRect(s * r * 0.76 - r * 0.08, -h * 0.82, r * 0.16, h);
        c.fillStyle = "#ce8251";
        c.fillRect(s * r * 0.76 - r * 0.08, -h * 0.82, r * 0.035, h);
      }
      c.fillStyle = "#ad5031";
      c.fillRect(-r, -h * 0.69, 2 * r, r * 0.09);
      c.beginPath();
      c.moveTo(-r * 1.25, -h * 0.89);
      c.quadraticCurveTo(0, -h * 0.79, r * 1.25, -h * 0.89);
      c.lineTo(r, -h * 0.76);
      c.lineTo(-r, -h * 0.76);
      c.fill();
  }
  c.restore();
}
let audio: AudioContext | undefined;
export function unlock() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {}
}
export function tone(a?: Art) {
  if (!audio) return;
  const t = audio.currentTime;
  for (let i = 0; i < (a ? 7 : 1); i++) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      s = t + i * 0.08;
    osc.type = a?.effect === 2 ? "sawtooth" : "sine";
    osc.frequency.value = a ? a.sound * [1, 1.5, 2, 3, 2, 1.5, 1][i] : 840;
    osc.frequency.exponentialRampToValueAtTime(
      osc.frequency.value * (a ? 1.06 : 0.4),
      s + 0.1,
    );
    gain.gain.setValueAtTime(0.001, s);
    gain.gain.exponentialRampToValueAtTime(0.061, s + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, s + (a?.name ? 1 : 0.09));
    osc.connect(gain).connect(audio.destination);
    osc.start(s);
    osc.stop(s + 1.1);
  }
}
