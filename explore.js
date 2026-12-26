// Offline, analytic Hahn echo. Time arguments at the UI boundary are in ms.
(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const canvas=el('trace');
  const ctx=canvas.getContext('2d');
  const duration=120, offsetHz=200;
  const read=id=>el(id).valueAsNumber;
  function sample(t,{tau,t2,spread,refocus}){
    const d=(refocus && t>tau ? 2*tau-t : t)/1000;
    const envelope=Math.exp(-t/t2-2*(Math.PI*spread*d)**2);
    return [envelope*Math.cos(2*Math.PI*offsetHz*d),envelope];
  }

  function download(name,rows){
    const blob=new Blob([rows.map(row=>row.join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const anchor=document.createElement('a');
    anchor.href=url;
    anchor.download=name+'.csv';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  }

  function settings(){
    return {tau:read('tau'),t2:read('t2'),spread:read('spread'),refocus:el('refocus').checked};
  }
  function render(){
    const params=settings(), {tau,refocus}=params;
    const te=2*tau;
    for(const input of el('controls').querySelectorAll('[type=range]')){
      const label=input.value+' '+input.dataset.unit;
      el(input.id+'-value').textContent=label;
      input.setAttribute('aria-valuetext',label);
    }
    const percent=100*sample(te,params)[1];
    const amount=percent<0.01 ? '<0.01%' : percent.toFixed(2)+'%';
    el('time-label').textContent=refocus?'Echo time':'Time at 2τ';
    el('echo-time').textContent=te+' ms';
    el('amplitude').textContent=amount;
    let hint='Change the frequency spread. The echo width changes. Why does its magnitude at 2τ stay the same?';
    if(!params.spread)hint='All spins now have the same offset. Set the spread to 22 Hz and compare the traces with and without the second pulse.';
    else if(!refocus)hint='Turn the 180° pulse back on. Look for the signal returning at '+te+' ms.';
    else if(percent<1)hint='Most of the signal has relaxed away by '+te+' ms. Increase T₂ or shorten the pulse spacing to recover more of it.';
    else if(params.spread<10)hint='The spins stay in step for longer at this spread. Increase it to 30 Hz to separate the echo from the initial signal.';
    el('hint').textContent=hint;
    canvas.setAttribute('aria-label','Normalized signal from 0 to 120 milliseconds. '+
      (refocus?'Refocusing pulse at '+tau+' ms.':'No refocusing pulse.')+' Magnitude at '+te+' ms is '+amount+'.');
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1;
    if(!w||!h)return;
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
    ctx.scale(canvas.width/w,canvas.height/h);
    const compact=w<460;
    const left=compact?29:38, right=w-13, top=37,bottom=h-37;
    const x=t=>left+(right-left)*t/duration;
    const y=v=>top+(1-v)*(bottom-top)/2;
    const mint='#80eed0', gold='#ffc879',muted='#b6d0d3';
    function line(a,b,c,d,color,pattern=[]){
      ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);
      ctx.strokeStyle=color;ctx.lineWidth=1;ctx.setLineDash(pattern);ctx.stroke();
    }
    function label(text,xx,yy,align='center',color=muted){
      ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(text,xx,yy);
    }
    ctx.font=(compact?'11':'13')+'px Consolas, monospace';
    for(let t=0;t<=duration;t+=5){
      line(x(t),top,x(t),bottom,t%20?'#234254':'#35586a');
      if(t%20===0)label(t,x(t),bottom+15);
    }
    label('Time (ms)',(left+right)/2,h-6);
    for(let j=-4;j<=4;j++){
      const pos=y(j/4);
      line(left,pos,right,pos,j===0?'#7297a3':'#305262');
      if(j%2===0 && (!compact||j%4===0))label(j/4,left-7,pos,'right');
    }
    // Both traces use identical samples, including every whole-ms pulse time.
    const rows=traceRows(params);
    for(const [index,color,dash] of [[1,mint,[]],[2,gold,[5,5]]]){
      ctx.beginPath();ctx.setLineDash(dash);
      ctx.strokeStyle=color;ctx.lineWidth=compact?1.65:2;
      for(const row of rows)ctx.lineTo(x(row[0]),y(row[index]));
      ctx.stroke();
    }
    line(x(0),top-7,x(0),bottom,'#fb9c79');
    label('90°',x(0)-3,15,'left','#fb9c79');
    if(refocus){
      line(x(tau),top-7,x(tau),bottom,'#fb9c79',[4,4]);
      label('180°',x(tau),15,compact&&tau<18?'left':'center','#fb9c79');
    }
    line(x(te),top-7,x(te),bottom,gold,[2,5]);
    label(refocus&&(!compact||tau>=22)?'Echo · 2τ':'2τ',x(te),compact&&tau<18?27:15,compact&&tau<18?'left':'center',gold);
    ctx.beginPath();ctx.arc(x(te),y(percent/100),4,0,2*Math.PI);
    ctx.fillStyle=gold;ctx.fill();
  }
  function traceRows(params){
    return Array.from({length:duration*20+1},(_,i)=>[i/20,...sample(i/20,params)]);
  }
  el('controls').addEventListener('input',render);
  el('controls').addEventListener('reset',()=>requestAnimationFrame(render));
  el('save-trace').addEventListener('click',()=>{
    const p=settings();
    download('spin-echo',[
      ['time_ms','signal','envelope','tau_ms','T2_ms','sigma_Hz','refocusing','offset_Hz'],
      ...traceRows(p).map(row=>[...row,p.tau,p.t2,p.spread,Number(p.refocus),offsetHz])]);
  });
  new ResizeObserver(render).observe(canvas);
  render();

  // Numeric inputs have fixed display units. The calculations below use SI units.
  const gamma=42.577478461; // MHz/T, free proton
  const k=1.380649e-23;
  const forms=[el('larmor'),el('tank'),el('noise')];
  const units=[[1e12,'T'],[1e9,'G'],[1e6,'M'],[1e3,'k'],[1,''],[1e-3,'m'],[1e-6,'µ'],[1e-9,'n'],[1e-12,'p'],[1e-15,'f']];
  function format(value,unit){
    const pair=units.find(([scale])=>value>=scale);
    if(!pair||value>=1e15)return value.toExponential(4)+' '+unit;
    return Number((value/pair[0]).toPrecision(5))+' '+pair[1]+unit;
  }
  const outputRows=new Map();
  function display(form,items){
    const inputs=[...form.querySelectorAll('input')];
    const failed=inputs.find(input=>!input.validity.valid);
    for(const input of inputs)input.setAttribute('aria-invalid',String(!input.validity.valid));
    const warning=form.querySelector('.invalid');
    warning.hidden=!failed;
    warning.textContent=failed?failed.labels[0].firstChild.textContent+' must be between '+failed.min+' and '+failed.max+' '+failed.nextElementSibling.textContent+'.':'';
    for(const [id,value,unit] of items) el(id).textContent=failed?'—':format(value,unit);
    outputRows.set(form,failed?null:[
      ...inputs.map(input=>[form.id,input.id,input.valueAsNumber,input.nextElementSibling.textContent]),
      ...items.map(([key,value,unit])=>[form.id,key,value,unit])]);
  }

  function calculate(){
    const hz=read('freq')*1e6;
    const resonant=1/(2*Math.PI*Math.sqrt(read('inductance')*1e-6*read('capacitance')*1e-12));
    const q=read('quality');
    const density=Math.sqrt(4*k*read('temp')*read('resistance'));
    display(el('larmor'),[['period',1/hz,'s']]);
    display(el('tank'),[['resonance',resonant,'Hz'],['bandwidth',resonant/q,'Hz'],['decay',q*Math.log(100)/(Math.PI*resonant),'s']]);
    display(el('noise'),[['density',density,'V/√Hz'],['rms',density*Math.sqrt(read('bw')*1e3),'V']]);
    el('save-calcs').disabled=forms.some(f=>!outputRows.get(f));
    el('tune').disabled=!outputRows.get(el('larmor'))||!el('inductance').validity.valid;
  }
  function updatePair(id){
    const from=el(id), field=id==='field';
    const other=el(field?'freq':'field');
    if(from.validity.valid){
      const value=field?read(id)*gamma:read(id)/gamma;
      other.value=Math.max(Number(other.min),Math.min(Number(other.max),Number(value.toPrecision(8))));
    }
  }
  for(const form of forms){
    form.addEventListener('submit',e=>e.preventDefault());
    form.addEventListener('input',e=>{
      if(form.id==='larmor')updatePair(e.target.id);
      if(form.id!=='noise')el('tuning').textContent='';
      calculate();
    });
    form.addEventListener('reset',()=>requestAnimationFrame(()=>{
      if(form.id==='larmor')updatePair('field');
      if(form.id!=='noise')el('tuning').textContent='';
      calculate();
    }));
  }
  el('tune').onclick=()=>{
    const c=1e12/((2*Math.PI*read('freq')*1e6)**2 *read('inductance')*1e-6);
    const target=el('capacitance');
    if(c<Number(target.min)||c>Number(target.max)){
      el('tuning').textContent='Capacitance is outside the calculator range. Try a different inductance.';
      return;
    }
    target.value=Number(c.toPrecision(8));
    calculate();
    el('tuning').textContent='Set C to '+target.value+' pF for '+read('inductance')+' µH.';
  };
  el('save-calcs').onclick=()=>download('engineering-calculations',[
    ['calculator','quantity','value','unit'],...forms.flatMap(f=>outputRows.get(f))]);
  updatePair('field');
  calculate();

  const drawers=[...document.querySelectorAll('.drawer')];
  function openDrawer(drawer){
    for(const d of drawers)d.open=d===drawer;
    drawer.querySelector('summary').focus({preventScroll:true});
    drawer.scrollIntoView({block:'center'});
  }
  el('surprise').onclick=()=>{
    const choices=drawers.filter(d=>!d.open);
    const pool=choices.length?choices:drawers;
    openDrawer(pool[Math.floor(Math.random()*pool.length)]);
  };
  function openLinkedDrawer(){
    const target=el(location.hash.slice(1));
    if(drawers.includes(target)) openDrawer(target);
  }
  window.addEventListener('hashchange',openLinkedDrawer);
  openLinkedDrawer();
})();
