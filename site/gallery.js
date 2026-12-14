import { HOLOPULL_COMPONENTS } from '../holopull.js';
import { validateCatalog, stickerAssetPath } from '../engine/catalog-tools.js';

const $ = selector => document.querySelector(selector);
const search = $('#component-search');
const category = $('#component-category');
const filters = [...document.querySelectorAll('[data-filter]')];
const descriptions = {
  'star-pull': ['interaction', 'Choose a star rating and pull for a collectible sticker.'],
  toggle: ['inputs', 'Flip the capsule switch to change its state.'],
  dropzone: ['inputs', 'Drop a file or use the picker to load it locally.'],
  claw: ['navigation', 'Choose an item and watch the claw pick it up.'],
  loader: ['feedback', 'Watch the capsule travel along the rail. Replay to restart.'],
  plunger: ['interaction', 'Pull the plunger back and release it to launch.'],
  'orbit-dial': ['inputs', 'Move the slider to rotate the dial, or try a preset.'],
  'prism-meter': ['feedback', 'Set the level and try a different color theme.'],
  'piston-slider': ["inputs","Move a hydraulic piston through its travel."],
  'turbine-dial': ["inputs","Rotate a faceted turbine to adjust intensity."],
  'gear-stepper': ["inputs","Advance or reverse a ten-step mechanical gear."],
  'vault-lock': ["inputs","Lock or unlock the mechanical vault bolts."],
  'signal-lever': ["navigation","Move a lever between standby, ready and active."],
  'capsule-carousel': ["navigation","Index a rotating mechanical magazine of five abstract capsules."]
};
const cards = [];
const mute = $('#masterMute');
mute.setAttribute('aria-label','Mute all scenes');
mute.onclick = () => {
  const muted = mute.getAttribute('aria-pressed') !== 'true';
  mute.setAttribute('aria-pressed', String(muted));
  mute.textContent = muted ? 'Unmute scenes' : 'Mute scenes';
  document.querySelectorAll('.stage > *').forEach(el => el.toggleAttribute('muted', muted));
};

const observer = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    observer.unobserve(target);
    const demo = document.createElement(target.dataset.tag);

    for (const attr of ['grid', 'borderless']) demo.setAttribute(attr, '');
    if (mute.getAttribute('aria-pressed') === 'true') demo.setAttribute('muted','');
    target.append(demo);
  }
}, {rootMargin:'350px'});

for (const [tag, {slug,title,event}] of Object.entries(HOLOPULL_COMPONENTS)) {
  const [group, hint] = descriptions[slug];
  const collection = ["orbit-dial","prism-meter","piston-slider","turbine-dial","gear-stepper","vault-lock","signal-lever","capsule-carousel"].includes(slug) ? 'v1' : 'v2';
  const card = document.createElement('article');
  card.id = slug;
  card.className = 'card';
  card.innerHTML = `
    <p class="category-label"></p>
    <h3>${title}<span class="tag">&lt;${tag}&gt;</span></h3>
    <p class="how">${hint}</p>
    <div class="stage" data-tag="${tag}"></div>
    <p class="said" role="status">Loading demo…</p>
    <div class="acts"><a class="pill" href="./${slug}/">Open demo ↗</a>
    <button class="pill" type="button">Copy HTML</button>
    <button class="pill" type="button">Replay</button>
    <a class="pill" href="./stage.html?c=${slug}">Stage</a>
    <a class="pill" href="./docs/API.md#${tag}">API</a></div>`;
  card.querySelector('.category-label').textContent = category.querySelector('[value="'+group+'"]').textContent;
  const status = card.querySelector('.said');
  const stage = card.querySelector('.stage');
  const [copy, replay] = card.querySelectorAll('button');
  copy.setAttribute('aria-label','Copy HTML for '+title);
  replay.setAttribute('aria-label','Replay '+title);
  const links=card.querySelectorAll('.acts a');
  links[0].setAttribute('aria-label','Open demo: '+title);
  links[1].setAttribute('aria-label','Stage: '+title);
  copy.onclick = async () => {
    const html = `<${tag}></${tag}>`;
    try {
      await navigator.clipboard.writeText(html);
      status.textContent = 'HTML copied';
    } catch { status.textContent = html; }
  };
  replay.onclick = () => stage.firstElementChild?.resetFrame();
  card.addEventListener('holopull-state', ({detail}) => {
    status.textContent = detail.state === 'ready' ? 'Event · '+event :
      detail.state === 'error' ? 'Demo unavailable. Check your connection and replay.' : 'Loading demo…';
  });
  card.addEventListener('holopull-event', ({detail}) => {
    status.textContent = 'Received · '+detail.event;
  });
  $('#'+collection+' .grid').append(card);
  observer.observe(stage);
  cards.push({card,group,collection,text:card.textContent.toLowerCase()});
}

let selected = 'all';
function filter() {
  let count = 0;
  for (const {card,group,collection,text} of cards) {
    card.hidden = !(text.includes(search.value.trim().toLowerCase()) &&
      (category.value === 'all' || group === category.value) &&
      (selected === 'all' || selected === collection));
    if (card.hidden && card.contains(document.activeElement)) search.focus();
    if (!card.hidden) count++;
  }
  for (const id of ['v1','v2']) $('#'+id).hidden = !$('#'+id+' .card:not([hidden])');
  $('#empty-results').hidden = count > 0;
  $('#result-count').textContent = count + (count === 1 ? ' demo' : ' demos');
  for (const button of filters) {
    const active = button.dataset.filter === selected;
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
  }
}
for (const button of filters) button.onclick = () => { selected = button.dataset.filter; filter(); };
search.oninput = category.onchange = filter;
$('#reset-filters').onclick = $('#clear-empty').onclick = () => {
  search.value = '';
  category.value = selected = 'all';
  filter();
  search.focus();
};
filter();
const hero = $('#hero-fx');
const heroStatus = document.createElement('span');
heroStatus.setAttribute('role','status');
heroStatus.className = 'hero-status';
hero.after(heroStatus);
let stickers = [], current = -1;
async function loadCatalog() {
  hero.disabled = true;
  heroStatus.textContent = 'Loading stickers…';
  try {
    const response = await fetch('./stickers/catalog.json');
    if (!response.ok) throw Error('Catalog HTTP '+response.status);
    const data = await response.json();
    stickers = validateCatalog(data);
    current = stickers.findIndex(s => s.id === 'astro-bunny');
    hero.textContent = 'Next sticker ✦';
    heroStatus.textContent = '';
  } catch {
    stickers = [];
    hero.textContent = 'Retry stickers';
    heroStatus.textContent = 'Sticker catalog unavailable.';
  } finally { hero.disabled = false; }
}
hero.onclick = () => {
  if (!stickers.length) { void loadCatalog(); return; }
  current = (current+1) % stickers.length;
  const {id,name} = stickers[current];
  $('#sticker').src = stickerAssetPath(id);
  $('#sticker').alt = name;
  $('.art-label').firstChild.textContent = 'HoloPull / '+String(current+1).padStart(3,'0');
  $('.art-label span').textContent = name;
};



void loadCatalog();
