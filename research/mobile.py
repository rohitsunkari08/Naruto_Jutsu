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
import torch,torchvision,cv2
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import normalize
torch.set_num_threads(4)
m=torchvision.models.mobilenet_v3_small()
m.load_state_dict(torch.load('../../small.pth',map_location='cpu',weights_only=True))
m.classifier=torch.nn.Identity()
m.eval()
images=[]
with torch.no_grad():
 for i in range(0,len(paths),32):
  frames=[cv2.resize(cv2.imread('../../data/'+p),(224,224),interpolation=cv2.INTER_AREA)[:,:,::-1] for p in paths[i:i+32]]
  x=(np.stack(frames)/255-[.485,.456,.406])/[.229,.224,.225]
  images.extend(m(torch.Tensor(x.transpose(0,3,1,2))).numpy())
for name,x in [('MobileNetV3',normalize(images)),('hybrid',np.c_[normalize(images),normalize(X)])]:
 model=LogisticRegression(C=30,max_iter=500).fit(x[~T],Y[~T])
 pred=model.predict(x[T])
 print(name,classification_report(Y[T],pred),confusion_matrix(Y[T],pred))
