(() => {
  const one = selector => document.querySelector(selector);
  const args = new URLSearchParams(location.search);
  const form = one('#find');
  document.addEventListener('keydown',event=>{
    if(event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey ||
       event.target.closest('input,textarea,select,[contenteditable]') || one('dialog[open]')) return;
    event.preventDefault();
    if(form) form.querySelector('input').focus();
    else location.href='search.html';
  });

  const tabs = [...document.querySelectorAll('.choices a')];
  if(tabs.length){
    const choose = () => {
      const selected=tabs.find(a=>a.hash===location.hash) || tabs[0];
      for(const a of tabs){
        const panel=one(a.hash);
        panel.hidden=a!==selected;
        if(panel.hidden) a.removeAttribute('aria-current');
        else a.setAttribute('aria-current','true');
      }
    };
    choose();
    tabs.forEach(a=>a.addEventListener('click',e=>{
      if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      history.replaceState(null,'',a.hash);
      choose();
    }));
    addEventListener('hashchange',choose);
  }

  // Only show the reading controls on a deliberate guided visit.
  const bar=[...document.querySelectorAll('.waypoint')].find(el=>el.dataset.route===args.get('trail'));
  if(bar){
    const id=bar.dataset.target;
    const show=()=>{
      const inPlace=!id || location.hash==='#'+id;
      bar.hidden=!inPlace;
      if(!inPlace) return;
      const target=id ? document.getElementById(id) : null;
      if(one('#viewer')) one('.viewerBar').after(bar);
      else if(!target) one('main').prepend(bar);
      else if(target.classList.contains('exhibit')) target.querySelector('.caseText').prepend(bar);
      else if(target.classList.contains('citation') || target.classList.contains('book')) target.children[1].prepend(bar);
      else target.prepend(bar);
    };
    show();
    addEventListener('hashchange',show);
    if(one('#viewer')) one('#viewer').addEventListener('chipchange',show);
  }

  if(!form) return;
  form.hidden=false;
  const input=form.querySelector('input'), kind=form.querySelector('select'), more=one('#show-more');
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-–_]/g,' ');
  const rows=[...one('.finder ul').children].map(el=>{
    const title=normalize(el.querySelector('span').textContent);
    return {el,title,terms:normalize(el.querySelector('small').textContent+' '+title+' '+el.dataset.terms)};
  });
  input.value=args.get('q') || '';
  if([...kind.options].some(o=>o.value===args.get('section'))) kind.value=args.get('section');
  const batch=24;
  let limit=batch;
  function refresh(){
    const q=normalize(input.value.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i,''));
    const words=q.split(/\s+/);
    const list=one('.finder ul');
    const matches=rows.filter(r=>(!kind.value || r.el.dataset.kind===kind.value) && words.every(w=>r.terms.includes(w)));
    const rank=r=>r.title===q ? 0 : r.title.startsWith(q) ? 1 : r.title.includes(q) ? 2 : 3;
    if(q) matches.sort((a,b)=>rank(a)-rank(b));
    list.replaceChildren(...matches.slice(0,limit).map(r=>r.el));
    more.hidden=matches.length<=limit;
    one('#found').textContent=matches.length ? 'Showing '+list.children.length+' of '+matches.length+(matches.length===1?' result':' results') : 'No matches. Try a surname or choose all sections.';
    const state=new URLSearchParams();
    if(input.value) state.set('q',input.value);
    if(kind.value) state.set('section',kind.value);
    if(location.protocol!=='file:') history.replaceState(null,'', 'search.html'+(state.size?'?'+state:''));
  }
  form.addEventListener('input',()=>{limit=batch;refresh()});
  form.onsubmit=e=>{e.preventDefault();one('.finder li a')?.focus()};
  form.onreset=()=>setTimeout(()=>{limit=batch;refresh();input.focus()});
  more.onclick=()=>{
    const first=limit;
    limit+=batch;
    refresh();
    one('.finder ul').children[first]?.querySelector('a').focus();
  };
  refresh();
  if(!input.value && !kind.value) input.focus({preventScroll:true});
})();

