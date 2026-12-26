const menu=document.querySelector('.menuButton'), nav=document.querySelector('nav');
function toggleMenu(open) {
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
}
menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && nav.classList.contains('open')){toggleMenu(false);menu.focus()}
});
document.addEventListener('click',event=>{if(!event.target.closest('header'))toggleMenu(false)});
const filters=document.querySelector('.filters');
if(filters){
  const items=[...document.querySelectorAll('[data-item]')], selects=[...filters.querySelectorAll('select')], search=filters.querySelector('input');
  const noun=filters.dataset.noun||'project';
  const plural=noun==='entry'?'entries':'projects';
  const texts=items.map(card=>{
    const related=card.querySelector('.crosslinks');
    const text=related ? card.textContent.replace(related.textContent,'') : card.textContent;
    return (text+' '+(card.dataset.terms||'')).toLowerCase();
  });
  const year=selects.find(s=>s.dataset.filter==='year');
  const selectedYear=new URLSearchParams(location.search).get('year');
  if(year && [...year.options].some(o=>o.value===selectedYear)) year.value=selectedYear;
  const kind=selects.find(s=>s.dataset.filter==='kind');
  const preset=new URLSearchParams(location.search).get('kind');
  if(kind && [...kind.options].some(o=>o.value===preset)) kind.value=preset;
  function refresh(){
    const terms=search.value.toLowerCase().trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//,'').split(/\s+/);
    const chosen=selects.filter(s=>s.value);
    let count=0;
    items.forEach((card,i)=>{
      const matches=chosen.every(s=>{
        const key=s.dataset.filter;
        const value=card.dataset[key];
        return key==='year'||key==='institution'?value.split(' ').includes(s.value):value===s.value;
      });
      card.hidden=!matches||!terms.every(term=>texts[i].includes(term));
      if(!card.hidden) count++;
    });
    document.querySelector('.count').textContent=count? count+' '+(count===1?noun:plural):'No matches. Try a different search or reset the filters.';
  }
  filters.addEventListener('input',refresh);
  filters.querySelector('button').onclick=()=>{selects.forEach(s=>s.value='');search.value='';refresh();search.focus()};
  function showCitation(){
    const target=document.getElementById(location.hash.slice(1));
    if(target?.classList.contains('citation') && target.hidden){
      selects.forEach(s=>s.value='');search.value='';refresh();
      target.scrollIntoView();
    }
  }
  window.addEventListener('hashchange',showCitation);
  window.addEventListener('pageshow',()=>{refresh();showCitation()});
  refresh();
}

// An XY oscilloscope with two sinusoidal inputs and a fixed phase offset.
const plot=document.querySelector('.plot');
if(plot){
  const ratios=[[3,2],[5,4],[1,2],[4,3],[5,2],[3,4],[2,3],[5,3]];
  let position=[...document.querySelectorAll('nav a')].findIndex(a=>a.hasAttribute('aria-current'))-1;
  function drawRatio(){
    const [a,b]=ratios[position];
    const curve=[];
    for(let i=0;i<=720;i++){
      const t=i*Math.PI/360;
      const x=120+99*Math.sin(a*t+Math.PI/(4*b)), y=69-59*Math.sin(b*t);
      curve.push((i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2));
      if(i===46){
        plot.querySelector('.spot').setAttribute('cx',x);
        plot.querySelector('.spot').setAttribute('cy',y);
      }
    }
    plot.querySelector('.trace').setAttribute('d',curve.join(''));
    plot.querySelector('span').textContent='Lissajous '+a+'∶'+b;
    plot.setAttribute('aria-label','Lissajous curve, '+a+' to '+b+'. Change frequency ratio');
  }
  if(position<0) position=0;
  position%=ratios.length;
  plot.addEventListener('click',()=>{position=(position+1)%ratios.length;drawRatio()});
  drawRatio();
  plot.hidden=false;
}
