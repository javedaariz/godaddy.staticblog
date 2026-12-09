// Progressive enhancement for the prototypes. Everything works without it (links and forms are
// plain HTML); this adds the theme toggle, search dialog, mega menu, drawer, sliders, filter
// chips and the spotlight hover. No dependencies, about 3 KB minified.

type Entry = { t: string; u: string; k: string; x?: string };

export function initProto() {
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
      localStorage.setItem('sb-theme', root.dataset.theme);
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
  const index: Entry[] = JSON.parse(document.getElementById('search-index')!.textContent || '[]');
  const dlg = document.getElementById('search') as HTMLDialogElement;
  const input = document.getElementById('search-input') as HTMLInputElement;
  const list = document.getElementById('search-results')!;
  const empty = dlg.querySelector<HTMLElement>('.search-empty')!;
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
      .map((h, i) => `<li role="option" id="sr-${i}" aria-selected="false"><a href="${h.u}"><span>${h.t.replace(/</g, '&lt;')}</span><small>${h.k}</small></a></li>`)
      .join('');
    empty.hidden = hits.length > 0;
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
  const openSearch = (q = '') => { input.value = q; render(); dlg.showModal(); input.focus(); };
  document.querySelectorAll<HTMLElement>('[data-open-search]').forEach((b) => b.addEventListener('click', () => openSearch()));
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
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
