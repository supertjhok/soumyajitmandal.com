(() => {
  const get = id => document.getElementById(id);
  const lab = get('pulseLab');
  const runs = JSON.parse(lab.dataset.runs);
  const pick = get('pulsePick'), speed = get('clockRate'), chart = get('pulseChart');
  const colors = ['#b43e1b','#39569c','#006d5d'];
  const names = ['No lead capacitors','First correction','Retuned with TI models'];
  const x = i => 52 + 414*i/229;
  function draw(){
    const s = Number(speed.value), j = +pick.value - 1;
    const traces = runs[s], values = traces.flatMap(t=>t.y);
    const tick = [1,2,4,10,20,40,100].find(v=>v*4>=Math.max(...values) && v*2>=-Math.min(...values));
    const y = v => 123 - 27*v/tick;
    get('clockLabel').textContent = (100000/s)+' ms on the bench';
    get('firingNo').textContent = j+1;
    let svg = '';
    for (let n=-2; n<=4; n++){
      const pos=y(n*tick);
      svg+='<path d="M52 '+pos+'H466" stroke="'+(n?'#dce1db':'#849594')+'"/><text x="44" y="'+(pos+5)+'" text-anchor="end">'+(n>0?'+':'')+n*tick+'</text>';
    }
    for (const i of [0,49,99,149,199,229]){
      svg+='<text x="'+x(i)+'" y="201" text-anchor="middle">'+(i+1)+'</text>';
    }
    svg+='<path d="M'+x(j)+' 8V182" stroke="#25394b" stroke-dasharray="3 3"/>';
    let dots = '', readings = '';
    traces.forEach(({y:errors,cap},k)=>{
      const v = errors[j], color=colors[k];
      const pts=errors.map((a,i)=>x(i).toFixed(2)+','+y(a).toFixed(3)).join(' ');
      svg+='<polyline points="'+pts+'" fill="none" stroke="'+color+'" stroke-width="2.6" stroke-dasharray="'+['none','7 3','2 2'][k]+'"/>';
      dots+='<circle cx="'+x(j)+'" cy="'+y(v)+'" r="4.5" fill="'+color+'" stroke="white" stroke-width="1.3"/>';
      const read = Math.abs(v)<0.0005 ? '≈ 0 ms' : (v>0?'+':'−')+Math.abs(v).toFixed(3)+' ms';
      readings+='<div style="--trace:'+color+'"><strong>'+names[k]+'</strong><small>'+(k?cap:'Feedback capacitors only')+'</small><b>'+read+'</b></div>';
    });
    chart.innerHTML=svg+dots;
    get('pulseValues').innerHTML=readings;
  }
  speed.addEventListener('change', draw);
  pick.addEventListener('input', draw);
  draw();
  lab.hidden=false;
})();
