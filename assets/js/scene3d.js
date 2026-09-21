/**
 * Controlador de Cena 3D, Câmera Cinemática e Parallax
 * Navega pelo cenário steampunk com foco em estações e sensação de profundidade.
 */

class Scene3DController {
  constructor() {
    this.viewport = document.getElementById('scene-viewport');
    this.wrapper = document.getElementById('scene-canvas-wrapper');
    
    // Estados do Mouse / Parallax
    this.mouse = { x: 0.5, y: 0.5, prevX: 0.5, prevY: 0.5, speed: 0 };
    this.targetTilt = { x: 0, y: 0 };
    this.currentTilt = { x: 0, y: 0 };

    // Estados da Câmera
    this.currentCamera = { x: 50, y: 50, zoom: 1 };
    this.targetCamera = { x: 50, y: 50, zoom: 1 };
    this.activeStation = 'overview';

    // Telemetria de Pressão dos Manômetros
    this.pressure = 35; // PSI base
    this.targetPressure = 35;

    // Definições de Estações Cinemáticas (% x, % y, zoom)
    this.stations = {
      overview: { x: 50, y: 50, zoom: 1.0 },
      inventor: { x: 50, y: 34, zoom: 1.75 },     // O Inventor central
      portfolio: { x: 28, y: 56, zoom: 2.15 },    // Estação Dev & Robôs de código
      agents: { x: 75, y: 62, zoom: 2.05 },       // Wall-E & Marvin
      contact: { x: 71, y: 26, zoom: 1.65 }       // Torre do Relógio / Transmissor
    };

    this.stage = document.getElementById('scene-stage');

    this.fitStage();
    this.initEvents();
    this.renderLoop();
  }

  // Encaixa o palco matematicamente nas dimensões da arte original (2752x1536)
  fitStage() {
    if (!this.wrapper || !this.stage) return;
    const w = this.wrapper.clientWidth;
    const h = this.wrapper.clientHeight;
    const imgRatio = 2752 / 1536; // 1.7916666667
    const winRatio = w / h;

    let stageW, stageH, left, top;

    if (winRatio > imgRatio) {
      // Janela mais larga que 16:9: largura preenche 100%, altura proporcional
      stageW = w;
      stageH = w / imgRatio;
      left = 0;
      top = (h - stageH) / 2;
    } else {
      // Janela mais alta que 16:9: altura preenche 100%, largura proporcional
      stageH = h;
      stageW = h * imgRatio;
      left = (w - stageW) / 2;
      top = 0;
    }

    this.stage.style.width = `${stageW}px`;
    this.stage.style.height = `${stageH}px`;
    this.stage.style.left = `${left}px`;
    this.stage.style.top = `${top}px`;

    // Sincroniza partículas
    const pCanvas = document.getElementById('particles-canvas');
    if (pCanvas) {
      pCanvas.width = stageW;
      pCanvas.height = stageH;
    }
  }

  initEvents() {
    // Redimensionamento de janela dinâmico (mantém botões 100% travados na imagem)
    window.addEventListener('resize', () => this.fitStage());

    // Rastreamento do mouse para Parallax 3D
    window.addEventListener('mousemove', (e) => {
      const normX = e.clientX / window.innerWidth;
      const normY = e.clientY / window.innerHeight;

      const dx = normX - this.mouse.prevX;
      const dy = normY - this.mouse.prevY;
      const speed = Math.sqrt(dx * dx + dy * dy) * 100;

      this.mouse.x = normX;
      this.mouse.y = normY;
      this.mouse.speed = speed;
      this.mouse.prevX = normX;
      this.mouse.prevY = normY;

      // O fundo permanece estável e estático sem inclinação com o cursor
      this.targetTilt.x = 0;
      this.targetTilt.y = 0;

      // Pressão reativa do vapor continua funcionando ao mover o mouse
      this.targetPressure = Math.min(100, 35 + speed * 15);
    });

    // Tecla Esc para resetar câmera para Visão Geral
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.goToStation('overview');
      }
    });
  }

  // Desloca e focaliza a câmera na estação desejada
  goToStation(stationName) {
    if (!this.stations[stationName]) return;
    
    this.activeStation = stationName;
    this.targetCamera = { ...this.stations[stationName] };

    // Toca som mecânico e de vapor na transição
    if (window.steampunkAudio) {
      window.steampunkAudio.playSteamRelease();
      window.steampunkAudio.playMechanicalClick();
    }

    // Atualiza botões ativos na interface
    document.querySelectorAll('.steampunk-btn, .hud-btn').forEach((btn) => {
      if (btn.dataset.station === stationName) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  renderLoop() {
    // Interpolação suave do Tilt 3D (lerp)
    this.currentTilt.x += (this.targetTilt.x - this.currentTilt.x) * 0.08;
    this.currentTilt.y += (this.targetTilt.y - this.currentTilt.y) * 0.08;

    // Interpolação suave da Câmera (lerp cinematográfico)
    this.currentCamera.x += (this.targetCamera.x - this.currentCamera.x) * 0.07;
    this.currentCamera.y += (this.targetCamera.y - this.currentCamera.y) * 0.07;
    this.currentCamera.zoom += (this.targetCamera.zoom - this.currentCamera.zoom) * 0.07;

    // Interpolação da Pressão do Manômetro
    this.pressure += (this.targetPressure - this.pressure) * 0.06;
    this.targetPressure += (35 - this.targetPressure) * 0.02; // Volta gradualmente para a pressão base

    // Cálculo das coordenadas de translação em pixels
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Limite seguro de translação para garantir que a imagem preencha 100% da tela sem bordas pretas
    const safeZoom = Math.max(0, this.currentCamera.zoom - 1);
    const maxOffsetX = safeZoom * (width / 2);
    const maxOffsetY = safeZoom * (height / 2);
    const offsetX = ((50 - this.currentCamera.x) / 50) * maxOffsetX;
    const offsetY = ((50 - this.currentCamera.y) / 50) * maxOffsetY;

    // Aplicação da matriz de transformação no Viewport (estável, sem inclinação do mouse)
    if (this.viewport) {
      this.viewport.style.transform = `
        scale(${this.currentCamera.zoom.toFixed(3)})
        translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0)
      `;
    }

    // Atualização dinâmica dos ponteiros dos manômetros
    this.updateGauges();

    requestAnimationFrame(() => this.renderLoop());
  }

  updateGauges() {
    // Ângulo baseado na pressão atual (de -45deg a +85deg)
    const angle = -45 + (this.pressure / 100) * 130;
    
    // Atualiza todos os manômetros de botões da imagem e do HUD
    const needles = document.querySelectorAll('.gauge-needle, .art-needle');
    needles.forEach(needle => {
      needle.style.setProperty('--target-angle', `${angle}deg`);
      needle.style.setProperty('--art-angle', `${angle}deg`);
      needle.style.transform = `translateX(-50%) rotate(${angle}deg)`;
    });

    // Atualiza texto de telemetria caso exista
    const teleVal = document.getElementById('pressure-display-val');
    if (teleVal) {
      teleVal.textContent = `${Math.round(this.pressure)} PSI`;
    }
  }
}

window.Scene3DController = Scene3DController;
