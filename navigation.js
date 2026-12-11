function zoom(el) {
  const d = document.getElementById('viewer');
  d.querySelector('img').src = el.src;
  d.querySelector('img').alt = el.alt;
  d.classList.toggle('long-view', el.naturalHeight / el.naturalWidth > 3.2);
  d.showModal();
}
document.getElementById('viewer').addEventListener('click', function (event) {
  if (event.target === this) this.close();
});
// Navigation component from Kindred, adapted to Tattoo AI’s collapsible version panels.
(() => {
  const nav = document.getElementById('prd-nav');
  const aside = nav.closest('aside');
  const navToggle = aside.querySelector('.nav-toggle');
  const mobile = window.matchMedia('(max-width: 760px)');
  const versionPanels = new Map([...document.querySelectorAll('.version')].map(version => [
    version.id, version.querySelector('.version-details'),
  ]));

  function updateAnchorOffset() {
    const offset = mobile.matches ? aside.getBoundingClientRect().height - nav.getBoundingClientRect().height + 14 : 20;
    document.documentElement.style.setProperty('--anchor-offset', offset + 'px');
    return offset;
  }

  function closeMobileNavigation(returnFocus = false) {
    if (!mobile.matches || navToggle.getAttribute('aria-expanded') !== 'true') return;
    navToggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) navToggle.focus({preventScroll: true});
  }

  navToggle.addEventListener('click', () => {
    const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!isOpen));
    updateAnchorOffset();
  });
  aside.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMobileNavigation(true);
  });
  const controls = Array.from(nav.querySelectorAll('[data-route]'));
  const routeFor = new Map(controls.map(control => [
    control.dataset.target || control.hash.slice(1), control,
  ]));

  function branch(control) {
    const id = control?.getAttribute('aria-controls');
    return id ? document.getElementById(id) : null;
  }

  function setOpen(control, open) {
    const children = branch(control);
    if (!children) return;
    control.setAttribute('aria-expanded', String(open));
    children.hidden = !open;
    if (!open) {
      for (const nested of children.querySelectorAll('[aria-expanded="true"]')) {
        if (nested.getAttribute('aria-expanded') === 'true') setOpen(nested, false);
      }
    }
  }

  function toggleBranch(control, open) {
    if (open) {
      for (const sibling of control.parentElement.parentElement.children) {
        if (sibling === control.parentElement) continue;
        const item = sibling.firstElementChild;
        if (item && item.getAttribute('aria-expanded') === 'true') setOpen(item, false);
      }
    }
    setOpen(control, open);
  }

  function parentControl(control) {
    const list = control.parentElement.parentElement;
    return list.parentElement.tagName === 'LI' ? list.parentElement.firstElementChild : null;
  }

  function routeAt(target) {
    for (let node = target; node; node = node.parentElement) {
      if (routeFor.has(node.id)) return routeFor.get(node.id);
    }
    return null;
  }

  function highlight(control) {
    while (control?.closest('[hidden]')) control = parentControl(control);
    const previous = nav.querySelector('[aria-current]');
    if (previous === control) return;
    previous?.removeAttribute('aria-current');
    control?.setAttribute('aria-current', 'location');
    if (!control || mobile.matches || !control.getClientRects().length) return;
    const item = control.getBoundingClientRect();
    const viewport = aside.getBoundingClientRect();
    if (item.top < viewport.top || item.bottom > viewport.bottom) aside.scrollTop += item.top - viewport.top - viewport.height / 2;
  }

  function openAncestors(control) {
    if (!control) return;
    const parent = parentControl(control);
    if (parent) {
      openAncestors(parent);
      toggleBranch(parent, true);
    }
  }

  let navigating = false;
  let navigationTimer;

  function showLocation(id, {fromClick = false, clickedControl = null} = {}) {
    const target = document.getElementById(id);
    if (!target) return;
    const control = routeAt(target);
    openAncestors(control);
    if (control && branch(control)) {
      const collapse = fromClick && control === clickedControl && control.getAttribute('aria-expanded') === 'true';
      toggleBranch(control, !collapse);
    }
    const versionId = target.closest('.version')?.id;
    if (versionId || control || id === 'main') {
      for (const [eachId, panel] of versionPanels) {
        panel.open = eachId === versionId && (control !== routeFor.get(versionId) || !branch(control).hidden);
        if (eachId !== versionId) setOpen(routeFor.get(eachId), false);
      }
    }
    for (let node = target.parentElement; node; node = node.parentElement) {
      if (node.tagName === 'DETAILS' && !node.classList.contains('version-details')) node.open = true;
    }
    if (!fromClick || !control || !branch(control)) closeMobileNavigation(fromClick);
    updateAnchorOffset();
    highlight(control);
    navigating = true;
    target.scrollIntoView({block: 'start', behavior: 'instant'});
    cancelAnimationFrame(navigationTimer);
    navigationTimer = requestAnimationFrame(() => {
      navigationTimer = requestAnimationFrame(() => { navigating = false; });
    });
  }

  nav.addEventListener('click', event => {
    const control = event.target.closest('[data-route]');
    if (!control || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const id = control.dataset.target || control.hash.slice(1);
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    showLocation(id, {fromClick: true, clickedControl: control});
  });

  function followHash() {
    if (location.hash) showLocation(location.hash.slice(1));
    else {
      for (const [id, panel] of versionPanels) {
        panel.open = false;
        setOpen(routeFor.get(id), false);
      }
      highlight(null);
    }
  }
  window.addEventListener('hashchange', followHash);
  window.addEventListener('popstate', followHash);
  window.addEventListener('resize', updateAnchorOffset);

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const version = event.target.closest('.version-details > summary')?.closest('.version');
    const link = event.target.closest('a[href^="#"]');
    const id = version?.id || link?.hash.slice(1);
    if (!id || !document.getElementById(id)) return;
    event.preventDefault();
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    showLocation(id, {fromClick: Boolean(version), clickedControl: routeFor.get(version?.id)});
  });
  requestAnimationFrame(followHash);

  let scrollPending = false;
  window.addEventListener('scroll', () => {
    if (scrollPending || navigating) return;
    scrollPending = true;
    requestAnimationFrame(() => {
      scrollPending = false;
      if (navigating) return;
      if (window.scrollY < 25) {
        highlight(null);
        return;
      }
      let current = null;
      let nearest = -Infinity;
      const activeLine = updateAnchorOffset() + 28;
      for (const [id, control] of routeFor) {
        const target = document.getElementById(id);
        if (!target.getClientRects().length) continue;
        const top = target.getBoundingClientRect().top;
        if (top <= activeLine && top >= nearest) {
          current = control;
          nearest = top;
        }
      }
      highlight(current);
    });
  }, {passive: true});

  let printState;
  window.addEventListener('beforeprint', () => {
    if (printState) return;
    printState = [...document.querySelectorAll('.version-details')]
      .map(panel => [panel, panel.open]);
    printState.forEach(([panel]) => { panel.open = true; });
  });
  window.addEventListener('afterprint', () => {
    printState?.forEach(([panel, open]) => { panel.open = open; });
    printState = undefined;
  });
})();
