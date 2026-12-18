'use strict';
const el=id=>document.getElementById(id);
const controls=el('controls'), names=['Frequency','Direct','ImagineQ','ImagineTool'];
const fmt=n=>n.toLocaleString('en-US');
let study,download;
function illustrate(contact){
  document.querySelector('.scene').classList.toggle('collision',contact);
  el('contact').setAttribute('aria-pressed',String(contact));
  el('position').setAttribute('aria-pressed',String(!contact));
  el('reason').textContent=contact
    ? 'Imagine a contact test. Check whether the center distance ever falls to or below the sum of the radii. Final positions alone cannot answer this.'
    : 'Use a position readout. Compute the distance between the two centers at the final instant.';
}
el('position').onclick=()=>illustrate(false);
el('contact').onclick=()=>illustrate(true);
function render(){
  if(!study)return;
  const [domain,model,budget,gate,prompt]=[...controls.querySelectorAll('select')].map(s=>s.selectedIndex);
  const rows=study.grid.filter(([d,m,p,b,g])=>d===domain&&m===model&&g===gate&&(!prompt||p===prompt-1)&&(budget===0?b>0:budget===1||b===budget-2));
  const q=study.groups[domain].length, n=q*rows.length;
  const counts=names.map((_,i)=>{
    const total=[0,0,0,0];
    for(const r of rows)for(const x of r[i+5])total['CWAF'.indexOf(x)]++;
    return total;
  });
  el('sample').textContent=fmt(q)+' questions × '+rows.length+(rows.length===1?' setting = ':' settings = ')+fmt(n)+' evaluations per policy';
  el('bars').innerHTML=names.map((name,i)=>{
    const acc=100*counts[i][0]/n;
    return '<div>'+name+'<span><i style="width:'+acc+'%"></i></span><strong>'+acc.toFixed(2)+'%</strong></div>';
  }).join('');
  el('counts').innerHTML=counts.map((a,i)=>'<tr><td>'+names[i]+'</td>'+a.map(v=>'<td>'+fmt(v)+'</td>').join('')+'</tr>').join('');
  const comparisons=['ImagineQ − Direct','ImagineTool − ImagineQ'];
  el('gains').innerHTML=comparisons.map((name,i)=>{
    const gain=100*(counts[i+2][0]-counts[i+1][0])/n;
    return '<div><strong>'+(gain>0?'+':'')+gain.toFixed(2)+' percentage points</strong><span>'+name+'</span></div>';
  }).join('');
  const proposals=study.proposals.filter(([d,m,p,b])=>rows.some(r=>r[0]===d&&r[1]===m&&r[2]===p&&r[3]===b));
  el('contrast').textContent='ImagineTool in this selection — '+fmt(proposals.length)+' tool proposals, '+proposals.filter(a=>a[10]).length+' admitted, '+proposals.filter(a=>a[9]).length+' direct uses.';
  download=['environment,model,guidance,budget,fallback,policy,correct,wrong,abstained,format_error',...names.map((name,i)=>[...Array.from(controls.querySelectorAll('select')).map(s=>s.selectedOptions[0].text).map((v,j,t)=>[t[0],t[1],t[4],t[2],t[3]][j]),name,...counts[i]].join(','))].join('\r\n');
}
controls.onchange=render;
el('reset').onclick=()=>{controls.reset();render()};
el('csv').onclick=()=>{
 const a=document.createElement('a');a.download='imagine-tools-selection.csv';
 a.href=URL.createObjectURL(new Blob([download],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
(async()=>{
 const r=await fetch('study.json.gz');
 if(!r.ok)throw Error('HTTP '+r.status);
 const bytes=new Uint8Array(await r.arrayBuffer());
 const payload=bytes[0]===31?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text():new TextDecoder().decode(bytes);
 study=JSON.parse(payload);render();el('csv').disabled=false;
})().catch(()=>{el('sample').textContent='The explorer could not load. Open the downloadable results in the GitHub repository.'});