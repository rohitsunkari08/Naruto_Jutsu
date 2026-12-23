import pandas as pd, numpy as np, json
from pathlib import Path
import cv2
from extract_landmarks import CORE
out=Path('result')
d=pd.read_csv(out/'raw.csv').sort_values('timestamp').reset_index(drop=True)
assert len(d)==6142 and d.sha.nunique()==len(d)
d['split']=d.path.str.split('/').str[0]
d['sign']=d.path.str.split('/').str[-1].str.split('_').str[0]
ok=d.full.notna()
assert ok.sum()==6138 and (d.sign[ok]==d.label[ok]).all()
d['gap']=d.timestamp.diff()/1e7
d['group']='session_'+(d.gap.gt(300).cumsum()+1).astype(str).str.zfill(2)
d['burst']='burst_'+(d.gap.gt(1).cumsum()+1).astype(str).str.zfill(3)
prev=None
diff=[]
for path in d.path:
    img=cv2.imread(str(Path('data')/path),cv2.IMREAD_REDUCED_COLOR_8)
    diff.append(np.nan if prev is None else cv2.absdiff(img,prev).mean())
    prev=img
d['difference']=diff
d['similar_neighbor']=(d.sign==d.sign.shift())&(d.gap<.5)&(d.difference<3)
d['sampled']=(d.gap.isna()|(d.gap>1)|(d.difference>20))
d['row']=d.index+1
d['decision']=''
d['status']=np.where(ok,'pending_review','empty_label')
d['full_hands']=d.full.astype('Int64')
d['crop_hands']=d.crop.astype('Int64')
d[['path','decision','group','label','full_hands','crop_hands','status','row','split','burst','gap','difference','similar_neighbor','sampled','sha']].to_csv(out/'audit.csv',index=False,float_format='%.5f')
features=['f'+str(i) for i in range(126)]
v=d[d.full>0].copy()
assert np.isfinite(v[features].values).all()
assert (v.loc[v.full==1,features[63:]]==0).all().all()
v['hands']=v.full.astype(int)
v[['label','group','hands']+features+['row']].to_csv(out/'provisional.csv',index=False,float_format='%.6f')
items=[]
for sign,g in d[ok].groupby('label'):
    counts=[int((g[c]==i).sum()) for c in ['full','crop'] for i in range(3)]
    items.append(dict(sign=sign,core=sign in CORE,n=len(g),sessions=g.group.nunique(),**dict(zip(['zero','one','two','crop0','crop1','crop2'],counts)),rescued=int(((g.full<2)&(g.crop==2)).sum()),lost=int(((g.full==2)&(g.crop<2)).sum())))
t=pd.DataFrame(items)
t['full_pct']=100*t.two/t.n
t['crop_pct']=100*t.crop2/t.n
t=t.sort_values('full_pct',ascending=False)
t.to_csv(out/'signs.csv',index=False,float_format='%.3f')
print(t.round(1).to_string(index=False))
print(t.sum(numeric_only=True))
print('similar, sampled, sessions',d.similar_neighbor.sum(),d.sampled.sum(),d.group.nunique())
print('core',t[t.core].sum(numeric_only=True))
print('zero',len(d[d.full==0]))
print('both missed',len(d[(d.full<2)&(d.crop<2)]))
page=Path('layout.html').read_text(encoding='utf-8').replace('PAYLOAD',t.to_json(orient='records'))
(out/'Seal-Report.html').write_text(page,encoding='utf-8')
