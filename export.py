"""Optional private-to-public export. Never copy raw inputs to the release."""
import argparse, csv, gzip, io, json, sqlite3, zipfile, zlib
from collections import defaultdict
from pathlib import Path

DOMAINS = ['Plancraft','ScienceWorld','CLEVRER','SimPhysQA']
MODELS = ['gpt-4.1','gpt-4.1-mini','llama-3.3-70b']
PROMPTS = ['baseline','prep_context','answer_context','both_context']
BUDGETS = [0,1,2,3,4,6,10]
GATES = ['fallback_allowed','abstain_on_fallback']
BASE = ['frequency','direct','anticipation']

def counts(x):
    if x is None:
        return None
    return [int(bool(x['load_error'])),x['errors'],x['wrong'],x['tested'],x['rows']]

def export(root):
    groups, cases, scores = {}, defaultdict(dict), {}
    with zipfile.ZipFile(root/'results/case_outcomes.zip') as z:
        def rows(name):
            return csv.DictReader(io.TextIOWrapper(z.open(name+'.csv'),encoding='utf-8'))
        for r in rows('cases'):
            d = DOMAINS.index(r['dataset'])
            g = groups.setdefault((d,r['group_id']),len(groups))
            cases[d][r['case_id']] = g
        indexes = {d:{c:i for i,c in enumerate(cs)} for d,cs in cases.items()}
        for r in rows('scores'):
            if r['predictor'] != 'original': continue
            d = DOMAINS.index(r['dataset'])
            m = 2 if 'llama' in r['model'] else int('mini' in r['model'])
            k = (d,m,PROMPTS.index(r['prompt']),BUDGETS.index(int(r['budget'])),GATES.index(r['gate']))
            assert len(r['outcomes']) == len(cases[d])
            scores.setdefault(k,[None,None,None,['?']*len(cases[d])])[BASE.index(r['policy'])] = r['outcomes']
    order=[]
    proposals, programs = [], {}
    for m,model in enumerate(MODELS):
        path = root/'data/runs/imaginetool-matrix-001'/model/'imaginetool.sqlite'
        db = sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True)
        db.row_factory = sqlite3.Row
        for r in db.execute('select dataset,case_id,prompt,budget,gate,outcome from results'):
            d = DOMAINS.index(r['dataset'])
            k = d,m,PROMPTS.index(r['prompt']),BUDGETS.index(r['budget']),GATES.index(r['gate'])
            scores[k][3][indexes[d][r['case_id']]] = r['outcome'][0].upper()
        for r in db.execute("""select g.*, t.details,r.acquired_count,r.eligible_count
            from generated_tools g join traces t on g.trace_id=t.id
            join results r using(dataset,model,prompt,budget,case_id)
            where r.gate='fallback_allowed' order by g.rowid"""):
            d = DOMAINS.index(r['dataset'])
            trace = json.loads(zlib.decompress(r['details']))
            gen, = [a for a in trace['generated'] if a['spec']['name']==r['tool']]
            assert any(q['text'].strip()==gen['question'] and (q.get('new_tool') or {}).get('name')==r['tool'] for q in trace['questions'])
            executed = [v for v in trace.get('result',{}).get('execution_trace',[]) if v.get('operation')=='gen:'+r['tool']]
            if r["accepted"]: assert "result" in trace
            used = any(v.get('used_for_answer') for v in executed)
            attempts = [[counts(a['probe']),counts(a['check'])] for a in gen['attempts']]
            code = gen['attempts'][-1]['code']
            program = programs.setdefault((m,d,code),len(programs))
            proposals.append([d,m,PROMPTS.index(r['prompt']),BUDGETS.index(r['budget']),indexes[d][r['case_id']],
                              program,r['acquired_count'],r['eligible_count'],int(bool(executed)),int(used),r['accepted'],attempts])
        # Preserve first-seen group ordering for bit-for-bit paired resamples.
        o={}
        for label,where in [('positive',"gate='fallback_allowed' and budget>0"),('rejected',"trace_id in (select trace_id from generated_tools where accepted=0)")]:
            for r in db.execute("select dataset,model,prompt,budget,gate,case_id,outcome,group_id from results where "+where):
                d=DOMAINS.index(r['dataset'])
                g=GATES.index(r['gate'])
                i=indexes[d][r['case_id']]
                if label=='rejected' and (scores[d,m,PROMPTS.index(r['prompt']),BUDGETS.index(r['budget']),g][2][i]=='F' or r['outcome']=='format_error'): continue
                a=o.setdefault(label+str(g),{}).setdefault(d,[])
                v=cases[d][r['case_id']]
                if v not in a: a.append(v)
        order.append(o)
        db.close()
    grid = [[*k,*v[:3],''.join(v[3])] for k,v in sorted(scores.items())]
    assert all(set(s)<=set('CWAF') for row in grid for s in row[5:])
    out = dict(order=order,domains=DOMAINS,models=MODELS,prompts=PROMPTS,budgets=BUDGETS,gates=GATES,
               groups=[list(cases[d].values()) for d in range(4)],grid=grid,proposals=proposals)
    payload = json.dumps(out,separators=(',',':')).encode()
    Path('docs/study.json.gz').write_bytes(gzip.compress(payload,mtime=0))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    export(parser.parse_args().root)
