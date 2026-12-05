// Segreguj: photo or text -> the right Polish bin. Runs entirely in the browser (Transformers.js).
// probe.json says which image model(s) feed the bin classifier; item-embeds.json holds CLIP text embeddings of the 48 items.
import { BINS, ITEMS, search } from './rules.js';

const $ = (s) => document.querySelector(s);
const FEAT = {
  b32_q8: { model: 'Xenova/clip-vit-base-patch32', dtype: 'q8', kind: 'clip', mb: 88 },
  s0_q8: { model: 'Xenova/mobileclip_s0', dtype: 'q8', kind: 'clip', mb: 12 },
  s0_fp16: { model: 'Xenova/mobileclip_s0', dtype: 'fp16', kind: 'clip', mb: 23 }, // q8 vision of MobileCLIP-S0 is broken (7% vs 63% on a sample) - use fp16
  s1_q8: { model: 'Xenova/mobileclip_s1', dtype: 'q8', kind: 'clip', mb: 22 },
  dino_q8: { model: 'onnx-community/dinov2-small', dtype: 'q8', kind: 'dino', mb: 24 },
};
let lang = (() => { const q = new URLSearchParams(location.search).get('lang'); if (q === 'en' || q === 'pl') return q; try { const s = localStorage.getItem('lang'); if (s) return s; } catch {} return (navigator.language || '').toLowerCase().startsWith('pl') ? 'pl' : 'en'; })();

