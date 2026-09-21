/**
 * Sistema de Áudio Sintetizado Web Audio API
 * Sons mecânicos de engrenagens, manômetros e vapor sem dependências de arquivos externos.
 */

// Limpeza defensiva contra instâncias de áudio zumbis em recargas (HMR)
if (window.steampunkAudio) {
  try {
    window.steampunkAudio.pauseMusic();
  } catch (e) {}
}
if (window.__steampunkBgMusic) {
  try {
    window.__steampunkBgMusic.pause();
    window.__steampunkBgMusic.muted = true;
  } catch (e) {}
}

class SteampunkAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicVolume = 0.35; // Volume inicial da música (35%)
    this.sfxVolume = 0.4; // Volume inicial dos efeitos sonoros (50%)
    this.volume = 0.35; // Compatibilidade
    this.isMusicMuted = true; // Música ambiente inicia desligada
    this.isSfxMuted = false; // Efeitos sonoros mecânicos iniciam ativos
    this.hasInteracted = false;
    this.bgMusic = null;
  }

  get isMuted() {
    return this.isMusicMuted && this.isSfxMuted;
  }

  init() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      // Canal SFX Gain
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.ctx.destination);

      // Canal Master Gain (compatibilidade)
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    this.ensureBgMusic();
    this.hasInteracted = true;
  }

  setMusicVolume(level) {
    let normalized = parseFloat(level);
    if (normalized > 1) {
      normalized = normalized / 100;
    }
    normalized = Math.max(0, Math.min(1, normalized));
    this.musicVolume = normalized;

    if (this.bgMusic) {
      this.bgMusic.volume = this.musicVolume;
    }
    return this.musicVolume;
  }

  setSfxVolume(level) {
    let normalized = parseFloat(level);
    if (normalized > 1) {
      normalized = normalized / 100;
    }
    normalized = Math.max(0, Math.min(1, normalized));
    this.sfxVolume = normalized;

    if (this.sfxGain && this.ctx) {
      try {
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      } catch (e) {}
    }
    return this.sfxVolume;
  }

  setVolume(level) {
    this.setMusicVolume(level);
    this.setSfxVolume(level);
    this.volume = this.musicVolume;
    return this.volume;
  }

  ensureBgMusic() {
    if (!this.bgMusic) {
      this.bgMusic = document.getElementById("bg-music");
      if (!this.bgMusic) {
        this.bgMusic = new Audio(
          "assets/music/onecinematicstudio-iron-amp-steam-_-epic-industrial-steampunk-music-529049.mp3",
        );
        this.bgMusic.loop = true;
      }
    }
    window.__steampunkBgMusic = this.bgMusic;
    if (this.bgMusic) {
      this.bgMusic.loop = true;
      this.bgMusic.volume = this.musicVolume;
      if (this.isMusicMuted) {
        this.bgMusic.muted = true;
        this.bgMusic.pause();
      }
    }
  }

  // --- CANAL 1: MÚSICA DE FUNDO ---
  toggleMusic() {
    this.init();
    if (this.isMusicMuted) {
      this.playMusic();
    } else {
      this.pauseMusic();
    }
    return this.isMusicMuted;
  }

  playMusic() {
    this.isMusicMuted = false;
    if (this.musicVolume <= 0) return;
    this.ensureBgMusic();
    if (this.bgMusic) {
      this.bgMusic.muted = false;
      this.bgMusic.volume = this.musicVolume;
      const playPromise = this.bgMusic.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn(
            "Reprodução da música aguardando interação do usuário:",
            err,
          );
        });
      }
    }
  }

  pauseMusic() {
    this.isMusicMuted = true;
    // 1. Pausa e silencia o elemento vinculado
    if (this.bgMusic) {
      try {
        this.bgMusic.pause();
        this.bgMusic.muted = true;
      } catch (e) {}
    }

    // 2. Localiza e pausa qualquer tag <audio> na página por segurança absoluta
    try {
      const allAudios = document.querySelectorAll("audio");
      allAudios.forEach((el) => {
        try {
          el.pause();
          el.muted = true;
        } catch (e) {}
      });
    } catch (e) {}

    // 3. Pausa instância global guardada
    if (
      window.__steampunkBgMusic &&
      window.__steampunkBgMusic !== this.bgMusic
    ) {
      try {
        window.__steampunkBgMusic.pause();
        window.__steampunkBgMusic.muted = true;
      } catch (e) {}
    }
  }

  // --- CANAL 2: EFEITOS SONOROS (SFX) ---
  toggleSfx() {
    this.init();
    this.isSfxMuted = !this.isSfxMuted;
    if (!this.isSfxMuted) {
      this.playMechanicalClick();
    }
    return this.isSfxMuted;
  }

  // Compatibilidade
  toggleMute() {
    return this.toggleMusic();
  }

  // Clique de relé de latão / alavanca mecânica
  playMechanicalClick() {
    if (this.isSfxMuted || this.sfxVolume <= 0) return;
    this.init();
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.05);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(this.sfxGain || this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch (e) {
      // Audio error suppressed
    }
  }

  // Tique sutil de catraca / engrenagem ao passar o mouse
  playGearTick() {
    if (this.isSfxMuted || this.sfxVolume <= 0) return;
    this.init();
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "square";
      osc.frequency.setValueAtTime(800 + Math.random() * 200, now);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

      osc.connect(gain);
      gain.connect(this.sfxGain || this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.025);
    } catch (e) {}
  }

  // Descarga suave de vapor / transição de câmera
  playSteamRelease() {
    if (this.isSfxMuted || this.sfxVolume <= 0) return;
    this.init();
    try {
      const now = this.ctx.currentTime;
      const bufferSize = this.ctx.sampleRate * 0.25; // 250ms
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.linearRampToValueAtTime(600, now + 0.25);
      filter.Q.setValueAtTime(1.5, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain || this.ctx.destination);

      noise.start(now);
      noise.stop(now + 0.25);
    } catch (e) {}
  }

  // Som autêntico de tecla mecânica / máquina de escrever vintage
  playKeyStroke() {
    if (this.isSfxMuted || this.sfxVolume <= 0) return;
    this.init();

    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;

      // 1. Ruído percussivo de impacto mecânico da haste/tecla (Clack)
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.025);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.setValueAtTime(
        2600 + (Math.random() * 500 - 250),
        now,
      );
      noiseFilter.Q.setValueAtTime(2.5, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.35, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.sfxGain || this.ctx.destination);

      noise.start(now);
      noise.stop(now + 0.026);

      // 2. Ressonância acústica do mecanismo (Thud / Corpo da Máquina)
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();

      osc.type = "triangle";
      const startFreq = 480 + (Math.random() * 90 - 45);
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.038);

      oscGain.gain.setValueAtTime(0.28, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

      osc.connect(oscGain);
      oscGain.connect(this.sfxGain || this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.04);
    } catch (e) {}
  }

  // Compatibilidade
  playTypewriterTick() {
    this.playKeyStroke();
  }
}

window.steampunkAudio = new SteampunkAudioEngine();
