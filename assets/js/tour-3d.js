import * as THREE from 'three';

/**
 * TOUR VIRTUAL 3D DE VISTORIA IMOBILIÁRIA - QUARTO (3m x 4m x 3m)
 * Reprodução fiel com fotos reais fornecidas
 * Desenvolvido por João Paulo Nunes (Corretor de Imóveis & Engenheiro de Software)
 */

class RoomAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (this.ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContext();
  }

  playFootstep() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // Som de passos leves em piso cerâmico
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140 + Math.random() * 30, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.07);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playClick() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.04);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}

class RealRoomTour {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.audio = new RoomAudio();

    this.scene = null;
    this.camera = null;
    this.renderer = null;

    // Dimensões Exatas do Quarto (3m de largura x 4m de comprimento x 3m de altura)
    this.roomSize = {
      width: 3.0,
      length: 4.0,
      height: 3.0
    };

    // Posição e Olhar do Jogador (Câmera em primeira pessoa)
    this.player = {
      pos: new THREE.Vector3(0, 1.65, 1.4), // Começa próximo à porta olhando para a janela
      targetPos: new THREE.Vector3(0, 1.65, 1.4),
      yaw: 0,
      pitch: 0,
      targetYaw: 0,
      targetPitch: 0,
      speed: 0.09,
      headBob: 0,
      lastStep: 0
    };

    this.keys = {
      w: false, s: false, a: false, d: false,
      arrowup: false, arrowdown: false, arrowleft: false, arrowright: false
    };

    this.isDragging = false;
    this.prevMouse = { x: 0, y: 0 };
    this.lightOn = true;

    this.hotspots = [];
    this.clock = new THREE.Clock();

