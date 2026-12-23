from playwright.sync_api import sync_playwright
import csv,base64,sys
from pathlib import Path
from json import load
root=Path(sys.argv[1] if len(sys.argv)>1 else '..')
audit=list(csv.DictReader(open('research/audit.csv')))
imgs={}
for sign in ['snake','horse','tiger','ram','boar','dog','monkey']:
 candidates=[x for x in audit if x['label']==sign and x['full_hands']=='2']
 img=root/'data'/candidates[len(candidates)//2]['path']
 imgs['none' if sign=='monkey' else sign]='data:image/jpeg;base64,'+base64.b64encode(img.read_bytes()).decode()
with sync_playwright() as api:
 b=api.chromium.launch(args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--no-zygote','--single-process'])
 p=b.new_page(viewport=dict(width=780,height=650))
 p.on('pageerror',lambda e:print('ERROR',e))
 p.on('console',lambda e:print(e.text) if 'paper' in e.text.lower() else None)
 p.goto('http://127.0.0.1:8304/')
 p.evaluate("""async images=>{window.sign='snake';const c=document.createElement('canvas');c.width=c.height=640;for(const [k,src] of Object.entries(images)){const im=new Image();im.src=src;await im.decode();images[k]=im}setInterval(()=>c.getContext('2d').drawImage(images[sign],0,0),40);navigator.mediaDevices.getUserMedia=async()=>window.stream=c.captureStream(24)}""",imgs)
 def click(s):p.get_by_text(s,exact=True).first.click()
 p.select_option('.mode select','landmarks')
 click('Practice')
 p.wait_for_timeout(1600)
 for sign in imgs:
  p.evaluate('s=>window.sign=s',sign);p.select_option('select',sign);click('Teach 3s')
  p.wait_for_timeout(4800)
  print(sign,p.locator('.panel small').last.inner_text(),p.locator('.panel strong').inner_text())
 click('← Exit')
 click('Enter the dojo →')
 for sign in ['snake','horse','tiger','none','ram','snake','tiger']:
  p.evaluate('s=>window.sign=s',sign);p.wait_for_timeout(1400 if sign!='none' else 3000)
  print(sign,p.locator('.panel').inner_text())
  if sign=='tiger':p.screenshot(path='cast'+str(p.evaluate('performance.now()'))+'.jpg')
 click('← Exit')
 print(p.locator('footer').inner_text())
 b.close()
