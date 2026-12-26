// Simulated tuning, measured NMR comparison and a review exercise.
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const signed=x=>(x>0?'+':'')+x;
  let pending, log, best, timer, refined;
  function probe(x){
    const peak=Math.exp(-0.5*((x-Number($('drift').value))/6)**2);
    const background=$('leak').checked?1.35*Math.exp(-0.5*((x+20)/4)**2):0;
    const raw=peak+background;
    return {x,raw,background,net:raw-background};
  }
  function draw(){
    const svg=$('sweep'), px=x=>50+(x+40)*6.55, py=y=>235-y*135;
    let html='';
    for(let i=0;i<=3;i++){
      const y=py(i/2);
      html+='<path d="M50 '+y+'h524"/><text x="28" y="'+(y+5)+'">'+(i/2)+'</text>';
    }
    for(let x=-40;x<=40;x+=10){
      html+='<path d="M'+px(x)+' 32V235"/><text x="'+px(x)+'" y="256">'+signed(x)+'</text>';
    }
    html+='<text x="312" y="278">Frequency offset (kHz)</text><text x="110" y="17">Relative amplitude</text>';
    for(const type of ['raw','background','net']){
      let path='';
      for(let x=-40;x<=40;x+=.25)path+=(x===-40?'M':'L')+px(x)+' '+py(probe(x)[type]);
      html+='<path class="'+type+'" d="'+path+'"/>';
    }
    const key=$('objective').value;
    for(const row of log){
      html+='<circle cx="'+px(row.x)+'" cy="'+py(row[key])+'" r="4" />';
    }
    if(best){
      html+='<circle class="leader" cx="'+px(best.x)+'" cy="'+py(best[key])+'" r="9"/>';
    }
    svg.innerHTML=html;
    svg.setAttribute('aria-label','Simulated sample, background and difference versus frequency. Target '+signed(Number($('drift').value))+' kHz. '+(best?'Best probe '+signed(best.x)+' kHz.':'No probes yet.'));
    $('probes').textContent=log.length;
    $('best').textContent=best?signed(best.x)+' kHz':'—';
    $('error').textContent=best?Math.abs(best.x-Number($('drift').value))+' kHz':'—';
    $('step').disabled=Boolean(timer)||!pending.length;
    $('run').textContent=timer?'Pause':!pending.length?'Run again':log.length?'Resume':'Run search';
  }
  function stop(){clearInterval(timer);timer=null}
  function reset(){
    stop();
    pending=Array.from({length:9},(_,i)=>10*i-40);
    log=[];best=null;refined=false;
    $('shift').textContent=signed(Number($('drift').value))+' kHz';
    $('samples').replaceChildren();
    $('stage').textContent='Before the first probe';
    $('explain').textContent='The lines show the simulated response. The controller sees only its probes. The ring marks the best one so far.';
    draw();
  }
  function step(){
    if(!pending.length)return;
    const next=probe(pending.shift()),key=$('objective').value;
    log.push(next);
    if(!best || next[key]>best[key])best=next;
    const row=$('samples').insertRow();
    for(const n of [log.length,signed(next.x),next.raw.toFixed(4),next.background.toFixed(4),next.net.toFixed(4)])row.insertCell().textContent=n;
    if(!pending.length&&!refined){
      refined=true;
      for(let x=best.x-5;x<=best.x+5;x++)
        if(x>=-40&&x<=40&&!log.some(r=>r.x===x))pending.push(x);
    }
    if(pending.length){
      $('stage').textContent=refined?'Fine search · 1 kHz steps':'Coarse search · 10 kHz steps';
      $('explain').textContent=refined?'The controller is testing frequencies near its strongest coarse reading.':'Each dot marks a measurement. The controller keeps the strongest reading so far.';
    }else{
      stop();
      const hit=best.x===Number($('drift').value);
      $('stage').textContent=hit?'Resonance found':'Locked onto interference';
      $('explain').textContent=!hit?'The strongest reading is also present in the empty control. Select “Sample minus empty” and run again.':
        !$('leak').checked?'With the interference off, the two search rules agree. Add interference to challenge the controller.':
        'Subtracting the empty control removed the interfering peak. The controller recovered the resonance at '+signed(best.x)+' kHz.';
    }
    draw();
  }
  $('run').onclick=()=>{
    if(timer){stop();draw();return}
    if(!pending.length)reset();
    timer=setInterval(step,215);
    step();
  };
  $('step').onclick=step;
  $('restart').onclick=()=>{
    $('drift').value='18';$('objective').value='raw';$('leak').checked=true;reset();
  };
  for(const id of ['drift','leak','objective'])$(id).addEventListener('input',reset);
  window.addEventListener('pagehide',()=>{stop();draw()});
  reset();

  function compare(cycled){
    $('single').setAttribute('aria-pressed',String(!cycled));
    $('cycled').setAttribute('aria-pressed',String(cycled));
    const max=cycled?20:200;
    $('mid').textContent=max/2;
    $('max').textContent=max+' mV';
    function mark(key,lo,hi){
      $(key+'V').textContent=(lo===hi?lo:lo+'–'+hi)+' mV';
      const bar=$(key+'Bar');
      bar.style.left=100*lo/max+'%';
      bar.style.width=100*(hi-lo)/max+'%';
    }
    if(cycled){mark('water',13,13);mark('empty',5,9)}
    else{mark('water',89,103);mark('empty',174,184)}
    $('observed').textContent=cycled?'Scale expanded 10×. The water signal decayed, while the residual in the empty control stayed flat.':'The larger raw voltage came from the empty probe.';
  }
  $('single').onclick=()=>compare(false);
  $('cycled').onclick=()=>compare(true);
  const replies={
    pass:'A completed job can still return a failed test. Ten fits missed the linearity criterion.',
    fail:'That matches the report. The worker returned a failed engineering check. The next step is to inspect the ten failed fits.',
    crash:'A crash would have interrupted the job. This run finished and reported an engineering failure.'
  };
  const choices=document.querySelectorAll('[data-pick]');
  for(const choice of choices)choice.onclick=()=>{
    for(const b of choices)b.setAttribute('aria-pressed',String(b===choice));
    $('answer').textContent=replies[choice.dataset.pick];
  };
})();
