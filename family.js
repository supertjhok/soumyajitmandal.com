(() => {
  const picker = document.getElementById('person-picker');
  const branches = document.getElementById('branches');
  const people = [...document.querySelectorAll('.person')];
  const links = [...branches.querySelectorAll('a')];
  picker.parentElement.hidden = false;
  // Start with the smaller university branch and the collaborator list in view.
  const groups = [...branches.querySelectorAll('details')];
  groups[1].open = false;
  function selectPerson(move) {
    if (location.hash === '#branches' && people.some(p => p.hidden)) return;
    const person = people.find(p => '#'+p.id === location.hash) || people[0];
    picker.value = person.id;
    people.forEach(p => p.hidden = person !== p);
    links.forEach(a => {
      if (a.hash === '#'+person.id) {
        a.setAttribute('aria-current','location');
        if (!links.some(other => other.hash === a.hash && other.closest('details').open)) a.closest('details').open = true;
      } else a.removeAttribute('aria-current');
    });
    if (move) {
      person.focus({preventScroll:true});
      if (matchMedia('(max-width: 800px)').matches) picker.scrollIntoView({block:'start'});
      else branches.parentElement.scrollIntoView({block:'start'});
    }
  }
  picker.onchange = () => {location.hash = picker.value;};
  for (const person of people) {
    const filters = person.querySelector('.coauthor');
    if (!filters) continue;
    const partner = filters.querySelector('select');
    const jump = filters.querySelector('a');
    const rows = [...person.querySelectorAll('li')];
    filters.hidden = false;
    function refresh() {
      const id = partner.value;
      let count = 0;
      for (const row of rows) {
        row.hidden = !!id && !row.dataset.others.split(' ').includes(id);
        if (!row.hidden) count++;
      }
      jump.hidden = !id;
      jump.href = '#'+id;
      if (id) jump.textContent = 'Visit '+document.getElementById(id).querySelector('h2').textContent+' →';
      person.querySelector('h3 small').textContent = count;
    }
    partner.addEventListener('change',refresh);
    refresh();
  }
  links.forEach(a => a.addEventListener('click', () => {
    if (a.hash === location.hash) selectPerson(true);
  }));
  addEventListener('hashchange',()=>selectPerson(true));
  selectPerson(false);
  document.querySelector('.kin').classList.add('interactive');
})();

