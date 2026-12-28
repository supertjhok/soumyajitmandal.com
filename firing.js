(() => {
  const get = id => document.getElementById(id);
  const lab = document.querySelector('.flightLab');
  const {t, traces, noise, power} = JSON.parse(lab.dataset.study);
  const choice = name => lab.querySelector('input[name="'+name+'"]:checked').value;
  const slider = get('eventNo');
  const skew = get('skew');
  const plot = get('driftPlot');
  const fmt = v => Math.abs(v)>=1000 ? (Math.abs(v)/1000).toFixed(2)+' ms' : Math.abs(v).toFixed(1)+' µs';
  const describe = v => Math.abs(v)<.05 ? 'on time' : fmt(v)+(v>0?' late':' early');
  const x = i => 9 + i * 602/229;
  let series, scale, timer;
  const y = e => 92 - 68*e/scale;
  function inspect() {
    const i = +slider.value-1;
    const px=x(i), py=y(series[i]);
    get('cursor').setAttribute('d','M'+px+' 12V172');
    get('dot').setAttribute('cx',px);
    get('dot').setAttribute('cy',py);
    get('readFire').textContent='No. '+(i+1)+' / 230 · '+describe(series[i]);
    slider.setAttribute('aria-valuetext',get('readFire').textContent);
  }
  function stop() {
    clearInterval(timer);
    timer=null;
    get('replay').textContent='▶ Replay';
  }
  function redraw() {
    stop();
    const read=choice('read');
    const n=choice('hz');
    skew.disabled=read!=='ramp';
    if (skew.disabled) skew.checked=false;
    const key=skew.checked?'ramp_10ns_200x':read;
    series=traces[n+'-'+key];
    const e=series[229], hit=Math.abs(e)<=50;
    get('miss').textContent=describe(e);
    get('lock').textContent=hit?'✓ Within 50 µs':'Outside 50 µs';
    get('lock').classList.toggle('hit',hit);
    get('stamp').textContent='Target '+t[229].toFixed(6)+' s  /  Actual '+(t[229]+e/1e6).toFixed(6)+' s';
    scale=Math.max(...series.map(Math.abs));
    const d=series.map((a,i)=>x(i).toFixed(2)+','+y(a).toFixed(2)).join(' ');
    plot.innerHTML=`<path class="ticks" d="${Array.from({length:11},(_,i)=>'M'+(9+i*60.2)+' 12V172').join('')}M9 52H611M9 132H611"/>
      <path class="zeroLine" d="M9 92H611"/>
      <path class="driftFill" d="M9 92L${d}L611 92Z"/>
      <polyline class="driftTrace" points="${d}"/>
      <path id="cursor"/><circle id="dot" r="6"/>
      <text x="9" y="17">+${fmt(scale)}</text>
      <text x="9" y="181">−${fmt(scale)}</text>`;
    const notes={
      hold:'Holding the last reading makes the pilot wait for steps. The 230th command arrives after the 100-second mark. Try predicting part of a step.',
      lead:'The prediction moves the steps forward, but the pilot still sees a staircase. During the final oscillation the firings can fall into step with the clock. Can you get rid of the flat spots?',
      ramp:hit?'You made it. The pilot can see the threshold crossing between ticks. Now delay the ramp by just 10 nanoseconds of bench time. Will you still make it?':'The ramp uses the last measured slope to fill in the gaps. You’re close. Try fitting twice as many updates into the same half-second.',
      ramp_10ns_200x:'That tiny delay moves both reads and their ramps on every cycle. Each ramp still starts at the old value. The pilot sees the error again and again.'
    };
    get('debrief').textContent=notes[key];
    inspect();
  }
  lab.querySelectorAll('input:not([type="range"])').forEach(el=>el.addEventListener('change',redraw));
  slider.addEventListener('input',()=>{stop();inspect()});
  get('lastFire').onclick=()=>{stop();slider.value=230;inspect()};
  get('replay').onclick=()=>{
    if(timer){stop();get('replay').textContent='▶ Resume';return}
    if(+slider.value===230) slider.value=1;
    inspect();
    get('replay').textContent='Ⅱ Pause';
    timer=setInterval(()=>{
      slider.stepUp();inspect();
      if(+slider.value===230)stop();
    },45);
  };
  plot.onclick=ev=>{
    const p=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(plot.getScreenCTM().inverse());
    slider.value=Math.round(1+229*(p.x-9)/602);
    stop();inspect();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  const controls=[...document.querySelectorAll('#sources input')];
  function mix() {
    const rev=get('revision').value;
    const b=noise[rev];
    const v=controls.reduce((s,c)=>s+(c.checked?b[c.value]:0),0);
    const result=Math.sqrt(v+b.core+b.precharge+b.drivers);
    get('cal').textContent= v>0 && v<.0001 ? (Math.sqrt(v)*1e6).toFixed(1)+' pV RMS' : Math.sqrt(v).toFixed(3)+' µV RMS';
    get('whole').textContent=result.toFixed(3)+' µV RMS';
    get('watts').textContent=power[rev].toFixed(2)+' µW';
    get('muteAll').textContent=controls.some(c=>c.checked)?'Mute all three':'Restore all three';
  }
  get('muteAll').onclick=()=>{
    const on=!controls.some(c=>c.checked);
    controls.forEach(c=>c.checked=on);
    mix();
  };
  document.querySelector('.mixer').addEventListener('change',mix);
  redraw();mix();
  lab.hidden=false;
  document.querySelector('.mixer').hidden=false;
})();
