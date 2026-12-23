from extract_landmarks import *
import multiprocessing as multi,uuid
def start(labels):
    global names
    names=labels
    global engine
    cv2.setNumThreads(1)
    engine=detector()
def process(p):
    raw=p.read_bytes()
    img=cv2.imdecode(np.frombuffer(raw,np.uint8),cv2.IMREAD_COLOR)
    ts=uuid.UUID(p.name.split('_')[1]).time
    head=[p.relative_to('data').as_posix(),ts,hashlib.sha256(raw).hexdigest()]
    try: label,boxes=annotation(p.parent.parent/'labels'/(p.stem+'.txt'),names)
    except ValueError as err:return head+[str(err),'','','','','','']
    a=detect(engine,img)
    b=detect(engine,crop(img,boxes))
    hands=len(a.hand_landmarks)
    vec=features(a,img.shape[1],img.shape[0]).round(6).tolist() if hands else []
    return head+[label,hands,len(b.hand_landmarks),*boxes[0]]+vec
if __name__=='__main__':
    names=dict(enumerate(yaml.safe_load(Path('data/data.yaml').read_text())['names']))
    paths=sorted(Path('data').glob('*/images/*'))
    Path('result').mkdir(exist_ok=True)
    with detector(): pass
    with multi.get_context('spawn').Pool(6,initializer=start,initargs=(names,)) as pool,open('result/raw.csv','w',newline='') as f:
        out=csv.writer(f)
        out.writerow(['path','timestamp','sha','label','full','crop','x1','y1','x2','y2']+['f'+str(i) for i in range(126)])
        for i,row in enumerate(pool.imap(process,paths,chunksize=8)):
            out.writerow(row+['']*(136-len(row)))
            if i%100==0:print(i,flush=True);f.flush()