const T = {
  en: { navHow: 'How it works', navBins: 'Bins', navTraps: 'Traps', navAcc: 'Accuracy', eyebrow: 'Polish waste sorting, in your pocket',
    h1: 'Which bin does it go in?', lead: "Take a photo of the item or type its name. You get the right bin under Poland's five-bin system, plus the traps that ruin recycling.",
    photo: 'Take or choose a photo', search: '…or type: receipt, jar, battery', try: 'No rubbish at hand? Try one:', tip: '💡 The better the photo, the higher the confidence: one item, plain background, good light, filling the frame.',
    chip1: '🔒 Photos never leave your phone', chip2: '⚡ Works offline after the first run', chip3: '♻️ Follows the national JSSO rules',
    howT: 'How it works', s1h: 'Photo or name', s1p: 'Snap the item, or type what it is. Polish and English names both work.',
    s2h: 'AI on your phone', s2p: 'A small image model runs inside your browser. It reads the material and names the most likely item.',
    s3h: 'The bin, and the catch', s3p: 'You get the bin under the national rules, the reason, and a warning if it is a known trap or your municipality may differ.',
    bins: 'The bins (and where the rest goes)', traps: 'Items people get wrong', trapsLead: "These look recyclable but contaminate the bin, or go to a bin people don't expect.",
    acc: 'How well does it work?', cm: 'Where it makes mistakes', foot: 'Rules: Jednolity System Segregacji Odpadów (Polish regulation of 29.12.2016). Some details vary by municipality — the app says when.',
    goes: 'goes in', looks: 'Looks like', alts: 'Could also be', conf: 'confidence', varies: 'Rules differ between municipalities — check your local rules.',
    glassTip: 'Not sure if it is glass or plastic? Glass is heavier, cold to the touch and rings when tapped. Glass → green bin; plastic → yellow.',
    lowConf: 'Low confidence. Take the photo closer, on a plain background and in good light, or type the item name.', loading: (mb) => `Loading the image model (about ${mb} MB, only the first time)…`,
    thinking: 'Looking at your photo…', none: 'No match. Try another word, e.g. "bottle", "carton", "battery".',
    acc1: 'correct bin on photos it never saw', acc2: 'wrong items sent to recycling bins', acc3: (mb) => `model download, then it runs offline`,
    cmpT: 'Which model? (same test photos)', trueBin: 'Actual bin ↓ / app said →', lid: 'lid', yes: 'Yes', no: 'No',
    accNote: (n, tr) => `Measured on ${n} photos the model never saw (TrashNet test split, MIT licence; ${tr} other photos used for training). TrashNet photos are single objects on a plain background, so real-life photos are harder. Bio and special items are recognised from text descriptions and are not measured on photos yet.` },
  pl: { navHow: 'Jak to działa', navBins: 'Pojemniki', navTraps: 'Pułapki', navAcc: 'Skuteczność', eyebrow: 'Segregacja w kieszeni',
    h1: 'Do którego pojemnika?', lead: 'Zrób zdjęcie albo wpisz nazwę. Dostaniesz właściwy pojemnik według polskiego systemu segregacji i ostrzeżenie przed pułapkami, które psują recykling.',
    photo: 'Zrób lub wybierz zdjęcie', search: '…albo wpisz: paragon, słoik, bateria', try: 'Nie masz śmiecia pod ręką? Wypróbuj:', tip: '💡 Im lepsze zdjęcie, tym większa pewność: jeden przedmiot, jednolite tło, dobre światło, przedmiot na cały kadr.',
    chip1: '🔒 Zdjęcia zostają na telefonie', chip2: '⚡ Po pierwszym razie działa offline', chip3: '♻️ Zgodnie z krajowym systemem JSSO',
    howT: 'Jak to działa', s1h: 'Zdjęcie albo nazwa', s1p: 'Zrób zdjęcie albo wpisz, co to jest. Działają nazwy polskie i angielskie.',
    s2h: 'AI na Twoim telefonie', s2p: 'Mały model rozpoznawania obrazu działa w przeglądarce. Rozpoznaje materiał i najbardziej prawdopodobny przedmiot.',
    s3h: 'Pojemnik i haczyk', s3p: 'Dostajesz pojemnik według krajowych zasad, powód i ostrzeżenie, jeśli to znana pułapka albo Twoja gmina może mieć inne zasady.',
    bins: 'Pojemniki (i gdzie oddać resztę)', traps: 'Na czym ludzie się mylą', trapsLead: 'Wyglądają na surowiec wtórny, ale psują recykling albo trafiają gdzie indziej, niż się wydaje.',
    acc: 'Jak dobrze działa?', cm: 'Gdzie się myli', foot: 'Zasady: Jednolity System Segregacji Odpadów (rozporządzenie z 29.12.2016). Niektóre szczegóły różnią się między gminami — aplikacja to zaznacza.',
    goes: 'wrzuć do', looks: 'Wygląda na', alts: 'Może też być', conf: 'pewność', varies: 'Zasady różnią się między gminami — sprawdź w swojej gminie.',
    glassTip: 'Nie wiesz, czy to szkło czy plastik? Szkło jest cięższe, zimne w dotyku i dzwoni po stuknięciu. Szkło → zielony; plastik → żółty.',
    lowConf: 'Niska pewność. Zrób zdjęcie bliżej, na jednolitym tle i w dobrym świetle, albo wpisz nazwę przedmiotu.', loading: (mb) => `Ładuję model rozpoznawania (ok. ${mb} MB, tylko za pierwszym razem)…`,
    thinking: 'Analizuję zdjęcie…', none: 'Brak wyników. Spróbuj innego słowa, np. „butelka”, „karton”, „bateria”.',
    acc1: 'trafny pojemnik na zdjęciach, których model nie widział', acc2: 'złych rzeczy trafia do pojemników na surowce', acc3: () => 'do pobrania, potem działa offline',
    cmpT: 'Który model? (te same zdjęcia testowe)', trueBin: 'Faktyczny pojemnik ↓ / aplikacja wskazała →', lid: 'klapa', yes: 'Tak', no: 'Nie',
    accNote: (n, tr) => `Zmierzone na ${n} zdjęciach, których model nie widział (zbiór testowy TrashNet, licencja MIT; ${tr} innych zdjęć użyto do nauki). W TrashNet są pojedyncze przedmioty na jednolitym tle, więc zdjęcia z życia są trudniejsze. Bio i odpady specjalne rozpoznawane są z opisów tekstowych, jeszcze nie zmierzone na zdjęciach.` },
};
const LIDPL = { paper: 'niebieska', glass: 'zielona', yellow: 'żółta', bio: 'brązowa', mixed: 'czarna lub szara', special: 'nie do domowego kosza' };
const YESNO = {
  paper: { pl: [['gazety, ulotki, zeszyty', 'kartony i tektura', 'papierowe torby'], ['paragony', 'tłusty karton po pizzy', 'kartony po mleku', 'chusteczki']],
    en: [['newspapers, flyers, notebooks', 'cardboard boxes', 'paper bags'], ['receipts', 'greasy pizza boxes', 'milk cartons', 'tissues']] },
  glass: { pl: [['butelki', 'słoiki'], ['szklanki i kieliszki', 'lustra i szyby', 'żarówki', 'ceramika']], en: [['bottles', 'jars'], ['drinking glasses', 'mirrors, window glass', 'bulbs', 'ceramics']] },
  yellow: { pl: [['butelki PET', 'puszki, nakrętki', 'kartony po mleku i soku'], ['opakowania po oleju silnikowym i farbie', 'baterie']],
    en: [['PET bottles', 'cans, caps', 'milk and juice cartons'], ['motor-oil and paint containers', 'batteries']] },
  bio: { pl: [['obierki, owoce, warzywa', 'fusy z kawy i herbaty', 'liście, trawa'], ['mięso i kości (w większości gmin)', 'olej', 'popiół']],
    en: [['peels, fruit, vegetables', 'coffee and tea grounds', 'leaves, grass'], ['meat and bones (most places)', 'cooking oil', 'ash']] },
  mixed: { pl: [['paragony', 'pieluchy', 'ceramika', 'zatłuszczone opakowania'], ['baterie', 'leki', 'elektronika']], en: [['receipts', 'nappies', 'ceramics', 'greasy packaging'], ['batteries', 'medicines', 'electronics']] },
  special: { pl: [['baterie i elektronika', 'leki (apteki)', 'żarówki, farby', 'meble, gruz'], ['nigdy do domowego kosza']], en: [['batteries, electronics', 'medicines (pharmacies)', 'bulbs, paint', 'furniture, rubble'], ['never in a household bin']] },
};
const EXAMPLES = [['glass', 'szklany słoik', 'glass jar'], ['plastic', 'plastikowa butelka', 'plastic bottle'], ['cardboard', 'karton', 'cardboard'], ['metal', 'puszka', 'can'], ['trash', 'opakowanie', 'wrapper']];
const tr = (k, ...a) => { const v = T[lang][k] ?? T.en[k] ?? k; return typeof v === 'function' ? v(...a) : v; };
const binName = (b) => (lang === 'pl' ? BINS[b].pl : BINS[b].en);
const itemName = (it) => (lang === 'pl' ? it.pl : it.en);
const noteOf = (it) => (lang === 'pl' && it.notePl ? it.notePl : it.note);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// a wheelie bin in the bin's colour
function binSVG(color, outline = false) {
  const st = outline ? ' stroke="rgba(255,255,255,.85)" stroke-width="3" stroke-linejoin="round"' : '';
  return `<svg class="binsvg" viewBox="0 0 100 132" aria-hidden="true">
    <rect x="37" y="2" width="26" height="9" rx="3" fill="${color}"${st}/><rect x="37" y="2" width="26" height="9" rx="3" fill="#000" opacity=".22"/>
    <path d="M14 26h72l-6 92a6 6 0 0 1-6 5H26a6 6 0 0 1-6-5Z" fill="${color}"${st}/>
    <path d="M14 26h72l-.6 9H14.6Z" fill="#000" opacity=".12"/>
    <rect x="32" y="48" width="36" height="26" rx="6" fill="#fff" opacity=".26"/>
    <path d="M40 87v22M50 87v22M60 87v22" stroke="#000" stroke-opacity=".12" stroke-width="3" stroke-linecap="round"/>
    <rect x="6" y="10" width="88" height="17" rx="6" fill="${color}"${st}/><rect x="6" y="20" width="88" height="7" rx="3" fill="#000" opacity=".18"/>
    <circle cx="26" cy="123" r="8" fill="#1d2320"/><circle cx="74" cy="123" r="8" fill="#1d2320"/><circle cx="26" cy="123" r="3" fill="#6b7570"/><circle cx="74" cy="123" r="3" fill="#6b7570"/></svg>`;
}

