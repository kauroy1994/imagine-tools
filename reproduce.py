"""Python 3.10+, standard library. Run from the repository root."""
import argparse, csv, gzip, json
from collections import Counter, defaultdict
from pathlib import Path

def classify(attempt):
    probe,check = attempt
    assert bool(check) == (not any(probe[:3]))
    load,errors,wrong,n,rows = check or probe
    assert 0 <= wrong <= n <= rows
    if load: return 'load'
    if errors: return 'mixed' if wrong else 'error'
    if wrong: return 'validation_wrong' if check else 'probe_wrong'
    return 'pass' if n >= 3 else ('few' if n else 'zero')

def broad(reason):
    if reason in ('load','mixed','error'): return 'execution'
    if reason in ('few','zero'): return 'coverage'
    return 'pass' if reason=='pass' else 'wrong'

def interval(blocks, draws, offset):
    # Ratio of sums. Resample whole groups within domains, retaining all their rows.
    state=29
    for _ in range(offset*draws): state=(1664525*state+1013904223) % 2**32
    vals=[]
    for _ in range(draws):
        diff=n=0
        for groups in blocks:
            for _ in groups:
                state=(1664525*state+1013904223) % 2**32
                k,v=groups[(state*len(groups))//2**32]
                n+=k
                diff+=v
        vals.append(100*diff/n)
    vals.sort()
    return [round(vals[max(0,int(draws*p)-1)],3) for p in (.025,.975)]

def save(name,rows):
    with open('out/'+name+'.csv','w',newline='') as f:
        csv.writer(f).writerows(rows)

def run(draws):
    data=json.loads(gzip.decompress(Path('docs/study.json.gz').read_bytes()))
    D,M,P,B,G=(data[k] for k in ['domains','models','prompts','budgets','gates'])
    groups=data['groups']
    assert [len(v) for v in groups]==[496,194,200,100]
    assert [len(set(v)) for v in groups]==[324,100,100,50]
    Path('out').mkdir(exist_ok=True)
    grid={(d,m,p,b,g):s for d,m,p,b,g,*s in data['grid']}
    assert len(grid)==672
    assert all(len(s)==len(groups[d]) and set(s)<=set('CWAF') for (d,*_),ss in grid.items() for s in ss)
    assert sum(len(s) for ss in grid.values() for s in ss)==665280
    reasons=defaultdict(Counter)
    retry=Counter()
    uses=Counter()
    rejected=set()
    code={}
    calls=Counter()
    usecases=set()
    records=[]
    for d,m,p,b,i,program,added,eligible,ran,used,passed,attempts in data['proposals']:
        key=d,m,p,b,i
        first,last=map(classify,[attempts[0],attempts[-1]])
        assert int(last=='pass')==passed and used<=ran<=passed
        assert all(classify(a)!='pass' for a in attempts[:-1])
        reasons[d,m][last]+=1
        retry[m,broad(first),broad(last)]+=1
        if passed:
            uses[len(attempts)]+=1
            calls['executed']+=ran
            calls['direct']+=used
            if used:
                usecases.add((d,i))
                for g,expected in enumerate(['C','A']):
                    s=grid[d,m,p,b,g]
                    assert s[2][i]==expected and s[3][i]=='C'
        else:
            assert len(attempts)==3
            code[program]=broad(last)
            rejected.add(key)
            calls['silent']+=all(classify(a)=='zero' and not a[0][3] for a in attempts)
            calls['both_zero']+=last=='zero' and not attempts[-1][0][3]
        records.append([D[d],M[m],P[p],B[b],i,program,first,last,len(attempts),ran,used])
    assert len(records)==3158 and len(rejected)==2926
    assert uses=={1:20,2:6,3:4} and len(usecases)==2
    assert calls==dict(executed=22,direct=4,silent=950,both_zero=1698)
    totals=sum(reasons.values(),Counter())
    assert totals==dict(load=52,error=358,mixed=53,probe_wrong=903,validation_wrong=17,zero=1730,few=15) | {"pass":30}
    assert len(code)==1667 and Counter(code.values())['coverage']==863
    save('proposals',[['domain','model','prompt','budget','case','program','first','final','attempts','executed','direct']]+records)
    save('revisions',[['model','first','final','n']]+[[M[m],a,b,v] for (m,a,b),v in sorted(retry.items())])
    names=['frequency','direct','imagineQ','imagineTool']
    table=[['domain','model','instruction','budget','gate','policy','correct','wrong','abstained','format']]
    agg=defaultdict(lambda:[0]*5)
    samples=defaultdict(lambda:defaultdict(lambda:defaultdict(lambda:[0,0])))
    for (d,m,p,b,g),ss in grid.items():
        for method,s in enumerate(ss):
            table.append([D[d],M[m],P[p],B[b],G[g],names[method]]+[s.count(x) for x in 'CWAF'])
        for i,v in enumerate(zip(*ss)):
            for scope in ['full']+(['positive'] if b else [])+(['all_valid'] if b and 'F' not in v else []):
                a=agg[d,m,g,scope]
                a[0]+=1
                for j,x in enumerate(v): a[1+j]+=x=='C'
            def pair(label,domain,x,y):
                a=samples[m,g,label,domain][d][groups[d][i]]
                a[0]+=1
                a[1]+=int(v[y]=='C')-int(v[x]=='C')
            if b and not g:
                pair('Q-D',D[d],1,2)
                pair('T-Q',D[d],2,3)
            if (d,m,p,b,i) in rejected and 'F' not in v[2:]:
                pair('rejected T-Q','pooled',2,3)
    save('settings',table)
    save('accuracy',[['domain','model','gate','scope','n']+names]+[[D[d],M[m],G[g],k,a[0]]+[round(100*x/a[0],4) for x in a[1:]] for (d,m,g,k),a in sorted(agg.items())])
    ci=[['model','gate','comparison','domain','n','net_correct','delta_pp','lo_pp','hi_pp']]
    for (m,g,label,domain),by_domain in sorted(samples.items()):
        spec=data['order'][m]
        if domain=='pooled':
            order=spec['rejected'+str(g)]
            offset=sum(len(v) for v in spec['rejected0'].values()) if g else 0
        else:
            full=spec['positive0']
            key=str(D.index(domain))
            order={key:full[key]}
            offset=sum(len(full[k]) for k in list(full)[:list(full).index(key)])
        blocks=[[by_domain[int(d)][i] for i in ids] for d,ids in order.items()]
        n,diff=map(sum,zip(*(x for block in blocks for x in block)))
        ci.append([M[m],G[g],label,domain,n,diff,round(100*diff/n,3)]+(interval(blocks,draws,offset) if draws else ['','']))
        if domain=='pooled': assert (n,diff)=={(0,0):(938,-17),(0,1):(938,-22),(2,0):(418,-5),(2,1):(418,-16)}[m,g]
    save('paired',ci)
    print('Verified 665,280 scores, 3,158 proposals, 30 admissions and 4 direct uses.')
    print(totals, 'Distinct rejected programs:',Counter(code.values()))
    print('Results in out/. Bootstrap draws per contrast:',draws)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--draws',type=int,default=10000,help='0 skips interval estimation')
    run(parser.parse_args().draws)
