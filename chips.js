(() => {
  const get = id => document.getElementById(id);
  const viewer = get('viewer');
  if (!viewer.showModal) return;
  const tools = document.querySelector('.dieTools');
  const sheet = document.querySelector('.contactSheet');
  const cards = [...sheet.children];
  const search = get('chip-search'), area = get('chip-area'), type = get('chip-type'), order = get('chip-order');
  const lens = viewer.querySelector('.magnifier');
  const picture = lens.querySelector('img');
  const story = get('chip-story');
  let visible = [], current, alternate;
  function refresh() {
    const terms = search.value.trim().toLowerCase().split(/\s+/);
    const sorted = [...cards].sort((a,b) => {
      if (order.value === 'name') return a.querySelector('h2').textContent.localeCompare(b.querySelector('h2').textContent);
      return (order.value === 'early' ? 1 : -1) * (a.dataset.year - b.dataset.year);
    });
    visible = sorted.filter(card => {
      const data = card.dataset;
      const text = (card.textContent+' '+data.words).toLowerCase();
      const matchesType = !type.value || data.type === type.value || (type.value === 'Layout' && data.layout);
      card.hidden = !matchesType || (area.value && area.value !== data.area) || !terms.every(term => text.includes(term));
      if (data.layout) {
        const thumb = card.querySelector('img');
        const layoutOnly = type.value === 'Layout';
        thumb.src = layoutOnly ? data.layout : 'assets/chips/'+card.id+'-thumb.jpg';
        thumb.alt = (layoutOnly ? 'Layout' : data.type)+' of '+card.querySelector('h2').textContent;
      }
      sheet.append(card);
      return !card.hidden;
    });
    get('chip-count').textContent = visible.length + (visible.length === 1 ? ' entry' : ' entries');
    get('empty-gallery').hidden = visible.length > 0;
  }
  function reset() {
    search.value = area.value = type.value = '';
    order.value = 'recent';
    refresh();
  }
  function zoom(on) {
    lens.classList.toggle('zoomed',on);
    get('zoom').textContent = on ? 'Fit image' : 'Zoom in';
    get('zoom').setAttribute('aria-pressed',String(on));
    lens.tabIndex = on ? 0 : -1;
    lens.scrollTo(on ? (lens.scrollWidth-lens.clientWidth)/2 : 0,on ? (lens.scrollHeight-lens.clientHeight)/2 : 0);
  }
  picture.addEventListener('load', () => {
    viewer.classList.toggle('panorama', picture.naturalWidth > 3 * picture.naturalHeight);
  });
  function updateImage() {
    const {layout, labeled, type: primary} = current.dataset;
    const url = alternate ? (labeled || layout) : current.querySelector('a').getAttribute('href');
    const kind = alternate ? (labeled ? 'Labeled layout' : 'Layout') : primary;
    get('medium').textContent = kind;
    picture.alt = kind + ' of ' + current.querySelector('h2').textContent;
    picture.src = url;
    get('original').href = url;
    get('flip').hidden = !(layout || labeled);
    get('flip').textContent = labeled
      ? (alternate ? 'Hide labels' : 'Show labels')
      : (alternate ? 'Show photo' : 'Show layout');
    zoom(false);
  }
  function view(card) {
    if (!visible.includes(card)) reset();
    current = card;
    alternate = type.value === 'Layout' && Boolean(card.dataset.layout);
    story.replaceChildren(...card.querySelector('.dieNotes').cloneNode(true).children);
    story.querySelector('h3').id = 'die-heading';
    get('position').textContent = (visible.indexOf(card)+1)+' / '+visible.length;
    get('prev-chip').disabled = get('next-chip').disabled = visible.length < 2;
    updateImage();
    if (!viewer.open) viewer.showModal();
    viewer.scrollTop = 0;
    history.replaceState(null,'','#'+card.id);
    viewer.dispatchEvent(new Event('chipchange'));
  }
  function step(direction) {
    view(visible[(visible.indexOf(current)+direction+visible.length)%visible.length]);
  }
  sheet.addEventListener('click',e => {
    const a = e.target.closest('a.openDie');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    view(a.closest('article'));
  });
  viewer.addEventListener('keydown',e => {
    if (e.target === lens || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  viewer.addEventListener('close',() => {
    if (location.hash === '#'+current.id) history.replaceState(null,'',location.href.split('#')[0]);
    current.querySelector('a').focus({preventScroll:true});
    current.scrollIntoView({block:'nearest'});
  });
  viewer.addEventListener('click',e => { if (e.target === viewer) viewer.close(); });
  get('close-chip').onclick = () => viewer.close();
  get('next-chip').onclick = () => step(1);
  get('prev-chip').onclick = () => step(-1);
  get('flip').onclick = () => {alternate = !alternate; updateImage();};
  get('zoom').onclick = lens.onclick = () => zoom(!lens.classList.contains('zoomed'));
  tools.addEventListener('input',refresh);
  get('chip-reset').onclick = () => {reset();search.focus();};
  tools.hidden = false;
  sheet.parentElement.classList.add('enhanced');
  function fromHash() {
    const card = cards.find(c => location.hash === '#'+c.id);
    if (card) view(card);
    else if (viewer.open) viewer.close();
  }
  refresh();
  fromHash();
  addEventListener('hashchange',fromHash);
})();