    this.init();
  }

  init() {
    this.setupScene();
    this.buildRoomArchitecture();
    this.setupLighting();
    this.setupEventListeners();
    this.setupHUD();

    this.animate();
  }

  setupScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf2f2f4);

    this.camera = new THREE.PerspectiveCamera(
      68,
      window.innerWidth / window.innerHeight,
      0.1,
      60
    );
    this.camera.position.copy(this.player.pos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    this.container.appendChild(this.renderer.domElement);
  }

  buildRoomArchitecture() {
    const loader = new THREE.TextureLoader();

    // Textura do Piso Cerâmico Real (Imagem 2 recortada)
    const pisoTex = loader.load('/assets/quarto/piso.png');
    pisoTex.wrapS = THREE.RepeatWrapping;
    pisoTex.wrapT = THREE.RepeatWrapping;
    pisoTex.repeat.set(4, 7);
    pisoTex.colorSpace = THREE.SRGBColorSpace;

    const pisoMat = new THREE.MeshStandardMaterial({
      map: pisoTex,
      roughness: 0.28,
      metalness: 0.08
    });

    // 1. PISO (3m x 4m)
    const floorGeo = new THREE.PlaneGeometry(this.roomSize.width, this.roomSize.length);
    const floorMesh = new THREE.Mesh(floorGeo, pisoMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, 0);
    this.scene.add(floorMesh);

    // 2. TETO BRANCO COM BOCAL
    const tetoTex = loader.load('/assets/quarto/teto.jpg');
    tetoTex.colorSpace = THREE.SRGBColorSpace;
    const tetoMat = new THREE.MeshStandardMaterial({
      map: tetoTex,
      roughness: 0.7
    });

    const ceilingMesh = new THREE.Mesh(floorGeo, tetoMat);
    ceilingMesh.position.set(0, this.roomSize.height, 0);
    ceilingMesh.rotation.x = Math.PI / 2;
    this.scene.add(ceilingMesh);

    // Bocal preto central da lâmpada
    const bocalTex = loader.load('/assets/quarto/bocal.jpg');
    bocalTex.colorSpace = THREE.SRGBColorSpace;
    const bocalMat = new THREE.MeshStandardMaterial({ map: bocalTex, roughness: 0.6 });
    const bocal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 16), bocalMat);
    bocal.position.set(0, this.roomSize.height - 0.05, 0);
    this.scene.add(bocal);

    // 3. PAREDE DO FUNDO (JANELA) - Z = -2.0m
    const paredeJanelaTex = loader.load('/assets/quarto/parede_janela.jpg');
    paredeJanelaTex.colorSpace = THREE.SRGBColorSpace;
    const paredeJanelaMat = new THREE.MeshStandardMaterial({
      map: paredeJanelaTex,
      roughness: 0.5
    });

    const wallNorthGeo = new THREE.PlaneGeometry(this.roomSize.width, this.roomSize.height);
    const wallNorth = new THREE.Mesh(wallNorthGeo, paredeJanelaMat);
    wallNorth.position.set(0, this.roomSize.height / 2, -this.roomSize.length / 2);
    this.scene.add(wallNorth);

    // Janela com textura de alta fidelidade e vista externa
    const janelaTex = loader.load('/assets/quarto/janela.jpg');
    janelaTex.colorSpace = THREE.SRGBColorSpace;
    const janelaMat = new THREE.MeshStandardMaterial({
      map: janelaTex,
      roughness: 0.3
    });
    const janelaMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.25), janelaMat);
    janelaMesh.position.set(-0.08, 1.62, -this.roomSize.length / 2 + 0.01);
    this.scene.add(janelaMesh);

    // 4. PAREDE DA FRENTE (PORTA) - Z = +2.0m
    const paredePortaTex = loader.load('/assets/quarto/parede_porta.jpg');
    paredePortaTex.colorSpace = THREE.SRGBColorSpace;
    const paredePortaMat = new THREE.MeshStandardMaterial({
      map: paredePortaTex,
      roughness: 0.5
    });

    const wallSouth = new THREE.Mesh(wallNorthGeo, paredePortaMat);
    wallSouth.position.set(0, this.roomSize.height / 2, this.roomSize.length / 2);
    wallSouth.rotation.y = Math.PI;
    this.scene.add(wallSouth);

    // Porta real posicionada na parede
    const portaTex = loader.load('/assets/quarto/porta.jpg');
    portaTex.colorSpace = THREE.SRGBColorSpace;
    const portaMat = new THREE.MeshStandardMaterial({
      map: portaTex,
      roughness: 0.4
    });
    const portaMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 2.15), portaMat);
    portaMesh.position.set(0.68, 1.08, this.roomSize.length / 2 - 0.01);
    portaMesh.rotation.y = Math.PI;
    this.scene.add(portaMesh);

    // Interruptor Legrand ao lado da porta
    const interruptorTex = loader.load('/assets/quarto/interruptor.jpg');
    interruptorTex.colorSpace = THREE.SRGBColorSpace;
    const interruptorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 0.18),
      new THREE.MeshStandardMaterial({ map: interruptorTex, roughness: 0.4 })
    );
    interruptorMesh.position.set(0.06, 1.25, this.roomSize.length / 2 - 0.015);
    interruptorMesh.rotation.y = Math.PI;
    this.scene.add(interruptorMesh);

    // 5. PAREDE LATERAL ESQUERDA - X = -1.5m
    const paredeLateralTex = loader.load('/assets/quarto/parede_lateral.jpg');
    paredeLateralTex.colorSpace = THREE.SRGBColorSpace;
    const wallWestGeo = new THREE.PlaneGeometry(this.roomSize.length, this.roomSize.height);
    const wallWest = new THREE.Mesh(
      wallWestGeo,
      new THREE.MeshStandardMaterial({ map: paredeLateralTex, roughness: 0.5 })
    );
    wallWest.position.set(-this.roomSize.width / 2, this.roomSize.height / 2, 0);
    wallWest.rotation.y = Math.PI / 2;
    this.scene.add(wallWest);

    // 6. PAREDE LATERAL DIREITA - X = +1.5m
    const paredeOpostaTex = loader.load('/assets/quarto/parede_oposta.jpg');
    paredeOpostaTex.colorSpace = THREE.SRGBColorSpace;
    const wallEast = new THREE.Mesh(
      wallWestGeo,
      new THREE.MeshStandardMaterial({ map: paredeOpostaTex, roughness: 0.5 })
    );
    wallEast.position.set(this.roomSize.width / 2, this.roomSize.height / 2, 0);
    wallEast.rotation.y = -Math.PI / 2;
    this.scene.add(wallEast);

    // 7. RODAPÉ CERÂMICO (Em todo o perímetro da base)
    const rodapeMat = new THREE.MeshStandardMaterial({ color: 0xd6cbbd, roughness: 0.4 });
    const rHeight = 0.08;
    const rThick = 0.02;

    const rodapeNorth = new THREE.Mesh(new THREE.BoxGeometry(this.roomSize.width, rHeight, rThick), rodapeMat);
    rodapeNorth.position.set(0, rHeight / 2, -this.roomSize.length / 2 + rThick / 2);
    this.scene.add(rodapeNorth);

    const rodapeSouth = new THREE.Mesh(new THREE.BoxGeometry(this.roomSize.width, rHeight, rThick), rodapeMat);
    rodapeSouth.position.set(0, rHeight / 2, this.roomSize.length / 2 - rThick / 2);
    this.scene.add(rodapeSouth);

    const rodapeWest = new THREE.Mesh(new THREE.BoxGeometry(rThick, rHeight, this.roomSize.length), rodapeMat);
    rodapeWest.position.set(-this.roomSize.width / 2 + rThick / 2, rHeight / 2, 0);
    this.scene.add(rodapeWest);

    const rodapeEast = new THREE.Mesh(new THREE.BoxGeometry(rThick, rHeight, this.roomSize.length), rodapeMat);
    rodapeEast.position.set(this.roomSize.width / 2 - rThick / 2, rHeight / 2, 0);
    this.scene.add(rodapeEast);

    // Hotspots Interativos de Vistoria
    this.addHotspot(
      new THREE.Vector3(-0.08, 1.6, -1.85),
      'Janela com Veneziana em Alumínio',
      'Esquadria em alumínio anodizado escuro com veneziana de correr e vista externa livre.'
    );

    this.addHotspot(
      new THREE.Vector3(0, 0.2, 0),
      'Piso Cerâmico 45x45 & Rodapé',
      'Piso cerâmico bege esmaltado brilhante com rejunte alinhado e rodapé cerâmico perimetral.'
    );

    this.addHotspot(
      new THREE.Vector3(0.68, 1.2, 1.85),
      'Porta com Fechadura & Batente',
      'Porta de madeira com batente metálico, fechadura com chave e maçaneta cromada.'
    );

    this.addHotspot(
      new THREE.Vector3(0.06, 1.25, 1.85),
      'Interruptor Legrand',
      'Interruptor elétrico monopolar instalado e funcional.'
    );

    this.addHotspot(
      new THREE.Vector3(0, 2.75, 0),
      'Ponto de Luz no Teto',
      'Bocal central de teto com fiação embutida para instalação de luminária ou plafon.'
    );
  }

  setupLighting() {
    // Luz ambiente difusa suave para clarear os cantos do cômodo
    this.ambientLight = new THREE.AmbientLight(0xffffff, 1.6);
    this.scene.add(this.ambientLight);

    // Luz natural vindo da janela
    this.windowLight = new THREE.DirectionalLight(0xffffff, 1.4);
    this.windowLight.position.set(0, 2.0, -3.5);
    this.windowLight.target.position.set(0, 1.0, 0);
    this.scene.add(this.windowLight);
    this.scene.add(this.windowLight.target);

    // Lâmpada do bocal do teto (controlável pelo interruptor)
    this.ceilingLight = new THREE.PointLight(0xfff3db, 2.0, 10, 1.0);
    this.ceilingLight.position.set(0, 2.7, 0);
    this.scene.add(this.ceilingLight);
  }

  addHotspot(position, title, desc) {
    const group = new THREE.Group();
    group.position.copy(position);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true })
    );
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.1, 0.13, 24),
      new THREE.MeshBasicMaterial({ color: 0xc59b27, side: THREE.DoubleSide })
    );
    ring.rotation.x = Math.PI / 2;

    group.add(orb);
    group.add(ring);
    group.userData = { title, desc };

    this.scene.add(group);
    this.hotspots.push(group);
  }

  setupEventListeners() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Teclado
    window.addEventListener('keydown', (e) => {
      this.audio.init();
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.keys[k] = true;
      }

      // Atalhos de visualização (1: Janela, 2: Porta, 3: Centro)
      if (e.key === '1') this.lookAtTarget(new THREE.Vector3(0, 1.6, -1.9));
      if (e.key === '2') this.lookAtTarget(new THREE.Vector3(0.5, 1.4, 1.9));
      if (e.key === '3') this.teleport(new THREE.Vector3(0, 1.65, 0));

      // Tecla L para ligar/desligar luz
      if (e.key.toLowerCase() === 'l') {
        this.toggleCeilingLight();
      }
    });

    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (this.keys.hasOwnProperty(k)) {
        this.keys[k] = false;
      }
    });

    // Mouse Look (Arrastar para olhar 360°)
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.audio.init();
      this.isDragging = true;
      this.prevMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.prevMouse.x;
      const dy = e.clientY - this.prevMouse.y;

      this.player.targetYaw -= dx * 0.0035;
      this.player.targetPitch -= dy * 0.003;
      this.player.targetPitch = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, this.player.targetPitch));

      this.prevMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointerup', () => {
      this.isDragging = false;
    });

    // Clique em Hotspots
    dom.addEventListener('click', (e) => {
      const mouse = new THREE.Vector2(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, this.camera);
      const intersects = raycaster.intersectObjects(this.hotspots, true);

      if (intersects.length > 0) {
        let root = intersects[0].object;
        while (root.parent && !root.userData.title) {
          root = root.parent;
        }

        if (root.userData && root.userData.title) {
          this.audio.playClick();
          const speechEl = document.getElementById('broker-speech');
          if (speechEl) {
            speechEl.textContent = `[VISTORIA]: ${root.userData.title} — ${root.userData.desc}`;
          }
        }
      }
    });
  }

  toggleCeilingLight() {
    this.audio.playClick();
    this.lightOn = !this.lightOn;
    this.ceilingLight.intensity = this.lightOn ? 2.0 : 0.0;

    const btnLight = document.getElementById('btn-light-toggle');
    if (btnLight) {
      btnLight.innerHTML = this.lightOn ? '<span>💡</span><span>LUZ: LIGADA</span>' : '<span>🌑</span><span>LUZ: DESLIGADA</span>';
    }

    const speechEl = document.getElementById('broker-speech');
    if (speechEl) {
      speechEl.textContent = this.lightOn
        ? 'Lâmpada do teto acesa. Iluminação artificial ativa.'
        : 'Lâmpada do teto apagada. Iluminação natural diurna vindo pela janela.';
    }
  }

  lookAtTarget(target) {
    this.audio.playClick();
    const dir = new THREE.Vector3().subVectors(target, this.player.pos).normalize();
    this.player.targetYaw = Math.atan2(-dir.x, -dir.z);
    this.player.targetPitch = Math.asin(dir.y);
  }

  teleport(pos) {
    this.audio.playClick();
    this.player.targetPos.copy(pos);
  }

  setupHUD() {
    // Botão Luz
    const btnLight = document.getElementById('btn-light-toggle');
    if (btnLight) {
      btnLight.addEventListener('click', () => {
        this.audio.init();
        this.toggleCeilingLight();
      });
    }

    // Botão Áudio
    const muteBtn = document.getElementById('btn-mute-tour');
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        this.audio.init();
        const isMuted = this.audio.toggleMute();
        muteBtn.innerHTML = isMuted ? '<span>🔇</span><span>ÁUDIO</span>' : '<span>🔊</span><span>ÁUDIO</span>';
      });
    }

    // Botões de Ponto de Vista
    const btnWindow = document.getElementById('btn-view-window');
    if (btnWindow) {
      btnWindow.addEventListener('click', () => {
        this.audio.init();
        this.lookAtTarget(new THREE.Vector3(0, 1.6, -1.95));
      });
    }

    const btnDoor = document.getElementById('btn-view-door');
    if (btnDoor) {
      btnDoor.addEventListener('click', () => {
        this.audio.init();
        this.lookAtTarget(new THREE.Vector3(0.68, 1.2, 1.95));
      });
    }

    const btnCenter = document.getElementById('btn-view-center');
    if (btnCenter) {
      btnCenter.addEventListener('click', () => {
        this.audio.init();
        this.teleport(new THREE.Vector3(0, 1.65, 0));
      });
    }

    // Modal de Ficha Técnica
    const specsBtn = document.getElementById('btn-specs');
    const specsModal = document.getElementById('specs-modal-overlay');
    const closeSpecs = document.getElementById('specs-close-btn');

    if (specsBtn && specsModal) {
      specsBtn.addEventListener('click', () => {
        this.audio.init();
        this.audio.playClick();
        specsModal.classList.add('active');
      });
    }

    if (closeSpecs && specsModal) {
      closeSpecs.addEventListener('click', () => {
        specsModal.classList.remove('active');
      });
    }

    const speechEl = document.getElementById('broker-speech');
    if (speechEl) {
      speechEl.textContent = 'Apresento este quarto com 12 m² de área útil (3,00m x 4,00m e pé-direito de 3,00m). Use W, A, S, D para caminhar pelo cômodo e arraste o mouse para inspecionar cada detalhe em 360°.';
    }
  }

  updateMovement() {
    const forward = new THREE.Vector3(
      -Math.sin(this.player.yaw),
      0,
      -Math.cos(this.player.yaw)
    ).normalize();

    const right = new THREE.Vector3(
      Math.cos(this.player.yaw),
      0,
      -Math.sin(this.player.yaw)
    ).normalize();

    let isMoving = false;

    if (this.keys.w || this.keys.arrowup) {
      this.player.targetPos.addScaledVector(forward, this.player.speed);
      isMoving = true;
    }
    if (this.keys.s || this.keys.arrowdown) {
      this.player.targetPos.addScaledVector(forward, -this.player.speed);
      isMoving = true;
    }
    if (this.keys.a || this.keys.arrowleft) {
      this.player.targetPos.addScaledVector(right, -this.player.speed);
      isMoving = true;
    }
    if (this.keys.d || this.keys.arrowright) {
      this.player.targetPos.addScaledVector(right, this.player.speed);
      isMoving = true;
    }

    // Limites de colisão estritos do quarto (3m x 4m)
    // Largura: de -1.5 a +1.5 -> margem do jogador: -1.25 a +1.25
    // Comprimento: de -2.0 a +2.0 -> margem do jogador: -1.75 a +1.75
    this.player.targetPos.x = Math.max(-1.25, Math.min(1.25, this.player.targetPos.x));
    this.player.targetPos.z = Math.max(-1.75, Math.min(1.75, this.player.targetPos.z));
    this.player.targetPos.y = 1.65;

    // Suavização
    this.player.pos.lerp(this.player.targetPos, 0.15);
    this.player.yaw += (this.player.targetYaw - this.player.yaw) * 0.14;
    this.player.pitch += (this.player.targetPitch - this.player.pitch) * 0.14;

    // Oscilação suave dos passos
    if (isMoving) {
      this.player.headBob += 0.22;
      this.camera.position.y = this.player.pos.y + Math.sin(this.player.headBob) * 0.025;

      const now = performance.now();
      if (now - this.player.lastStep > 340) {
        this.audio.playFootstep();
        this.player.lastStep = now;
      }
    } else {
      this.camera.position.y = this.player.pos.y;
    }

    this.camera.position.x = this.player.pos.x;
    this.camera.position.z = this.player.pos.z;

    this.camera.rotation.set(0, 0, 0);
    this.camera.rotateY(this.player.yaw);
    this.camera.rotateX(this.player.pitch);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const time = this.clock.getElapsedTime();

    this.updateMovement();

    // Rotação dos Hotspots
    this.hotspots.forEach((hs, idx) => {
      hs.rotation.y += 0.025;
      hs.position.y += Math.sin(time * 3 + idx) * 0.0005;
    });

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new RealRoomTour();
});
