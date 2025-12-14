import { state, rowParser, applyFilters } from './state.js';
import { initControls } from './controls.js';
import { drawTrend } from './trendView.js';
import { drawCompare } from './compareView.js';
import { drawStats, updateDetails } from './statsView.js';
import { initModal, openPokemonModal } from './modal.js';
import { drawOverview } from './overviewView.js';
import { initDraggableLegend } from './legend.js';

const VIEW_IDS = ['trend', 'compare', 'stats'];

// Load data, then init everything
d3.csv('pokemon_competitive_analysis.csv', rowParser).then(data => {
  // Keep only the Pokemon with non-zero usage in at least one yar/format
  state.data = data.filter(d => {
    const usages = [
      d.Smogon_VGC_Usage_2022,
      d.Smogon_VGC_Usage_2023,
      d.Smogon_VGC_Usage_2024,
      d.Worlds_VGC_Usage_2022,
      d.Worlds_VGC_Usage_2023,
      d.Worlds_VGC_Usage_2024
    ];
    return d3.max(usages) > 0;
  });

  applyFilters();
  initModal();
  initCollapsibleViews();
  initDraggableLegend();

  initControls(redrawAll, redrawYearOnly);

  window.addEventListener('pokemonSelected', e => {
    const d = e.detail;
    state.selectedName = d.name;
    redrawAll();
    openPokemonModal(d);
  });

  window.addEventListener('overviewChanged', () => {
    applyFilters();
    redrawAll();
  })

  redrawAll();
  resizeCharts();
});

function resizeCharts() {
  resizeLeftColumn();
}

function initCollapsibleViews() {
  const views = [
    { id: 'overview', toggle: 'overviewToggle' },
    { id: 'trend', toggle: 'trendToggle' },
    { id: 'compare', toggle: 'compareToggle' },
    { id: 'stats', toggle: 'statsToggle' }
  ];

  views.forEach(v => {
    const btn = document.getElementById(v.toggle);
    const view = document.getElementById(v.id);
    if (!btn || !view) return;

    btn.addEventListener('click', () => {
      view.classList.toggle('collapsed');
      btn.textContent = view.classList.contains('collapsed') ? 'Expand' : 'Collapse';
      
      if (v.id === 'compare' || v.id === 'stats') {
        resizeLeftColumn();
      }
      
      if (v.id === 'overview') {
        drawStats();
      }
    });
  });
}

function resizeLeftColumn() {
  const compareView = document.getElementById('compare');
  const statsView = document.getElementById('stats');
  const compareSvg = document.getElementById('compareSvg');
  const statsSvg = document.getElementById('statsSvg');

  if (!compareView || !statsView || !compareSvg || !statsSvg) return;

  const compareCollapsed = compareView.classList.contains('collapsed');
  const statsCollapsed = statsView.classList.contains('collapsed');

  let compareHeight, statsHeight;

  if (compareCollapsed && !statsCollapsed) {
    compareHeight = 0;
    statsHeight = 500;
  } else if (!compareCollapsed && statsCollapsed) {
    compareHeight = 500;
    statsHeight = 0;
  } else {
    compareHeight = 240;
    statsHeight = 240;
  }

  compareSvg.style.height = `${compareHeight}px`;
  statsSvg.style.height = `${statsHeight}px`;

  // Redraw the visible charts with new heights
  if (!compareCollapsed) {
    drawCompare();
  }
  if (!statsCollapsed) {
    drawStats();
  }
}

// Full redraw of all views
function redrawAll() {
  drawTrend();
  drawCompare();
  drawStats();
  drawOverview();
  updateDetails();
}

function redrawYearOnly() {
  drawCompare();
  drawStats();
  drawOverview();
  updateDetails();
}
