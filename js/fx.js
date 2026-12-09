// Confetes e partículas em um canvas de tela cheia.

const TAU = Math.PI * 2;

export class Confetti {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.running = false;
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    if ('ResizeObserver' in window) {
      this.observer = new ResizeObserver(this.resize);
      this.observer.observe(canvas);
    }
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(1, Math.round(rect.height || window.innerHeight));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  burst(x, y, { count = 90, colors = [], power = 13, spread = TAU, angle = -Math.PI / 2 } = {}) {
    if (this.reduceMotion) count = Math.min(count, 24);
    for (let index = 0; index < count; index += 1) {
      const direction = angle + (Math.random() - 0.5) * spread;
      const speed = power * (0.35 + Math.random() * 0.9);
      this.particles.push({
        x: x + (Math.random() - 0.5) * 46,
        y: y + (Math.random() - 0.5) * 34,
        vx: Math.cos(direction) * speed,
        vy: Math.sin(direction) * speed - 3,
        size: 4 + Math.random() * 7,
        color: colors[Math.floor(Math.random() * colors.length)] || '#a78bfa',
        rotation: Math.random() * TAU,
        spin: (Math.random() - 0.5) * 0.3,
        life: 1,
        decay: 0.008 + Math.random() * 0.008,
        shape: Math.random() < 0.25 ? 'circle' : 'rect',
      });
    }
    this.start();
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      const { ctx } = this;
      ctx.clearRect(0, 0, this.width, this.height);
      this.particles = this.particles.filter((particle) => particle.life > 0);

      for (const particle of this.particles) {
        particle.vy += 0.34;
        particle.vx *= 0.988;
        particle.vy *= 0.992;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.rotation += particle.spin;
        particle.life -= particle.decay;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, particle.life));
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);
        ctx.fillStyle = particle.color;
        if (particle.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, particle.size / 2, 0, TAU);
          ctx.fill();
        } else {
          ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
        }
        ctx.restore();
      }

      if (this.particles.length) {
        requestAnimationFrame(loop);
      } else {
        this.running = false;
        ctx.clearRect(0, 0, this.width, this.height);
      }
    };
    requestAnimationFrame(loop);
  }
}
