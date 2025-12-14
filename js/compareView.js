import { state } from './state.js';
import { updateLegend } from './legend.js';

const margin = { top: 20, right: 20, bottom: 25, left: 110 };
const width = 800;

// Diverging bar chart: Worlds-favoured vs Smogon-favoured in selected year
export function drawCompare() {
  const svg = d3.select('#compareSvg');

  const svgEl = document.getElementById('compareSvg');
  const height = parseInt(svgEl.style.height) || 240;

  const year = state.selectedYear;
  const mode = state.compareMode; 

  // Build metrics depending on mode
  const metrics = state.filtered.map(d => {
    if (mode === 'summary') {
      const sm =
        d.Smogon_VGC_Usage_2022 +
        d.Smogon_VGC_Usage_2023 +
        d.Smogon_VGC_Usage_2024;
      const wo =
        d.Worlds_VGC_Usage_2022 +
        d.Worlds_VGC_Usage_2023 +
        d.Worlds_VGC_Usage_2024;
      return {
        ...d,
        sm,
        wo,
        diff: wo - sm,
        peak: Math.max(sm, wo)
      };
    } else {
      const sm = Number(d[`Smogon_VGC_Usage_${year}`] ?? 0);
      const wo = Number(d[`Worlds_VGC_Usage_${year}`] ?? 0);
      return {
        ...d,
        sm,
        wo,
        diff: wo - sm,
        peak: Math.max(sm, wo)
      };
    }
  });

  const allUsed = metrics.filter(d => d.peak > 0);
  const worldsFavCount = allUsed.filter(d => d.diff > 0).length;
  const smogonFavCount = allUsed.filter(d => d.diff < 0).length;

  const data = allUsed
    .sort((a, b) => d3.descending(a.peak, b.peak))
    .slice(0, 20)
    .sort((a, b) => d3.ascending(a.diff, b.diff)); 

  const w = width - margin.left - margin.right;
  const h = height - margin.top - margin.bottom;

  svg.selectAll('*').remove();
  const g = svg
    .attr('viewBox', `0 0 ${width} ${height}`)
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`);

  if (data.length === 0) {
    g.append('text')
      .attr('x', w / 2)
      .attr('y', h / 2)
      .attr('text-anchor', 'middle')
      .attr('fill', '#f5f5f5')
      .attr('font-size', 12)
      .text('No Pokémon with usage in this view.');
    return;
  }

  const maxAbsDiff = d3.max(data, d => Math.abs(d.diff)) || 1;

  const x = d3
    .scaleLinear()
    .domain([-maxAbsDiff, maxAbsDiff])
    .range([0, w]);

  const y = d3
    .scaleBand()
    .domain(data.map(d => d.name))
    .range([h, 0])
    .padding(0.2);

  const colorDiff = d => (d.diff >= 0 ? '#f7a440' : '#4a8cff');

  // zero line
  g.append('line')
    .attr('x1', x(0))
    .attr('x2', x(0))
    .attr('y1', 0)
    .attr('y2', h)
    .attr('stroke', '#888')
    .attr('stroke-dasharray', '4 4');

  // axes
  g.append('g')
    .attr('transform', `translate(0,${h})`)
    .call(
      d3
        .axisBottom(x)
        .ticks(5)
        .tickFormat(d => `${d >= 0 ? '+' : ''}${d.toFixed(1)}`)
    )
    .call(a => a.selectAll('text').attr('font-size', 10));

  g.append('g')
    .call(d3.axisLeft(y))
    .call(a => a.selectAll('text').attr('font-size', 9));

  const axisLabel =
    mode === 'summary'
      ? 'Worlds – Smogon usage difference (sum 2022–2024)'
      : `Worlds – Smogon usage difference in ${year}`;

  g.append('text')
    .attr('x', w)
    .attr('y', h + 20)
    .attr('text-anchor', 'end')
    .attr('fill', '#f5f5f5')
    .attr('font-size', 10)
    .text(axisLabel);

  // Small summary text at top-left
  g.append('text')
    .attr('x', 0)
    .attr('y', -6)
    .attr('fill', '#f5f5f5')
    .attr('font-size', 9)
    .text(
      `Worlds-favoured: ${worldsFavCount}.   Smogon-favoured: ${smogonFavCount} (top 20 shown)`
    );

  const rScale = d3
    .scaleSqrt()
    .domain([0, d3.max(data, d => d.peak) || 1])
    .range([2, 6]);

  const bar = g
    .selectAll('.diff-bar')
    .data(data, d => d.name)
    .join(
      enter => {
        const barGroup = enter.append('g')
          .attr('class', 'diff-bar')
          .attr('transform', d => `translate(0,${y(d.name)})`)
          .style('cursor', 'pointer')
          .style('opacity', 0);

        barGroup.append('rect')
          .attr('x', d => (d.diff >= 0 ? x(0) : x(d.diff)))
          .attr('y', 0)
          .attr('height', y.bandwidth())
          .attr('width', 0)
          .attr('fill', d => colorDiff(d))
          .attr('opacity', 0.8)
          .attr('stroke', d => (d.legendary || d.mythical ? '#fdf5dd' : 'none'))
          .attr('stroke-width', d => (d.legendary || d.mythical ? 1 : 0));

        barGroup.append('circle')
          .attr('cx', x(0))
          .attr('cy', y.bandwidth() / 2)
          .attr('r', 0)
          .attr('fill', '#fdf5dd')
          .attr('stroke', '#222')
          .attr('stroke-width', 0.8);

        barGroup.transition()
          .duration(800)
          .style('opacity', 1);

        barGroup.select('rect')
          .transition()
          .duration(800)
          .attr('width', d => Math.abs(x(d.diff) - x(0)));

        barGroup.select('circle')
          .transition()
          .duration(800)
          .attr('cx', d => x(d.diff))
          .attr('r', d => rScale(d.peak));

        return barGroup;
      },
      update => {
        update.transition()
          .duration(800)
          .attr('transform', d => `translate(0,${y(d.name)})`);

        update.select('rect')
          .transition()
          .duration(800)
          .attr('x', d => (d.diff >= 0 ? x(0) : x(d.diff)))
          .attr('width', d => Math.abs(x(d.diff) - x(0)))
          .attr('fill', d => colorDiff(d));

        update.select('circle')
          .transition()
          .duration(800)
          .attr('cx', d => x(d.diff))
          .attr('r', d => rScale(d.peak));

        return update;
      },
      exit => exit.transition()
        .duration(800)
        .style('opacity', 0)
        .remove()
    )
    .style('cursor', 'pointer');


  let tooltip = d3.select('#compareTooltip');
  if (tooltip.empty()) {
    tooltip = d3
      .select('body')
      .append('div')
      .attr('id', 'compareTooltip')
      .style('position', 'fixed')
      .style('pointer-events', 'none')
      .style('background', '#222')
      .style('color', '#f5f5f5')
      .style('padding', '4px 6px')
      .style('border-radius', '4px')
      .style('font-size', '0.75rem')
      .style('opacity', 0);
  }

  bar
    .on('mouseenter', (event, d) => {
      tooltip
        .style('left', event.clientX + 10 + 'px')
        .style('top', event.clientY + 10 + 'px')
        .style('opacity', 0.95)
        .html(
          `<strong>${d.name}</strong><br>` +
            (mode === 'summary'
              ? `Smogon 2022–24 total: ${d.sm.toFixed(2)}<br>` +
                `Worlds 2022–24 total: ${d.wo.toFixed(2)}<br>`
              : `Smogon ${year}: ${d.sm.toFixed(2)}%<br>` +
                `Worlds ${year}: ${d.wo.toFixed(2)}%<br>`) +
            `Worlds – Smogon: ${d.diff >= 0 ? '+' : ''}${d.diff.toFixed(2)}`
        );
    })
    .on('mouseleave', () => {
      tooltip.style('opacity', 0);
    })
    .on('click', (event, d) => {
      state.selectedName = d.name;
      const ev = new CustomEvent('pokemonSelected', { detail: d });
      window.dispatchEvent(ev);

      //Update legend
      updateLegend({
        title: 'Format Difference',
        items: [
          {
            label: 'Bar Colour:',
            html: '<div style="margin-top:3px;"><span style="display:inline-block;width:14px;height:10px;background:#f7a440;margin-right:4px;"></span>Worlds-favoured</div>' +
              '<div style="margin-top:2px;"><span style="display:inline-block;width:14px;height:10px;background:#4a8cff;margin-right:4px;"></span>Smogon-favoured</div>'
          },
          {
            label: 'Bar length:',
            text: 'Usage difference magnitude'
          },
          {
            label: 'Circle size:',
            text: 'Peak usage in selected view'
          },
          {
            label: 'Outline:',
            text: 'White = Legendary/Mythical'
          }
        ]
      });
    });
}
