import { usageFor } from './state.js';

const API_BASE = 'https://pokeapi.co/api/v2/pokemon/';
const spriteCache = new Map();
let currentCry = null;

async function fetchMedia(pokemonName) {
  const name = pokemonName.toLowerCase().replace(/[^a-z0-9-]/g, '');
  try {
    const res = await fetch(API_BASE + name);
    if (!res.ok) return { spriteUrl: null, cryUrl: null };
    const json = await res.json();
    return {
      spriteUrl: json.sprites?.front_default || null,
      cryUrl: (json.cries && (json.cries.latest || json.cries.legacy)) || null
    };
  } catch (e) {
    return { spriteUrl: null, cryUrl: null };
  }
}

export async function getSpriteUrlCached(pokemonName){
  if (spriteCache.has(pokemonName)){
    return spriteCache.get(pokemonName);
  }
  const {spriteUrl} = await fetchMedia(pokemonName);
  spriteCache.set(pokemonName, spriteUrl);
  return spriteUrl; 
}

export function initModal() {
  const overlay = document.getElementById('modalOverlay');
  const closeBtn = document.getElementById('modalClose');
  closeBtn.addEventListener('click', () => {
    overlay.style.display = 'none';
    if (currentCry) { currentCry.pause(); currentCry = null; }
  });
  overlay.addEventListener('click', e => {
    if (e.target === overlay) {
      overlay.style.display = 'none';
      if (currentCry) { currentCry.pause(); currentCry = null; }
    }
  });
}

export async function openPokemonModal(d) {
  const overlay = document.getElementById('modalOverlay');
  const body = document.getElementById('modalBody');

  const { spriteUrl, cryUrl } = await fetchMedia(d.name);

  const years = [2022, 2023, 2024];
  const smogonUsage = years.map(y => usageFor(d, 'Smogon', y).toFixed(2));
  const worldsUsage = years.map(y => usageFor(d, 'Worlds', y).toFixed(2));

  const imgHtml = spriteUrl
    ? `<img src="${spriteUrl}" alt="${d.name}">`
    : '';

  const cryButtonHtml = cryUrl
    ? `<button id="cryButton" class="btn" style="margin-top:0.5rem;">Play cry</button>`
    : '<em>No cry available from API.</em>';

  body.innerHTML = `
    <div style="overflow:hidden;">
      <h2 style="margin-top:0;">${d.name}</h2>
      ${imgHtml}
      <div style="margin-bottom:0.4rem;">
        <span class="chip">${d.type1}</span>
        ${d.type2 && d.type2 !== 'No_type' ? `<span class="chip">${d.type2}</span>` : ''}
        <span class="chip">${d.generation}</span>
        ${d.legendary ? '<span class="chip">Legendary</span>' : ''}
        ${d.mythical ? '<span class="chip">Mythical</span>' : ''}
      </div>
      <div>Stats – HP:${d.hp} Atk:${d.attack} Def:${d.defense} SpA:${d.sp_atk} SpD:${d.sp_def} Spe:${d.speed} (Total ${d.total_stats})</div>
      <div>Smogon usage 2022–24: ${smogonUsage.join(' → ')}%</div>
      <div>Worlds usage 2022–24: ${worldsUsage.join(' → ')}%</div>
      <div style="margin-top:0.4rem;">${cryButtonHtml}</div>
    </div>
  `;

  if (cryUrl){
    const playOnce = () => {
      //Stop any cry that might still be playing
      if(currentCry){
        currentCry.pause();
        currentCry.currentTime = 0;
      }
      //New audio each time
      currentCry = new Audio(cryUrl);
      currentCry.play().catch(() => {
        //ignore autoplay erros
      });
    };

    playOnce();

    //Wire button so user can replay
    const btn = document.getElementById('cryButton');
    if (btn) {
      btn.onclick = playOnce;
    }
  }

  overlay.style.display = 'flex';
}
