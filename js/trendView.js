import { state, usageFor } from './state.js';
import { getSpriteUrlCached } from './modal.js';
import { updateLegend } from './legend.js';

export function drawTrend() {
  const svg = d3.select('#trendSvg');
  const format = state.selectedFormat;
  const topN = state.topN || 4;
  const mode = state.rankingMode;
  const years = [2022, 2023, 2024];

  const metrics = state.filtered.map(d => {
    const usages = years.map(y => usageFor(d, format, y));
    const avgUsage = d3.mean(usages);
    const maxUsage = d3.max(usages);
    const volatility = d3.deviation(usages) || 0;
    
    const smogonTotal = d3.sum([
      d.Smogon_VGC_Usage_2022 || 0,
      d.Smogon_VGC_Usage_2023 || 0,
      d.Smogon_VGC_Usage_2024 || 0
    ]);
    const worldsTotal = d3.sum([
      d.Worlds_VGC_Usage_2022 || 0,
      d.Worlds_VGC_Usage_2023 || 0,
      d.Worlds_VGC_Usage_2024 || 0
    ]);
    const formatGap = Math.abs(worldsTotal - smogonTotal);

    return { ...d, usages, avgUsage, maxUsage, volatility, formatGap };
  });

  const nonZero = metrics.filter(m => m.maxUsage > 0);

  let ranked;
  if (mode === 'volatility') {
    ranked = nonZero
      .filter(m => m.volatility > 0)
      .sort((a, b) => d3.descending(a.volatility, b.volatility));
  } else if (mode === 'gap') {
    ranked = nonZero
      .filter(m => m.formatGap > 0)
      .sort((a, b) => d3.descending(a.formatGap, b.formatGap));
  } else {
    ranked = nonZero
      .filter(m => m.avgUsage > 0)
      .sort((a, b) => d3.descending(a.avgUsage, b.avgUsage));
  }

  const top = ranked.slice(0, topN);

  const numItems = top.length;
  const cols = numItems >= 2 ? 2 : 1;
  const rows = Math.ceil(numItems / cols);

  const margin = { top: 20, right: 10, bottom: 25, left: 35 };
  
  const gridWidth = 640;
  const cellW = gridWidth / cols;
  
  const rowHeight = 150;
  const gridHeight = rows * rowHeight;

  const totalWidth = gridWidth + margin.left + margin.right;
  const totalHeight = gridHeight + margin.top + margin.bottom;
  const cellH = rowHeight; 

  svg.selectAll('*').remove();

  svg
    .attr('viewBox', `0 0 ${totalWidth} ${totalHeight}`)
    .attr('preserveAspectRatio', 'xMidYMin meet')
    .style('width', '100%')
    .style('height', null);  

  const trendDiv = document.getElementById('trend');
  if (trendDiv) {
    trendDiv.style.height = 'auto';
    trendDiv.style.minHeight = 'unset';
  }

  const g = svg
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`);

  if (numItems === 0) {
    g.append('text')
      .attr('x', gridWidth / 2)
      .attr('y', gridHeight / 2)
      .attr('text-anchor', 'middle')
      .attr('fill', '#f5f5f5')
      .attr('font-size', 11)
      .text('No Pokémon match current filters and ranking mode.');
    updateSummary(0, nonZero.length, format, mode);
    return;
  }

  const maxUsage = d3.max(top, d => d3.max(d.usages)) || 1;

  const xScale = d3
    .scalePoint()
    .domain(years)
    .range([24, cellW - 12])
    .padding(0.2);

  const yScale = d3
    .scaleLinear()
    .domain([0, maxUsage])
    .nice()
    .range([cellH - 28, 16]);

  const line = d3
    .line()
    .x((val, i) => xScale(years[i]))
    .y(val => yScale(val));

  const cells = g
    .selectAll('.cell')
    .data(top)
    .join('g')
    .attr('class', 'cell')
    .attr('transform', (d, i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      return `translate(${col * cellW}, ${row * cellH})`;
    })
    .style('cursor', 'pointer');

  cells
    .append('g')
    .attr('class', 'x-axis')
    .attr('transform', `translate(0, ${cellH - 28})`)
    .call(d3.axisBottom(xScale).tickFormat(d3.format('d')))
    .call(ax => ax.selectAll('text').attr('font-size', 8));

  cells
    .append('g')
    .attr('class', 'y-axis')
    .attr('transform', 'translate(24, 0)')
    .call(d3.axisLeft(yScale).ticks(3))
    .call(ax => ax.selectAll('text').attr('font-size', 8));

  // Draw each cell
  cells.each(function (d) {
    const cell = d3.select(this);

    // Line
    cell
      .append('path')
      .datum(d.usages)
      .attr('class', 'line')
      .attr('fill', 'none')
      .attr('stroke', '#7dc7ff')
      .attr('stroke-width', 1.5)
      .attr('d', line);

    // Highlight if selected
    if (d.name === state.selectedName) {
      cell
        .append('path')
        .datum(d.usages)
        .attr('class', 'line-selected')
        .attr('fill', 'none')
        .attr('stroke', '#ffcc00')
        .attr('stroke-width', 2.5)
        .attr('d', line);
    }

    // Label
    cell
      .append('text')
      .attr('x', 28)
      .attr('y', 14)
      .attr('fill', '#f5f5f5')
      .attr('font-size', 9)
      .attr('font-weight', d.name === state.selectedName ? 'bold' : 'normal')
      .text(d.name);

    const spriteSize = 56;
    const points = d.usages.map((u, i) => ({ year: years[i], usage: u }));

    getSpriteUrlCached(d.name).then(url => {
      if (!url) {
        // Fallback circles
        cell
          .selectAll('circle.marker')
          .data(points)
          .join('circle')
          .attr('class', 'marker')
          .attr('cx', p => xScale(p.year))
          .attr('cy', p => yScale(p.usage))
          .attr('r', 3.5)
          .attr('fill', d.name === state.selectedName ? '#ffcc00' : '#7dc7ff')
          .attr('stroke', '#222')
          .attr('stroke-width', 0.5);
      } else {
        // Sprite images
        cell
          .selectAll('image.sprite')
          .data(points)
          .join('image')
          .attr('class', 'sprite')
          .attr('href', url)
          .attr('x', p => xScale(p.year) - spriteSize / 2)
          .attr('y', p => yScale(p.usage) - spriteSize / 2)
          .attr('width', spriteSize)
          .attr('height', spriteSize)
          .attr('opacity', d.legendary || d.mythical ? 1 : 0.85);
      }
    });

    // Click handler
    cell.on('click', () => {
      state.selectedName = d.name;
      const evt = new CustomEvent('pokemonSelected', { detail: d });
      window.dispatchEvent(evt);

      //Update legend
      updateLegend({
        title: 'Usage Trends',
        items: [
          {
            label: 'Encoding:',
            text: 'Line = usage over 2022-2024'
          },
          {
            label: 'Markers:',
            text: 'Sprite/dot at each year'
          },
          {
            label: 'Selection:',
            text: 'Yellow highlight = selected Pokemon'
          }
        ]
      });
    });
  });

  updateSummary(numItems, nonZero.length, format, mode);
}

function updateSummary(shown, total, format, mode) {
  const filters = [];
  if (state.selectedType !== 'all') filters.push(`type=${state.selectedType}`);
  if (state.selectedGen !== 'all') filters.push(`gen=${state.selectedGen}`);
  if (state.legendaryOnly) filters.push('legendary/mythical only');
  const filterText = filters.length ? filters.join(', ') : 'none';

  const modeLabel =
    mode === 'volatility'
      ? 'volatility across 2022–2024'
      : mode === 'gap'
      ? '3-year Smogon vs Worlds gap'
      : 'average usage 2022–2024';

  d3.select('#trendSummary').text(
    `Showing top ${shown} of ${total} Pokémon with non-zero ${format} usage (filters: ${filterText}), ranked by ${modeLabel}.`
  );
}
