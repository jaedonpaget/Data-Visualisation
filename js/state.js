
export const state = {
  data: [],
  filtered: [],
  selectedFormat: 'Smogon',
  selectedYear: 2022,
  selectedType: 'all',
  selectedGen: 'all',
  legendaryOnly: false,
  topN: 4,
  selectedName: null,
  playing: false,
  playTimer: null,
  rankingMode: 'avg',
  compareMode: 'year'
};

// Convert CSV row into typed object
export function rowParser(d) {
  const usageFields = [
    'Smogon_VGC_Usage_2022','Smogon_VGC_Usage_2023','Smogon_VGC_Usage_2024',
    'Worlds_VGC_Usage_2022','Worlds_VGC_Usage_2023','Worlds_VGC_Usage_2024'
  ];

  usageFields.forEach(f => {
    if (d[f] === 'NoUsage' || d[f] === '' || d[f] == null) d[f] = 0;
    d[f] = +d[f];
  });

  ['hp','attack','defense','sp_atk','sp_def','speed','total_stats'].forEach(f => {
    d[f] = +d[f];
  });

  d.legendary = String(d.legendary).toLowerCase() === 'true';
  d.mythical = String(d.mythical).toLowerCase() === 'true';

  return d;
}

// Usage lookup for format/year
export function usageFor(d, format, year) {
  if (format === 'Smogon') {
    return d[`Smogon_VGC_Usage_${year}`];
  } else {
    return d[`Worlds_VGC_Usage_${year}`];
  }
}

export function applyFilters() {
  const { data, selectedType, selectedGen, legendaryOnly } = state;
  state.filtered = data.filter(d => {
    if (selectedType !== 'all') {
      if (d.type1 !== selectedType && d.type2 !== selectedType) return false;
    }
    if (selectedGen !== 'all') {
      if (d.generation !== selectedGen) return false;
    }
    if (legendaryOnly) {
      if (!d.legendary && !d.mythical) return false;
    }
    return true;
  });
}

// Get list of distinct primary/secondary types
export function getAllTypes() {
  const types = new Set();
  state.data.forEach(d => {
    if (d.type1 && d.type1 !== 'No_type') types.add(d.type1);
    if (d.type2 && d.type2 !== 'No_type') types.add(d.type2);
  });
  return Array.from(types).sort();
}

// Get list of generations
export function getAllGenerations() {
  const gens = new Set(state.data.map(d => d.generation));
  return Array.from(gens).sort();
}
