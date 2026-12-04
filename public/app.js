// Segreguj: photo or text -> the right Polish bin. Runs entirely in the browser (Transformers.js + CLIP ViT-B/32 vision, q8).
import { BINS, ITEMS, search } from './rules.js';

const $ = (s) => document.querySelector(s);
const MODEL = 'Xenova/clip-vit-base-patch32';
let lang = (() => { try { const s = localStorage.getItem('lang'); if (s) return s; } catch {} return (navigator.language || '').toLowerCase().startsWith('pl') ? 'pl' : 'en'; })();

const T = {
  en: { h1: 'Which bin does it go in?', lead: "Take a photo of the item or type its name. You get the right bin under Poland's five-bin system, plus the traps that ruin recycling. It runs on your phone: photos never leave it.",
    photo: '📷 Take or choose a photo', search: '…or type: receipt, milk carton, glass, battery', bins: 'The bins (and where the rest goes)', traps: 'Items people get wrong',
    trapsLead: "These look recyclable but contaminate the bin, or go to a bin people don't expect.", acc: 'How well does it work?',
    accNote: 'Measured on 758 photos the model never saw (TrashNet test split, MIT licence): single objects on plain backgrounds, mapped to 4 bins. Real-life photos are harder. Bio and special items are recognised from descriptions, not measured on photos yet.',
    cm: 'Where it makes mistakes', foot: 'Rules: Jednolity System Segregacji Odpadów (Polish regulation of 29.12.2016). Some details vary by municipality — the app says when. Model: CLIP ViT-B/32, run in the browser with Transformers.js.',
    goes: 'goes in', looks: 'Looks like', alts: 'Could also be', conf: 'confidence', varies: 'Rules differ between municipalities — check your local rules.',
    glassTip: 'Not sure if it is glass or plastic? Glass is heavier, cold to the touch and rings when tapped. Glass → green bin; plastic → yellow.',
    lowConf: 'The photo is ambiguous — try a closer shot on a plain background, or type the item name.', loading: 'Loading the image model (about 15 MB, only the first time)…',
    thinking: 'Looking at your photo…', none: 'No match. Try another word, e.g. "bottle", "carton", "battery".', acc1: 'correct bin', acc2: 'wrong items in recycling bins', acc3: 'without tuning (descriptions only)', lid: 'lid',
    trueBin: 'Actual bin', predicted: 'App said' },
  pl: { h1: 'Do którego pojemnika?', lead: 'Zrób zdjęcie albo wpisz nazwę. Dostaniesz właściwy pojemnik według polskiego systemu segregacji i pułapki, które psują recykling. Działa na telefonie: zdjęcia nigdzie nie są wysyłane.',
    photo: '📷 Zrób lub wybierz zdjęcie', search: '…albo wpisz: paragon, karton po mleku, szkło, bateria', bins: 'Pojemniki (i gdzie oddać resztę)', traps: 'Na czym ludzie się mylą',
    trapsLead: 'Wyglądają na surowiec wtórny, ale psują recykling albo trafiają gdzie indziej, niż się wydaje.', acc: 'Jak dobrze działa?',
    accNote: 'Zmierzone na 758 zdjęciach, których model nie widział (zbiór testowy TrashNet, licencja MIT): pojedyncze przedmioty na jednolitym tle, 4 pojemniki. Zdjęcia z życia są trudniejsze. Bio i odpady specjalne rozpoznawane są z opisów, jeszcze nie zmierzone na zdjęciach.',
    cm: 'Gdzie się myli', foot: 'Zasady: Jednolity System Segregacji Odpadów (rozporządzenie z 29.12.2016). Niektóre szczegóły różnią się między gminami — aplikacja to zaznacza. Model: CLIP ViT-B/32 w przeglądarce (Transformers.js).',
    goes: 'wrzuć do', looks: 'Wygląda na', alts: 'Może też być', conf: 'pewność', varies: 'Zasady różnią się między gminami — sprawdź w swojej gminie.',
    glassTip: 'Nie wiesz, czy to szkło czy plastik? Szkło jest cięższe, zimne w dotyku i dzwoni po stuknięciu. Szkło → zielony; plastik → żółty.',
    lowConf: 'Zdjęcie jest niejednoznaczne — zrób bliższe zdjęcie na jednolitym tle albo wpisz nazwę.', loading: 'Ładuję model rozpoznawania (ok. 15 MB, tylko za pierwszym razem)…',
    thinking: 'Analizuję zdjęcie…', none: 'Brak wyników. Spróbuj innego słowa, np. „butelka”, „karton”, „bateria”.', acc1: 'trafny pojemnik', acc2: 'złe rzeczy w pojemnikach na surowce', acc3: 'bez dostrajania (same opisy)', lid: 'klapa',
    trueBin: 'Faktyczny pojemnik', predicted: 'Aplikacja wskazała' },
};
const LIDPL = { paper: 'niebieska', glass: 'zielona', yellow: 'żółta', bio: 'brązowa', mixed: 'czarna lub szara', special: 'nie do domowego kosza' };
const tr = (k) => T[lang][k] ?? T.en[k] ?? k;
const binName = (b) => (lang === 'pl' ? BINS[b].pl : BINS[b].en);
const itemName = (it) => (lang === 'pl' ? it.pl : it.en);
function applyLang() {
  document.documentElement.lang = lang; $('#lang').textContent = lang === 'pl' ? 'EN' : 'PL';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = tr(el.dataset.t); });
  document.querySelectorAll('[data-tp]').forEach((el) => { el.placeholder = tr(el.dataset.tp); });
  renderBins(); renderTraps(); renderMetrics(); if ($('#q').value) doSearch();
  try { localStorage.setItem('lang', lang); } catch {}
}
$('#lang').onclick = () => { lang = lang === 'pl' ? 'en' : 'pl'; applyLang(); if (last) showResult(...last); };

