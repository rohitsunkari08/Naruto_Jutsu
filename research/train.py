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
X=[];Y=[];T=[];H=[]
for i,(k,label) in enumerate(csv.reader(open('sample.csv'))):
 if not any(lo<=i%100<=hi for lo,hi in ranges[i//100]):continue
 r=V.get(k)
 X.append([float(r['f'+str(j)]) for j in range(126)] if r else [0]*126)
 Y.append(label if i<600 else 'none')
 T.append(A[k]['group'] in ['session_08','session_11','session_12'])
 H.append(int(r['hands']) if r else 0)
X=np.array(X);Y=np.array(Y);T=np.array(T);H=np.array(H)
def swap(x):
 return np.where((abs(x[:,63:]).sum(1)>0)[:,None],np.roll(x,63,axis=1),x)
def extra(x,mode):
 p=x.reshape(-1,2,21,3)
 if mode=='angles':
  u=np.diff(p[:,:,1:].reshape(-1,2,5,4,3),axis=3);u/=np.maximum(np.linalg.norm(u,axis=-1,keepdims=True),1e-8)
  e=(u[:,:,:,:-1]*u[:,:,:,1:]).sum(-1)
 elif mode=='tips':e=np.linalg.norm(np.diff(p[:,:,4::4],axis=2),axis=-1)
 elif mode=='palm':e=np.cross(p[:,:,5]-p[:,:,0],p[:,:,17]-p[:,:,0])
 else:return x
 return np.c_[x,e.reshape(len(x),-1)]
for mode in ['baseline','forest','strict','angles','tips','palm','swap']:
 ok=H>=(2 if mode=='strict' else 1)
 train=~T&ok
 x=extra(X,mode);a=x[train];b=Y[train]
 if mode=='swap':a=np.vstack([a,swap(a)]);b=np.tile(b,2)
 model=RandomForestClassifier(n_estimators=180,random_state=4) if mode=='forest' else MLPClassifier((96,48),max_iter=400,random_state=4,learning_rate_init=.003)
 model.fit(a,b)
 labels=model.classes_
 prob=model.predict_proba(x)
 if mode=='swap':prob=(prob+model.predict_proba(swap(x)))/2
 pred=labels[prob.argmax(1)].astype('<U10');pred[~ok]='miss'
 print(mode,len(a),T.sum(), 'hand counts',np.bincount(H[T]),'accuracy',np.mean(pred[T]==Y[T]))
 print(classification_report(Y[T],pred[T],labels=labels,zero_division=0))
 print(confusion_matrix(Y[T],pred[T],labels=[*labels,'miss'])[:-1])
 if mode=='baseline':
  json.dump(dict(labels=labels.tolist(),version=1,scale='maxXY',activation='relu',weights=[w.T.round(8).tolist() for w in model.coefs_],bias=[v.round(8).tolist() for v in model.intercepts_]),open('../public/model.json','w'))
  json.dump([[x[i].tolist(),prob[i].tolist()] for i in range(0,len(x),20)],open('parity.json','w'))
