/**
 * Motor de Partículas Steampunk & Efeitos Cibernéticos
 * Gerencia vapor de chaminés, fuligem dourada e dados holográficos da manopla.
 */

class ParticleEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.maxParticles = 65;
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.initParticles();
    this.animate();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  initParticles() {
    this.particles = [];
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push(this.createParticle());
    }
  }

  createParticle() {
    const typeChoice = Math.random();
    let type = 'ember';
    let x, y, vx, vy, size, life, maxLife, color;

    if (typeChoice < 0.45) {
      // Vapor das chaminés industriais
      type = 'steam';
      // Origem nas chaminés: esquerda (35% x) ou direita (92% x)
      const isLeftStack = Math.random() > 0.4;
      x = isLeftStack 
        ? (this.width * 0.35 + (Math.random() * 60 - 30)) 
        : (this.width * 0.92 + (Math.random() * 50 - 25));
      y = this.height * (0.35 + Math.random() * 0.1);
      vx = (Math.random() - 0.2) * 0.6;
      vy = -(Math.random() * 1.2 + 0.5);
      size = Math.random() * 14 + 10;
      life = 0;
      maxLife = Math.random() * 180 + 120;
      color = 'rgba(215, 205, 195, ';
    } else if (typeChoice < 0.75) {
      // Fagulhas e fuligem dourada ambiente
      type = 'ember';
      x = Math.random() * this.width;
      y = Math.random() * this.height;
      vx = (Math.random() - 0.5) * 0.4;
      vy = -(Math.random() * 0.6 + 0.2);
      size = Math.random() * 2.5 + 1;
      life = Math.random() * 60;
      maxLife = Math.random() * 200 + 100;
      color = 'rgba(255, 185, 75, ';
    } else {
      // Pulsos cibernéticos da manopla (ao redor de 58% X, 43% Y)
      type = 'cyber';
      x = this.width * 0.58 + (Math.random() * 50 - 25);
      y = this.height * 0.43 + (Math.random() * 60 - 30);
      vx = (Math.random() - 0.5) * 0.8;
      vy = (Math.random() - 0.5) * 0.8;
      size = Math.random() * 3 + 1.5;
      life = 0;
      maxLife = Math.random() * 70 + 40;
      color = 'rgba(0, 240, 255, ';
    }

    return { type, x, y, vx, vy, size, life, maxLife, color };
  }

  animate() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.particles.length; i++) {
      let p = this.particles[i];
      p.life++;
      p.x += p.vx;
      p.y += p.vy;

      if (p.type === 'steam') {
        p.size += 0.15; // Vapor expande conforme sobe
      }

      const progress = p.life / p.maxLife;
      let alpha = 0;

      if (progress < 0.2) {
        alpha = progress / 0.2;
      } else if (progress > 0.7) {
        alpha = (1 - progress) / 0.3;
      } else {
        alpha = 1;
      }

      if (p.type === 'steam') alpha *= 0.18;
      if (p.type === 'ember') alpha *= 0.75;
      if (p.type === 'cyber') alpha *= 0.85;

      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

      if (p.type === 'cyber') {
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = '#00f0ff';
      } else if (p.type === 'ember') {
        this.ctx.shadowBlur = 6;
        this.ctx.shadowColor = '#ffaa00';
      }

      this.ctx.fillStyle = `${p.color}${Math.max(0, alpha)})`;
      this.ctx.fill();
      this.ctx.restore();

      if (p.life >= p.maxLife || p.y < -50 || p.x < -50 || p.x > this.width + 50) {
        this.particles[i] = this.createParticle();
      }
    }

    requestAnimationFrame(() => this.animate());
  }
}

window.ParticleEngine = ParticleEngine;
