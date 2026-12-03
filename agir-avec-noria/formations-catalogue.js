/* Catalogue des formations Agir avec NORIA : rendu des cartes et des fiches depuis formations-data.js. */
(() => {
  'use strict';
  const root = document.getElementById('formations-catalogue');
  if (!root || !window.NORIA_DATA) return;
  const { categories, courses } = window.NORIA_DATA;
  const categoryMap = new Map(categories);
  const state = { category: 'all', query: '', scroll: 0 };

  const esc = v => String(v ?? '').replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
  const norm = v => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/’/g, "'");
  const euro = n => new Intl.NumberFormat('fr-FR').format(n) + ' €';
  const priceLabel = (c, n) => `${euro(n)}${c.taxLabel ? ' ' + esc(c.taxLabel) : ''}`;
  const courseHref = c => '#formation/' + encodeURIComponent(c.id);

  function matches(c) {
    const haystack = norm([c.title, c.expert, c.description, ...c.categories.map(k => categoryMap.get(k))].join(' '));
    const inCategory = state.category === 'all' || c.categories.includes(state.category);
    return inCategory && haystack.includes(norm(state.query.trim()));
  }

  function card(c) {
    const k = c.categories[0];
    return `<article class="cat-card">
      <p class="cat-eyebrow">${esc(categoryMap.get(k) || k)}</p>
      <h3>${esc(c.title)}</h3>
      <p class="cat-desc">${esc(c.description)}</p>
      <p class="cat-expert">Avec ${esc(c.expert)}</p>
      <p class="cat-meta"><span>${esc(c.hours)} h</span><span>${esc(c.format)}</span></p>
      <p class="cat-price"><span class="cat-price-label">À partir de</span> ${priceLabel(c, c.collective)} <span class="small">/ pers. collectif</span></p>
      <a class="cat-btn" href="${courseHref(c)}">Voir la fiche</a>
    </article>`;
  }

  function refresh() {
    const active = courses.filter(matches);
    document.getElementById('cat-results').innerHTML = active.length
      ? active.map(card).join('')
      : '<p class="cat-empty">Aucune formation ne correspond à votre recherche. Modifiez les filtres.</p>';
    document.getElementById('cat-count').textContent = active.length + ' formation' + (active.length === 1 ? '' : 's');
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
        <label class="cat-sr" for="cat-search">Rechercher une formation</label>
        <input id="cat-search" type="search" placeholder="Rechercher une formation, un expert, un sujet…" value="${esc(state.query)}">
        <button type="button" id="cat-reset" class="cat-reset">Réinitialiser</button>
      </div>
      <nav class="cat-filters" aria-label="Univers de compétences">
        <button type="button" class="cat-chip" data-category="all" aria-pressed="false">Toutes les formations</button>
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
    root.innerHTML = `
      <p class="cat-crumb"><a href="#catalogue" class="cat-back">← Retour aux formations</a></p>
      <article class="cat-detail">
        <p class="cat-eyebrow">${esc(categoryMap.get(k) || k)}</p>
        <h2>${esc(c.title)}</h2>
        ${c.tagline ? `<p class="cat-tagline">${esc(c.tagline)}</p>` : ''}
        <p>${esc(c.longDescription || c.description)}</p>
        <p class="cat-meta"><span>${esc(c.hours)} h</span><span>${esc(c.format)}</span><span>${esc(c.expert)}</span></p>
        <h3>Choisissez votre format</h3>
        <div class="cat-prices">
          <div><span>Collectif</span><b>${priceLabel(c, c.collective)}</b><small>Par participant</small></div>
          <div><span>Individuel</span><b>${priceLabel(c, c.individual)}</b><small>Programme complet</small></div>
          <div><span>Intra-entreprise</span><b>${esc(c.intra || 'Sur devis')}</b><small>Session dédiée à votre équipe</small></div>
        </div>
        <p class="cat-taxnote">${esc(c.taxNote)}</p>
        <div class="cat-actions">
          <a class="cat-btn" href="${esc(c.pdf)}" target="_blank" rel="noopener">Télécharger le programme (PDF) ↗</a>
          <a class="cat-btn cat-btn-outline" href="${esc(c.quoteUrl)}">Demander un devis</a>
        </div>
        <div class="cat-two">
          <div>
            <h3>Objectifs pédagogiques</h3>
            ${c.objectives && c.objectives.length
              ? `<ul>${c.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul>`
              : '<p>Consultez le programme pour connaître les objectifs détaillés.</p>'}
          </div>
          <div>
            <h3>Modalités pédagogiques</h3>
            <p><strong>Intervenant</strong><br>${esc(c.expert)}</p>
            <p><strong>Durée et format</strong><br>${esc(c.hours)} h · ${esc(c.format)}</p>
            <p><strong>Effectif collectif</strong><br>${esc(c.group || 'Consulter le programme')}</p>
          </div>
        </div>
      </article>`;
    window.scrollTo(0, 0);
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
