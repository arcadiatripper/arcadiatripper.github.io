(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Sections fade in as they come up.
  const revealItems = document.querySelectorAll('[data-reveal]');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  // Engines: the tabs pick a panel, and the band wears that engine's skin.
  document.querySelectorAll('[data-engines]').forEach((engines) => {
    const tabs = [...engines.querySelectorAll('[role="tab"]')];
    const pick = (tab, focus) => {
      tabs.forEach((other) => {
        const on = other === tab;
        other.setAttribute('aria-selected', String(on));
        other.tabIndex = on ? 0 : -1;
        document.getElementById(other.getAttribute('aria-controls')).hidden = !on;
      });
      engines.dataset.skin = tab.dataset.skin;
      if (focus) tab.focus();
    };
    // day / night for the engine pictures only; it starts from the page's look and follows the page's button
    const lookKey = engines.querySelector('[data-look-toggle]');
    const look = (name) => {
      engines.dataset.look = name;
      if (lookKey) lookKey.setAttribute('aria-pressed', String(name === 'night'));
    };
    if (lookKey) lookKey.addEventListener('click', () => {
      document.documentElement.classList.add('theme-switching');
      look(engines.dataset.look === 'night' ? 'day' : 'night');
      requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('theme-switching')));
    });
    look(document.documentElement.dataset.theme === 'night' ? 'night' : 'day');
    new MutationObserver(() => look(document.documentElement.dataset.theme === 'night' ? 'night' : 'day'))
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    tabs.forEach((tab, i) => {
      tab.tabIndex = i === 0 ? 0 : -1;
      tab.addEventListener('click', () => pick(tab, false));
      tab.addEventListener('keydown', (event) => {
        const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (event.key === 'Home') pick(tabs[0], true);
        else if (event.key === 'End') pick(tabs[tabs.length - 1], true);
        else if (move) pick(tabs[(i + move + tabs.length) % tabs.length], true);
        else return;
        event.preventDefault();
      });
    });
  });

  // Start hidden images only when needed. On failure the page still has
  // the original alt text, captions and links.
  async function prepareShot(img) {
    img.loading = 'eager';
    try { await img.decode(); } catch {}
  }

  // Prepare only this theme's three screenshots. Keep the current panel on
  // screen until the last requested image can actually be painted.
  document.querySelectorAll('[data-tabs]').forEach((box) => {
    const tabs = [...box.querySelectorAll('[role="tab"]')];
    const root = document.documentElement;
    const panel = tab => document.getElementById(tab.getAttribute('aria-controls'));
    const shot = tab => panel(tab).querySelector(root.dataset.theme === 'night' ? '.shot--night' : '.shot--day');
    let wanted = tabs.find(tab => !panel(tab).hidden);
    let preparedTheme;
    let request = 0;
    const pick = async (tab, focus) => {
      wanted = tab;
      const id = ++request;
      if (focus) tab.focus({ preventScroll: true });
      const img = shot(tab);
      if (panel(tab).hidden || img.hasAttribute('data-image-error')) {
        box.setAttribute('aria-busy', 'true');
        if (img.hasAttribute('data-image-error')) img.src = img.src;
        // A failed request still leaves the description and native alt text
        // accessible. Selecting the tab again retries the image.
        await prepareShot(img);
        if (id !== request) return;
      }
      box.removeAttribute('aria-busy');
      tabs.forEach((other) => {
        const on = other === tab;
        other.setAttribute('aria-selected', String(on));
        other.tabIndex = on ? 0 : -1;
        panel(other).hidden = !on;
      });
    };
    const prepare = () => {
      const theme = root.dataset.theme === 'night' ? 'night' : 'day';
      if (theme === preparedTheme) return;
      preparedTheme = theme;
      const images = tabs.map(shot);
      const poster = document.querySelector('.heroShot .shot--' + theme);
      if (poster) images.unshift(poster);
      images.forEach(async img => {
        const frame = img.parentElement;
        if (img.closest('.screen[hidden]')) img.fetchPriority = 'low';
        // The previous theme stays visible during a slow day/night switch.
        const show = () => {
          frame.dataset.shown = theme;
          if (img === poster) frame.href = img.src;
        };
        if (!frame.dataset.shown) show();
        await prepareShot(img);
        if (preparedTheme === theme) show();
      });
      if (panel(wanted).hidden) pick(wanted, false);
    };
    prepare();
    new MutationObserver(prepare).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    tabs.forEach((tab, i) => {
      tab.tabIndex = i === 0 ? 0 : -1;
      tab.addEventListener('click', () => pick(tab, false));
      tab.addEventListener('keydown', (event) => {
        const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (event.key === 'Home') pick(tabs[0], true);
        else if (event.key === 'End') pick(tabs[tabs.length - 1], true);
        else if (move) pick(tabs[(i + move + tabs.length) % tabs.length], true);
        else return;
        event.preventDefault();
      });
    });
  });

  // One continuous strip. The category keys jump to the first card in each group.
  document.querySelectorAll('[data-slides]').forEach((box) => {
    const track = box.querySelector('[data-slides-track]');
    const slides = [...track.children];
    const dots = [...box.querySelectorAll('[data-slide-to]')];
    const groups = [...box.querySelectorAll('[data-jump]')];
    const status = box.querySelector('.slides__status');
    const prev = box.querySelector('[data-slides-prev]');
    const next = box.querySelector('[data-slides-next]');
    let current = -1;
    const mark = (index) => {
      if (current === index) return;
      slides[current]?.removeAttribute('aria-current');
      current = index;
      const slide = slides[index];
      slide.setAttribute('aria-current', 'true');
      const group = slide.dataset.group;
      groups.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.jump === group)));
      dots.forEach((dot, i) => {
        dot.hidden = slides[i].dataset.group !== group;
        dot.setAttribute('aria-current', String(i === index));
      });
      prev.disabled = index === 0;
      next.disabled = index === slides.length - 1;
      if (status) status.textContent = slide.getAttribute('aria-label') + ' · ' + slide.querySelector('h3').textContent;
    };
    // Measure the real snap positions including the flex gap and the track padding.
    const left = (slide) => slide.offsetLeft - slides[0].offsetLeft;
    const sync = () => {
      const distance = (item) => Math.abs(left(item) - track.scrollLeft);
      const nearest = slides.reduce((a, b) => distance(a) <= distance(b) ? a : b);
      mark(slides.indexOf(nearest));
    };
    // Fast jumps can reach pictures beyond the browser's lazy-load range.
    // Let swipes and a later button press supersede an unfinished jump.
    let pending = null;
    function cancelJump() {
      pending = null;
      box.removeAttribute('aria-busy');
    }
    track.addEventListener('pointerdown', cancelJump, { passive: true });
    track.addEventListener('wheel', cancelJump, { passive: true });
    const go = async (index, jump = false) => {
      const target = Math.max(0, Math.min(slides.length - 1, index));
      pending = target;
      const images = [...slides[target].querySelectorAll('img')];
      if (images.length) {
        box.setAttribute('aria-busy', 'true');
        await Promise.all(images.map(prepareShot));
        if (pending !== target) return;
      }
      cancelJump();
      const instant = jump || reducedMotion || document.documentElement.classList.contains('still');
      track.scrollTo({ left: left(slides[target]), behavior: instant ? 'instant' : 'smooth' });
      mark(target);
    };
    prev.addEventListener('click', () => go((pending ?? current) - 1));
    next.addEventListener('click', () => go((pending ?? current) + 1));
    groups.forEach((button) => button.addEventListener('click', () => {
      go(slides.findIndex((s) => s.dataset.group === button.dataset.jump), true);
    }));
    dots.forEach((button, i) => button.addEventListener('click', () => go(i, true)));
    track.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') go((pending ?? current) + 1);
      else if (event.key === 'ArrowLeft') go((pending ?? current) - 1);
      else if (event.key === 'Home') go(0, true);
      else if (event.key === 'End') go(slides.length - 1, true);
      else return;
      event.preventDefault();
    });
    let settle;
    track.addEventListener('scroll', () => {
      clearTimeout(settle);
      settle = setTimeout(sync, 100);
    }, { passive: true });
    sync();
  });

  // Key and tempo: in repitch, a key change of st semitones moves the tempo by 2^(st/12).
  document.querySelectorAll('[data-tempo]').forEach((tempo) => {
    const bpm = tempo.querySelector('[data-tempo-bpm]');
    const key = tempo.querySelector('[data-tempo-key]');
    const keyOut = tempo.querySelector('[data-tempo-key-out]');
    const out = tempo.querySelector('[data-tempo-out]');
    const target = tempo.querySelector('[data-tempo-target]');
    const reverse = tempo.querySelector('[data-tempo-rev-out]');
    const st = reverse.dataset.st;
    const ct = reverse.dataset.ct;
    const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

    const update = () => {
      const from = Number(bpm.value);
      const semitones = Number(key.value);
      keyOut.textContent = `${signed(semitones)} ${st}`;
      out.textContent = from > 0 ? `${(from * 2 ** (semitones / 12)).toFixed(1)} BPM` : '—';

      const to = Number(target.value);
      if (from > 0 && to > 0) {
        const cents = 1200 * Math.log2(to / from);
        let whole = Math.round(cents / 100);
        let rest = Math.round(cents - whole * 100);
        if (rest === -50) {
          whole -= 1;
          rest = 50;
        }
        reverse.textContent = `${signed(whole)} ${st} ${signed(rest)} ${ct}`;
      } else {
        reverse.textContent = '—';
      }
    };

    [bpm, key, target].forEach((input) => input.addEventListener('input', update));
    update();
  });

  // The long read's cards: the arrows turn by one card; swiping or scrolling the row works too.
  document.querySelectorAll('[data-cards]').forEach((box) => {
    const track = box.querySelector('[data-cards-track]');
    const prev = box.querySelector('[data-cards-prev]');
    const next = box.querySelector('[data-cards-next]');
    const mark = () => {
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    };
    // to the card the arrow points at, by its place in the row (scrollBy can stop short under scroll snapping)
    const turn = (by) => {
      const cards = [...track.children];
      const now = cards.findIndex((card) => card.offsetLeft >= track.scrollLeft - 4);
      const to = Math.max(0, Math.min(cards.length - 1, (now < 0 ? 0 : now) + by));
      track.scrollTo({ left: cards[to].offsetLeft, behavior: 'smooth' });
    };
    prev.addEventListener('click', () => turn(-1));
    next.addEventListener('click', () => turn(1));
    track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
    window.addEventListener('resize', mark);
    mark();
  });
})();

// the long read's parts fold: shut at first on a phone, open on a computer; folding a long part brings its title back
(() => {
  const keys = document.querySelectorAll('[data-fold]');
  if (!keys.length) return;
  const phone = window.matchMedia('(max-width: 720px)').matches;
  const set = (key, open) => {
    const body = document.getElementById(key.getAttribute('aria-controls'));
    if (!body) return;
    body.hidden = !open;
    key.setAttribute('aria-expanded', String(open));
    key.textContent = open ? key.dataset.shut : key.dataset.open;
  };
  keys.forEach((key) => {
    set(key, !phone);
    key.addEventListener('click', () => {
      const open = key.getAttribute('aria-expanded') !== 'true';
      set(key, open);
      if (!open) {
        const part = key.closest('.deep__part');
        if (part && part.getBoundingClientRect().top < 0) part.scrollIntoView({ block: 'start' });
      }
    });
  });
})();
