import csv,numpy as np
from scipy.spatial.distance import cdist
from sklearn.metrics import f1_score
from pathlib import Path
import os
os.chdir(Path(__file__).parent)
exec(open('train.py').read().split('for mode in ')[0])
labels=np.unique(Y)
def expand(rows):
 two=rows[np.any(rows[:,63:]!=0,axis=1)]
 if not len(two):return rows
 p=two.reshape(-1,21,3)
 p=p-p[:,:1]
 p/=np.linalg.norm(p[:,:,:2],axis=-1).max(axis=1)[:,None,None]
 return np.vstack((rows,np.pad(p.reshape(-1,63),((0,0),(0,63)))))
for local in [False,True]:
 bank=[];test=[]
 for l in labels:
  idx=np.flatnonzero(T&(Y==l))
  test.extend(idx[len(idx)//2:])
  bank.append(idx[:len(idx)//2][H[idx[:len(idx)//2]]>0] if local else np.flatnonzero((~T)&(Y==l)&(H>0)))
 test=np.array(test)
 for k in (1,3,5):
  scores=[]
  for seed in range(100):
   rng=np.random.default_rng(seed)
   sampled=[X[rng.choice(idx,k,replace=False)] for idx in bank]
   D=np.array([cdist(X[test],a,"sqeuclidean").min(1) for a in sampled]).T
   one=H[test]==1
   D[one]=np.array([cdist(X[test][one],expand(a),"sqeuclidean").min(1) for a in sampled]).T
   pred=labels[D.argmin(1)].astype('<U10');pred[D.min(1)>1.4]='none';pred[H[test]==0]='miss'
   scores.append([np.mean(pred==Y[test]),f1_score(Y[test],pred,labels=labels,average='macro')])
  print('same pool' if local else 'different groups',k,len(test),np.mean(scores,0),np.std(scores,0))
