// Site-wide progressive enhancement. Everything works without it (links and forms are
// plain HTML); this adds the theme toggle, search dialog, mega menu, drawer, sliders, filter
// chips and the spotlight hover. No dependencies, about 3 KB minified.

type Entry = { t: string; u: string; k: string; x?: string };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function initSite() {
  // Tool forms update as you type; pressing Enter must not reload the page.
  document.querySelectorAll<HTMLFormElement>('form[data-no-submit]').forEach((f) => f.addEventListener('submit', (e) => e.preventDefault()));

  // Dated adverts and offers: remove any that ended since this page was built.
  const ended = [...document.querySelectorAll<HTMLElement>('[data-until]')].filter((el) => Date.now() >= Date.parse(el.dataset.until!));
  ended.forEach((el) => el.remove());
  if (ended.length) document.dispatchEvent(new CustomEvent('sb:expired'));

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Theme toggle
  const toggles = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  const syncToggle = () =>
    toggles.forEach((b) => b.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'));
  syncToggle();
  toggles.forEach((b) =>
    b.addEventListener('click', () => {
      root.classList.add('theme-anim');
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('sb-theme', root.dataset.theme!); } catch {}
      syncToggle();
      setTimeout(() => root.classList.remove('theme-anim'), 400);
    }),
  );

  // Mega menu: button + panel, closes on Escape, outside click or focus leaving.
  document.querySelectorAll<HTMLButtonElement>('.has-mega > button').forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls')!)!;
    const set = (open: boolean) => { btn.setAttribute('aria-expanded', String(open)); panel.hidden = !open; };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    btn.parentElement!.addEventListener('keydown', (e) => { if (e.key === 'Escape') { set(false); btn.focus(); } });
    btn.parentElement!.addEventListener('focusout', (e) => { if (!btn.parentElement!.contains(e.relatedTarget as Node)) set(false); });
    document.addEventListener('click', (e) => { if (!btn.parentElement!.contains(e.target as Node)) set(false); });
  });

  // Dialogs: drawer and search use native <dialog> (focus trap, Escape, inert background).
  const drawer = document.getElementById('drawer') as HTMLDialogElement;
  document.querySelectorAll('[data-open-drawer]').forEach((b) => b.addEventListener('click', () => drawer.showModal()));
  document.querySelectorAll('dialog [data-close]').forEach((b) => b.addEventListener('click', () => (b.closest('dialog') as HTMLDialogElement).close()));
  document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

  // Search
  let index: Entry[] = [];
  let loaded: Promise<void> | null = null;
  const dlg = document.getElementById('search') as HTMLDialogElement;
  const input = document.getElementById('search-input') as HTMLInputElement;
  const list = document.getElementById('search-results')!;
  const empty = dlg.querySelector<HTMLElement>('.search-empty')!;
  const loading = dlg.querySelector<HTMLElement>('.search-loading');
  const failed = dlg.querySelector<HTMLElement>('.search-error');
  const load = () =>
    (loaded ??= (async () => {
      if (loading) loading.hidden = false;
      try {
        const r = await fetch('/search-index.json');
        if (!r.ok) throw new Error(String(r.status));
        index = await r.json();
      } catch {
        loaded = null;
        if (failed) failed.hidden = false;
      } finally {
        if (loading) loading.hidden = true;
      }
    })());
  let active = -1;
  const render = () => {
    const q = input.value.trim().toLowerCase();
    // Every word must appear somewhere; title matches rank first.
    const terms = q.split(/\s+/).filter(Boolean);
    const hay = (e: Entry) => `${e.t} ${e.k} ${e.x ?? ''}`.toLowerCase();
    const hits = (terms.length
      ? index.filter((e) => terms.every((t) => hay(e).includes(t))).sort((a, b) => Number(b.t.toLowerCase().includes(terms[0])) - Number(a.t.toLowerCase().includes(terms[0])))
      : index.slice(0, 8)
    ).slice(0, 8);
    list.innerHTML = hits
      .map((h, i) => `<li role="option" id="sr-${i}" aria-selected="false"><a href="${esc(h.u)}"><span>${esc(h.t)}</span><small>${esc(h.k)}</small></a></li>`)
      .join('');
    empty.hidden = hits.length > 0 || !index.length;
    input.setAttribute('aria-expanded', String(hits.length > 0));
    active = -1;
  };
  const move = (d: number) => {
    const items = [...list.querySelectorAll('li')];
    if (!items.length) return;
    active = (active + d + items.length) % items.length;
    items.forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
    input.setAttribute('aria-activedescendant', items[active].id);
    items[active].scrollIntoView({ block: 'nearest' });
  };
  const openSearch = async (q = '') => {
    input.value = q;
    if (failed) failed.hidden = true;
    dlg.showModal();
    input.focus();
    list.innerHTML = '';
    empty.hidden = true;
    await load();
    render();
  };
  document.querySelectorAll<HTMLElement>('[data-open-search]').forEach((b) => b.addEventListener('click', () => openSearch()));
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    // A search field swallows the first Escape to clear its text; close the dialog straight away.
    if (e.key === 'Escape') { e.preventDefault(); dlg.close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    if (e.key === 'Enter') {
      const a = list.querySelectorAll('a')[active < 0 ? 0 : active];
      if (a) { e.preventDefault(); location.href = a.href; }
    }
  });
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName);
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openSearch(); }
  });
  // Hero search fields hand their text to the dialog.
  document.querySelectorAll<HTMLFormElement>('form[data-hero-search]').forEach((f) =>
    f.addEventListener('submit', (e) => { e.preventDefault(); openSearch((f.querySelector('input') as HTMLInputElement).value); }),
  );
  document.querySelectorAll<HTMLButtonElement>('[data-suggest]').forEach((b) => b.addEventListener('click', () => openSearch(b.dataset.suggest)));

  // Range sliders with live output
  document.querySelectorAll<HTMLInputElement>('input[type=range][data-out]').forEach((r) => {
    const out = document.getElementById(r.dataset.out!)!;
    const upd = () => { out.textContent = `£${r.value}`; r.style.setProperty('--fill', `${((+r.value - +r.min) / (+r.max - +r.min)) * 100}%`); };
    r.addEventListener('input', upd); upd();
  });

  // Filter chips (animated filter transitions on card grids)
  document.querySelectorAll<HTMLElement>('[data-chips]').forEach((group) => {
    const grid = document.getElementById(group.dataset.chips!)!;
    group.querySelectorAll<HTMLButtonElement>('button').forEach((b) =>
      b.addEventListener('click', () => {
        group.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        const f = b.dataset.filter!;
        grid.querySelectorAll<HTMLElement>('[data-kind]').forEach((c) => {
          const show = f === 'all' || c.dataset.kind === f;
          c.classList.toggle('is-out', !show);
          c.hidden = !show;
        });
      }),
    );
  });

  // Reading progress bar on articles
  const bar = document.querySelector<HTMLElement>('[data-progress]');
  const article = document.querySelector<HTMLElement>('[data-progress-target]');
  if (bar && article) {
    const upd = () => {
      const r = article.getBoundingClientRect();
      const total = r.height - innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      bar.style.transform = `scaleX(${p})`;
    };
    addEventListener('scroll', upd, { passive: true });
    upd();
  }

  // Table of contents: mark the section being read
  const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>('.toc a[href^="#"]')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map(tocLinks.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        tocLinks.forEach((a) => a.removeAttribute('aria-current'));
        byId.get(e.target.id)?.setAttribute('aria-current', 'true');
      }),
      { rootMargin: '-15% 0px -70% 0px' },
    );
    byId.forEach((_, id) => { const h = document.getElementById(id); if (h) io.observe(h); });
  }

  // Spotlight hover: cards with .spot follow the pointer with a soft glow.
  if (!reduced) {
    document.querySelectorAll<HTMLElement>('.spot').forEach((el) =>
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      }),
    );
  }
}

