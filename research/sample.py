import csv,cv2,numpy as np
a=list(csv.DictReader(open('audit.csv')))
with open('sample.csv','w') as f:
 for n,s in enumerate('tiger snake ram boar dog horse bird monkey dragon hare ox rat'.split()):
  b=[r for r in a if r['label']==s]
  rows=[b[i] for i in np.linspace(0,len(b)-1,100,dtype=int)]
  for r in rows:print(r['row'],s,file=f,sep=',')
  im=np.vstack([np.hstack([cv2.imread('../../data/'+r['path'],cv2.IMREAD_REDUCED_COLOR_8) for r in rows[i:i+10]]) for i in range(0,100,10)])
  cv2.imwrite('sheet-%d.jpg'%n,im)
