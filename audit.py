"""Audit the public evidence and build the offline browser data. Python 3.10+."""
import argparse
import csv
import gzip
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path

from reproduce import classify

ROOT = Path(__file__).resolve().parent
DOC = ROOT / 'docs'
CSV = DOC / 'replay_results'


def read(path):
    with path.open(encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


def select(rows, **fields):
    matches = [r for r in rows if all(r[k] == str(v) for k, v in fields.items())]
    if len(matches) != 1:
        raise ValueError((fields, len(matches)))
    return matches[0]


def check(ok, message):
    if not ok:
        raise ValueError(message)


def save(name, header, rows):
    (ROOT / 'out').mkdir(exist_ok=True)
    with (ROOT / 'out' / (name+'.csv')).open('w', encoding='utf-8', newline='') as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)


def audit(build):
    tables = {p.stem: read(p) for p in sorted(CSV.glob('*.csv'))}
    check(len(tables) == 14, 'Expected 14 replay tables')
    files = [DOC / 'study.json.gz', ROOT / 'results/paired.csv', *sorted(CSV.glob('*.csv'))]
    def digest(p):
        b = p.read_bytes()
        if p.suffix == '.csv':
            b = b.replace(b'\r\n', b'\n')
        return hashlib.sha256(b).hexdigest()
    manifest = {p.relative_to(ROOT).as_posix(): digest(p) for p in files}
    sums = ROOT / 'checksums.json'
    if not build:
        check(manifest == json.loads(sums.read_text()), 'Evidence file mismatch')
    data = json.loads(gzip.decompress(files[0].read_bytes()))
    fields = ['domains', 'models', 'prompts', 'budgets', 'gates']
    domains, models, prompts, budgets, gates = (data[k] for k in fields)
    tally, prop = Counter(), Counter()
    rejected = set()
    failures = defaultdict(Counter)
    for d,m,p,b,i,code,added,eligible,ran,used,passed,attempts in data['proposals']:
        reason = classify(attempts[-1])
        check(passed == (reason == 'pass') and used <= ran <= passed, 'Proposal flags')
        prop[d,m,b,reason] += 1
        tally[d,m,p,b,'n'] += 1
        tally[d,m,p,b,'pass'] += passed
        tally[d,m,p,b,'used'] += used
        if not passed:
            rejected.add((d,m,p,b,i))
            failures[d,m][reason] += 1
    check(len(rejected) == 2926 and sum(prop.values()) == 3158, 'Reservation counts')
    grid, formats, budget, original = [], defaultdict(Counter), defaultdict(Counter), Counter()
    for d,m,p,b,g,*ss in data['grid']:
        counts = [[s.count(c) for c in 'CWAF'] for s in ss]
        grid.append([d,m,p,b,g,counts,*[tally[d,m,p,b,k] for k in ('n','pass','used')]])
        for i, vals in enumerate(zip(*ss)):
            for arm, v in zip(('questions','original'), vals[2:]):
                for exposed in ['all', str(int((d,m,p,b,i) in rejected))]:
                    original[g,arm,exposed,v] += 1
            if g:
                continue
            for pol, v in enumerate(vals):
                budget[b][pol] += v == 'C'
            if not b:
                continue
            for label,x,y in [('Q-D',1,2),('T-Q',2,3)]:
                f = formats[m,label]
                a,z = vals[x],vals[y]
                f['n'] += 1
                if 'F' not in (a,z):
                    f['valid'] += 1
                    f['gain'] += a!='C' and z=='C'
                    f['loss'] += a=='C' and z!='C'
                f['fc'] += a=='F' and z=='C'
                f['cf'] += a=='C' and z=='F'
    check(len(grid)==672 and sum(sum(map(sum,r[5])) for r in grid)==665280,'Policy scores')
    def fmt(m,label):
        f=formats[m,label]
        return [models[m],label,*[f[k] for k in ('n','valid','gain','loss','fc','cf')],
                f['gain']-f['loss'],f['fc']-f['cf'],f['gain']-f['loss']+f['fc']-f['cf']]
    rows=[fmt(m,label) for label in ['Q-D','T-Q'] for m in range(3)]
    check([sum(r[k] for r in rows[3:]) for k in (-3,-2,-1)]==[-166,1180,1014],'Format accounting')
    save('format',['planner','contrast','n','both_valid','gain','loss','F_C','C_F','valid_net','format_net','total_net'],rows)
    save('budgets',['K','frequency','direct','imagineQ','imagineTool','proposals','admitted','uses'],
         [[k,*[budget[b][i] for i in range(4)],*[sum(r[j] for r in grid if r[3]==b and r[4]==0) for j in (6,7,8)]]
          for b,k in enumerate(budgets)])
    keys=['load','error','mixed','probe_wrong','validation_wrong','zero','few']
    frows=[[domains[d],models[m],*[counts[k] for k in keys]] for (d,m),counts in sorted(failures.items())]
    save('failures',['domain','planner',*keys],frows)
    for r in tables['recovery']:
        q,c,both,qo,co,ne,n=map(int,[r[k] for k in ['Qwen','Codex','both','Qwen_only','Codex_only','neither','n']])
        check((q,c,n)==(both+qo,both+co,both+qo+co+ne),'Paired recovery')
        for a in ['Codex','Qwen']:
            check(sum(int(r[a+str(i)]) for i in (1,2,3))==int(r[a]),'Attempts')
    def rec(domain='all',unit='occurrence',sample='rejected',last='all'):
        return select(tables['recovery'],sample=sample,unit=unit,dataset=domain,proposer='all',
                      first='all',final=last,budget='all',condition='all')
    def qa(gate,arm,domain='all',exposure='all'):
        return select(tables['qa'],gate=gate,arm=arm,dataset=domain,proposer='all',budget='all',condition='all',exposure=exposure)
    for g,gate in enumerate(('allowed','strict')):
        for arm in ('questions','original'):
            for e in ('all','0','1'):
                r=qa(gate,arm,exposure=e)
                check([original[g,arm,e,v] for v in 'CWAF']==[int(r[k]) for k in ['correct','wrong','abstained','format']], 'Original QA')
    for r in tables['qa']:
        check(sum(int(r[k]) for k in ['correct','wrong','abstained','format'])==int(r['n']),'QA total')
    for r in tables['transitions']:
        dims={k:r[k] for k in ('dataset','proposer','budget','condition','exposure','gate')}
        start,end=[select(tables['qa'],**dims,arm=r[k]) for k in ['baseline','arm']]
        check(int(end['correct'])-int(start['correct'])==int(r['net'])==int(r['gained'])-int(r['lost']), 'Transition')
    for r in tables['verification']:
        check(sum(int(r[x+'_'+y]) for x in 'CWAF' for y in 'CWAF')==int(r['n']),'Matrix total')
        check(sum(int(r['C_'+x]) for x in 'CWAF')==int(r['before']) and
              sum(int(r[x+'_C']) for x in 'CWAF')==int(r['after']),'Matrix margins')
    for r in tables['sensitivity']:
        check(int(r['worst_net'])<=int(r['frozen_net'])<=int(r['best_net']) and
              int(r['best_net'])-int(r['worst_net'])==(int(r['hosted_rows_reused']) if r['gate']=='allowed' else 0),'Hosted bounds')
    funnel=[]
    for domain in ['all',*domains]:
        for a in ['Codex','Qwen']:
            n=int(rec(domain)['n'])
            accepted=int(rec(domain)[a])
            app=[r for r in tables['applicability'] if r['dataset']==domain and r['model']==a and
                 all(r[k]=='all' for k in ('first','final','budget','attempt','proposer'))]
            check(len(app)==int(accepted>0),'Expected applicability row')
            valid,used,correct=[int(app[0][k]) if app else 0 for k in ['valid','used','correct_used']]
            check(not app or int(app[0]['accepted'])==accepted,'Recovered count')
            net=[int(qa(g,a,domain)['correct'])-int(qa(g,'original',domain)['correct']) for g in ['allowed','strict']]
            check(0<=net[0]<=net[1]==correct<=used<=valid<=accepted<=n,'Replay stages')
            if domain!='all':
                check(n==sum(sum(v.values()) for (d,m),v in failures.items() if domains[d]==domain),'Rejected by domain')
            t=[r for r in tables['failure_transitions'] if r['model']==a and domain in ('all',r['dataset'])]
            check(sum(int(r['n']) for r in t)==n and sum(int(r['n']) for r in t if r['reconstruction_last']=='accepted')==accepted,'Final outcomes')
            funnel.append([domain,a,n,accepted,valid,used,correct,*net])
    check(funnel[:2]==[['all','Codex',3128,1412,682,432,428,318,428],['all','Qwen',3128,106,62,54,54,36,54]],'Main replay')
    save('downstream',['domain','constructor','rejected','recovered','applicable','used','correct_used','gain_allowed','gain_strict'],funnel)
    for a,allowed,strict in [('Codex',318,428),('Qwen',36,54)]:
        for gate,delta in [('allowed',allowed),('strict',strict)]:
            for e,n in [('all',83160),('1',2926),('0',80234)]:
                x,y=[qa(gate,arm,exposure=e) for arm in ['original',a]]
                check(int(x['n'])==int(y['n'])==n and int(y['correct'])-int(x['correct'])==(delta if e!='0' else 0),'Exposure')
        outcomes=[r for r in tables['replacement'] if r['arm']==a]
        check(sum(int(r['n']) for r in outcomes if r['replayed']=='C' and r['original']!='C')==allowed,'Replacement')
    check([int(rec(unit='prompt')[k]) for k in ['n','Codex','Qwen']]==[1356,667,47],'Distinct requests')
    check([int(rec(sample='controls')[k]) for k in ['n','Codex','Qwen']]==[30,28,8],'Controls')
    check(int(rec(last='check_zero')['Codex'])==732,'No validation answers')
    for r in tables['clevrer']:
        if r['probe']=='passed_probe':
            check(int(r['clean_ge3'])==0,'CLEVRER')
    def pack(rows):
        return [list(rows[0])]+[[int(v) if v.isdigit() else v for v in row.values()] for row in rows]
    bundle={k:data[k] for k in fields}
    bundle.update(grid=grid,format=rows,failures=frows,funnel=funnel,paired=pack(read(files[1])))
    for key in ['qa','qa_intervals','transitions','unique_questions','sensitivity','recovery','recovery_intervals',
                'applicability','clevrer','historical_costs','verification']:
        bundle[key]=pack(tables[key])
    site='window.STUDY='+json.dumps(bundle,separators=(',',':'))+';\n'
    target=DOC/'evidence.js'
    if build:
        target.write_text(site,encoding='utf8',newline='\n')
        sums.write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf8',newline='\n')
    else:
        check(target.read_text(encoding='utf8')==site,'Website data out of date')
    print('Verified 665,280 policy scores and 14 replay tables. Codex +318, Qwen +36 with fallback.')
    print('See out/{budgets,format,failures,downstream}.csv')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--build',action='store_true',help='Maintainers only. Refresh checksums and website after reviewing inputs.')
    audit(parser.parse_args().build)