// ---------- static sections ----------
const card = (it) => `<div class="icard"><span class="sw" style="background:${BINS[it.bin].color}"></span><div><b>${itemName(it)}</b><div class="bn" style="color:color-mix(in srgb, ${BINS[it.bin].color} 65%, var(--ink))">${tr('goes')}: ${binName(it.bin)}</div>${it.note ? `<div class="nt">${lang === 'pl' && it.notePl ? it.notePl : it.note}</div>` : ''}${it.varies ? `<div class="nt">⚠ ${tr('varies')}</div>` : ''}</div></div>`;
function renderBins() { $('#bins').innerHTML = Object.entries(BINS).map(([k, b]) => `<div class="binbox" style="background:${b.color}"><div class="nm">${binName(k)}</div><div class="ds">${lang === 'pl' && b.descPl ? b.descPl : b.desc}</div></div>`).join(''); }
function renderTraps() { $('#traps').innerHTML = ITEMS.filter((i) => i.trap).map(card).join(''); }
let RESULTS = null;
async function renderMetrics() {
  RESULTS ||= await (await fetch('results.json')).json();
  const p = RESULTS.probe, z = RESULTS.zeroShot; const pc = (x) => `${(x * 100).toFixed(1)}%`;
  $('#metrics').innerHTML = `<div class="metric"><div class="v">${pc(p.accuracy)}</div><div class="k">${tr('acc1')} (n ${p.n})</div></div>
    <div class="metric"><div class="v">${pc(p.contamination)}</div><div class="k">${tr('acc2')}</div></div>
    <div class="metric"><div class="v">${pc(z.accuracy)}</div><div class="k">${tr('acc3')}</div></div>`;
  const bins = ['paper', 'glass', 'yellow', 'mixed'];
  $('#cm').innerHTML = `<table><tr><th>${tr('trueBin')} ↓ / ${tr('predicted')} →</th>${bins.map((b) => `<th>${binName(b)}</th>`).join('')}</tr>${bins.map((t) => `<tr><td>${binName(t)}</td>${bins.map((pb) => `<td${pb === t ? ' style="font-weight:700"' : ''}>${p.confusion[t][pb] || 0}</td>`).join('')}</tr>`).join('')}</table>`;
}

// ---------- text search ----------
function doSearch() {
  const q = $('#q').value; const r = search(q);
  $('#searchres').hidden = !q.trim(); $('#searchres').innerHTML = r.length ? r.map(card).join('') : `<p class="muted">${tr('none')}</p>`;
}
$('#q').addEventListener('input', doSearch);

