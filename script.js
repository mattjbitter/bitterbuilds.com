const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const easing = 'cubic-bezier(.22, .65, .28, 1)';
const fromThisSite = document.referrer && new URL(document.referrer).origin === location.origin;
const navType = performance.getEntriesByType('navigation')[0]?.type;

// Home entrance on a fresh visit (desktop only): the greeting appears in the middle
// of the screen, settles into the sentence, then the rest of the line and the menu follow.
function homeEntrance() {
  const home = document.querySelector('.home-desktop');
  const greeting = home?.querySelector('.intro strong');
  const bio = home?.querySelector('.intro-bio');
  const menu = home?.querySelector('.site-nav');
  if (!greeting || !matchMedia('(min-width: 621px)').matches) return;

  greeting.style.display = 'inline-block';
  const screen = document.documentElement.getBoundingClientRect();
  const box = greeting.getBoundingClientRect();
  const center = `translate(${(innerWidth - box.width) / 2 - box.left}px, ${(innerHeight - box.height) / 2 - box.top - screen.top}px)`;

  const steps = [
    greeting.animate([
      { transform: `${center} scale(.92)`, opacity: 0, easing },
      { transform: `${center} scale(1.035)`, opacity: 1, offset: .24, easing: 'ease-out' },
      { transform: center, offset: .35 },
      { transform: center, offset: .53, easing },
      { transform: 'none' },
    ], { duration: 1060 }),
    bio.animate({ opacity: [0, 1] }, { delay: 1060, duration: 340, easing, fill: 'backwards' }),
    menu.animate({ opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, { delay: 1370, duration: 360, easing, fill: 'backwards' }),
  ];

  const done = () => { steps.forEach((s) => s.cancel()); greeting.style.removeProperty('display'); };
  menu.addEventListener('focusin', done, { once: true });
  Promise.allSettled(steps.map((s) => s.finished)).then(done);
}

// After the opening animation on phones, the home page rises into place
function pageEntrance() {
  const main = document.querySelector('main');
  main?.animate([{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing });
}

if (!reduceMotion && Element.prototype.animate) {
  const isHome = document.body.classList.contains('home');
  if (isHome && document.documentElement.classList.contains('intro-on')) {
    // After the Minnesota-to-New-York opening, the page arrives the usual way
    addEventListener('intro:done', () => {
      if (matchMedia('(min-width: 621px)').matches) document.fonts.ready.then(homeEntrance);
      else pageEntrance();
    }, { once: true });
  } else if (isHome && !fromThisSite && navType !== 'back_forward') {
    document.fonts.ready.then(homeEntrance); // wait for the serif so the layout is final
  }
  // Arriving from another page of the site is handled in CSS (.arriving), so it starts before first paint
}

// Analytics: record a named event in Umami (does nothing if Umami is blocked or hasn't loaded)
function track(name) {
  try { return window.umami?.track(name)?.catch?.(() => {}); } catch {}
}

// Top of the booking funnel: being on the site at all, then reaching the call and booking pages.
// Each counts once per visit (per browser tab), so refreshing or clicking around doesn't inflate it.
// Waits for load because Umami's script runs after this one
async function trackOncePerVisit(name) {
  try {
    if (sessionStorage.getItem(name)) return;
    if (window.umami) sessionStorage.setItem(name, '1');
  } catch {}
  await track(name);
}

addEventListener('load', async () => {
  await trackOncePerVisit('Visit: website'); // sent first, so the steps stay in order for people who land on /call/
  const path = location.pathname.replace(/\/(index\.html)?$/, '');
  if (path === '/call') trackOncePerVisit('Visit: call page');
  if (path === '/call/book') trackOncePerVisit('Visit: booking page');
});

// Links marked data-track are counted when clicked. Umami's own data-umami-event isn't used
// because it changes pages itself, which would cut off the slide-out below
document.addEventListener('click', (event) => {
  const tracked = event.target.closest('[data-track]');
  if (tracked) track(tracked.dataset.track);
});

// Leaving for another page of the site: the current page slides up and out, then the next one slides in
let leaving;

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link || reduceMotion || event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank') return;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin || url.pathname === location.pathname) return;

  event.preventDefault();
  const page = document.querySelector('.home-main') || document.querySelector('.page');
  leaving = page.animate(
    [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-36px)' }],
    { duration: 280, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' },
  );
  leaving.finished.then(() => { location.href = url.href; });
});

// Coming back with the back button can restore this page mid-exit, so put it back in place
addEventListener('pageshow', (event) => {
  if (event.persisted && leaving) { leaving.cancel(); leaving = null; }
});

// Start loading the next page as soon as the pointer is on a link, so the slide feels instant
const prefetched = new Set();
document.addEventListener('pointerover', (event) => {
  const link = event.target.closest('a[href^="/"]');
  if (!link || prefetched.has(link.pathname) || link.pathname === location.pathname) return;
  prefetched.add(link.pathname);
  const hint = document.createElement('link');
  hint.rel = 'prefetch';
  hint.href = link.pathname;
  document.head.append(hint);
});

// Copy email (Work with me page)
const copyButton = document.getElementById('copyEmail');
const toast = document.getElementById('toast');
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

copyButton?.addEventListener('click', async () => {
  const email = document.getElementById('emailLink').href.replace('mailto:', '');
  try {
    await navigator.clipboard.writeText(email);
    showToast('Email copied to clipboard');
  } catch {
    showToast(email);
  }
});

// 30 min call page: once a Calendly link is set on the booking box, load Calendly's calendar into it
const booking = document.querySelector('.booking-widget');
if (booking?.dataset.url) {
  const url = new URL(booking.dataset.url);
  url.searchParams.set('hide_gdpr_banner', '1');
  url.searchParams.set('background_color', 'f6f2e8');
  url.searchParams.set('text_color', '141414');
  url.searchParams.set('primary_color', '2e7d4a'); // site green: open days stand out from booked ones
  // A loading wheel shows until Calendly says the calendar is on screen
  const loader = document.createElement('div');
  loader.className = 'booking-loader';
  loader.setAttribute('role', 'status');
  loader.innerHTML = '<span class="booking-spinner" aria-hidden="true"></span><span class="visually-hidden">Loading the calendar</span>';
  booking.replaceChildren(loader);
  const ready = () => {
    if (loader.classList.contains('done')) return;
    loader.classList.add('done');
    booking.classList.add('is-ready');
    setTimeout(() => loader.remove(), 400);
  };
  addEventListener('message', (event) => {
    if (event.origin !== 'https://calendly.com' || !/^calendly\./.test(event.data?.event ?? '')) return;
    ready();
    if (event.data.event === 'calendly.date_and_time_selected') track('Calendly: time picked');
    if (event.data.event === 'calendly.event_scheduled') track('Calendly: booking completed');
  });
  setTimeout(ready, 12000); // never leave the wheel spinning forever
  booking.classList.add('calendly-inline-widget', 'is-live');
  booking.dataset.url = url.href;
  booking.dataset.resize = 'true'; // let the calendar grow to its full height instead of scrolling inside a box
  const calendly = document.createElement('script');
  calendly.src = 'https://assets.calendly.com/assets/external/widget.js';
  calendly.async = true;
  document.head.append(calendly);
}

// 30 min call page (phones): show the booking bar once the top button has scrolled away,
// and hide it whenever another booking button is on screen, and from the last one down
const bookBar = document.getElementById('bookBar');
const heroCta = document.getElementById('hero-cta');
const tableCta = document.getElementById('table-cta');
const resultsCta = document.getElementById('results-cta');
if (bookBar && heroCta && resultsCta) {
  const update = () => {
    const pastHero = heroCta.getBoundingClientRect().bottom < 0;
    const table = tableCta?.getBoundingClientRect();
    const tableOnScreen = Boolean(table) && table.top < innerHeight && table.bottom > 0;
    const nearLast = resultsCta.getBoundingClientRect().top < innerHeight;
    const show = pastHero && !tableOnScreen && !nearLast;
    if (show === bookBar.classList.contains('show')) return;
    bookBar.classList.toggle('show', show);
    bookBar.setAttribute('aria-hidden', String(!show));
    bookBar.tabIndex = show ? 0 : -1;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update, { passive: true });
  update();
}
