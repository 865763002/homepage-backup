'use strict';

const root = document.documentElement;
const get = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const menu = get('#menu');
const nav = get('#nav');
const theme = get('#theme');
const sections = all('main > section');
const links = all('#nav a');
const papers = all('article');
const filters = all('[data-filter]');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  try { localStorage.setItem('yw.theme', root.dataset.theme); } catch {}
});

function markSection() {
  const header = get('header').offsetHeight;
  let active = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= header + 60) active = section;
  }
  if (Math.ceil(scrollY + innerHeight) >= root.scrollHeight - 2) {
    const target = sections.find(section => section.id === location.hash.slice(1));
    active = target && target.getBoundingClientRect().top >= header - 1
      ? target : sections[sections.length - 1];
  }
  const current = nav.querySelector('[aria-current]');
  if (current?.hash === '#' + active.id) return;
  current?.removeAttribute('aria-current');
  links.find(link => link.hash === '#' + active.id)?.setAttribute('aria-current', 'location');
}
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);
window.addEventListener('load', markSection);

const news = get('#updates');
function updateArrows() {
  get('#newer').disabled = news.scrollTop <= 1;
  get('#older').disabled = news.scrollTop + news.clientHeight >= news.scrollHeight - 1;
}
function scrollNews(direction) {
  const y = news.getBoundingClientRect().top;
  const offsets = Array.from(news.children, item => item.getBoundingClientRect().top - y);
  const steps = direction > 0 ? offsets : offsets.reverse();
  const offset = steps.find(value => direction * value > 2);
  news.scrollBy({ top: offset ?? direction * news.clientHeight });
}
get('#newer').addEventListener('click', () => scrollNews(-1));
get('#older').addEventListener('click', () => scrollNews(1));
news.addEventListener('scroll', updateArrows, { passive: true });
window.addEventListener('resize', updateArrows);
window.addEventListener('load', updateArrows);

function filterPapers(kind) {
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === kind)));
  papers.forEach(paper => { paper.hidden = kind !== 'all' && paper.dataset.kind !== kind; });
  markSection();
}
filters.forEach(button => button.addEventListener('click', () => filterPapers(button.dataset.filter)));
all('#news a[href^="#"]').forEach(link => link.addEventListener('click', () => {
  if (get(link.hash).hidden) filterPapers('all');
}));
window.addEventListener('hashchange', () => {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.hidden && papers.includes(target)) {
    filterPapers('all');
    target.scrollIntoView();
  }
  markSection();
});
all('.overview').forEach(button => {
  const text = document.getElementById(button.getAttribute('aria-controls'));
  text.hidden = true;
  button.addEventListener('click', () => {
    text.hidden = !text.hidden;
    button.setAttribute('aria-expanded', String(!text.hidden));
  });
});

// Keep real links to the original files for new tabs and browsers without dialogs.
const viewer = get('#viewer');
const source = get('#source');
const fullImage = get('#full-image');
all('.figure[data-caption]').forEach(link => link.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || !viewer.showModal) return;
  event.preventDefault();
  fullImage.src = link.href;
  fullImage.alt = link.querySelector('img').alt;
  get('#caption').textContent = link.dataset.caption;
  get('#original').href = link.href;
  source.hidden = !link.dataset.source;
  if (source.hidden) source.removeAttribute('href');
  else source.href = link.dataset.source;
  viewer.showModal();
}));
all('dialog').forEach(dialog => {
  dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
});
const citation = get('#citation');
const bibText = get('#citation pre');
const feedback = get('#feedback');
all('.bib').forEach(button => button.addEventListener('click', () => {
  bibText.textContent = button.closest('article').querySelector('template').content.textContent.trim();
  feedback.textContent = '';
  citation.showModal();
  bibText.scrollTop = 0;
}));
get('#copy').addEventListener('click', async () => {
  let copied = false;
  try {
    await navigator.clipboard.writeText(bibText.textContent);
    copied = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(bibText);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) selection.removeAllRanges();
  }
  feedback.textContent = copied ? 'Copied' : 'Text selected. Use your copy shortcut.';
});

// Never send local development traffic to the public visitor counter.
function visitorMap() {
  const status = get('#visitor-status');
  const local = location.protocol !== 'https:' ||
    /(^localhost$|\.localhost$|\.local$|^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^\[::1\]$)/i.test(location.hostname);
  if (local) {
    try {
      const count = Number(localStorage.getItem('yw.previewViews') || 0) + 1;
      localStorage.setItem('yw.previewViews', String(count));
      const label = get('#device-views');
      label.textContent = count + (count === 1 ? ' preview' : ' previews') + ' in this browser';
      label.hidden = false;
    } catch {}
    return;
  }
  const count = get('#count');
  count.onload = () => {
    if (count.naturalWidth < 2) return;
    get('#live-views').hidden = false;
    get('#provider').hidden = false;
  };
  count.src = 'https://smallcounter.com/count.php?c_style=5&id=1798808858';
  const map = get('#map');
  status.textContent = 'Loading the visitor map…';
  const unavailable = () => { status.textContent = 'Visitor map temporarily unavailable.'; };
  const timeout = setTimeout(unavailable, 9000);
  map.onload = () => {
    clearTimeout(timeout);
    if (map.naturalWidth < 100) return unavailable();
    get('#world').hidden = true;
    get('#live').hidden = false;
    get('#stats').hidden = false;
    get('#provider').hidden = false;
    status.textContent = 'Recent visits by approximate location';
  };
  map.onerror = () => { clearTimeout(timeout); unavailable(); };
  map.src = 'https://smallcounter.com/map/view.php?type=180&id=1798808193';
}
get('#year').textContent = new Date().getFullYear();
visitorMap();
markSection();
