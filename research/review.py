"""Generate a local photo review page next to data.yaml."""
import argparse,csv,json,hashlib
from pathlib import Path
from urllib.parse import quote

def generate(root,audit):
    with audit.open(encoding='utf-8-sig',newline='') as f:
        rows=list(csv.DictReader(f))
    for row in rows:
        path=root/row['path']
        if not path.resolve().is_relative_to(root.resolve()):
            raise ValueError('Image outside dataset')
        row['url']=quote(path.relative_to(root).as_posix())
    if not rows:
        raise ValueError('Empty audit')
    payload=json.dumps(rows).replace('<',r'\u003c')
    key=hashlib.sha256(payload.encode()).hexdigest()[:20]
    page=Path(__file__).with_name('template.html').read_text(encoding='utf-8')
    (root/'review.html').write_text(page.replace('DATAKEY',key).replace('ROWS_JSON',payload),encoding='utf-8')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('root',type=Path)
    p.add_argument('audit',type=Path)
    generate(**vars(p.parse_args()))