function applyLang() {
  document.documentElement.lang = lang; $('#lang').textContent = lang === 'pl' ? 'EN' : 'PL';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = tr(el.dataset.t); });
  document.querySelectorAll('[data-tp]').forEach((el) => { el.placeholder = tr(el.dataset.tp); });
  document.title = `Segreguj — ${tr('h1').toLowerCase()}`;
  renderExamples(); renderBins(); renderTraps(); renderMetrics(); if ($('#q').value) doSearch(); if (last) showResult(...last);
  try { localStorage.setItem('lang', lang); } catch {}
}
$('#lang').onclick = () => { lang = lang === 'pl' ? 'en' : 'pl'; applyLang(); };

// ---------- static sections ----------
$('#heroBins').innerHTML = ['paper', 'glass', 'yellow', 'bio', 'mixed'].map((b) => `<div class="hb">${binSVG(BINS[b].color)}</div>`).join('');
const card = (it) => `<div class="icard"><span class="sw" style="background:${BINS[it.bin].color}"></span><div><b>${esc(itemName(it))}</b><div class="bn" style="color:color-mix(in srgb, ${BINS[it.bin].color} 65%, var(--ink))">${tr('goes')}: ${binName(it.bin)}</div>${it.note ? `<div class="nt">${esc(noteOf(it))}</div>` : ''}${it.varies ? `<div class="nt">⚠ ${tr('varies')}</div>` : ''}</div></div>`;
function renderExamples() { $('#examples').innerHTML = EXAMPLES.map(([f, pl, en]) => `<button class="ex" data-ex="${f}" title="${lang === 'pl' ? pl : en}" aria-label="${lang === 'pl' ? pl : en}"><img src="examples/${f}.jpg" alt="" loading="lazy"></button>`).join(''); }
$('#examples').addEventListener('click', (e) => { const b = e.target.closest('[data-ex]'); if (b) classify(`examples/${b.dataset.ex}.jpg`); });
function renderBins() {
  $('#bins').innerHTML = Object.entries(BINS).map(([k, b]) => { const [yes, no] = YESNO[k][lang];
    return `<div class="binbox ${k}" style="background:${b.color}"><div class="nm">${binName(k)}</div>${binSVG(b.color, true)}<div class="ds">${lang === 'pl' && b.descPl ? b.descPl : b.desc}</div>
      <ul>${yes.map((y) => `<li><b>✓</b>${y}</li>`).join('')}${no.map((n) => `<li><b>✕</b>${n}</li>`).join('')}</ul></div>`; }).join('');
}
function renderTraps() { $('#traps').innerHTML = ITEMS.filter((i) => i.trap).map(card).join(''); }
let RESULTS = null;
async function renderMetrics() {
  RESULTS ||= await (await fetch('results.json')).json();
  const s = RESULTS.shipped; const pc = (x) => `${(x * 100).toFixed(1)}%`;
  $('#metrics').innerHTML = `<div class="metric good"><div class="v">${pc(s.accuracy)}</div><div class="k">${tr('acc1')}</div></div>
    <div class="metric"><div class="v">${pc(s.contamination)}</div><div class="k">${tr('acc2')}</div></div>
    <div class="metric"><div class="v">${s.mb} MB</div><div class="k">${tr('acc3')}</div></div>`;
  const max = Math.max(...RESULTS.compare.map((c) => c.accuracy));
  $('#compare').innerHTML = `<h3>${tr('cmpT')}</h3>` + RESULTS.compare.map((c) => `<div class="cmp${c.shipped ? ' best' : ''}"><span>${esc(c.name[lang] || c.name.en)}</span><span class="track"><i style="width:${(c.accuracy * 100).toFixed(1)}%"></i></span><span class="pv">${pc(c.accuracy)}</span></div>`).join('');
  $('#accNote').textContent = tr('accNote', s.n, RESULTS.split.train);
  const bins = ['paper', 'glass', 'yellow', 'mixed'];
  const cell = (t, p) => { const n = s.confusion[t][p] || 0, tot = bins.reduce((a, q) => a + (s.confusion[t][q] || 0), 0), f = n / tot;
    const col = t === p ? `color-mix(in srgb, var(--accent) ${Math.round(15 + f * 70)}%, var(--panel))` : `color-mix(in srgb, var(--special) ${Math.round(f * 160)}%, var(--bg2))`;
    return `<td style="background:${col}${t === p && f > .5 ? ';color:#fff;font-weight:700' : ''}">${n}</td>`; };
  $('#cm').innerHTML = `<table><tr><th>${tr('trueBin')}</th>${bins.map((b) => `<th>${binName(b)}</th>`).join('')}</tr>${bins.map((t) => `<tr><td class="rl">${binName(t)}</td>${bins.map((p) => cell(t, p)).join('')}</tr>`).join('')}</table>`;
}

