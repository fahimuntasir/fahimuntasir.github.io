/* Fast, accessible interactions for the one-page portfolio. */
(() => {
  'use strict';

  const root = document.documentElement;
  const header = document.getElementById('site-header');
  const themeButton = document.getElementById('theme-toggle');
  const menuButton = document.getElementById('menu-toggle');
  const navigation = document.getElementById('site-nav');
  const navLinks = [...document.querySelectorAll('.nav-link')];
  const year = document.getElementById('year');

  // Show only the first three roles, in the order written in index.html.
  // Add new roles to the top of #experience-entries and older ones move to the archive.
  const experienceList = document.getElementById('experience-entries');
  const archive = document.getElementById('earlier-experience');
  const archiveList = document.getElementById('earlier-list');
  const archiveCount = document.getElementById('earlier-count');
  if (experienceList && archive && archiveList) {
    const roles = [...experienceList.children].filter(role => role.classList.contains('timeline-entry'));
    const older = roles.slice(3);
    older.forEach(role => archiveList.appendChild(role));
    archive.hidden = older.length === 0;
    if (archiveCount) archiveCount.textContent = String(older.length);
  }

  if (year) year.textContent = new Date().getFullYear();

  // Respect the saved theme preference (applied early in index.html).
  function setThemeIcon() {
    if (!themeButton) return;
    const dark = root.classList.contains('dark-mode');
    themeButton.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    themeButton.setAttribute('title', dark ? 'Switch to light mode' : 'Switch to dark mode');
    const icon = themeButton.querySelector('i');
    if (icon) icon.className = dark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0c1727' : '#f8fafc');
  }
  setThemeIcon();
  themeButton?.addEventListener('click', () => {
    root.classList.toggle('dark-mode');
    try { localStorage.setItem('portfolio-theme', root.classList.contains('dark-mode') ? 'dark' : 'light'); }
    catch (e) { /* The toggle still works if storage is unavailable. */ }
    setThemeIcon();
  });

  function closeMenu() {
    navigation?.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', 'Open navigation');
    const icon = menuButton?.querySelector('i');
    if (icon) icon.className = 'fa-solid fa-bars';
  }
  menuButton?.addEventListener('click', () => {
    if (!navigation) return;
    const open = !navigation.classList.contains('open');
    navigation.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    const icon = menuButton.querySelector('i');
    if (icon) icon.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
  });
  navigation?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation?.classList.contains('open')) {
      closeMenu();
      menuButton?.focus(); // Keep keyboard focus visible after closing the mobile menu.
    }
  });
  document.addEventListener('click', event => {
    if (navigation?.classList.contains('open') && !navigation.contains(event.target) && !menuButton?.contains(event.target)) closeMenu();
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 800) closeMenu(); });

  // Highlight the navigation link corresponding to the visible section.
  const watchedSections = navLinks.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
  function setActiveLink(id) {
    navLinks.forEach(link => {
      const active = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  let framePending = false;
  let currentSection;
  function updateNavigation() {
    framePending = false;
    const marker = Math.max((header?.offsetHeight || 0) + 12, window.innerHeight * 0.28);
    let visible = watchedSections[0];
    for (const section of watchedSections) {
      if (section.getBoundingClientRect().top > marker) break;
      visible = section;
    }
    // Short final sections cannot always scroll up to the marker.
    if (window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 3) {
      visible = watchedSections[watchedSections.length - 1];
    }
    if (visible && visible.id !== currentSection) {
      currentSection = visible.id;
      setActiveLink(currentSection);
    }
  }
  function scheduleNavigation() {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(updateNavigation);
  }
  window.addEventListener('scroll', scheduleNavigation, { passive: true });
  window.addEventListener('resize', scheduleNavigation);
  window.addEventListener('pageshow', scheduleNavigation);
  if ('ResizeObserver' in window) {
    const sectionObserver = new ResizeObserver(scheduleNavigation);
    watchedSections.forEach(section => sectionObserver.observe(section));
  }
  updateNavigation();

  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 12);
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  // Show the floating control only after scrolling past the hero.
  const backToTop = document.getElementById('back-to-top');
  const updateBackToTop = () => backToTop?.classList.toggle('is-visible', window.scrollY > 350);
  window.addEventListener('scroll', updateBackToTop, { passive: true });
  updateBackToTop();
  backToTop?.addEventListener('click', () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    document.querySelector('.brand')?.focus({ preventScroll: true });
  });

  // Animate every native <details> panel without changing its markup or layout.
  // This covers projects, responsibilities, older roles, workshops and training items.
  const detailAnimations = new WeakMap();
  document.querySelectorAll('details').forEach(details => {
    const summary = details.querySelector(':scope > summary');
    if (!summary) return;

    summary.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      event.preventDefault();

      const previous = detailAnimations.get(details);
      const opening = previous ? !previous.opening : !details.open;
      const startHeight = details.getBoundingClientRect().height;
      if (previous) previous.animation.cancel();

      details.open = true; // Keep content measurable throughout both directions.
      details.style.height = 'auto';
      const expandedHeight = details.getBoundingClientRect().height;
      const styles = getComputedStyle(details);
      const collapsedHeight = summary.getBoundingClientRect().height +
        parseFloat(styles.borderTopWidth || 0) +
        parseFloat(styles.borderBottomWidth || 0) +
        parseFloat(styles.paddingTop || 0) +
        parseFloat(styles.paddingBottom || 0);

      details.style.height = startHeight + 'px';
      details.style.overflow = 'hidden';
      const animation = details.animate(
        { height: [startHeight + 'px', (opening ? expandedHeight : collapsedHeight) + 'px'] },
        { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
      const state = { animation, opening };
      detailAnimations.set(details, state);
      animation.onfinish = () => {
        if (detailAnimations.get(details) !== state) return;
        details.open = opening;
        details.style.removeProperty('height');
        details.style.removeProperty('overflow');
        detailAnimations.delete(details);
      };
    });
  });
})();
