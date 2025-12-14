import { state, usageFor } from './state.js';
import { updateLegend } from './legend.js';

export function drawStats() {
  const svg = d3.select('#statsSvg');

  const year = state.selectedYear;
  const format = state.selectedFormat;

  // Only Pokémon with usage in this format/year
  const base = state.filtered
    .map(d => {
      const usage = usageFor(d, format, year);
      return {
        ...d,
        usage,
        offense: d.attack + d.sp_atk,
        defense: d.defense + d.sp_def
      };
    })
    .filter(d => d.usage > 0);

  svg.selectAll('*').remove();

  if (base.length === 0) {
    svg
      .append('text')
      .attr('x', 400)
      .attr('y', 120)
      .attr('text-anchor', 'middle')
      .attr('fill', '#f5f5f5')
      .attr('font-size', 12)
      .text('No Pokémon with usage in this format/year.');
    updateDetails();
    return;
  }

  // Get unique generations
  const gens = Array.from(new Set(base.map(d => d.generation))).sort();
  const nGen = gens.length;

  let cols, rows, cellW, cellH;
  
  const overviewSection = document.querySelector('#overview');
  const isOverviewCollapsed = overviewSection && overviewSection.classList.contains('collapsed');

  if (nGen <= 6) {
    cols = 3;
    rows = 2;
    cellW = 450;
    cellH = 240;
  } else if (nGen <= 8) {
    if(isOverviewCollapsed){
      cols = 2;
      rows = 4;
      cellW = 800;
      cellH = 300;
    }else{
      cols = 4;
      rows = 2;
      cellW = 800;
      cellH = 300;
    }
  } else {
    // For 9+ generations, use 3 columns and more rows
    cols = 3;
    rows = Math.ceil(nGen / cols);
    cellW = 800;
    cellH = 300;
  }

  const totalWidth = cols * cellW;
  const totalHeight = rows * cellH;

  svg
    .attr('viewBox', `0 0 ${totalWidth} ${totalHeight}`)
    .attr('width', totalWidth)
    .attr('height', totalHeight)
    .style('cursor', 'grab');

  const typeSet = new Set();
  state.data.forEach(d => {
    if (d.type1 && d.type1 !== 'No_type') typeSet.add(d.type1);
    if (d.type2 && d.type2 !== 'No_type') typeSet.add(d.type2);
  });
  const typeList = Array.from(typeSet).sort();

  // Official Pokémon type colors
  const typeColors = {
    'normal': '#A8A878',
    'fire': '#F08030',
    'water': '#6890F0',
    'electric': '#F8D030',
    'grass': '#78C850',
    'ice': '#98D8D8',
    'fighting': '#C03028',
    'poison': '#A040A0',
    'ground': '#E0C068',
    'flying': '#A890F0',
    'psychic': '#F85888',
    'bug': '#A8B820',
    'rock': '#B8A038',
    'ghost': '#705898',
    'dragon': '#7038F8',
    'dark': '#705848',
    'steel': '#B8B8D0',
    'fairy': '#EE99AC'
  };
  
  const color = d3
    .scaleOrdinal()
    .domain(typeList)
    .range(typeList.map(type => typeColors[type.toLowerCase()] || '#999999'));
  

  const rScale = d3
    .scaleSqrt()
    .domain([0, d3.max(base, d => d.usage) || 1])
    .range([2, 8]);

  const mainGroup = svg.append('g').attr('class', 'main-zoom-group');

  const cells = mainGroup
    .selectAll('.genCell')
    .data(gens)
    .join('g')
    .attr('class', 'genCell')
    .attr('transform', (gen, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      return `translate(${col * cellW}, ${row * cellH})`;
    });

  cells.each(function (gen, idx) {
    const g = d3.select(this);

    g.on('click', function(event){
      if (event.target.tagName !== 'circle'){
        updateLegend({
          title: 'Offense/Defense Map',
          types: typeList,
          colorScale: color,
          items: [
            {
              label: 'Circle size:',
              text: 'Usage in selected year & format'
            },
            {
              label: 'Position:',
              text: 'X = offense (Atk + Sp.Atk), Y = defense (Def + Sp.Def)'
            },
            {
              label: 'Interaction:',
              text: 'Scroll to zoom | Drag to pan | Double-click to reset'
            },
            {
              label: 'Note:',
              text: 'Each generation uses independent scales'
            }
          ]
        });
      }
    });
    
    const data = base.filter(d => d.generation === gen);

    if (data.length === 0) return;

    const xDomain = d3.extent(data, d => d.offense);
    const yDomain = d3.extent(data, d => d.defense);

    const xScale = d3
      .scaleLinear()
      .domain(xDomain)
      .nice()
      .range([35, cellW - 12]);

    const yScale = d3
      .scaleLinear()
      .domain(yDomain)
      .nice()
      .range([cellH - 30, 18]);

    const xTicks = xScale.ticks(4);
    const yTicks = yScale.ticks(4);

    g.append('g')
      .selectAll('line.grid-x')
      .data(xTicks)
      .join('line')
      .attr('class', 'grid-x')
      .attr('x1', d => xScale(d))
      .attr('x2', d => xScale(d))
      .attr('y1', 18)
      .attr('y2', cellH - 30)
      .attr('stroke', '#2b2b3c')
      .attr('stroke-width', 0.5)
      .attr('stroke-dasharray', '2,2');

    g.append('g')
      .selectAll('line.grid-y')
      .data(yTicks)
      .join('line')
      .attr('class', 'grid-y')
      .attr('x1', 35)
      .attr('x2', cellW - 12)
      .attr('y1', d => yScale(d))
      .attr('y2', d => yScale(d))
      .attr('stroke', '#2b2b3c')
      .attr('stroke-width', 0.5)
      .attr('stroke-dasharray', '2,2');

    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${cellH - 30})`)
      .call(d3.axisBottom(xScale).ticks(4))
      .call(a => a.selectAll('text').attr('font-size', 8));

    g.append('g')
      .attr('class', 'y-axis')
      .attr('transform', 'translate(35,0)')
      .call(d3.axisLeft(yScale).ticks(4))
      .call(a => a.selectAll('text').attr('font-size', 8));

    // Generation label
    g.append('text')
      .attr('x', 40)
      .attr('y', 14)
      .attr('fill', '#f5f5f5')
      .attr('font-size', 10)
      .attr('font-weight', 'bold')
      .text(gen.replace('generation-', 'Gen '));

    const pts = g
      .selectAll('circle')
      .data(data, d => d.name)
      .join(
        enter => enter.append('circle')
          .attr('cx', d => xScale(d.offense))
          .attr('cy', d => yScale(d.defense))
          .attr('r', 0)
          .attr('fill', d => color(d.type1))
          .attr('opacity', 0)
          .style('cursor', 'pointer')
          .call(enter => enter.transition()
            .duration(800)
            .attr('r', d => rScale(d.usage))
            .attr('opacity', 0.85)),
        update => update
          .style('cursor', 'pointer')
          .call(update => update.transition()
            .duration(800)
            .attr('cx', d => xScale(d.offense))
            .attr('cy', d => yScale(d.defense))
            .attr('r', d => rScale(d.usage))
            .attr('fill', d => color(d.type1))
            .attr('opacity', 0.85)),
        exit => exit.call(exit => exit.transition()
          .duration(800)
          .attr('r', 0)
          .attr('opacity', 0)
          .remove())
      )
      .attr('stroke', d =>
        d.name === state.selectedName ? '#ffcc00' : 'none'
      )
      .attr('stroke-width', 1.5);

    pts.on('click', (event, d) => {
      event.stopPropagation();
      state.selectedName = d.name;
      const ev = new CustomEvent('pokemonSelected', { detail: d });
      window.dispatchEvent(ev);

      updateLegend({
        title: 'Offense/Defense Map',
        types: typeList,
        colorScale: color,
        items: [
          {
            label: 'Circle size:',
            text: 'Usage in selected year & format'
          },
          {
            label: 'Position:',
            text: 'X = Offense (Atk + Sp.Atk)\nY = Defense (Def + Sp.Def)'
          },
          {
            label: 'Interaction:',
            text: 'Scroll to zoom | Drag to pan | Double-click to reset'
          },
          {
            label: 'Note:',
            text: 'Each generation uses independent scales.'
          }
        ]
      });
    });
  });

  mainGroup
    .append('text')
    .attr('x', totalWidth - 5)
    .attr('y', totalHeight - 5)
    .attr('text-anchor', 'end')
    .attr('fill', '#f5f5f5')
    .attr('font-size', 10)
    .text('Offense (Attack + Sp. Attack)');

  mainGroup
    .append('text')
    .attr('transform', 'rotate(-90)')
    .attr('x', -10)
    .attr('y', 12)
    .attr('text-anchor', 'end')
    .attr('fill', '#f5f5f5')
    .attr('font-size', 10)
    .text('Defense (Defense + Sp. Defense)');

  // Add zoom behavior
  const zoom = d3.zoom()
    .scaleExtent([0.5, 4])  // Min and max zoom levels
    .on('zoom', zoomed);

  svg.call(zoom);

  function zoomed(event) {
    mainGroup.attr('transform', event.transform);
    // Update cursor during drag
    if (event.sourceEvent && event.sourceEvent.type === 'mousemove') {
      svg.style('cursor', 'grabbing');
    } else {
      svg.style('cursor', 'grab');
    }
  }

  // Double-click to reset zoom
  svg.on('dblclick.zoom', function() {
    svg.transition()
      .duration(750)
      .call(zoom.transform, d3.zoomIdentity);
  });

  // Show stats legend by default when view is drawn
  updateLegend({
    title: 'Offense/Defense Map',
    types: typeList,
    colorScale: color,
    items: [
      {
        label: 'Circle size:',
        text: 'Usage in selected year & format'
      },
      {
        label: 'Position:',
        text: 'X = offense (Atk + Sp.Atk), Y = defense (Def + Sp.Def)'
      },
      {
        label: 'Interaction:',
        text: 'Scroll to zoom | Drag to pan | Double-click to reset'
      },
      {
        label: 'Note:',
        text: 'Each generation uses independent scales'
      }
    ]
  });
  updateDetails();
}

export function updateDetails() {
  const container = d3.select('#details');
  const d = state.data.find(p => p.name === state.selectedName);
  if (!d) {
    container.html('<em>Click a Pokémon in any view to see details here.</em>');
    return;
  }
  const years = [2022, 2023, 2024];
  const smogonUsage = years.map(y => usageFor(d, 'Smogon', y).toFixed(2));
  const worldsUsage = years.map(y => usageFor(d, 'Worlds', y).toFixed(2));

  container.html(`
    <div><strong>${d.name}</strong></div>
    <div>
      <span class="chip">${d.type1}</span>
      ${d.type2 && d.type2 !== 'No_type' ? `<span class="chip">${d.type2}</span>` : ''}
      <span class="chip">${d.generation}</span>
      ${d.legendary ? '<span class="chip">Legendary</span>' : ''}
      ${d.mythical ? '<span class="chip">Mythical</span>' : ''}
    </div>
    <div>Stats – HP:${d.hp} Atk:${d.attack} Def:${d.defense} SpA:${d.sp_atk} SpD:${d.sp_def} Spe:${d.speed} (Total ${d.total_stats})</div>
    <div>Smogon usage 2022–24: ${smogonUsage.join(' → ')}%</div>
    <div>Worlds usage 2022–24: ${worldsUsage.join(' → ')}%</div>
  `);
}