// Comparison tables: highlight rows that differ and let readers remove columns.
// Purely presentational; the order of products is never changed.
export function initCompare() {
  document.querySelectorAll<HTMLElement>('[data-compare]').forEach((wrap) => {
    const tools = wrap.previousElementSibling as HTMLElement | null;
    if (!tools?.matches('[data-compare-tools]')) return;
    tools.hidden = false;
    const table = wrap.querySelector('table')!;
    const diff = tools.querySelector<HTMLInputElement>('[data-compare-diff]')!;
    const reset = tools.querySelector<HTMLButtonElement>('[data-compare-reset]')!;
    const status = tools.querySelector<HTMLElement>('[data-compare-status]')!;
    const removeBtns = [...table.querySelectorAll<HTMLButtonElement>('[data-compare-remove]')];
    const removed = new Set<string>();
    const paint = () => {
      table.querySelectorAll<HTMLElement>('[data-col]').forEach((c) => (c.hidden = removed.has(c.dataset.col!)));
      table.querySelectorAll('tbody tr').forEach((tr) => {
        const vals = [...tr.querySelectorAll<HTMLElement>('td[data-col]')].filter((c) => !c.hidden).map((c) => c.textContent!.trim().toLowerCase());
        const differs = new Set(vals).size > 1;
        tr.classList.toggle('row-diff', diff.checked && differs);
        tr.classList.toggle('row-same', diff.checked && !differs);
      });
      const left = removeBtns.length - removed.size;
      removeBtns.forEach((b) => (b.hidden = left <= 2 && !removed.has(b.dataset.compareRemove!)));
      reset.hidden = removed.size === 0;
      status.textContent = removed.size ? `Showing ${left} of ${removeBtns.length}.` : '';
    };
    removeBtns.forEach((b) =>
      b.addEventListener('click', () => {
        removed.add(b.dataset.compareRemove!);
        paint();
        (table.querySelector<HTMLElement>('th[data-col]:not([hidden]) a') ?? diff).focus();
      }),
    );
    reset.addEventListener('click', () => { removed.clear(); paint(); diff.focus(); });
    diff.addEventListener('change', paint);
    paint();
  });
}