// ---------- photo ----------
let tf = null, processor = null, vision = null, PROBE = null, ITEM_E = null, last = null;
async function load() {
  if (vision) return;
  const st = $('#status'); st.hidden = false; st.innerHTML = `${tr('loading')}<div class="bar-prog"><i></i></div>`;
  tf = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
  const prog = (p) => { if (p.status === 'progress' && p.total) st.querySelector('i').style.width = `${Math.round((p.loaded / p.total) * 100)}%`; };
  [processor, vision, PROBE, ITEM_E] = await Promise.all([
    tf.AutoProcessor.from_pretrained(MODEL), tf.CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: 'q8', progress_callback: prog }),
    fetch('probe-weights.json').then((r) => r.json()), fetch('item-embeds.json').then((r) => r.json())]);
}
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const softmax = (z, k = 1) => { const m = Math.max(...z); const e = z.map((v) => Math.exp((v - m) * k)); const s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };

$('#photo').addEventListener('change', (ev) => { const f = ev.target.files?.[0]; if (f) classify(URL.createObjectURL(f)); });
// ?demo=<image path on this site> runs the photo path on a bundled example (used for the demo video and tests)
const demo = new URLSearchParams(location.search).get('demo');
if (demo && /^[\w\-./]+$/.test(demo)) classify(demo);
async function classify(url) {
  try {
    await load(); $('#status').hidden = false; $('#status').textContent = tr('thinking');
    const img = await tf.RawImage.fromURL(url);
    const { image_embeds } = await vision(await processor(img));
    const e = Array.from(image_embeds.data); const n = Math.hypot(...e); const v = e.map((x) => x / n);
    // bin from the trained probe (4 bins), item from the description match (all 48 items, incl. bio/special)
    const pz = PROBE.W.map((w, k) => dot(w, v) + PROBE.b[k]); const pp = softmax(pz, PROBE.scale);
    const sims = ITEM_E.embeds.map((t) => dot(v, t)); const ip = softmax(sims, 100);
    const order = ip.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]);
    const topItem = ITEMS[order[0][1]];
    const pi = pp.indexOf(Math.max(...pp)); const probeBin = PROBE.bins[pi];
    let bin = probeBin, item = null, confidence = pp[pi];
    if (['bio', 'special'].includes(topItem.bin) && order[0][0] > 0.35) { bin = topItem.bin; item = topItem; confidence = order[0][0]; }
    else { item = order.map(([, i]) => ITEMS[i]).find((it) => it.bin === bin && order.find(([, j]) => ITEMS[j] === it)[0] > 0.04) || null;
      if (topItem.trap && order[0][0] > 0.45) { item = topItem; bin = topItem.bin; } }
    const glassDoubt = (probeBin === 'glass' || probeBin === 'yellow') && Math.abs(pp[PROBE.bins.indexOf('glass')] - pp[PROBE.bins.indexOf('yellow')]) < 0.5;
    const alts = order.slice(0, 4).map(([, i]) => ITEMS[i]).filter((it) => it !== item).slice(0, 3);
    last = [url, bin, item, confidence, glassDoubt, alts]; showResult(...last); $('#status').hidden = true;
    document.body.dataset.result = `${bin}|${item ? item.en : ''}|${confidence.toFixed(2)}`;
  } catch (err) { $('#status').hidden = false; $('#status').textContent = `Error: ${err.message}`; document.body.dataset.result = `error|${err.message}`; }
}
function showResult(url, bin, item, confidence, glassDoubt, alts) {
  const B = BINS[bin];
  $('#result').hidden = false;
  $('#result').innerHTML = `<img src="${url}" alt="">
    <div><div class="bincard" style="background:${B.color}"><span class="lid">${tr('lid')}: ${lang === 'pl' ? LIDPL[bin] : B.lid}</span><div class="lbl">${tr('goes')}</div><div class="name">${binName(bin)}</div>
      ${item ? `<div class="item">${tr('looks')}: ${itemName(item)}</div>` : ''}${item?.note ? `<div class="note">${lang === 'pl' && item.notePl ? item.notePl : item.note}</div>` : ''}${item?.varies ? `<div class="note">⚠ ${tr('varies')}</div>` : ''}</div>
      <div class="conf">${tr('conf')}: ${Math.round(confidence * 100)}%</div>
      ${confidence < 0.55 ? `<div class="warn">${tr('lowConf')}</div>` : ''}${glassDoubt ? `<div class="warn">${tr('glassTip')}</div>` : ''}
      ${alts.length ? `<div class="conf">${tr('alts')}:</div><div class="alts">${alts.map((a) => `<span class="alt" style="border-color:${BINS[a.bin].color}">${itemName(a)} → ${binName(a.bin)}</span>`).join('')}</div>` : ''}</div>`;
  $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
applyLang();