// ---------- text search ----------
function doSearch() { const q = $('#q').value; const r = search(q); $('#searchres').hidden = !q.trim(); $('#searchres').innerHTML = r.length ? r.map(card).join('') : `<p class="muted">${tr('none')}</p>`; }
$('#q').addEventListener('input', doSearch);

// ---------- photo ----------
let tf = null, PROBE = null, ITEM_E = null, last = null; const models = {};
async function load() {
  PROBE ||= await (await fetch('probe.json')).json(); ITEM_E ||= await (await fetch('item-embeds.json')).json();
  const need = [...new Set([...PROBE.features, ITEM_E.feature])];
  if (need.every((f) => models[f])) return;
  const st = $('#status'); st.hidden = false; st.innerHTML = `${tr('loading', need.reduce((a, f) => a + FEAT[f].mb, 0))}<div class="bar-prog"><i></i></div>`;
  tf ||= await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
  const prog = {}; const onp = (f) => (p) => { if (p.status === 'progress' && p.total && /onnx$/.test(p.file || '')) { prog[f] = p.loaded / p.total; const v = Object.values(prog); st.querySelector('i').style.width = `${Math.round((v.reduce((a, b) => a + b, 0) / need.length) * 100)}%`; } };
  await Promise.all(need.map(async (f) => { const c = FEAT[f]; const M = c.kind === 'clip' ? tf.CLIPVisionModelWithProjection : tf.AutoModel;
    const [processor, model] = await Promise.all([tf.AutoProcessor.from_pretrained(c.model), M.from_pretrained(c.model, { dtype: c.dtype, progress_callback: onp(f) })]);
    models[f] = { processor, model, kind: c.kind }; }));
}
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const softmax = (z, k = 1) => { const m = Math.max(...z); const e = z.map((v) => Math.exp((v - m) * k)); const s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
async function embed(f, img) { const { processor, model, kind } = models[f]; const out = await model(await processor(img)); const v = kind === 'clip' ? Array.from(out.image_embeds.data) : Array.from((out.pooler_output ?? out.last_hidden_state).data.slice(0, out.last_hidden_state.dims.at(-1))); const n = Math.hypot(...v); return v.map((x) => x / n); }

$('#photo').addEventListener('change', (ev) => { const f = ev.target.files?.[0]; if (f) classify(URL.createObjectURL(f)); });
const drop = $('#drop');
['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('drag'); }));
['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('drag')));
drop.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f && f.type.startsWith('image/')) classify(URL.createObjectURL(f)); });
// ?demo=<image path on this site> runs the photo path on a bundled example (used for the demo video and tests)
const demo = new URLSearchParams(location.search).get('demo');

