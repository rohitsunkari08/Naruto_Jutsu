"""Run python research/score.py path-to-export.json for a local report."""
import json,sys,collections,statistics,math
rows=json.load(open(sys.argv[1]))['records']
groups=collections.defaultdict(list)
for r in rows:
 if r['mode']=='test':groups[r['target'],r['personal']].append(r)
for (sign,personal),g in groups.items():
 hits=sum(r['guess']==sign and r['confidence']>=.85 for r in g)
 ms=sorted(r['ms'] for r in g)
 print(sign,'personal' if personal else 'baseline',len(g),'frames',round(100*hits/len(g),1),'% confident matches,',sum(r['hands']==0 for r in g),'missed, median fps',statistics.median(r['fps'] for r in g),'p95 ms',round(ms[math.ceil(.95*len(ms))-1],1))
