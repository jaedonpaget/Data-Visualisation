let legendDiv = null;
let isDragging = false;
let offsetX = 0, offsetY = 0;

export function initDraggableLegend() {
  if (legendDiv) return; 

  legendDiv = d3.select('body')
    .append('div')
    .attr('id', 'sharedLegend')
    .style('position', 'fixed')
    .style('left', '20px')
    .style('top', '120px')
    .style('background', '#1a1a28')
    .style('border', '2px solid #444')
    .style('border-radius', '6px')
    .style('padding', '10px 12px')
    .style('box-shadow', '0 4px 12px rgba(0,0,0,0.5)')
    .style('cursor', 'move')
    .style('z-index', '1000')
    .style('max-width', '240px')
    .style('font-size', '0.75rem')
    .style('display', 'none'); 

  // Dragging logic
  legendDiv.on('mousedown', function(event) {
    isDragging = true;
    const rect = this.getBoundingClientRect();
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
    event.preventDefault();
    event.stopPropagation();
  });

  d3.select('body')
    .on('mousemove', function(event) {
      if (isDragging) {
        const el = document.getElementById('sharedLegend');
        if (el) {
          el.style.left = (event.clientX - offsetX) + 'px';
          el.style.top = (event.clientY - offsetY) + 'px';
          el.style.right = 'auto';
        }
      }
    })
    .on('mouseup', function() {
      isDragging = false;
    });
}

export function updateLegend(config) {
  if (!legendDiv) initDraggableLegend();

  legendDiv.style('display', 'block');
  legendDiv.html('');

  // Title
  legendDiv.append('div')
    .style('font-weight', 'bold')
    .style('margin-bottom', '4px')
    .style('color', '#f5f5f5')
    .style('font-size', '0.85rem')
    .text(config.title);

  // Subtitle (drag hint)
  legendDiv.append('div')
    .style('font-size', '0.65rem')
    .style('color', '#888')
    .style('margin-bottom', '8px')
    .style('font-style', 'italic')
    .text('(Drag to move)');

  // Type color legend 
  if (config.types && config.colorScale) {
    legendDiv.append('div')
      .style('font-size', '0.7rem')
      .style('color', '#ccc')
      .style('margin-bottom', '4px')
      .text('Type (color):');

    const items = legendDiv.selectAll('.legend-item')
      .data(config.types)
      .join('div')
      .attr('class', 'legend-item')
      .style('display', 'inline-block')
      .style('margin-right', '8px')
      .style('margin-bottom', '4px');

    items.each(function(type) {
      const item = d3.select(this);
      
      const svg = item.append('svg')
        .attr('width', 10)
        .attr('height', 10)
        .style('vertical-align', 'middle')
        .style('margin-right', '3px');

      svg.append('circle')
        .attr('cx', 5)
        .attr('cy', 5)
        .attr('r', 4)
        .attr('fill', config.colorScale(type));

      item.append('span')
        .style('color', '#f5f5f5')
        .style('font-size', '0.68rem')
        .text(type);
    });
  }

  // Custom items (for other encodings)
  if (config.items) {
    config.items.forEach(item => {
      const div = legendDiv.append('div')
        .style('margin-top', '6px')
        .style('padding-top', '6px')
        .style('border-top', '1px solid #333')
        .style('color', '#ccc')
        .style('font-size', '0.7rem');

      if (item.label) {
        div.append('div')
          .style('font-weight', 'bold')
          .style('margin-bottom', '3px')
          .text(item.label);
      }

      if (item.text) {
        div.append('div')
          .style('font-size', '0.68rem')
          .text(item.text);
      }

      if (item.html) {
        div.html(item.html);
      }
    });
  }
}

export function hideLegend() {
  if (legendDiv) {
    legendDiv.style('display', 'none');
  }
}
