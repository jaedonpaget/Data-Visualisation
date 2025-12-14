import { state, applyFilters, getAllTypes, getAllGenerations } from './state.js';

export function initControls(onChangeFull, onChangeYearOnly) {
  const rankMode = d3.select('#rankMode');
  const compareMode = d3.select('#compareMode');
  const formatSelect = d3.select('#formatSelect');
  const yearRange = d3.select('#yearRange');
  const yearLabel = d3.select('#yearLabel');
  const typeFilter = d3.select('#typeFilter');
  const genFilter = d3.select('#genFilter');
  const legendaryOnly = d3.select('#legendaryOnly');
  const topNInput = d3.select('#topN');
  const playButton = d3.select('#playButton');


  getAllTypes().forEach(t => {
    typeFilter.append('option').attr('value', t).text(t);
  });
  getAllGenerations().forEach(g => {
    genFilter.append('option').attr('value', g).text(g);
  });

  // Format
  formatSelect.on('change', () => {
    state.selectedFormat = formatSelect.node().value;
    applyFilters();
    onChangeFull();
  });

  // Year slider
  yearRange.on('input', () => {
    state.selectedYear = +yearRange.node().value;
    yearLabel.text(state.selectedYear);
    onChangeYearOnly();
  });

  // Type filter
  typeFilter.on('change', () => {
    state.selectedType = typeFilter.node().value;
    applyFilters();
    onChangeFull();
  });

  // Generation filter
  genFilter.on('change', () => {
    state.selectedGen = genFilter.node().value;
    applyFilters();
    onChangeFull();
  });

  // Legendary / Mythical toggle
  legendaryOnly.on('change', () => {
    state.legendaryOnly = legendaryOnly.node().checked;
    applyFilters();
    onChangeFull();
  });

  // Top N for trend view
  topNInput.on('change', () => {
    const val = Math.max(4, Math.min(24, +topNInput.node().value || 8));
    state.topN = val;
    topNInput.node().value = val;
    onChangeFull();
  });

  rankMode.on('change', () => {
    state.rankingMode = rankMode.node().value;
    applyFilters();
    onChangeFull();
  });

  compareMode.on('change', () => {
    state.compareMode = compareMode.node().value;
    onChangeFull();
  });

  // Play button (animation)
  playButton.on('click', () => togglePlay(onChangeYearOnly));
}

function togglePlay(onChangeYearOnly) {
  const yearRange = d3.select('#yearRange');
  const yearLabel = d3.select('#yearLabel');
  const playButton = d3.select('#playButton');

  if (!state.playing) {
    state.playing = true;
    playButton.text('Pause');

    const years = [2022, 2023, 2024];
    let idx = years.indexOf(state.selectedYear);
    if (idx === -1) idx = 0;

    state.playTimer = setInterval(() => {
      idx = (idx + 1) % years.length;
      state.selectedYear = years[idx];
      yearRange.node().value = state.selectedYear;
      yearLabel.text(state.selectedYear);
      onChangeYearOnly();
    }, 2000);
  } else {
    state.playing = false;
    playButton.text('Play');
    if (state.playTimer) {
      clearInterval(state.playTimer);
      state.playTimer = null;
    }
  }
}