async function classify(url) {
  try {
    await load(); $('#status').hidden = false; $('#status').textContent = tr('thinking');
    const img = await tf.RawImage.fromURL(url);
    const E = {}; for (const f of new Set([...PROBE.features, ITEM_E.feature])) E[f] = await embed(f, img);
    // bin: logistic-regression probe over the chosen embeddings; classes are summed into the 4 TrashNet bins
    const x = PROBE.features.flatMap((f) => E[f]); const pc = softmax(PROBE.W.map((w, k) => dot(w, x) + PROBE.b[k]));
    const BIN4 = ['paper', 'glass', 'yellow', 'mixed']; const pp = BIN4.map((b) => pc.reduce((a, p, k) => a + (PROBE.toBin[k] === b ? p : 0), 0));
    // item: nearest item descriptions (covers bio and special waste too)
    const ip = softmax(ITEM_E.embeds.map((t) => dot(E[ITEM_E.feature], t)), ITEM_E.scale || 100);
    const order = ip.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]); const topItem = ITEMS[order[0][1]];
    const pi = pp.indexOf(Math.max(...pp)); const probeBin = BIN4[pi];
    let bin = probeBin, item = null, confidence = pp[pi];
    if (['bio', 'special'].includes(topItem.bin) && order[0][0] > 0.35) { bin = topItem.bin; item = topItem; confidence = order[0][0]; }
    else { const hit = order.find(([p, i]) => ITEMS[i].bin === bin && p > 0.04); item = hit ? ITEMS[hit[1]] : null;
      if (topItem.trap && order[0][0] > 0.45) { item = topItem; bin = topItem.bin; } }
    const glassDoubt = (probeBin === 'glass' || probeBin === 'yellow') && Math.abs(pp[1] - pp[2]) < 0.5;
    const alts = order.slice(0, 4).map(([, i]) => ITEMS[i]).filter((it) => it !== item).slice(0, 3);
    last = [url, bin, item, confidence, glassDoubt, alts]; showResult(...last, true); $('#status').hidden = true;
    document.body.dataset.result = `${bin}|${item ? item.en : ''}|${confidence.toFixed(2)}`;
  } catch (err) { $('#status').hidden = false; $('#status').textContent = `Error: ${err.message}`; document.body.dataset.result = `error|${err.message}`; }
}
function showResult(url, bin, item, confidence, glassDoubt, alts, scroll = false) {
  const B = BINS[bin]; const r = $('#result'); r.hidden = false;
  r.innerHTML = `<img class="shot" src="${esc(url)}" alt="">
    <div><div class="bincard ${bin}" style="background:${B.color}">${binSVG(B.color, true)}<span class="lid">${tr('lid')}: ${lang === 'pl' ? LIDPL[bin] : B.lid}</span><div class="lbl">${tr('goes')}</div><div class="name">${binName(bin)}</div>
      ${item ? `<div class="item">${tr('looks')}: ${esc(itemName(item))}</div>` : ''}${item?.note ? `<div class="note">${esc(noteOf(item))}</div>` : ''}${item?.varies ? `<div class="note">⚠ ${tr('varies')}</div>` : ''}</div>
      <div class="confrow">${tr('conf')} <span class="confbar"><i style="width:${Math.round(confidence * 100)}%;background:${B.color}"></i></span> ${Math.round(confidence * 100)}%</div>
      ${confidence < 0.55 ? `<div class="warn">${tr('lowConf')}</div>` : ''}${glassDoubt ? `<div class="warn">${tr('glassTip')}</div>` : ''}
      ${alts.length ? `<div class="altl">${tr('alts')}:</div><div class="alts">${alts.map((a) => `<span class="alt"><i style="background:${BINS[a.bin].color}"></i>${esc(itemName(a))} → ${binName(a.bin)}</span>`).join('')}</div>` : ''}</div>`;
  if (scroll) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
applyLang();
if (demo && /^[\w\-./]+$/.test(demo)) classify(demo);
