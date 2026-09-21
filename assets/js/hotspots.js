/**
 * Sistema de Hotspots Interativos Steampunk
 * Define os pontos de interesse na imagem e dispara os modais/câmeras.
 */

const HOTSPOTS_DATA = [
  {
    id: 'hs-inventor',
    x: 50,
    y: 28,
    tag: 'Engenheiro & Arquiteto',
    title: 'O Inventor (João Paulo)',
    hint: 'Clique para abrir o Dossiê de Bio',
    station: 'inventor',
    modal: 'bio'
  },
  {
    id: 'hs-gauntlet',
    x: 58,
    y: 43,
    tag: 'Tecnologia Cibernética',
    title: 'Manopla de IA & Modelos Neurais',
    hint: 'Clique para ver o Núcleo de IA',
    station: 'inventor',
    modal: 'ai-core'
  },
  {
    id: 'hs-devlab',
    x: 23,
    y: 56,
    tag: 'Engenharia Backend',
    title: 'Laboratório de Código Python',
    hint: 'Clique para ver o Portfólio',
    station: 'portfolio',
    modal: 'portfolio'
  },
  {
    id: 'hs-wireframe',
    x: 36,
    y: 56,
    tag: 'UI/UX & Frontend 3D',
    title: 'Interfaces Vivas & Prototipagem',
    hint: 'Clique para ver Projetos de Interface',
    station: 'portfolio',
    modal: 'portfolio'
  },
  {
    id: 'hs-walle',
    x: 67,
    y: 62,
    tag: 'Agente Autônomo',
    title: 'Wall-E • Agente de Automação',
    hint: 'Clique para inspecionar os Agentes',
    station: 'agents',
    modal: 'agents'
  },
  {
    id: 'hs-marvin',
    x: 84,
    y: 60,
    tag: 'Agente de Governança',
    title: 'Marvin • Guardião de Segurança',
    hint: 'Clique para inspecionar os Agentes',
    station: 'agents',
    modal: 'agents'
  },
  {
    id: 'hs-airship',
    x: 20,
    y: 11,
    tag: 'Sistemas Distribuídos',
    title: 'Frota de Nuvem & Escalabilidade',
    hint: 'Clique para ver Arquitetura Cloud',
    station: 'portfolio',
    modal: 'portfolio'
  },
  {
    id: 'hs-globe',
    x: 93,
    y: 84,
    tag: 'Alcance & Impacto',
    title: 'Projetos Globais & Expansão',
    hint: 'Clique para ver Cases',
    station: 'portfolio',
    modal: 'portfolio'
  }
];

class HotspotsManager {
  constructor(containerId, sceneController) {
    this.container = document.getElementById(containerId);
    this.sceneController = sceneController;
    this.render();
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    HOTSPOTS_DATA.forEach(hs => {
      const el = document.createElement('div');
      el.className = 'hotspot-beacon';
      el.style.left = `${hs.x}%`;
      el.style.top = `${hs.y}%`;
      el.dataset.id = hs.id;

      el.innerHTML = `
        <div class="beacon-pulse"></div>
        <div class="beacon-ring"></div>
        <div class="beacon-core"></div>
        <div class="hotspot-tooltip">
          <div class="tooltip-tag">${hs.tag}</div>
          <div class="tooltip-title">${hs.title}</div>
          <div class="tooltip-hint">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
            </svg>
            ${hs.hint}
          </div>
        </div>
      `;

      // Eventos de Áudio e Interação
      el.addEventListener('mouseenter', () => {
        if (window.steampunkAudio) {
          window.steampunkAudio.playGearTick();
        }
      });

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.sceneController && hs.station) {
          this.sceneController.goToStation(hs.station);
        }
        if (window.openDossierModal) {
          window.openDossierModal(hs.modal);
        }
      });

      this.container.appendChild(el);
    });
  }
}

window.HotspotsManager = HotspotsManager;
