(function () {
  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const formLoadedAt = Date.now();

  // 1. Hero typewriter headline
  const typedEl = document.getElementById('hm-typed-text');
  if (typedEl && !reducedMotion) {
    const phrases = [
      'Real Business Growth',
      'More Client Inquiries',
      'Speed & Mobile Success'
    ];
    let phraseIdx = 0;
    let charIdx = phrases[0].length;
    let deleting = true;

    function tickType() {
      const current = phrases[phraseIdx];
      if (deleting) {
        charIdx -= 1;
        typedEl.textContent = current.slice(0, charIdx);
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          setTimeout(tickType, 320);
        } else {
          setTimeout(tickType, 32);
        }
      } else {
        charIdx += 1;
        typedEl.textContent = current.slice(0, charIdx);
        if (charIdx >= current.length) {
          deleting = true;
          setTimeout(tickType, 2600);
        } else {
          setTimeout(tickType, 58);
        }
      }
    }

    setTimeout(tickType, 1600);
  }

  // 2. Mobile drawer navigation
  const mobileToggle = document.getElementById('hm-mobile-toggle');
  const mobileDrawer = document.getElementById('hm-mobile-drawer');
  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', () => {
      const isOpen = mobileToggle.getAttribute('aria-expanded') === 'true';
      mobileToggle.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
      mobileDrawer.hidden = isOpen;
      mobileToggle.classList.toggle('is-open', !isOpen);
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileToggle.setAttribute('aria-expanded', 'false');
        mobileToggle.classList.remove('is-open');
        mobileDrawer.hidden = true;
      });
    });
  }

  // 3. Sticky header elevation on scroll
  const headerEl = document.getElementById('masthead');
  if (headerEl) {
    const syncHeaderScroll = () => {
      headerEl.classList.toggle('is-scrolled', window.scrollY > 24);
    };
    syncHeaderScroll();
    window.addEventListener('scroll', syncHeaderScroll, { passive: true });
  }

  // 4. Reveal observer
  const revealEls = document.querySelectorAll('[data-hm-reveal], .hm-reveal, .hm-reveal-stagger');
  if (revealEls.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
      );
      revealEls.forEach((el) => revealObserver.observe(el));
    }
  }

  // 5. Scroll-spy active section links
  const sectionIds = ['hero', 'work', 'about', 'services', 'process', 'technologies', 'contact'];
  const navLinks = document.querySelectorAll('#masthead .hm-nav-list a, #masthead .hm-mobile-list a');
  if ('IntersectionObserver' in window && navLinks.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            const href = link.getAttribute('href') || '';
            const match = (id === 'hero' && (href === '#hero' || href === '/')) || href === `#${id}`;
            link.classList.toggle('is-active-section', match);
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) navObserver.observe(el);
    });
  }

  // 6. Back to top
  const backTopBtn = document.getElementById('hm-back-to-top');
  if (backTopBtn) {
    backTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  // 7. Dynamic Portfolio loader from /data/projects.json + Filter & Modal
  const portfolioRoot = document.getElementById('hm-portfolio-root');
  const modal = document.getElementById('hm-project-modal');
  const modalTitleEl = document.getElementById('hm-modal-title');
  const modalCatEl = document.getElementById('hm-modal-category');
  const modalDescEl = document.getElementById('hm-modal-desc');
  const modalDelivEl = document.getElementById('hm-modal-deliverables');
  const modalTechEl = document.getElementById('hm-modal-tech');
  const modalActionsEl = document.getElementById('hm-modal-actions');
  let lastModalTrigger = null;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function safeUrl(url, fallback = '#contact') {
    const raw = String(url || '').trim();
    if (!raw) return fallback;
    if (raw.startsWith('#') || raw.startsWith('/')) return raw;
    if (/^https?:\/\//i.test(raw)) return raw;
    return fallback;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function createSvgArrow(diagonal) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '15');
    svg.setAttribute('height', '15');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', diagonal ? '1.85' : '1.75');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    const p1 = document.createElementNS(ns, 'path');
    p1.setAttribute('d', diagonal ? 'M7 17 17 7' : 'M5 12h14');
    const p2 = document.createElementNS(ns, 'path');
    p2.setAttribute('d', diagonal ? 'M7 7h10v10' : 'm12 5 7 7-7 7');
    svg.append(p1, p2);
    return svg;
  }

  function renderPortfolio(projects) {
    if (!portfolioRoot || !Array.isArray(projects)) return;

    const normalized = projects.map((item, idx) => ({
      num: item.num || pad2(idx + 1),
      filter: item.filter === 'client' ? 'client' : 'personal',
      isFeatured: Boolean(item.isFeatured),
      emblemStyle: Boolean(item.emblemStyle),
      mockupHost: String(item.mockupHost || ''),
      mockupPortrait: String(item.mockupPortrait || ''),
      badge: String(item.badge || (item.filter === 'client' ? 'Client Project' : 'Personal Showcase')),
      category: String(item.category || 'Web Project'),
      title: String(item.title || ''),
      summary: String(item.summary || ''),
      image: safeUrl(item.image, '/assets/images/hm-monogram-logo-transparent-1024x584.png'),
      alt: String(item.alt || `${item.title || 'Project'} preview`),
      deliverables: Array.isArray(item.deliverables) ? item.deliverables : [],
      tech: Array.isArray(item.tech) ? item.tech : [],
      ctaLabel: String(item.ctaLabel || 'Start a Similar Project'),
      ctaUrl: safeUrl(item.ctaUrl, '#contact')
    }));

    const featured = normalized.find((p) => p.isFeatured) || normalized[0] || null;
    const secondary = normalized.filter((p) => p !== featured);
    const counts = {
      all: normalized.length,
      personal: normalized.filter((p) => p.filter === 'personal').length,
      client: normalized.filter((p) => p.filter === 'client').length
    };

    const shell = el('div', 'hm-portfolio-shell');

    // Filter toolbar
    const toolbar = el('div', 'hm-work-filters hm-reveal is-visible');
    toolbar.setAttribute('role', 'toolbar');
    toolbar.setAttribute('aria-label', 'Filter projects by category');

    [
      { key: 'all', label: 'All Work', count: counts.all, active: true },
      { key: 'personal', label: 'Personal Showcase', count: counts.personal, active: false },
      { key: 'client', label: 'Client Projects', count: counts.client, active: false }
    ].forEach((tab) => {
      const btn = el('button', `hm-filter-btn${tab.active ? ' is-active' : ''}`);
      btn.type = 'button';
      btn.setAttribute('data-hm-filter', tab.key);
      btn.setAttribute('aria-pressed', tab.active ? 'true' : 'false');
      btn.append(document.createTextNode(`${tab.label} `), el('span', 'hm-filter-count', pad2(tab.count)));
      toolbar.appendChild(btn);
    });
    shell.appendChild(toolbar);

    // Featured card
    if (featured) {
      const hasMockup = Boolean(featured.mockupPortrait || featured.mockupHost);
      const art = el('article', 'hm-work-featured hm-reveal is-visible');
      art.setAttribute('data-hm-category', featured.filter);

      const stage = el('div', `hm-featured-stage${hasMockup ? '' : ' hm-featured-stage--direct'}`);
      const bgImg = el('img', 'hm-featured-bg');
      bgImg.src = featured.image;
      bgImg.alt = featured.alt;
      bgImg.loading = 'lazy';
      bgImg.decoding = 'async';

      const vig = el('div', 'hm-featured-vignette');
      vig.setAttribute('aria-hidden', 'true');
      const badge = el('span', 'hm-work-badge', featured.badge);
      stage.append(bgImg, vig, badge);

      if (hasMockup) {
        const mock = el('div', 'hm-browser-mockup');
        mock.setAttribute('aria-hidden', 'true');
        const bar = el('div', 'hm-browser-bar');
        const dots = el('span', 'hm-b-dots');
        dots.append(el('i'), el('i'), el('i'));
        const hostLabel =
          featured.mockupHost === 'auto'
            ? (window.location.hostname || 'hemmasmohamed.site')
            : featured.mockupHost || 'hemmasmohamed.site';
        bar.append(dots, el('span', 'hm-b-url', hostLabel));
        mock.appendChild(bar);

        if (featured.mockupPortrait) {
          const screen = el('div', 'hm-browser-screen');
          const copy = el('div', 'hm-b-copy');
          const head = el('span', 'hm-b-head');
          head.append(document.createTextNode('Websites Built for'), document.createElement('br'), el('em', '', 'Real Business Growth'));
          copy.append(el('span', 'hm-b-tag', 'Web Developer'), head, el('span', 'hm-b-pill', 'View My Work'));
          const photo = el('div', 'hm-b-photo');
          const pImg = el('img');
          pImg.src = safeUrl(featured.mockupPortrait, '');
          pImg.alt = '';
          pImg.loading = 'lazy';
          pImg.decoding = 'async';
          photo.appendChild(pImg);
          screen.append(copy, photo);
          mock.appendChild(screen);
        } else {
          const screen = el('div', 'hm-browser-screen hm-browser-screen--shot');
          const sImg = el('img');
          sImg.src = featured.image;
          sImg.alt = '';
          sImg.loading = 'lazy';
          screen.appendChild(sImg);
          mock.appendChild(screen);
        }
        stage.appendChild(mock);
      }

      const body = el('div', 'hm-featured-body');
      const topMeta = el('div', 'hm-work-top-meta');
      topMeta.append(el('span', 'hm-work-index', featured.num), el('span', 'hm-work-cat', featured.category));
      body.append(topMeta, el('h3', 'hm-featured-title', featured.title));

      if (featured.summary) body.appendChild(el('p', 'hm-work-desc', featured.summary));

      if (featured.deliverables.length) {
        const ul = el('ul', 'hm-work-deliverables');
        featured.deliverables.forEach((d) => ul.appendChild(el('li', '', d)));
        body.appendChild(ul);
      }

      if (featured.tech.length) {
        const techWrap = el('div', 'hm-work-tech');
        featured.tech.forEach((t) => techWrap.appendChild(el('span', 'hm-tech-chip', t)));
        body.appendChild(techWrap);
      }

      const actions = el('div', 'hm-featured-actions');
      const inspectBtn = el('button', 'hm-btn-pill hm-btn-sm');
      inspectBtn.type = 'button';
      inspectBtn.setAttribute('data-hm-project', '1');
      inspectBtn.setAttribute('data-category', `${featured.num} · ${featured.badge}`);
      inspectBtn.setAttribute('data-title', featured.title);
      inspectBtn.setAttribute('data-summary', featured.summary);
      inspectBtn.setAttribute('data-deliverables', featured.deliverables.join('|'));
      inspectBtn.setAttribute('data-tech', featured.tech.join(', '));
      inspectBtn.setAttribute('data-cta', featured.ctaLabel);
      inspectBtn.setAttribute('data-href', featured.ctaUrl);
      inspectBtn.append(el('span', '', 'Inspect Build'), createSvgArrow(true));
      actions.appendChild(inspectBtn);

      const isExt = /^https?:\/\//i.test(featured.ctaUrl);
      const secLink = el('a', 'hm-work-link-muted', isExt ? `${featured.ctaLabel} →` : 'Request Similar Build →');
      secLink.href = isExt ? featured.ctaUrl : '#contact';
      if (isExt) {
        secLink.target = '_blank';
        secLink.rel = 'noopener noreferrer';
      }
      actions.appendChild(secLink);
      body.appendChild(actions);

      art.append(stage, body);
      shell.appendChild(art);
    }

    // Secondary grid
    if (secondary.length) {
      const subgrid = el('div', 'hm-work-subgrid hm-reveal-stagger is-visible');
      secondary.forEach((item) => {
        const card = el('article', `hm-work-card${item.emblemStyle ? ' hm-work-card--emblem' : ''}`);
        card.setAttribute('data-hm-category', item.filter);

        const media = el('div', 'hm-work-media');
        const img = el('img');
        img.src = item.image;
        img.alt = item.alt;
        img.loading = 'lazy';
        img.decoding = 'async';
        const overlay = el('div', 'hm-work-overlay');
        overlay.setAttribute('aria-hidden', 'true');
        const numTag = el('span', 'hm-work-num-tag', item.num);
        numTag.setAttribute('aria-hidden', 'true');
        media.append(img, overlay, el('span', 'hm-work-badge', item.badge), numTag);

        const body = el('div', 'hm-work-body');
        body.append(el('span', 'hm-work-cat', item.category), el('h3', 'hm-work-title', item.title));
        if (item.summary) body.appendChild(el('p', 'hm-work-desc', item.summary));

        if (item.deliverables.length) {
          const ul = el('ul', 'hm-work-deliverables');
          item.deliverables.forEach((d) => ul.appendChild(el('li', '', d)));
          body.appendChild(ul);
        }

        if (item.tech.length) {
          const techWrap = el('div', 'hm-work-tech');
          item.tech.forEach((t) => techWrap.appendChild(el('span', 'hm-tech-chip', t)));
          body.appendChild(techWrap);
        }

        const trigLabel = item.emblemStyle
          ? 'Request Examples'
          : /^https?:\/\//i.test(item.ctaUrl)
            ? 'View Project'
            : 'View Details';
        const trig = el('button', 'hm-work-trigger');
        trig.type = 'button';
        trig.setAttribute('data-hm-project', '1');
        trig.setAttribute('data-category', `${item.num} · ${item.badge}`);
        trig.setAttribute('data-title', item.title);
        trig.setAttribute('data-summary', item.summary);
        trig.setAttribute('data-deliverables', item.deliverables.join('|'));
        trig.setAttribute('data-tech', item.tech.join(', '));
        trig.setAttribute('data-cta', item.ctaLabel);
        trig.setAttribute('data-href', item.ctaUrl);
        trig.append(el('span', '', trigLabel), createSvgArrow(true));
        body.appendChild(trig);

        card.append(media, body);
        subgrid.appendChild(card);
      });
      shell.appendChild(subgrid);
    }

    portfolioRoot.replaceChildren(shell);
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
      lastModalTrigger.focus();
    }
  }

  if (portfolioRoot) {
    // Delegated filter & modal click handlers
    portfolioRoot.addEventListener('click', (e) => {
      const filterBtn = e.target.closest('.hm-filter-btn');
      if (filterBtn) {
        const target = filterBtn.getAttribute('data-hm-filter') || 'all';
        portfolioRoot.querySelectorAll('.hm-filter-btn').forEach((b) => {
          const active = b === filterBtn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        portfolioRoot.querySelectorAll('.hm-work-featured, .hm-work-card').forEach((card) => {
          const cat = card.getAttribute('data-hm-category');
          card.hidden = !(target === 'all' || cat === target);
        });
        return;
      }

      const projBtn = e.target.closest('[data-hm-project]');
      if (projBtn && modal) {
        lastModalTrigger = projBtn;
        modalCatEl.textContent = projBtn.getAttribute('data-category') || '';
        modalTitleEl.textContent = projBtn.getAttribute('data-title') || '';
        modalDescEl.textContent = projBtn.getAttribute('data-summary') || '';

        if (modalDelivEl) {
          const delivs = (projBtn.getAttribute('data-deliverables') || '')
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean);
          modalDelivEl.replaceChildren(...delivs.map((d) => el('li', '', d)));
        }

        const stack = (projBtn.getAttribute('data-tech') || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        modalTechEl.replaceChildren(...stack.map((item) => el('span', 'hm-tech-chip', item)));

        const ctaHref = safeUrl(projBtn.getAttribute('data-href'), '#contact');
        const ctaLabel = projBtn.getAttribute('data-cta') || 'Discuss Your Website';
        const link = el('a', 'hm-btn-pill', ctaLabel);
        link.href = ctaHref;
        if (/^https?:\/\//i.test(ctaHref)) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }
        link.addEventListener('click', closeModal);
        modalActionsEl.replaceChildren(link);

        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        const closeBtn = modal.querySelector('.hm-modal-close');
        if (closeBtn) closeBtn.focus();
      }
    });

    fetch('/data/projects.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length) {
          renderPortfolio(data);
        }
      })
      .catch(() => {
        // Initial fallback markup stays visible cleanly
      });
  }

  if (modal) {
    modal.querySelectorAll('[data-hm-modal-close]').forEach((node) => {
      node.addEventListener('click', closeModal);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

  // 8. About Me tab switcher
  const aboutTabs = document.querySelectorAll('[data-hm-about-tab]');
  const aboutPanels = document.querySelectorAll('.hm-about-panel');
  if (aboutTabs.length && aboutPanels.length) {
    aboutTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-hm-about-tab');
        aboutTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        aboutPanels.forEach((panel) => {
          panel.hidden = panel.id !== `hm-about-panel-${target}`;
        });
      });
    });
  }

  // 9. Contact tabs + Lazy Cal.com integration
  const contactTabs = document.querySelectorAll('[data-hm-contact-tab]');
  const contactPanels = document.querySelectorAll('.hm-contact-panel');
  let calInitialized = false;

  function initCalEmbed() {
    if (calInitialized) return;
    const calBox = document.getElementById('hm-cal-inline');
    if (!calBox) return;
    calInitialized = true;

    const calLink = calBox.getAttribute('data-cal-link') || 'mohamed-hemmas-63iovb/15min';
    const loadingEl = document.getElementById('hm-cal-loading');

    if (loadingEl && 'MutationObserver' in window) {
      const calObserver = new MutationObserver(() => {
        if (calBox.querySelector('iframe')) {
          loadingEl.style.display = 'none';
          calObserver.disconnect();
        }
      });
      calObserver.observe(calBox, { childList: true, subtree: true });
    }

    (function (C, A, L) {
      const p = (a, ar) => {
        a.q.push(ar);
      };
      const d = C.document;
      C.Cal =
        C.Cal ||
        function () {
          const cal = C.Cal;
          const ar = arguments;
          if (!cal.loaded) {
            cal.ns = {};
            cal.q = cal.q || [];
            const s = d.createElement('script');
            s.src = A;
            s.async = true;
            s.onerror = () => {
              if (loadingEl) {
                loadingEl.textContent =
                  'Unable to load interactive calendar inline. Please use the "Open in New Tab" link below.';
              }
            };
            d.head.appendChild(s);
            cal.loaded = true;
          }
          if (ar[0] === L) {
            const api = function () {
              p(api, arguments);
            };
            const namespace = ar[1];
            api.q = api.q || [];
            if (typeof namespace === 'string') {
              cal.ns[namespace] = cal.ns[namespace] || api;
              p(cal.ns[namespace], ar);
              p(cal, ['initNamespace', namespace]);
            } else {
              p(cal, ar);
            }
            return;
          }
          p(cal, ar);
        };
    })(window, 'https://app.cal.com/embed/embed.js', 'init');

    window.Cal('init', 'hmDiscovery', { origin: 'https://cal.com' });
    window.Cal.ns.hmDiscovery('inline', {
      elementOrSelector: '#hm-cal-inline',
      calLink,
      layout: 'month_view'
    });
    window.Cal.ns.hmDiscovery('ui', {
      theme: 'dark',
      cssVarsPerTheme: {
        dark: {
          'cal-brand': '#C8A26A',
          'cal-bg': '#12110F',
          'cal-bg-emphasis': '#1A1815',
          'cal-bg-subtle': '#161512',
          'cal-text': '#F5F2EB',
          'cal-text-emphasis': '#F5F2EB',
          'cal-text-subtle': '#A8A29E',
          'cal-border': 'rgba(255,255,255,0.10)',
          'cal-border-emphasis': 'rgba(200,162,106,0.45)'
        }
      },
      styles: { branding: { brandColor: '#C8A26A' } },
      hideEventTypeDetails: false,
      layout: 'month_view'
    });
  }

  function switchContactTab(target) {
    if (!contactTabs.length || !contactPanels.length) return;
    contactTabs.forEach((t) => {
      const active = t.getAttribute('data-hm-contact-tab') === target;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    contactPanels.forEach((panel) => {
      panel.hidden = panel.id !== `hm-cpanel-${target}`;
    });
    if (target === 'call') {
      initCalEmbed();
    }
  }

  contactTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      switchContactTab(tab.getAttribute('data-hm-contact-tab') || 'form');
    });
  });

  document.querySelectorAll('[data-hm-open-cal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchContactTab('call');
      const calCard = document.getElementById('hm-cal-card');
      const shell = document.getElementById('hm-contact-shell');
      if (calCard) {
        calCard.classList.remove('hm-is-highlighted');
        void calCard.offsetWidth;
        calCard.classList.add('hm-is-highlighted');
        setTimeout(() => calCard.classList.remove('hm-is-highlighted'), 2200);
      }
      if (shell && window.innerWidth < 1025) {
        shell.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  // 10. Service CTA -> Contact form prefill
  document.querySelectorAll('[data-hm-select-service]').forEach((link) => {
    link.addEventListener('click', () => {
      switchContactTab('form');
      const val = link.getAttribute('data-hm-select-service');
      const selectEl = document.getElementById('hm-project-type');
      const formEl = document.getElementById('hm-contact-form');
      const nameEl = document.getElementById('hm-name');
      if (selectEl && val) selectEl.value = val;
      if (formEl) {
        formEl.classList.remove('hm-is-highlighted');
        void formEl.offsetWidth;
        formEl.classList.add('hm-is-highlighted');
        setTimeout(() => formEl.classList.remove('hm-is-highlighted'), 2200);
      }
      if (nameEl) {
        setTimeout(() => {
          try {
            nameEl.focus({ preventScroll: true });
          } catch {}
        }, reducedMotion ? 50 : 480);
      }
    });
  });

  // 11. Copy email button
  const copyBtn = document.getElementById('hm-copy-email');
  if (copyBtn) {
    const copyLabel = copyBtn.querySelector('.hm-copy-label');
    let resetTimer = null;

    function fallbackCopy(txt) {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {}
      document.body.removeChild(ta);
    }

    copyBtn.addEventListener('click', () => {
      const emailText = copyBtn.getAttribute('data-hm-copy') || 'hemmasmohamed7@gmail.com';
      const markCopied = () => {
        copyBtn.classList.add('is-copied');
        if (copyLabel) copyLabel.textContent = 'Copied!';
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          if (copyLabel) copyLabel.textContent = 'Copy Email';
        }, 2200);
      };

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard
          .writeText(emailText)
          .then(markCopied)
          .catch(() => {
            fallbackCopy(emailText);
            markCopied();
          });
      } else {
        fallbackCopy(emailText);
        markCopied();
      }
    });
  }

  // 12. Dynamic copyright year
  const yearEl = document.getElementById('hm-copy-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 13. Vercel Serverless Contact Form (/api/contact via Resend)
  const form = document.getElementById('hm-contact-form');
  if (form) {
    const statusEl = document.getElementById('hm-form-status');
    const submitBtn = document.getElementById('hm-submit-btn');
    const btnLabel = submitBtn ? submitBtn.querySelector('.hm-btn-label') : null;

    function clearErrors() {
      ['name', 'email', 'message'].forEach((key) => {
        const errSpan = document.getElementById(`hm-err-${key}`);
        const inputEl = document.getElementById(`hm-${key}`);
        if (errSpan) errSpan.textContent = '';
        if (inputEl) inputEl.removeAttribute('aria-invalid');
      });
      if (statusEl) {
        statusEl.textContent = '';
        statusEl.className = 'hm-form-status';
      }
    }

    function setFieldError(key, msg) {
      const errSpan = document.getElementById(`hm-err-${key}`);
      const inputEl = document.getElementById(`hm-${key}`);
      if (errSpan) errSpan.textContent = msg;
      if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
    }

    ['name', 'email', 'message'].forEach((key) => {
      const inputEl = document.getElementById(`hm-${key}`);
      if (inputEl) {
        inputEl.addEventListener('input', () => {
          inputEl.removeAttribute('aria-invalid');
          const errSpan = document.getElementById(`hm-err-${key}`);
          if (errSpan) errSpan.textContent = '';
        });
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearErrors();

      const nameVal = (form.name.value || '').trim();
      const emailVal = (form.email.value || '').trim();
      const msgVal = (form.message.value || '').trim();
      let hasClientErr = false;

      if (nameVal.length < 2) {
        setFieldError('name', 'Please enter your name (at least 2 characters).');
        hasClientErr = true;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setFieldError('email', 'Please enter a valid email address.');
        hasClientErr = true;
      }
      if (msgVal.length < 10) {
        setFieldError(
          'message',
          'Please write a short description of your website project (at least 10 characters).'
        );
        hasClientErr = true;
      }

      if (hasClientErr) {
        if (statusEl) {
          statusEl.textContent = 'Please check the required fields above.';
          statusEl.className = 'hm-form-status is-error';
        }
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (btnLabel) btnLabel.textContent = 'Sending...';

      const payload = {
        name: nameVal,
        email: emailVal,
        project_type: form.project_type ? form.project_type.value : '',
        message: msgVal,
        company_website: form.company_website ? form.company_website.value : '',
        form_loaded_at: formLoadedAt
      };

      fetch(form.getAttribute('action') || '/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then((resp) =>
          resp.json().then((data) => ({ ok: resp.ok, data })).catch(() => ({ ok: false, data: {} }))
        )
        .then((result) => {
          if (result.ok && result.data && result.data.success) {
            statusEl.textContent = result.data.message;
            statusEl.className = 'hm-form-status is-success';
            form.reset();
          } else {
            const d = result.data || {};
            if (d.fields) {
              Object.keys(d.fields).forEach((k) => setFieldError(k, d.fields[k]));
            }
            statusEl.textContent =
              d.message ||
              'Unable to submit right now. Please email hemmasmohamed7@gmail.com directly.';
            statusEl.className = 'hm-form-status is-error';
          }
        })
        .catch(() => {
          statusEl.textContent =
            'Network error while sending. Please email hemmasmohamed7@gmail.com directly.';
          statusEl.className = 'hm-form-status is-error';
        })
        .finally(() => {
          if (submitBtn) submitBtn.disabled = false;
          if (btnLabel) btnLabel.textContent = 'Send Message';
        });
    });
  }
})();
