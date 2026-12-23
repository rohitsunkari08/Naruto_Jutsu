import json,numpy as np
from types import SimpleNamespace as Obj
from extract_landmarks import features
rng=np.random.default_rng(34)
rows=[]
for i in range(32):
 h=[[dict(x=x,y=y,z=z) for x,y,z in rng.random((21,3))] for _ in range(i%2+1)]
 w,b=(1280,720) if i%4<2 else (720,1280)
 y=features(Obj(hand_landmarks=[[Obj(**p) for p in hand] for hand in h]),w,b)
 rows.append([h,w,b,y.tolist()])
json.dump(rows,open('research/features.json','w'))
