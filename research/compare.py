import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np,csv,json
from sklearn.neural_network import MLPClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report,confusion_matrix
from pathlib import Path
os.chdir(Path(__file__).parent)
V={r['row']:r for r in csv.DictReader(open('provisional.csv'))}
A={r['row']:r for r in csv.DictReader(open('audit.csv'))}
# Inclusive thumbnail positions retained in each 10x10 sheet, 0 based
ranges=[[(3,16),(20,96)],[(2,37),(42,97)],[(2,31),(37,97)],[(3,32),(37,76),(81,98)],[(2,32),(37,97)],[(1,30),(37,55),(57,95)],[(2,60),(66,89)],[(1,8),(12,36),(42,97)],[(2,29),(33,97)],[(2,97)],[(2,55),(60,96)],[(2,97)]]
paths=[];X=[];Y=[];T=[];H=[]
for i,(k,label) in enumerate(csv.reader(open('sample.csv'))):
 if not any(lo<=i%100<=hi for lo,hi in ranges[i//100]):continue
 r=V.get(k)
 paths.append(A[k]["path"])
 X.append([float(r['f'+str(j)]) for j in range(126)] if r else [0]*126)
 Y.append(label if i<600 else 'none')
 T.append(A[k]['group'] in ['session_08','session_11','session_12'])
 H.append(int(r['hands']) if r else 0)
X=np.array(X);Y=np.array(Y);T=np.array(T);H=np.array(H)
from sklearn.metrics import f1_score
labels=np.unique(Y)
for tag in ['automatic','guided','full','annotated']:
 x=np.load('/tmp/'+tag+'.npy')
 bank=[];test=[]
 for l in labels:
  idx=np.flatnonzero(T&(Y==l))
  test.extend(idx[len(idx)//2:])
  bank.append(idx[:len(idx)//2])
 test=np.array(test)
 for k in [1,3,5]:
  scores=[]
  for seed in range(100):
   rng=np.random.default_rng(seed)
   sim=np.stack([(x[test]@x[rng.choice(idx,k,replace=False)].T).max(1) for idx in bank],1)
   pred=labels[sim.argmax(1)]
   scores.append([np.mean(pred==Y[test]),f1_score(Y[test],pred,average='macro'),np.mean(pred[H[test]<2]==Y[test][H[test]<2])])
  print(tag,k,np.mean(scores,0),np.std(scores,0))
