'use strict';
const el=id=>document.getElementById(id);
const value=id=>el(id).value;
const num=n=>Number(n).toLocaleString('en-US');
const pct=(n,d)=>d?(100*n/d).toFixed(2)+'%':'—';
const delta=(n,k=2)=>(n>0?'+':'')+Number(n).toFixed(k);
const red='#981b39',teal='#087671',slate='#405d68',gold='#b47119';
const set=(id,html)=>{el(id).innerHTML=html};
const options=(id,values)=>set(id,values.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join(''));
const listen=(ids,fn)=>ids.forEach(id=>el(id).addEventListener('change',fn));
const fold=open=>{el('nav').classList.toggle('open',open);el('menu').setAttribute('aria-expanded',String(open));el('menu').textContent=open?'Close ×':'Menu ☰'};
el('menu').onclick=()=>fold(!el('nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))fold(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&el('nav').classList.contains('open')){fold(false);el('menu').focus()}});
const links=[...document.querySelectorAll('nav a')];
function current(){
  const active=links.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<=135).pop();
  links.forEach(a=>a===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
}
window.addEventListener('scroll',current,{passive:true});current();

// Schematic elastic contact. Equal masses exchange normal velocity components.
// The two centers stay at least 60 SVG units apart, touching only at t=.5.
let frame=0;
function draw(t){
  const dx=Math.abs(2*t-1)*155,dy=87*(1-2*t);
  el('ball0').setAttribute('transform','translate('+(230-dx)+' '+(151+dy)+')');
  el('ball1').setAttribute('transform','translate('+(290+dx)+' '+(151-dy)+')');
  el('stamp').textContent='t = '+t.toFixed(2);
  el('time').value=Math.round(1000*t);
  el('pulse').style.opacity=Math.max(0,1-7*Math.abs(t-0.5));
}
function stop(){
  cancelAnimationFrame(frame);frame=0;
  el('play').setAttribute('aria-label','Play trajectory');el('play').textContent='▶';
}
function play(auto=false){
  const base=auto||+value('time')>=999?0:+value('time')/1000;
  const start=performance.now();
  el('play').setAttribute('aria-label','Pause trajectory');el('play').textContent='Ⅱ';
  function tick(now){
    const t=Math.min(auto ? .5 : 1,base+Math.max(0,now-start)/4000);
    draw(t);
    if(t>=(auto ? .5 : 1))stop();else frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
el('play').onclick=()=>frame?stop():play();
el('time').oninput=()=>{stop();draw(+value('time')/1000)};
el('touch').onclick=()=>{stop();draw(.5)};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
draw(.5);if(!reduce.matches&&!location.hash)play(true);
reduce.addEventListener?.('change',()=>{if(reduce.matches)stop()});

const S=window.STUDY;
if(!S){
  document.querySelectorAll('.panel').forEach(node=>node.innerHTML='<p>Chart data could not load. <a href="https://github.com/kauroy1994/imagine-tools/tree/main/docs/replay_results">Open the results on GitHub.</a></p>');
  throw Error('Missing evidence.js');
}
function unpack(name){
  const [header,...rows]=S[name];
  return rows.map(row=>Object.fromEntries(header.map((k,i)=>[k,row[i]])));
}
const qa=unpack('qa'),ci=unpack('qa_intervals'),rec=unpack('recovery'),ri=unpack('recovery_intervals');
const changes=unpack('transitions'),bounds=unpack('sensitivity'),reach=unpack('unique_questions'),paired=unpack('paired');
const one=(rows,filters)=>rows.find(r=>Object.entries(filters).every(([k,v])=>String(r[k])===String(v)));
const domains=['All environments',...S.domains],planners=['GPT-4.1','GPT-4.1 mini','Llama 3.3 70B'];
const gateNames=['Allowed','Withheld'];
const table=(cols,rows)=>'<div class="tablebox" role="region" aria-label="'+cols[0]+' data, scroll horizontally if needed" tabindex="0"><table><thead><tr>'+cols.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const stats=items=>'<div class="stats">'+items.map(([label,n,note])=>'<div>'+label+'<b>'+n+'</b><small>'+note+'</small></div>').join('')+'</div>';
const chart=rows=>'<div class="chart">'+rows.map(([name,n,d,color])=>'<div class="bar"><span>'+name+'</span><div class="track"><i style="width:'+pct(n,d)+';background:'+color+'"></i></div><strong>'+pct(n,d)+'</strong></div>').join('')+'</div>';
function split(rows){
  const n=rows.reduce((a,r)=>a+r[1],0);
  return '<div class="split" aria-hidden="true">'+rows.map(r=>'<i style="width:'+pct(r[1],n)+';background:'+r[2]+'"></i>').join('')+'</div><div class="legend">'+rows.map(([name,v,color])=>'<span><i style="background:'+color+'"></i>'+name+' <b>'+num(v)+'</b> ('+pct(v,n)+')</span>').join('')+'</div>';
}
const names=['Frequency','Direct','ImagineQ','ImagineTool'];
options('domain',S.domains);options('model',planners);options('budget',['Positive budgets','All budgets',...S.budgets.map(k=>'K = '+k)]);
options('gate',gateNames);options('prompt',['All conditions','Baseline','Acquisition','Answering','Both']);
let download;
function policy(){
  const sels=[...el('controls').querySelectorAll('select')];
  const [d,m,b,g,p]=sels.map(s=>s.selectedIndex);
  const rows=S.grid.filter(([di,mi,pi,bi,gi])=>d===di&&m===mi&&g===gi&&(!p||pi===p-1)&&(b===0?bi>0:b===1||bi===b-2));
  const sums=i=>rows.reduce((v,r)=>v+r[i],0);
  const counts=names.map((_,i)=>[0,1,2,3].map(c=>rows.reduce((v,r)=>v+r[5][i][c],0)));
  const n=counts[0].reduce((a,c)=>a+c,0);
  const comps=['ImagineQ − Direct','ImagineTool − ImagineQ'].map((label,j)=>{
    const intv=(!b&&!g&&!p)&&one(paired,{model:S.models[m],domain:S.domains[d],comparison:j?'T-Q':'Q-D'});
    return [label,delta(100*(counts[j+2][0]-counts[j+1][0])/n)+' pp',intv?'95% interval ['+delta(intv.lo_pp)+', '+delta(intv.hi_pp)+']':'Difference in accuracy'];
  });
  set('policyView','<small>'+num(n/rows.length)+' questions × '+rows.length+' settings = '+num(n)+' decisions per policy</small>'+
    chart(names.map((name,i)=>[name,counts[i][0],n,[slate,gold,teal,red][i]]))+
    stats(comps)+table(['Policy','Correct','Wrong','Abstain','Format error'],counts.map((r,i)=>[names[i],...r.map(num)]))+
    '<small>ImagineTool in this selection · '+num(sums(6))+' proposals · '+num(sums(7))+' admitted · '+num(sums(8))+' direct uses. Accuracy counts correct answers over all decisions. Differences are in percentage points (pp).</small>');
  download=['environment,model,guidance,budget,fallback,policy,correct,wrong,abstained,format_error',...names.map((name,i)=>[...([0,1,4,2,3].map(j=>sels[j].selectedOptions[0].text)),name,...counts[i]].join(','))].join('\r\n');
}
el('controls').onchange=policy;el('reset').onclick=()=>{el('controls').reset();policy()};
el('csv').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([download],{type:'text/csv;charset=utf-8'}));a.download='policy-selection.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)};
policy();
set('format',table(['Planner','Contrast','Both valid','Net on valid pairs','Net from format changes','Total net'],S.format.map(r=>[planners[S.models.indexOf(r[0])],r[1]==='T-Q'?'ImagineTool − ImagineQ':'ImagineQ − Direct',...([3,8,9,10].map(i=>num(r[i])))])));
['failedDomain','recDomain','replayDomain'].forEach(id=>options(id,domains));options('failedModel',['All planners',...planners]);options('fallback',gateNames);
const domain=id=>S.domains[+value(id)-1]||'all';
function failure(){
  const d=domain('failedDomain'),m=S.models[+value('failedModel')-1];
  const rows=S.failures.filter(r=>(d==='all'||r[0]===d)&&(!m||r[1]===m));
  const [load,err,mixed,probe,wrong,zero,few]=Array.from({length:7},(_,i)=>rows.reduce((v,r)=>v+r[i+2],0));
  const n=load+err+mixed+probe+wrong+zero+few;
  if(!n)return set('failed','<p>GPT-4.1 mini proposed no new programs. Its admission rate is undefined.</p>');
  set('failed','<small>'+num(n)+' rejected proposals · last attempt</small>'+split([['Insufficient support',zero+few,red],['Wrong answer',probe+wrong,teal],['Execution failure',load+err,slate]])+
    stats([['No validation answers',num(zero),'Another '+few+' answered one or two.'],['Incorrect prediction',num(probe+wrong),num(probe)+' at the probe, '+wrong+' in validation.'],['Implementation errors',num(load+err+mixed),load+' failed to load, '+err+' had only execution errors, '+mixed+' also gave wrong answers.']])+'<small>We count execution failures first, then wrong predictions. Insufficient support describes programs that ran without errors and made no wrong predictions.</small>');
}
listen(['failedDomain','failedModel'],failure);failure();
const recovery=(extra={})=>one(rec,{sample:'rejected',unit:'occurrence',dataset:'all',first:'all',final:'all',proposer:'all',budget:'all',condition:'all',...extra});
function pairing(){
  const dataset=domain('recDomain'),unit=value('unit'),r=recovery({dataset,unit}),j=one(ri,{dataset,unit});
  set('pair','<p>Both constructors attempted the same <b>'+num(r.n)+'</b> '+(unit==='prompt'?'distinct requests. Repeated requests count once.':'proposal occurrences. A request can recur in several plans.')+'</p>'+
    chart([['Codex',r.Codex,r.n,red],['Qwen',r.Qwen,r.n,teal]])+
    stats([['GPT-5.3-Codex',num(r.Codex),'Recovered'],['Qwen3.6-27B',num(r.Qwen),'Recovered'],['Paired difference',delta(j.gap_pp)+' pp','95% interval ['+delta(j.lo)+', '+delta(j.hi)+']']])+
    '<h4>Which requests did they recover together?</h4>'+split([['Codex only',r.Codex_only,red],['Both',r.both,gold],['Qwen only',r.Qwen_only,teal],['Neither',r.neither,slate]])+
    '<small>Recovery requires admission under the original validation rule. The paired difference compares recovery rates on the selected population.</small>');
}
listen(['recDomain','unit'],pairing);pairing();
const causes={check_zero:'No validation answers',probe_wrong:'Incorrect probe answer',probe_error:'Probe error',probe_load:'Load failure',check_wrong:'Incorrect validation answer',check_one_two:'One or two answers',check_error:'Validation error'};
const app=unpack('applicability');
set('conditions','<p>These tables cover all environments and count occurrences. GPT-4.1 mini proposed no tools. The original planners chose different tasks, so comparing their pooled recovery rates mixes environment composition with implementation difficulty.</p>'+
  table(['Original planner','Rejected','Codex recovered','Qwen recovered'],['gpt-4.1','llama-3.3-70b-instruct'].map((proposer,i)=>{const r=recovery({proposer});return [i?'Llama 3.3 70B':'GPT-4.1',num(r.n),num(r.Codex),num(r.Qwen)]}))+
  table(['Final original outcome','Rejected','Codex recovered','Qwen recovered','Codex used','Codex correct'],Object.entries(causes).map(([final,title])=>{const r=recovery({final}),a=one(app,{final,first:'all',model:'Codex',dataset:'all',proposer:'all',attempt:'all',budget:'all'});return [title,...[r.n,r.Codex,r.Qwen,a.used,a.correct_used].map(num)]}))+
  table(['First successful attempt','1','2','3','Uses from attempts 2–3'],['Codex','Qwen'].map((a,i)=>[a,...[1,2,3].map(t=>num(recovery()[a+t])),i?40:192]))+
  '<p>Only unsuccessful attempts received another opportunity. A comparison with retries without feedback would be needed to separate the effects of feedback and further generation.</p>');
set('clev',table(['Constructor','Population','Programs','Silent','Responded','Any wrong answer'],unpack('clevrer').filter(r=>r.question_type==='all'&&r.probe!=='failed_probe').map(r=>[r.model,r.probe==='all'?'All':'Probe passers',r.programs,r.silent,r.any_valid,r.any_wrong])));
const dimensions={proposer:'all',budget:'all',condition:'all'};
const getGate=()=>value('fallback')==='0'?'allowed':'strict';
const scopes=(dataset='all',exposure='all')=>({...dimensions,dataset,exposure,gate:getGate()});
let stage=5;
function replay(){
  const model=value('constructor'),d=domain('replayDomain'),gate=getGate();
  const r=S.funnel.find(a=>a[0]===d&&a[1]===model);
  const labels=['Rejected','Recovered','Applicable','Used','Correct','Net gain'];
  const counts=[...r.slice(2,7),r[gate==='allowed'?7:8]];
  const [n,accepted,valid,used,correct,gain]=counts;
  const qaRows=['original',model].map(arm=>one(qa,{...scopes(d),arm}));
  const x=one(changes,{...scopes(d),arm:model,baseline:'original'});
  const interval=one(ci,{...scopes(d),arm:model,baseline:'original'});
  const desc=[
    'The original planner reserved a position for each proposal. A decision can contain several rejected proposals.',
    'A new implementation passed the original admission rule. '+num(n-accepted)+' proposals remained outside the model.',
    'The program returned an answer of the required type when tested independently. '+num(accepted-valid)+' recovered programs abstained or encountered an error.',
    'The executor used this response as the final answer. Earlier operations took priority over '+num(valid-used)+' applicable responses.',
    num(correct)+' selected answers matched the reference. '+num(used-correct)+' did not.',
    num(x.abstain_to_correct)+' abstentions and '+num(x.wrong_to_correct)+' wrong answers became correct. '+num(x.lost)+' correct answers were lost. '+num(x.abstain_to_wrong)+' abstentions became errors.'
  ];
  set('flow','<small>Select a stage to inspect its meaning. The last column counts additional correct decisions.</small><div class="flow">'+labels.map((label,i)=>'<button data-stage="'+i+'" aria-pressed="'+(stage===i)+'"><i style="--fill:'+([slate,red,red,teal,teal,teal][i])+';--h:'+(130*counts[i]/n)+'px;--w:'+pct(counts[i],n)+'"></i><b>'+num(counts[i])+'</b>'+label+'</button>').join('')+'</div><div class="explain" id="why"></div>'+
    table(['Replay condition','Decisions','Correct','Accuracy','Coverage','Precision'],qaRows.map((a,i)=>[i?model+' replay':'Original ImagineTool',num(a.n),num(a.correct),...['accuracy','coverage','precision'].map(k=>Number(a[k]).toFixed(2)+'%')]))+
    '<p><b>'+delta(interval.net_pp,3)+' percentage points</b> in accuracy · 95% interval ['+delta(interval.lo,3)+', '+delta(interval.hi,3)+']</p><small>Coverage counts any answer. Precision measures correctness among answers. All decisions include the zero-budget control. '+(d==='all'?'Plancraft contributed '+(model==='Codex'?(gate==='allowed'?290:372):(gate==='allowed'?32:40))+' of '+num(gain)+' gains.':'Environment-level contrasts are exploratory.')+'</small>');
  function choose(i){stage=i;el('flow').querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(i===+b.dataset.stage)));set('why','<b>'+labels[i]+' · '+num(counts[i])+'</b> &nbsp; '+desc[i])}
  choose(stage);
  el('flow').querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>choose(+b.dataset.stage));
  effect();
}
function effect(){
  const arm=value('constructor'),gate=getGate(),e=value('scope');
  const dims=scopes('all',e);
  const prev=one(qa,{...dims,arm:'original'}),after=one(qa,{...dims,arm});
  const i=one(ci,{...dims,arm,baseline:'original'});
  const digits=e==='1'?2:3;
  const note=arm+' · Fallback '+(gate==='allowed'?'allowed':'withheld')+' · All environments';
  set('effect','<div class="effect"><span>'+note+'</span><b>'+delta(i.net_pp,digits)+' percentage points</b><span>'+num(after.correct-prev.correct)+' additional correct decisions ÷ '+num(i.n)+' decisions × 100</span><span>'+num(prev.correct)+' → '+num(after.correct)+' correct &nbsp; · &nbsp; 95% interval ['+delta(i.lo,digits)+', '+delta(i.hi,digits)+']</span></div>');
  const c=one(changes,{...scopes(),arm,baseline:'original'}),s=one(bounds,{...scopes(),arm}),q=one(reach,{gate,dataset:'all',metric:'ever_correct',arm});
  set('effects','<p>'+note+'</p>'+stats([['Questions improved',num(c.unique_gained),'At least one setting improved.'],['Ever correct',q.original+' → '+q.after,'Across configurations, '+q.added+' questions gained their first correct answer.'],['Range of net gains',s.worst_net+' to '+s.best_net,gate==='allowed'?s.hosted_rows_reused+' hosted answers potentially affected.':'Hosted responses are withheld.']])+
    '<p>Across configurations, a question can benefit in one setting and already have a correct answer in another. The agent cannot select a configuration using the reference answer.</p>');
}
listen(['constructor','replayDomain','fallback'],replay);el('scope').onchange=effect;replay();
set('cost',table(['Phase','Model','Responses','Input tokens','Output tokens','Length stops','USD'],unpack('historical_costs').map(r=>[r.phase==='pilot'?'Calibration':'8,192 tokens',r.model,...[r.confirmed,r.input_tokens,r.output_tokens,r.length_stop].map(num),'$'+Number(r.confirmed_usd).toFixed(2)])));
const files={recovery:'Paired recovery and controls',recovery_intervals:'Recovery intervals',applicability:'Applicability and direct use',attempt_outcomes:'Attempts and revision',failure_transitions:'Original and reconstructed failures',clevrer:'CLEVRER diagnostic',qa:'Replay scores',qa_intervals:'Paired accuracy intervals',transitions:'Changes in answers',replacement:'Fallback substitutions',unique_questions:'Distinct questions',sensitivity:'Hosted inference bounds',verification:'Format and scoring controls',historical_costs:'Inference costs'};
set('downloads',Object.entries(files).map(([f,n])=>'<a download href="replay_results/'+f+'.csv">'+n+'<span>CSV ↓</span></a>').join(''));
function scrollHints(){
 document.querySelectorAll('.tablebox').forEach(t=>t.classList.toggle('wide',t.scrollWidth>t.clientWidth+2));
}
document.addEventListener('toggle',scrollHints,true);
window.addEventListener('resize',scrollHints);
document.addEventListener('change',scrollHints);
scrollHints();
if(location.hash){const target=el(location.hash.slice(1));if(target)target.scrollIntoView()}
