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
from torch import nn
from sklearn.metrics import f1_score
torch.manual_seed(27)
frames=[cv2.imread('../../data/'+p) for p in paths]
boxes=np.array([list(map(float,Path('../../data/'+p.replace('images','labels')[:-3]+'txt').read_text().split()[1:5])) for p in paths])
def inputbatch(fr):
 x=np.stack([cv2.resize(f,(224,224),interpolation=cv2.INTER_LINEAR)[:,:,::-1] for f in fr])
 return torch.tensor(((x/255-[.485,.456,.406])/[.229,.224,.225]).transpose(0,3,1,2),dtype=torch.float32)
def forward(net,ims):
 with torch.no_grad():return torch.cat([net(inputbatch(ims[i:i+32])) for i in range(0,len(ims),32)])
def crops(b,rect=False):
 out=[]
 for im,(x,y,w,h) in zip(frames,b):
  a,d=np.array([w,h] if rect else [max(w,h)]*2)*.61
  l,r,t,z=np.clip(np.round(np.array([x-a,x+a,y-d,y+d])*640),0,640).astype(int)
  out.append(im[t:z,l:r])
 return out
def report(tag,pred):
 print(tag,'acc',round(np.mean(pred==Y[T]),4),'macro',round(f1_score(Y[T],pred,average='macro'),4),'one or zero',np.mean(pred[H[T]<2]==Y[T][H[T]<2]))
 print(classification_report(Y[T],pred,zero_division=0),confusion_matrix(Y[T],pred))
def fit(im):
 x=normalize(forward(m,im).numpy())
 return x,LogisticRegression(C=30,max_iter=500).fit(x[~T],Y[~T])
back=m.features[:9]
feat=forward(back,frames)
print(feat.shape)
head=nn.Sequential(nn.BatchNorm2d(48),nn.Conv2d(48,48,3,padding=1),nn.ReLU(),nn.Dropout2d(.2),nn.Conv2d(48,5,1))
opt=torch.optim.AdamW(head.parameters(),lr=.004)
grid=torch.arange(14)/14+.5/14
dy,dx=torch.meshgrid(grid,grid,indexing='ij')
grid=torch.stack([dx,dy])
b=torch.tensor(boxes,dtype=torch.float32)[:,:,None,None]
delta=b[:,:2]-grid
heat=torch.exp(-delta.square().sum(1)*85)
idx=torch.tensor(np.where(~T)[0])
for epoch in range(18):
 for i in idx[torch.randperm(len(idx))].split(48):
  z=head(feat[i])
  loss=((z[:,0].sigmoid()-heat[i]).square()*(1+8*heat[i])).mean()+((z[:,1:3]-delta[i]*5).abs()*heat[i,None]).mean()*3+((z[:,3:].sigmoid()-b[i,2:]).abs()*heat[i,None]).mean()*5
  opt.zero_grad();loss.backward();opt.step()
head.eval()
with torch.no_grad():
 z=head(feat);a=z[:,0].flatten(1).argmax(1);rows=torch.arange(len(z));q=z[rows,:,a//14,a%14]
 predicted=torch.cat([grid[:,a//14,a%14].T+q[:,1:3]/5,q[:,3:].sigmoid()],1).numpy().clip(.01,.99)
def iou(p,b):
 lo=np.maximum(p[:,:2]-p[:,2:]/2,b[:,:2]-b[:,2:]/2);hi=np.minimum(p[:,:2]+p[:,2:]/2,b[:,:2]+b[:,2:]/2)
 inter=np.maximum(hi-lo,0).prod(1)
 return inter/(p[:,2:].prod(1)+b[:,2:].prod(1)-inter)
v=iou(predicted[T],boxes[T])
print('median IoU',np.median(v),'IoU>=.5',np.mean(v>=.5),'score',np.percentile(q[T,0].sigmoid(),[5,50,95]))
torch.onnx.export(nn.Sequential(back,head).eval(),torch.zeros(1,3,224,224),'../public/locate.onnx',input_names=['image'],output_names=['regions'],opset_version=17)
torch.onnx.export(m,torch.zeros(1,3,224,224),'../public/encode.onnx',input_names=['image'],output_names=['embedding'],opset_version=17)
for tag,im in [('annotated',crops(boxes,True)),('automatic',crops(predicted,True)),('guided',crops([[.5,.56,.46,.46]]*len(paths))),('full',frames)]:
 x,clf=fit(im);report(tag,clf.predict(x[T]))
 np.save('/tmp/'+tag+'.npy',x)
 json.dump(dict(labels=clf.classes_.tolist(),weights=clf.coef_.tolist(),bias=clf.intercept_.tolist()),open('/tmp/'+tag+'.json','w'))
 if tag=='annotated':ref=clf
 if tag=='automatic':report('annotated to automatic',ref.predict(x[T]))
