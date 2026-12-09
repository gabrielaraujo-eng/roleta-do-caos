// Desenho e animação da roleta no Canvas 2D.

const TAU = Math.PI * 2;
const FONT = "'Rubik', system-ui, sans-serif";

function shade(hex, amount) {
  const value = hex.replace('#', '');
  const number = parseInt(value.length === 3 ? value.replace(/(.)/g, '$1$1') : value, 16);
  const clamp = (channel) => Math.max(0, Math.min(255, Math.round(channel)));
  const r = clamp(((number >> 16) & 255) + amount);
  const g = clamp(((number >> 8) & 255) + amount);
  const b = clamp((number & 255) + amount);
  return `rgb(${r} ${g} ${b})`;
}

function trimLabel(text, max) {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

/** Tenta uma ou duas linhas que caibam na largura; devolve null se não couber. */
function wrapText(text, maxWidth, ctx) {
  if (ctx.measureText(text).width <= maxWidth) return [text];
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;

  let best = null;
  for (let split = 1; split < words.length; split += 1) {
    const first = words.slice(0, split).join(' ');
    const second = words.slice(split).join(' ');
    const width = Math.max(ctx.measureText(first).width, ctx.measureText(second).width);
    if (width <= maxWidth && (!best || width < best.width)) {
      best = { lines: [first, second], width };
    }
  }
  return best ? best.lines : null;
}

export class Wheel {
  constructor(canvas, { colors, onTick }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.colors = colors;
    this.onTick = onTick || (() => {});
    this.items = [];
    this.rotation = -Math.PI / 2;
    this.size = 0;
    this.dpr = 1;
    this.frame = 0;
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.spinning = false;

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    if ('ResizeObserver' in window) {
      this.observer = new ResizeObserver(this.resize);
      this.observer.observe(canvas);
    }
    this.resize();
  }

  get count() {
    return this.items.length;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const size = Math.max(1, Math.round(rect.width || 320));
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    if (size === this.size && dpr === this.dpr) return;
    this.size = size;
    this.dpr = dpr;
    this.canvas.width = Math.round(size * dpr);
    this.canvas.height = Math.round(size * dpr);
    this.draw();
  }

  setItems(items) {
    this.items = items.slice();
    this.draw();
  }

  draw() {
    const { ctx, size } = this;
    if (!ctx || !size) return;
    const center = size / 2;
    const radius = center - size * 0.075;
    const segments = Math.max(1, this.items.length);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // Halo externo.
    ctx.save();
    const halo = ctx.createRadialGradient(center, center, radius * 0.72, center, center, center);
    halo.addColorStop(0, 'rgba(124, 58, 237, 0)');
    halo.addColorStop(0.82, 'rgba(124, 58, 237, 0.16)');
    halo.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(center, center, center, 0, TAU);
    ctx.fill();
    ctx.restore();

    if (!this.items.length) {
      this.drawEmpty(center, radius);
      return;
    }

    const step = TAU / segments;

    for (let index = 0; index < segments; index += 1) {
      const start = this.rotation + index * step;
      const end = start + step;
      const mid = start + step / 2;
      const base = this.colors[index % this.colors.length];

      const gradient = ctx.createLinearGradient(
        center + Math.cos(mid) * radius * 0.08,
        center + Math.sin(mid) * radius * 0.08,
        center + Math.cos(mid) * radius,
        center + Math.sin(mid) * radius,
      );
      gradient.addColorStop(0, shade(base, 34));
      gradient.addColorStop(0.55, base);
      gradient.addColorStop(1, shade(base, -26));

      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, size * 0.004);
      ctx.strokeStyle = 'rgba(8, 6, 15, 0.85)';
      ctx.stroke();
    }

    // Texto dos segmentos: até duas linhas, fonte reduzida e reticências no limite.
    const fontScale = segments > 24 ? 0.026 : segments > 16 ? 0.03 : segments > 9 ? 0.034 : 0.039;
    const baseFont = Math.max(10, Math.min(size * 0.052, size * fontScale * 1.35));
    const maxWidth = radius * 0.54;

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(5, 3, 12, 0.65)';

    for (let index = 0; index < segments; index += 1) {
      const mid = this.rotation + index * step + step / 2;
      const flip = Math.cos(mid) < 0;
      const raw = String(this.items[index]).slice(0, 48);
      let fontSize = baseFont;
      let lines = null;

      ctx.font = `700 ${fontSize}px ${FONT}`;
      while (fontSize >= 10) {
        lines = wrapText(raw, maxWidth, ctx);
        if (lines) break;
        fontSize -= 1;
        ctx.font = `700 ${fontSize}px ${FONT}`;
      }

      if (!lines) {
        fontSize = 10;
        ctx.font = `700 ${fontSize}px ${FONT}`;
        let label = raw;
        while (label.length > 2 && ctx.measureText(label).width > maxWidth) {
          label = trimLabel(label, label.length - 2);
        }
        lines = [label];
      }

      ctx.save();
      ctx.shadowBlur = fontSize * 0.45;
      ctx.translate(center, center);
      ctx.rotate(mid);
      if (flip) {
        ctx.rotate(Math.PI);
        ctx.textAlign = 'left';
      } else {
        ctx.textAlign = 'right';
      }
      const x = (flip ? -1 : 1) * radius * 0.9;
      const gap = fontSize * 0.56;
      if (lines.length === 1) {
        ctx.fillText(lines[0], x, 0);
      } else {
        ctx.fillText(lines[0], x, -gap);
        ctx.fillText(lines[1], x, gap);
      }
      ctx.restore();
    }
    ctx.restore();

    // Profundidade no centro.
    const vignette = ctx.createRadialGradient(
      center,
      center,
      radius * 0.15,
      center,
      center,
      radius,
    );
    vignette.addColorStop(0, 'rgba(5, 3, 12, 0.34)');
    vignette.addColorStop(0.3, 'rgba(5, 3, 12, 0.05)');
    vignette.addColorStop(1, 'rgba(5, 3, 12, 0.22)');
    ctx.fillStyle = vignette;
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, TAU);
    ctx.fill();

    this.drawRim(center, radius);
  }

  drawEmpty(center, radius) {
    const { ctx, size } = this;
    const slots = 10;
    const step = TAU / slots;
    ctx.save();
    for (let index = 0; index < slots; index += 1) {
      const start = this.rotation + index * step;
      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, start, start + step);
      ctx.closePath();
      ctx.fillStyle = index % 2 ? 'rgba(124, 58, 237, 0.14)' : 'rgba(37, 99, 235, 0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(8, 6, 15, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(226, 220, 255, 0.72)';
    ctx.font = `600 ${Math.max(11, size * 0.03)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Adicione nomes para girar', center, center + radius * 0.66);
    ctx.restore();
    this.drawRim(center, radius);
  }

  drawRim(center, radius) {
    const { ctx, size } = this;
    ctx.save();
    const rim = ctx.createLinearGradient(0, 0, size, size);
    rim.addColorStop(0, '#a78bfa');
    rim.addColorStop(0.5, '#38bdf8');
    rim.addColorStop(1, '#fb923c');
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(2, size * 0.009);
    ctx.shadowColor = 'rgba(124, 58, 237, 0.75)';
    ctx.shadowBlur = size * 0.035;
    ctx.beginPath();
    ctx.arc(center, center, radius + size * 0.008, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Luzes da borda.
    const lights = 24;
    ctx.save();
    for (let index = 0; index < lights; index += 1) {
      const angle = this.rotation + (index / lights) * TAU;
      const x = center + Math.cos(angle) * (radius + size * 0.03);
      const y = center + Math.sin(angle) * (radius + size * 0.03);
      const bright = this.spinning ? index % 2 === Math.floor(performance.now() / 90) % 2 : index % 3 === 0;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.3, size * 0.0042), 0, TAU);
      ctx.fillStyle = bright ? '#fef3c7' : 'rgba(196, 181, 253, 0.35)';
      ctx.shadowColor = 'rgba(251, 146, 60, 0.9)';
      ctx.shadowBlur = bright ? size * 0.012 : 0;
      ctx.fill();
    }
    ctx.restore();
  }

  spinTo(index, duration = 4200) {
    return new Promise((resolve) => {
      const segments = Math.max(1, this.items.length);
      const step = TAU / segments;
      const jitter = (Math.random() - 0.5) * step * 0.62;
      const target = -Math.PI / 2 - (index + 0.5) * step + jitter;
      const start = this.rotation;
      const delta = ((target - start) % TAU + TAU) % TAU;
      const turns = this.reduceMotion ? 1 : 5 + Math.floor(Math.random() * 3);
      const total = turns * TAU + delta;
      const time = this.reduceMotion ? Math.min(950, duration * 0.25) : duration;
      const began = performance.now();
      let lastSegment = -1;

      this.spinning = true;
      cancelAnimationFrame(this.frame);

      const tick = (now) => {
        const progress = Math.min(1, (now - began) / time);
        const eased = 1 - Math.pow(1 - progress, 5);
        this.rotation = start + total * eased;

        const underPointer = Math.floor(
          (((-Math.PI / 2 - this.rotation) % TAU) + TAU) % TAU / step,
        );
        if (underPointer !== lastSegment) {
          lastSegment = underPointer;
          this.onTick(underPointer);
        }

        this.draw();

        if (progress < 1) {
          this.frame = requestAnimationFrame(tick);
        } else {
          this.rotation = target;
          this.spinning = false;
          this.draw();
          resolve(index);
        }
      };

      this.frame = requestAnimationFrame(tick);
    });
  }
}
