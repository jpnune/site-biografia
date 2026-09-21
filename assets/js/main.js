import "./audio.js";
import "./particles.js";
import "./scene3d.js";
import "./hotspots.js";

function initApp() {
  // 1. Inicializa o sintetizador de áudio
  const audio = window.steampunkAudio;

  // 2. Inicializa o Controlador de Câmera 3D
  const sceneController = new window.Scene3DController();

  // 3. Inicializa o Gerenciador de Hotspots
  const hotspots = new window.HotspotsManager(
    "hotspots-layer",
    sceneController,
  );

  // 4. Inicializa o Canvas de Partículas
  const particles = new window.ParticleEngine("particles-canvas");

  // 5. Cursor Personalizado
  const cursor = document.getElementById("custom-cursor");
  if (cursor) {
    window.addEventListener("mousemove", (e) => {
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
    });

    const hoverables =
      "a, button, .steampunk-btn, .hotspot-beacon, .hud-btn, input, textarea, select";
    document.addEventListener("mouseover", (e) => {
      if (e.target.closest(hoverables)) {
        cursor.classList.add("hovering");
      }
    });
    document.addEventListener("mouseout", (e) => {
      if (e.target.closest(hoverables)) {
        cursor.classList.remove("hovering");
      }
    });
  }

  // 6. Botões Mecânicos Táteis Integrados na Imagem & Controles
  document.querySelectorAll("[data-station]").forEach((btn) => {
    btn.addEventListener("mouseenter", () => {
      audio.playGearTick();
    });

    btn.addEventListener("click", (e) => {
      const station = btn.dataset.station;
      const modalTarget = btn.dataset.modal;

      // Animação tátil de afundamento físico do botão na arte
      btn.classList.add("pressed");
      audio.playMechanicalClick();
      audio.playSteamRelease();

      setTimeout(() => {
        btn.classList.remove("pressed");
      }, 220);

      sceneController.goToStation(station);

      if (modalTarget) {
        // Aguarda suavemente a aproximação da câmera antes de abrir o modal
        setTimeout(() => {
          openDossierModal(modalTarget);
        }, 380);
      }
    });
  });

  // 7. Controles do HUD Superior (Música, Efeitos Sonoros e Volumes Próprios Independentes)
  const musicToggleBtn = document.getElementById("btn-music-toggle");
  const musicVolumeSlider = document.getElementById("music-volume-slider");
  const musicVolumeVal = document.getElementById("music-volume-val");
  const musicVolumeControl = document.getElementById("music-volume-control");

  const sfxToggleBtn = document.getElementById("btn-sfx-toggle");
  const sfxVolumeSlider = document.getElementById("sfx-volume-slider");
  const sfxVolumeVal = document.getElementById("sfx-volume-val");
  const sfxVolumeControl = document.getElementById("sfx-volume-control");

  function updateMusicUI(isMuted, volumePercent) {
    if (musicToggleBtn) {
      musicToggleBtn.classList.toggle("active", !isMuted);
      const icon = musicToggleBtn.querySelector(".btn-icon");
      const label = musicToggleBtn.querySelector(".btn-text");
      if (isMuted || volumePercent === 0) {
        if (icon) icon.textContent = "🔇";
        if (label) label.textContent = "MÚSICA: MUDO";
      } else {
        if (icon) icon.textContent = "🎵";
        if (label) label.textContent = "MÚSICA: ATIVA";
      }
    }
    if (musicVolumeSlider) {
      musicVolumeSlider.value = volumePercent;
      musicVolumeSlider.style.setProperty("--track-fill", `${volumePercent}%`);
    }
    if (musicVolumeVal) {
      musicVolumeVal.textContent = `${volumePercent}%`;
    }
    if (musicVolumeControl) {
      musicVolumeControl.classList.toggle(
        "muted",
        isMuted || volumePercent === 0,
      );
    }
  }

  function updateSfxUI(isMuted, volumePercent) {
    if (sfxToggleBtn) {
      sfxToggleBtn.classList.toggle("active", !isMuted);
      const icon = sfxToggleBtn.querySelector(".btn-icon");
      const label = sfxToggleBtn.querySelector(".btn-text");
      if (isMuted || volumePercent === 0) {
        if (icon) icon.textContent = "🔇";
        if (label) label.textContent = "SFX: MUDO";
      } else {
        if (icon) icon.textContent = "🔊";
        if (label) label.textContent = "SFX: ATIVO";
      }
    }
    if (sfxVolumeSlider) {
      sfxVolumeSlider.value = volumePercent;
      sfxVolumeSlider.style.setProperty("--track-fill", `${volumePercent}%`);
    }
    if (sfxVolumeVal) {
      sfxVolumeVal.textContent = `${volumePercent}%`;
    }
    if (sfxVolumeControl) {
      sfxVolumeControl.classList.toggle(
        "muted",
        isMuted || volumePercent === 0,
      );
    }
  }

  // Inicialização de UI para Música
  if (musicToggleBtn) {
    const initialMusicVol = Math.round(audio.musicVolume * 100);
    updateMusicUI(audio.isMusicMuted, initialMusicVol);

    musicToggleBtn.addEventListener("click", () => {
      const isMuted = audio.toggleMusic();
      const currentVol = Math.round(audio.musicVolume * 100);
      updateMusicUI(isMuted, currentVol);
    });
  }

  if (musicVolumeSlider) {
    musicVolumeSlider.addEventListener("input", (e) => {
      const val = parseInt(e.target.value, 10);
      audio.setMusicVolume(val / 100);
      if (val === 0 && !audio.isMusicMuted) {
        audio.pauseMusic();
      }
      updateMusicUI(audio.isMusicMuted, val);
    });
  }

  // Inicialização de UI para Efeitos Sonoros (SFX)
  if (sfxToggleBtn) {
    const initialSfxVol = Math.round(audio.sfxVolume * 100);
    updateSfxUI(audio.isSfxMuted, initialSfxVol);

    sfxToggleBtn.addEventListener("click", () => {
      const isMuted = audio.toggleSfx();
      const currentVol = Math.round(audio.sfxVolume * 100);
      updateSfxUI(isMuted, currentVol);
    });
  }

  if (sfxVolumeSlider) {
    sfxVolumeSlider.addEventListener("input", (e) => {
      const val = parseInt(e.target.value, 10);
      audio.setSfxVolume(val / 100);
      if (val > 0 && audio.isSfxMuted) {
        audio.isSfxMuted = false;
      }
      updateSfxUI(audio.isSfxMuted, val);
      // Dispara feedback sonoro leve ao ajustar
      audio.playGearTick();
    });
  }

  const resetViewBtn = document.getElementById("btn-reset-view");
  if (resetViewBtn) {
    resetViewBtn.addEventListener("click", () => {
      sceneController.goToStation("overview");
      closeDossierModal();
    });
  }

  // 8. Modais de Dossiê Steampunk & Efeito Teletipo da Biografia
  const modalOverlay = document.getElementById("dossier-modal-overlay");
  const modalContentSections = document.querySelectorAll(".dossier-section");

  let bioTypingTimer = null;
  let isBioTyping = false;
  let completeBioTypingFn = null;

  function runBioTypewriter() {
    const bioParagraph = document.getElementById("bio-paragraph");
    if (!bioParagraph) return;

    // Cancela qualquer execução anterior pendente
    if (bioTypingTimer) {
      clearTimeout(bioTypingTimer);
      bioTypingTimer = null;
    }

    // Salva o HTML original integralmente na primeira execução
    if (!bioParagraph.dataset.originalHtml) {
      bioParagraph.dataset.originalHtml = bioParagraph.innerHTML.trim();
    }

    // Clona o nó e fragmenta nós de texto em palavras, preservando <strong> e outras tags
    const tempContainer = document.createElement("div");
    tempContainer.innerHTML = bioParagraph.dataset.originalHtml;

    const wordsList = [];

    function extractWordSpans(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.nodeValue;
        if (!text) return;
        const tokens = text.split(/(\s+)/);
        const fragment = document.createDocumentFragment();

        tokens.forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) {
            fragment.appendChild(document.createTextNode(tok));
          } else {
            const span = document.createElement("span");
            span.className = "typewriter-word";
            span.textContent = tok;
            span.style.display = "none";
            fragment.appendChild(span);
            wordsList.push(span);
          }
        });

        node.parentNode.replaceChild(fragment, node);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        Array.from(node.childNodes).forEach((child) => extractWordSpans(child));
      }
    }

    Array.from(tempContainer.childNodes).forEach((child) =>
      extractWordSpans(child),
    );

    bioParagraph.innerHTML = "";
    while (tempContainer.firstChild) {
      bioParagraph.appendChild(tempContainer.firstChild);
    }
    bioParagraph.classList.add("is-typing");
    isBioTyping = true;

    // Possibilidade de pular a digitação e exibir tudo imediatamente ao clicar
    completeBioTypingFn = function () {
      if (!isBioTyping) return;
      if (bioTypingTimer) {
        clearTimeout(bioTypingTimer);
        bioTypingTimer = null;
      }
      wordsList.forEach((w) => {
        w.style.display = "inline";
      });
      bioParagraph.classList.remove("is-typing");
      isBioTyping = false;
    };

    bioParagraph.onclick = completeBioTypingFn;

    let index = 0;
    const totalWords = wordsList.length;

    function step() {
      if (index >= totalWords) {
        bioParagraph.classList.remove("is-typing");
        isBioTyping = false;
        return;
      }

      const currentWordSpan = wordsList[index];
      currentWordSpan.style.display = "inline";

      // Reproduz som autêntico de tecla mecânica / máquina de escrever
      if (audio && audio.playKeyStroke) {
        audio.playKeyStroke();
      }

      index++;

      // Cadência orgânica de digitação: pausa leve após pontuação
      const baseDelay = 50;
      const isPunctuation = /[.,!?;:]$/.test(currentWordSpan.textContent);
      const delay = isPunctuation
        ? baseDelay + 45
        : baseDelay + (Math.random() * 8 - 4);

      bioTypingTimer = setTimeout(step, delay);
    }

    // Intervalo suave de 260ms após a abertura do modal antes de iniciar a escrita
    bioTypingTimer = setTimeout(step, 260);
  }

  function stopBioTypewriter() {
    if (bioTypingTimer) {
      clearTimeout(bioTypingTimer);
      bioTypingTimer = null;
    }
    isBioTyping = false;
  }

  window.openDossierModal = function (sectionId) {
    if (!modalOverlay) return;

    modalContentSections.forEach((sec) => {
      if (sec.id === `section-${sectionId}`) {
        sec.style.display = "block";
      } else {
        sec.style.display = "none";
      }
    });

    modalOverlay.classList.add("active");
    audio.playMechanicalClick();

    // Se abrir o modal de biografia, dispara a datilografia em tempo real
    if (sectionId === "bio") {
      runBioTypewriter();
    }
  };

  window.closeDossierModal = function () {
    if (!modalOverlay) return;
    modalOverlay.classList.remove("active");
    audio.playMechanicalClick();
    stopBioTypewriter();

    // Retorna a câmera suavemente para a visão panorâmica inicial (página inicial)
    if (sceneController) {
      sceneController.goToStation("overview");
    }
  };

  // Botão fechar modal
  document.querySelectorAll(".dossier-close-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeDossierModal();
    });
  });

  // Fechar ao clicar fora do frame do modal
  if (modalOverlay) {
    modalOverlay.addEventListener("click", (e) => {
      if (e.target === modalOverlay) {
        closeDossierModal();
      }
    });
  }

  // 9. Atalhos de Teclado Rápidos (1 a 4 e Esc)
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDossierModal();
      sceneController.goToStation("overview");
    } else if (e.key === "1") {
      sceneController.goToStation("inventor");
      openDossierModal("bio");
    } else if (e.key === "2") {
      sceneController.goToStation("portfolio");
      openDossierModal("portfolio");
    } else if (e.key === "3") {
      sceneController.goToStation("agents");
      openDossierModal("agents");
    } else if (e.key === "4") {
      sceneController.goToStation("contact");
      openDossierModal("contact");
    }
  });

  // 10. Formulário de Contato Telegráfico
  const telegraphForm = document.getElementById("telegraph-form");
  if (telegraphForm) {
    telegraphForm.addEventListener("submit", (e) => {
      e.preventDefault();
      audio.playSteamRelease();
      audio.playMechanicalClick();

      const btn = telegraphForm.querySelector('button[type="submit"]');
      const originalText = btn.innerHTML;
      btn.innerHTML = "<span>⚡ TRANSMITINDO SINAL...</span>";
      btn.disabled = true;

      setTimeout(() => {
        btn.innerHTML = "<span>✓ MENSAGEM RECEBIDA COM SUCESSO!</span>";
        btn.style.background = "linear-gradient(135deg, #10b981, #047857)";
        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.style.background = "";
          btn.disabled = false;
          telegraphForm.reset();
          closeDossierModal();
        }, 2200);
      }, 1200);
    });
  }

  // 11. Áreas Clicáveis Mapeadas na Imagem
  // Permite clicar nos botões que já vieram impressos na arte para máxima imersão!
  const imageClickAreas = document.getElementById("image-direct-click-layer");
  if (imageClickAreas) {
    imageClickAreas.querySelectorAll(".image-hot-zone").forEach((zone) => {
      zone.addEventListener("click", (e) => {
        const station = zone.dataset.station;
        const modal = zone.dataset.modal;
        sceneController.goToStation(station);
        if (modal) {
          setTimeout(() => openDossierModal(modal), 380);
        }
      });
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

