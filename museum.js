// Real anchors keep each case shareable from disk. Without JS all five papers
// and their findings remain available via native disclosure controls.
(() => {
  const gallery = document.querySelector('.gallery');
  const entries = [...gallery.querySelectorAll('.exhibit')];
  const links = [...gallery.querySelectorAll('.tickets a')];
  function show(focus) {
    const active = entries.find(item => '#' + item.id === location.hash) || entries[0];
    for (const item of entries) item.hidden = item !== active;
    for (const a of links) {
      if (a.hash === '#' + active.id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
    if (focus) {
      active.querySelector('h2').focus({preventScroll:true});
      gallery.scrollIntoView({block:'start'});
    }
  }
  for (const item of entries) {
    const tests = item.querySelector('.tests');
    const choices = tests.querySelectorAll('button');
    const response = item.querySelector('.response');
    const finding = item.querySelector('details');
    const reset = item.querySelector('.caseEnd button');
    const dial = item.querySelector('.experiment input');
    const adjusted = () => dial && dial.value !== dial.defaultValue;
    if (dial) {
      item.querySelector('.experiment').hidden = false;
      dial.addEventListener('input', () => {
        const text = dial.value + dial.dataset.unit;
        item.querySelector('output').value = text;
        dial.setAttribute('aria-valuetext', text);
        const transform = item.id === 'radar'
          ? 'rotate(' + dial.value + ' 117 142)'
          : 'translate(0 ' + (-10 * dial.value) + ')';
        item.querySelector('.moving').setAttribute('transform', transform);
        reset.hidden = !adjusted() && !finding.open && !response.textContent;
      });
    }
    tests.hidden = false;
    tests.addEventListener('click', event => {
      const choice = event.target.closest('button');
      if (!choice) return;
      for (const btn of choices) btn.setAttribute('aria-pressed', String(btn === choice));
      response.textContent = choice.dataset.note;
      reset.hidden = false;
      response.scrollIntoView({block:'nearest'});
    });
    finding.addEventListener('toggle', () => {
      reset.hidden = !adjusted() && !finding.open && !response.textContent;
      if (finding.open && !item.hidden) finding.scrollIntoView({block:'nearest'});
    });
    reset.addEventListener('click', () => {
      for (const btn of choices) btn.setAttribute('aria-pressed', 'false');
      response.textContent = '';
      finding.open = false;
      if (dial) {
        dial.value = dial.defaultValue;
        dial.dispatchEvent(new Event('input'));
      }
      reset.hidden = true;
      show(true);
    });
  }
  gallery.classList.add('ready');
  window.addEventListener('hashchange', () => {
    if (!location.hash || links.some(a => a.hash === location.hash)) show(true);
  });
  show(false);
})();

