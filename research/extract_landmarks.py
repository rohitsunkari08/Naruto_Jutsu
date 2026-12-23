"""Audit a YOLOv8 export. Only reviewed photos enter the training CSV."""
import argparse, csv, hashlib, json, math, urllib.request
from collections import Counter, defaultdict
from pathlib import Path
import cv2
import numpy as np
import yaml
import mediapipe as mp
from mediapipe.tasks.python import vision

CORE = 'tiger snake ram boar dog horse'.split()
SIGNS = CORE + 'bird monkey dragon hare ox rat'.split()
LABELS = SIGNS + ['none']
URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
MODEL = Path(__file__).with_name('hand_landmarker.task')

def detector(model=MODEL, threshold=0.4):
    if not model.exists() and model == MODEL:
        data = urllib.request.urlopen(URL, timeout=90).read()
        if hashlib.sha256(data).hexdigest() != 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1':
            raise ValueError('Unexpected model download. Check version.')
        model.write_bytes(data)
    return vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(model)),
        num_hands=2, min_hand_detection_confidence=threshold))

def detect(engine, bgr):
    return engine.detect(mp.Image(image_format=mp.ImageFormat.SRGB,
                                  data=cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)))

def features(result, width, height):
    hands = [np.array([[p.x*width,p.y*height,p.z*width] for p in hand])
             for hand in result.hand_landmarks]
    if len(hands) not in (1,2) or any(h.shape != (21,3) for h in hands):
        raise ValueError('Expected one or two complete hands')
    hands.sort(key=lambda h: h[0,0])
    points = np.stack(hands)
    points -= points[:,0,:].mean(axis=0)
    scale = np.linalg.norm(points[:,:,:2],axis=2).max()
    if not np.isfinite(points).all() or scale < 1e-8:
        raise ValueError('Degenerate landmarks')
    out = np.zeros((2,21,3))
    out[:len(hands)] = points / scale
    return out.ravel()

def annotation(path,names):
    if not path.is_file():
        raise ValueError('missing_label')
    boxes, labels = [], set()
    for line in path.read_text(encoding='utf-8-sig').splitlines():
        if not line.strip():
            continue
        try:
            key,x,y,w,h = line.split()
            label = names[int(key)]
            x,y,w,h = map(float,(x,y,w,h))
            if not (0<=x<=1 and 0<=y<=1 and 0<w<=1 and 0<h<=1):
                raise ValueError
        except (KeyError,ValueError):
            raise ValueError('bad_annotation') from None
        labels.add(label)
        boxes.append((x-w/2,y-h/2,x+w/2,y+h/2))
    if len(labels)!=1:
        raise ValueError('mixed_labels' if labels else 'empty_label')
    label = labels.pop()
    if label not in LABELS:
        raise ValueError('unknown_class')
    return label,boxes

def crop(image,boxes):
    h,w=image.shape[:2]
    left,top=np.min(boxes,axis=0)[:2]
    right,bottom=np.max(boxes,axis=0)[2:]
    dx,dy=.2*(right-left),.2*(bottom-top)
    return image[max(0,int((top-dy)*h)):math.ceil((bottom+dy)*h),
                 max(0,int((left-dx)*w)):math.ceil((right+dx)*w)]

def audit(root,out,model=MODEL,review=None,six=False,strict=False):
    names=yaml.safe_load((root/'data.yaml').read_text(encoding='utf-8'))['names']
    names={int(i):str(n).strip().lower() for i,n in
           (names.items() if isinstance(names,dict) else enumerate(names))}
    names={i:('snake' if n=='serpent' else n) for i,n in names.items()}
    decisions={}
    if review:
        with review.open(encoding='utf-8-sig',newline='') as f:
            for row in csv.DictReader(f):
                if row['path'] in decisions:
                    raise ValueError('Duplicate review path')
                decisions[row['path']]=row
    paths=sorted(p for p in root.rglob('images/*') if p.is_file()
                 and p.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.bmp'})
    if not paths:
        raise ValueError('No images found under images/ directories')
    out.mkdir(parents=True,exist_ok=True)
    stats=defaultdict(Counter)
    reasons=Counter()
    seen={}
    groups={}
    with detector(model) as engine, (out/'audit.csv').open('w',newline='',encoding='utf-8') as log,          (out/'landmarks.csv').open('w',newline='',encoding='utf-8') as dest:
        report=csv.writer(log)
        report.writerow(['path','decision','group','label','full_hands','crop_hands','status'])
        writer=csv.writer(dest)
        writer.writerow(['label','group','hands']+[f'f{i}' for i in range(126)])
        for p in paths:
            key=p.relative_to(root).as_posix()
            entry=decisions.get(key,{})
            action=entry.get('decision','').strip().lower()
            source=p.stem.split('.rf.')[0]
            group=entry.get('group','').strip() or source
            label=full=boxed=''
            try:
                if action=='exclude':
                    raise ValueError('excluded')
                if action not in ('','keep','none'):
                    raise ValueError('invalid_decision')
                if action=='none':
                    label,boxes='none',[]
                else:
                    label,boxes=annotation(p.parent.parent/'labels'/(p.stem+'.txt'),names)
                data=p.read_bytes()
                digest=hashlib.sha256(data).digest()
                image=cv2.imdecode(np.frombuffer(data,np.uint8),cv2.IMREAD_COLOR) if data else None
                if image is None:
                    raise ValueError('unreadable')
                result=detect(engine,image)
                full=len(result.hand_landmarks)
                if boxes:
                    boxed=len(detect(engine,crop(image,boxes)).hand_landmarks)
                counts=stats[label]
                counts['images']+=1
                counts[f'full_{full}']+=1
                if boxes:
                    counts[f'crop_{boxed}']+=1
                if not action:
                    raise ValueError('pending_review')
                if not full or (strict and full!=2):
                    raise ValueError('no_hands' if not full else 'single_hand')
                target='none' if six and label not in CORE else label
                if digest in seen:
                    raise ValueError('duplicate' if seen[digest]==target else 'conflicting_duplicate')
                if source in groups and groups[source]!=group:
                    raise ValueError('group_conflict')
                vector=features(result,image.shape[1],image.shape[0])
                writer.writerow([target,group,full]+vector.round(6).tolist())
                seen[digest]=target
                groups[source]=group
                counts['exported']+=1
                status='exported'
            except (ValueError,OSError,cv2.error) as err:
                status=str(err)
            report.writerow([key,action,group,label,full,boxed,status])
            reasons[status]+=1
    summary={'files':len(paths),'classes':names,'missing_signs':sorted(set(SIGNS)-set(names.values())),
             'status':dict(reasons),'tracking':{s:dict(stats[s]) for s in LABELS}}
    (out/'report.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
    print(json.dumps(summary['status']))
    return summary

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root',type=Path)
    parser.add_argument('--out',type=Path,default=Path('run'))
    parser.add_argument('--model',type=Path,default=MODEL)
    parser.add_argument('--review',type=Path)
    parser.add_argument('--six',action='store_true')
    parser.add_argument('--strict',action='store_true')
    audit(**vars(parser.parse_args()))
