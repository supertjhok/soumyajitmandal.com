(() => {
  const picker = document.querySelector('.yearPicker');
  const chart = picker.querySelector('.careerChart');
  const range = document.querySelector('#year-range');
  const select = document.querySelector('#year-select');
  const earlier = document.querySelector('#earlier');
  const later = document.querySelector('#later');
  const start = Number(range.min), end = Number(range.max);
  const years = [...document.querySelectorAll('.yearEntry')];
  function show(year, update = true) {
    if (!Number.isInteger(year) || year < start || year > end) year = end;
    const active = document.getElementById('y'+year);
    for (const entry of years) entry.hidden = entry !== active;
    select.value = range.value = year;
    earlier.disabled = year === start;
    later.disabled = year === end;
    chart.style.setProperty('--cursor',((year-start+0.5)/(end-start+1)*100)+'%');
    document.querySelector('#year-status').textContent = year+' · '+active.querySelector('h2').textContent;
    if (update) history.replaceState(null,'','#y'+year);
  }
  function readHash() {
    const year = Number(location.hash.slice(2));
    show(year,false);
  }
  select.addEventListener('change', () => show(Number(select.value)));
  range.addEventListener('input', () => show(range.valueAsNumber));
  earlier.onclick = () => show(Number(select.value)-1);
  later.onclick = () => show(Number(select.value)+1);
  picker.querySelectorAll('[data-jump]').forEach(btn => btn.onclick = () => show(Number(btn.dataset.jump)));
  window.addEventListener('hashchange',readHash);
  window.addEventListener('pageshow',readHash);
  picker.hidden = false;
  readHash();
})();

