import { state, usageFor } from './state.js';
import { updateLegend } from './legend.js';

const margin = { top: 18, right: 10, bottom: 20, left: 40 };
const width = 400;
const height = 90;

export function drawOverview() {
  const svg = d3.select('#overviewSvg');
  if (svg.empty()) return;

  const years = [2022, 2023, 2024];
  const formats = ['Smogon', 'Worlds'];

  const data = [];

  years.forEach(year => {
    formats.forEach(format => {
      const total = d3.sum(state.filtered, d => usageFor(d, format, year));
      data.push({ year, format, total });
    });
  });

  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;

  svg.selectAll('*').remove();

  const g = svg
    .attr('viewBox', `0 0 ${width} ${height}`)
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`);

  if (data.every(d => d.total === 0)) {
    g.append('text')
      .attr('x', w / 2)
      .attr('y', h / 2)
      .attr('text-anchor', 'middle')
      .attr('fill', '#f5f5f5')
      .attr('font-size', 9)
      .text('No usage in filtered view.');
    return;
  }

  const x = d3
    .scaleBand()
    .domain(years)
    .range([0, w])
    .paddingInner(0.1);

  const y = d3
    .scaleBand()
    .domain(formats)
    .range([0, h])
    .paddingInner(0.2);

  const maxTotal = d3.max(data, d => d.total) || 1;

  const color = d3
    .scaleSequential(d3.interpolateYlOrRd)
    .domain([0, maxTotal]); // darker = more total usage

  g.append('g')
    .attr('transform', `translate(0,${h})`)
    .call(
      d3.axisBottom(x)
        .tickFormat(d3.format('d'))
    )
    .call(a => a.selectAll('text').attr('font-size', 9));

  g.append('g')
    .call(d3.axisLeft(y))
    .call(a => a.selectAll('text').attr('font-size', 9));

  const cells = g
    .selectAll('rect.cell')
    .data(data)
    .join('rect')
    .attr('class', 'cell')
    .attr('x', d => x(d.year))
    .attr('y', d => y(d.format))
    .attr('width', x.bandwidth())
    .attr('height', y.bandwidth())
    .attr('fill', d => color(d.total))
    .attr('stroke', d =>
      d.year === state.selectedYear ? '#ffffff' : 'rgba(0,0,0,0.2)'
    )
    .attr('stroke-width', d => (d.year === state.selectedYear ? 1.5 : 0.8))
    .style('cursor', 'pointer');

  // clicking a cell sets year & format
  cells.on('click', (event, d) => {
    state.selectedYear = d.year;
    state.selectedFormat = d.format;
    const yearRange = document.getElementById('yearRange');
    const yearLabel = document.getElementById('yearLabel');
    const formatSelect = document.getElementById('formatSelect');
    if (yearRange && yearLabel) {
      yearRange.value = String(d.year);
      yearLabel.textContent = String(d.year);
    }
    if (formatSelect) {
      formatSelect.value = d.format;
    }

    const ev = new CustomEvent('overviewChanged');
    window.dispatchEvent(ev);

    // Update legend
    updateLegend({
      title: 'Usage Overview',
      items: [
        {
          label: 'Encoding:',
          text: 'Cell colour darkness = total usage across all Pokemon'
        },
        {
          label: 'White border:',
          text: 'Currently selected year'
        },
        {
          label: 'Interaction:',
          text: 'Click to set year & format'
        }
      ]
    });

    
  });

  g.append('text')
    .attr('x', w)
    .attr('y', -6)
    .attr('text-anchor', 'end')
    .attr('fill', '#f5f5f5')
    .attr('font-size', 8)
    .text('Darker = higher total usage (all Pokémon, current filters)');
}
