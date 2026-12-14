(() => {
  const META = window.PRD_META || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('main');
  const nav = $('#prd-nav');
  const mobile = matchMedia('(max-width: 760px)');
  const STATUS_OK = '已确认';
  const txt = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  const versions = [
    ['v100', '1.0.0 MVP'], ['v101', '1.0.1 变现'], ['v102', '1.0.2 发现'], ['v103', '1.0.3 激励视频'],
    ['decisions', '埋点'], ['evidence', '竞品证据'],
  ];

  /* ---------- top bar ---------- */
  const bar = h('header', 'topbar');
  bar.innerHTML = `<a class="tb-brand" href="#v100-overview">Tattoo AI</a>
    <nav class="tb-tabs" aria-label="版本">${versions.map(([id, label]) => `<a data-tab="${id}" href="#${id === 'decisions' || id === 'evidence' ? id : id + '-overview'}">${label}</a>`).join('')}</nav>
    <div class="tb-search"><input type="search" placeholder="搜索需求、模块号、截图号…  ⌘K" aria-label="搜索" autocomplete="off"><div class="tb-results" hidden></div></div>
    <button type="button" class="tb-export">导出 PDF</button>`;
  document.body.prepend(bar);
  $('.tb-export', bar).addEventListener('click', () => print());

  /* ---------- module index for search ---------- */
  const articles = $$('article.feature');
  const index = articles.map(a => ({
    id: a.id, title: META[a.id]?.title || txt($('h5', a)), text: txt(a).toLowerCase(),
    shots: $$('figure[id]', a).map(f => f.id),
  }));

  /* ---------- nav status dots + change badges ---------- */
  const statusOf = id => (META[id] ? (META[id].status === STATUS_OK && !META[id].open ? 'ok' : 'warn') : null);
  const CHANGES = window.PRD_CHANGES || {};
  const CHANGE_TTL = 3 * 86400000;
  function activeChange(id) {
    const c = CHANGES[id];
    if (!c) return null;
    const t = Date.parse(c.date + 'T00:00:00');
    return Number.isFinite(t) && Date.now() < t + CHANGE_TTL ? c : null;
  }
  function decorateNav() {
    $$('a[href^="#M"]', nav).forEach(a => {
      const id = a.hash.slice(1);
      const c = activeChange(id);
      if (c) a.append(h('span', 'chg ' + (c.type === '新增' ? 'chg-new' : 'chg-adj'), c.type));
      const s = statusOf(id);
      if (s) a.append(h('em', 'dot s-' + s));
    });
    $$('button[aria-controls]', nav).forEach(b => {
      const list = document.getElementById(b.getAttribute('aria-controls'));
      const dots = list ? $$('a[href^="#M"]', list).map(a => statusOf(a.hash.slice(1))).filter(Boolean) : [];
      if (!dots.length) return;
      $('span', b).append(h('em', 'dot s-' + (dots.includes('warn') ? 'warn' : 'ok')));
    });
    nav.append(h('div', 'legend', '<b>图例</b><span><em class="dot s-ok"></em>规则已定</span><span><em class="dot s-warn"></em>含待确认</span><span><em class="chg chg-new">新增</em>近 3 天新增</span><span><em class="chg chg-adj">调整</em>近 3 天调整</span>'));
  }
  decorateNav();

  /* ---------- module view enhancement ---------- */
  const PANES = [['rules', '交互规则'], ['state', '状态表'], ['accept', '验收用例'], ['gap', '待确认'], ['evidence', '竞品证据']];
  function paneFor(el, current) {
    if (el.tagName === 'H4') {
      const t = txt(el);
      if (t.includes('待确认')) return 'gap';
      if (t.includes('竞品')) return 'evidence';
      if (t.includes('验收')) return 'accept';
      if (t.includes('需求')) return 'rules';
      if (el.nextElementSibling?.matches('ol.requirements')) return 'rules';
      return 'state';
    }
    if (el.matches('ol.requirements')) return 'rules';
    if (el.matches('.check')) return 'accept';
    if (el.matches('.gap')) return 'gap';
    if (el.matches('details.evidence') || el.querySelector(':scope > details.evidence')) return 'evidence';
    return current;
  }

  function enhance(a) {
    if (a.dataset.v2) return;
    a.dataset.v2 = '1';
    const meta = META[a.id] || {};
    const desc = $('.desc', a);
    const trail = [];
    const ver = a.closest('.version');
    if (ver) trail.push(txt($('.version-title', ver)).replace(/^(\d\.\d\.\d)\s*/, '$1 '));
    const page = a.closest('.prd-page');
    if (page) trail.push(txt($('.page-title', page)));
    const modTitle = a.closest('.prd-module') && txt($('.module-title', a.closest('.prd-module')));
    if (modTitle) trail.push(modTitle);
    const title = meta.title || txt($('h5', a));
    const shots = $$('figure[id]', a).length;
    const open = meta.open ?? $$('.gap', a).length;
    const ok = meta.status === STATUS_OK && !open;
    const head = h('div', 'm-head', `<div class="crumbs">${trail.map(esc).join(' › ')}</div>
      <h1>${esc(title)}</h1>
      <div class="chips"><span class="chip c-id">${esc(a.id)}</span>
        <span class="chip ${ok ? 'c-ok' : 'c-warn'}">${ok ? '规则已确认' : '部分待确认'}</span>
        ${activeChange(a.id) ? `<span class="chip ${activeChange(a.id).type === '新增' ? 'c-chg-new' : 'c-chg-adj'}" title="${esc(activeChange(a.id).note || '')}">${esc(activeChange(a.id).type)} · ${esc(activeChange(a.id).date.slice(5))}</span>` : ''}
        ${open ? `<span class="chip c-warn">${open} 项待确认</span>` : ''}
        ${shots ? `<span class="chip">涉及截图 ${shots} 张</span>` : ''}
        ${meta.version ? `<span class="chip">${esc(meta.version)}</span>` : ''}</div>`);
    const lead = $('.lead', desc || a);
    const entryLi = $$('ol.requirements:first-of-type > li', a).find(li => /^(入口|页面入口)/.test(txt(li)));
    const entry = entryLi ? txt(entryLi).replace(/^(页面入口|入口)[:：。]?\s*/, '') : '—';
    const cells = [['目标', lead ? txt(lead) : '—'], ['入口', entry], ['待确认', open ? open + ' 项' : '无'], ['依赖', meta.depends || '—']];
    const sum = h('div', 'm-summary', cells.map(([k, v]) => `<div><small>${k}</small><p title="${esc(v)}">${esc(clip(v, 90))}</p></div>`).join(''));
    a.prepend(head, sum);
    lead?.classList.add('v2-lead');

    if (!desc) return;
    const panes = Object.fromEntries(PANES.map(([k]) => [k, h('div', 'pane')]));
    let cur = 'rules';
    [...desc.children].forEach(el => {
      if (el === lead) return;
      cur = paneFor(el, cur);
      panes[cur].append(el);
    });
    const used = PANES.filter(([k]) => panes[k].children.length);
    const tabs = h('div', 'm-tabs', '');
    tabs.setAttribute('role', 'tablist');
    used.forEach(([k, label], i) => {
      const n = k === 'rules' ? $$('ol > li', panes[k]).length : k === 'gap' && open ? open : 0;
      const b = h('button', i ? '' : 'on', esc(label) + (n ? ` <small>${n}</small>` : ''));
      b.type = 'button'; b.dataset.pane = k; b.setAttribute('role', 'tab');
      tabs.append(b);
    });
    desc.append(tabs);
    used.forEach(([k], i) => { panes[k].dataset.pane = k; if (!i) panes[k].classList.add('on'); desc.append(panes[k]); });
    tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) showPane(a, b.dataset.pane); });
  }

  function showPane(a, key) {
    $$('.m-tabs button', a).forEach(b => b.classList.toggle('on', b.dataset.pane === key));
    $$('.pane', a).forEach(p => p.classList.toggle('on', p.dataset.pane === key));
  }

  /* ---------- focus-mode router ---------- */
  let hidden = [];
  function clearFocus() { hidden.forEach(e => e.classList.remove('v2-hide')); hidden = []; document.body.classList.remove('focus'); }

  function focusOn(keep) {
    clearFocus();
    const chain = new Set();
    keep.forEach(k => { for (let n = k; n && n !== main.parentElement; n = n.parentElement) chain.add(n); });
    chain.forEach(n => {
      if (n === main || !n.parentElement) return;
      if (n.tagName === 'DETAILS') n.open = true;
      [...n.parentElement.children].forEach(c => { if (!chain.has(c) && c.tagName !== 'SCRIPT') { c.classList.add('v2-hide'); hidden.push(c); } });
    });
    $$('details', main).forEach(d => { if (chain.has(d)) d.open = true; });
    document.body.classList.add('focus');
  }

  function route() {
    let id = decodeURIComponent(location.hash.slice(1));
    if (!id) { history.replaceState(null, '', '#v100-overview'); id = 'v100-overview'; }
    const t = document.getElementById(id);
    let art = t && t.closest('article.feature');
    if (!art && t && t.matches('.prd-page, .prd-module')) art = $('article.feature', t);
    const ver = t?.closest('.version')?.id;
    $$('.tb-tabs a', bar).forEach(a => a.classList.toggle('on', a.dataset.tab === (ver || id)));
    if (art) {
      enhance(art);
      navTarget = art.id;
      focusOn([art]);
      const inner = t !== art && art.contains(t) ? t : null;
      const hosting = inner?.closest('.pane');
      if (hosting) showPane(art, hosting.dataset.pane);
      scrollTo(0, 0);
      if (inner) requestAnimationFrame(() => inner.scrollIntoView({block: 'start'}));
      syncNav();
    } else if (t && t.classList.contains('focus-view')) {
      navTarget = id;
      focusOn([t]);
      scrollTo(0, 0);
      syncNav();
    } else if (t && /-overview$|-checks$/.test(id) && ver) {
      navTarget = id;
      focusOn([$('.version-overview', t.closest('.version')), $('.version-intro', t.closest('.version'))].filter(Boolean));
      scrollTo(0, 0);
      syncNav();
    } else { navTarget = null; clearFocus(); }
  }
  function heal() {
    const id = decodeURIComponent(location.hash.slice(1));
    const t = id && document.getElementById(id);
    const art = t && (t.closest('article.feature') || (t.matches('.prd-page, .prd-module') ? $('article.feature', t) : null));
    if (!art || !document.body.classList.contains('focus') || art.offsetHeight > 0) return;
    for (let n = art; n && n !== document.body; n = n.parentElement) { n.classList.remove('v2-hide'); if (n.tagName === 'DETAILS') n.open = true; }
    if (!art.offsetHeight) clearFocus();
  }
  const schedule = () => { setTimeout(route, 0); setTimeout(() => { route(); heal(); }, 80); };
  const pushState = history.pushState;
  history.pushState = function () { const r = pushState.apply(this, arguments); schedule(); return r; };
  addEventListener('hashchange', schedule);
  addEventListener('popstate', schedule);
  document.addEventListener('DOMContentLoaded', schedule);
  if (document.readyState !== 'loading') schedule();
  new MutationObserver(() => { if (document.body.classList.contains('focus')) heal(); })
    .observe(main, {subtree: true, attributes: true, attributeFilter: ['open']});

  /* ---------- keep sidebar selection on the focused view ---------- */
  let navTarget = null, syncing = false, expandedFor = null;
  function syncNav() {
    if (syncing || !navTarget || !document.body.classList.contains('focus')) return;
    const link = [...nav.querySelectorAll('a[data-route]')].find(a => a.hash === '#' + navTarget);
    if (!link) return;
    syncing = true;
    if (expandedFor !== navTarget) {
      for (let ul = link.closest('ul'); ul && ul !== nav.firstElementChild; ul = ul.parentElement.closest('ul')) {
        ul.hidden = false;
        nav.querySelector(`[aria-controls="${ul.id}"]`)?.setAttribute('aria-expanded', 'true');
      }
      expandedFor = navTarget;
    }
    $$('[aria-current]', nav).forEach(e => { if (e !== link) e.removeAttribute('aria-current'); });
    link.setAttribute('aria-current', 'location');
    setTimeout(() => { syncing = false; }, 0);
  }
  new MutationObserver(() => requestAnimationFrame(syncNav)).observe(nav, {subtree: true, attributes: true, attributeFilter: ['aria-current']});
  addEventListener('scroll', () => requestAnimationFrame(() => requestAnimationFrame(syncNav)), {passive: true});

  /* ---------- search ---------- */
  const input = $('.tb-search input', bar);
  const box = $('.tb-results', bar);
  let sel = -1;
  function search(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    const out = [];
    index.forEach(m => {
      let rank = 9, target = m.id, snip = '';
      if (m.id.toLowerCase() === q) rank = 0;
      else if (m.id.toLowerCase().includes(q)) rank = 1;
      const shot = m.shots.find(s => s.toLowerCase() === q || s.toLowerCase().includes(q));
      if (shot) { rank = Math.min(rank, 1); target = shot; snip = '截图 ' + shot; }
      if (m.title.toLowerCase().includes(q)) rank = Math.min(rank, 2);
      const i = m.text.indexOf(q);
      if (i >= 0 && rank > 3) { rank = 3; snip = '…' + m.text.slice(Math.max(0, i - 18), i + 40) + '…'; }
      if (rank < 9) out.push({m, rank, target, snip});
    });
    return out.sort((a, b) => a.rank - b.rank).slice(0, 8);
  }
  function render() {
    const res = search(input.value);
    sel = res.length ? 0 : -1;
    box.hidden = !input.value.trim();
    box.innerHTML = res.length ? res.map((r, i) => `<a href="#${esc(r.target)}" class="${i === 0 ? 'on' : ''}"><b>${esc(r.m.id)}</b> ${esc(r.m.title)}${r.snip ? `<small>${esc(r.snip)}</small>` : ''}</a>`).join('') : '<p>没有匹配结果</p>';
  }
  input.addEventListener('input', render);
  input.addEventListener('keydown', e => {
    const items = $$('a', box);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!items.length) return;
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((a, i) => a.classList.toggle('on', i === sel));
    } else if (e.key === 'Enter' && items[sel]) { location.hash = items[sel].hash; input.blur(); box.hidden = true; }
    else if (e.key === 'Escape') { input.blur(); box.hidden = true; }
  });
  box.addEventListener('click', () => { box.hidden = true; });
  document.addEventListener('click', e => { if (!bar.querySelector('.tb-search').contains(e.target)) box.hidden = true; });
  document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.focus(); input.select(); } });
})();
