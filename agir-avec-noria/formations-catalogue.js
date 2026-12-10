/* Catalogue Agir avec NORIA : rendu des cartes et des fiches depuis formations-data.js.
   La page indique son type avec window.NORIA_TYPE : 'formation', 'atelier', 'coaching' ou 'rh'. */
(() => {
  'use strict';
  const root = document.getElementById('formations-catalogue');
  if (!root || !window.NORIA_DATA) return;
  const TYPE = window.NORIA_TYPE || 'formation';
  const { categories, courses: allCourses } = window.NORIA_DATA;
  const courses = allCourses.filter(c => (c.type || 'formation') === TYPE);
  const categoryMap = new Map(categories);
  const state = { category: 'all', query: '', scroll: 0 };
  const LABELS = {
    formation: { all: 'Toutes les formations', one: 'formation', many: 'formations', empty: 'Aucune formation ne correspond à votre recherche. Modifiez les filtres.' },
    atelier: { all: 'Tous les ateliers', one: 'atelier', many: 'ateliers', empty: 'Aucun atelier ne correspond à votre recherche. Modifiez les filtres.' },
    coaching: { all: 'Tout le coaching', one: 'offre', many: 'offres', empty: 'Aucune offre ne correspond à votre recherche. Modifiez les filtres.' },
    rh: { all: 'Tout le conseil RH', one: 'offre', many: 'offres', empty: 'Aucune offre ne correspond à votre recherche. Modifiez les filtres.' },
  };
  const L = LABELS[TYPE] || LABELS.formation;

  const esc = v => String(v ?? '').replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
  const norm = v => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/’/g, "'");
  const euro = n => new Intl.NumberFormat('fr-FR').format(n) + ' €';
  const courseHref = c => '#formation/' + encodeURIComponent(c.id);

  // Prix affiché sur la carte : tarif collectif (formations) ou tarif fixe (autres offres), sinon « Sur devis ».
  function cardPrice(c) {
    if (c.collective != null) return `<span class="cat-price-label">À partir de</span> ${euro(c.collective)}${c.taxLabel ? ' ' + esc(c.taxLabel) : ''} <span class="small">/ pers. collectif</span>`;
    if (c.tarif) return `<span class="cat-price-label">Tarif</span> ${esc(c.tarif)}`;
    return `<span class="cat-price-label">Tarif</span> Sur devis`;
  }

  function matches(c) {
    const haystack = norm([c.title, c.expert, c.description, ...c.categories.map(k => categoryMap.get(k))].join(' '));
    const inCategory = state.category === 'all' || c.categories.includes(state.category);
    return inCategory && haystack.includes(norm(state.query.trim()));
  }

  function card(c) {
    const k = c.categories[0];
    const meta = [c.hours ? `${esc(c.hours)} h` : '', c.format ? esc(c.format) : ''].filter(Boolean).map(s => `<span>${s}</span>`).join('');
    return `<article class="cat-card">
      <p class="cat-eyebrow">${esc(categoryMap.get(k) || k)}</p>
      <h3>${esc(c.title)}</h3>
      <p class="cat-desc">${esc(c.description)}</p>
      <p class="cat-expert">${c.expert ? `Avec ${esc(c.expert)}` : '&nbsp;'}</p>
      <p class="cat-meta">${meta || '&nbsp;'}</p>
      <p class="cat-price">${cardPrice(c)}</p>
      <a class="cat-btn" href="${courseHref(c)}">Voir la fiche</a>
    </article>`;
  }

  function refresh() {
    const active = courses.filter(matches);
    document.getElementById('cat-results').innerHTML = active.length
      ? active.map(card).join('')
      : `<p class="cat-empty">${L.empty}</p>`;
    document.getElementById('cat-count').textContent = active.length + ' ' + (active.length === 1 ? L.one : L.many);
    root.querySelectorAll('.cat-chip').forEach(b => {
      const on = b.dataset.category === state.category;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function list() {
    const used = categories.filter(([k]) => courses.some(c => c.categories.includes(k)));
    root.innerHTML = `
      <div class="cat-search">
        <label class="cat-sr" for="cat-search">Rechercher</label>
        <input id="cat-search" type="search" placeholder="Rechercher un sujet, un expert…" value="${esc(state.query)}">
        <button type="button" id="cat-reset" class="cat-reset">Réinitialiser</button>
      </div>
      <nav class="cat-filters" aria-label="Univers de compétences">
        <button type="button" class="cat-chip" data-category="all" aria-pressed="false">${esc(L.all)}</button>
        ${used.map(([k, n]) => `<button type="button" class="cat-chip" data-category="${esc(k)}" aria-pressed="false">${esc(n)}</button>`).join('')}
      </nav>
      <p class="cat-count" id="cat-count" aria-live="polite"></p>
      <div class="cat-grid" id="cat-results"></div>`;
    document.getElementById('cat-search').addEventListener('input', e => { state.query = e.target.value; refresh(); });
    document.getElementById('cat-reset').addEventListener('click', () => {
      state.query = ''; state.category = 'all';
      document.getElementById('cat-search').value = '';
      refresh();
    });
    root.querySelectorAll('.cat-chip').forEach(b => b.addEventListener('click', () => { state.category = b.dataset.category; refresh(); }));
    refresh();
    requestAnimationFrame(() => window.scrollTo(0, state.scroll));
  }

  function detail(c) {
    const k = c.categories[0];
    const isFormation = c.collective != null;
    const prices = isFormation
      ? `<div class="cat-prices">
          <div><span>Collectif</span><b>${euro(c.collective)} ${esc(c.taxLabel || '')}</b><small>Par participant</small></div>
          ${c.individual != null ? `<div><span>Individuel</span><b>${euro(c.individual)} ${esc(c.taxLabel || '')}</b><small>Programme complet</small></div>` : `<div><span>Individuel</span><b>Non proposé</b><small>Aucune session individuelle proposée</small></div>`}
          <div><span>Intra-entreprise</span><b>${esc(c.intra || 'Sur devis')}</b><small>Session dédiée à votre équipe</small></div>
        </div>`
      : `<div class="cat-prices"><div><span>Tarif</span><b>${c.tarif ? esc(c.tarif) : 'Sur devis'}</b><small>${c.tarif ? 'Prix public' : 'Échangeons sur votre besoin'}</small></div></div>`;
    const pills = [c.hours ? `${esc(c.hours)} h` : '', c.format ? esc(c.format) : '', c.expert ? esc(c.expert) : ''].filter(Boolean).map(s => `<span>${s}</span>`).join('');
    const modal = [c.expert ? `<p><strong>Intervenant</strong><br>${esc(c.expert)}</p>` : '',
      c.format ? `<p><strong>Format</strong><br>${esc(c.format)}</p>` : '',
      c.group ? `<p><strong>Effectif</strong><br>${esc(c.group)}</p>` : ''].join('');
    root.innerHTML = `
      <p class="cat-crumb"><a href="#catalogue" class="cat-back">← Retour à la liste</a></p>
      <article class="cat-detail">
        <p class="cat-eyebrow">${esc(categoryMap.get(k) || k)}</p>
        <h2>${esc(c.title)}</h2>
        ${c.tagline ? `<p class="cat-tagline">${esc(c.tagline)}</p>` : ''}
        <p>${esc(c.longDescription || c.description)}</p>
        ${pills ? `<p class="cat-meta">${pills}</p>` : ''}
        ${prices}
        ${c.taxNote ? `<p class="cat-taxnote">${esc(c.taxNote)}</p>` : ''}
        <div class="cat-actions">
          ${c.pdf ? `<a class="cat-btn" href="${esc(c.pdf)}" target="_blank" rel="noopener">Télécharger le programme (PDF) ↗</a>` : ''}
          <a class="cat-btn cat-btn-outline" href="${esc(c.quoteUrl || 'contact.html')}">Demander un devis</a>
        </div>
        ${c.objectives && c.objectives.length || modal ? `<div class="cat-two">
          ${c.objectives && c.objectives.length ? `<div><h3>Objectifs pédagogiques</h3><ul>${c.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul></div>` : ''}
          ${modal ? `<div><h3>Modalités</h3>${modal}</div>` : ''}
        </div>` : ''}
      </article>`;
    const titre = document.querySelector('.cat-detail'); window.scrollTo(0, titre ? titre.getBoundingClientRect().top + window.scrollY - 90 : 0);
  }

  function route() {
    const hash = location.hash;
    if (hash.startsWith('#formation/')) {
      let id = '';
      try { id = decodeURIComponent(hash.slice(11)); } catch (e) { id = ''; }
      const c = courses.find(x => x.id === id);
      if (c) { detail(c); return; }
    }
    list();
  }

  root.addEventListener('click', e => {
    if (e.target.closest('a[href^="#formation/"]')) state.scroll = window.scrollY;
  });
  window.addEventListener('hashchange', route);
  route();
})();
