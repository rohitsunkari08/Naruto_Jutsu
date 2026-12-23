import csv, tempfile, unittest
from pathlib import Path
from types import SimpleNamespace as Obj
from unittest.mock import patch, MagicMock
import cv2
import numpy as np
import extract_landmarks as e
import review

def hand(x,y=.2):
    return [Obj(x=x,y=y+i*.01,z=i*.005) for i in range(21)]
def vector(*hands):
    return e.features(Obj(hand_landmarks=hands),640,480)

class Tests(unittest.TestCase):
    def test_padding(self):
        v=vector(hand(.3))
        self.assertEqual(v.shape,(126,))
        self.assertFalse(v[63:].any())
    def test_order(self):
        a,b=hand(.2),hand(.6)
        np.testing.assert_allclose(vector(a,b),vector(b,a))
    def test_translation(self):
        np.testing.assert_allclose(vector(hand(.2),hand(.6)),vector(hand(.3),hand(.7)),atol=1e-10)
    def test_invalid(self):
        for h in [[],[hand(.3)[:2]],[hand(float('nan'))]]:
            with self.assertRaises(ValueError):
                vector(*h)
    def test_crossing_risk(self):
        a=vector(hand(.4999),hand(.5,.3))
        b=vector(hand(.5001),hand(.5,.3))
        self.assertGreater(abs(a-b).max(),.3)
    def test_labels(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'a.txt'
            for bad in ['','99 .5 .5 1 1','0 .5 .5 0 0','0 .5 .5 1 1\n1 .2 .2 .1 .1']:
                p.write_text(bad)
                with self.assertRaises(ValueError):
                    e.annotation(p,{0:'dog',1:'rat'})
    def test_export(self):
        with tempfile.TemporaryDirectory() as d,patch.object(e,'detector',return_value=MagicMock()),patch.object(e,'detect',return_value=Obj(hand_landmarks=[hand(.2)])):
            root=Path(d)
            (root/'data.yaml').write_text('names: [serpent, bird]')
            for name in ['images','labels']:
                (root/name).mkdir()
            for i in range(5):
                cv2.imwrite(str(root/'images'/f'{i}.rf.a.jpg'),np.full((20,20,3),i*25,np.uint8))
                if i!=2:
                    (root/'labels'/f'{i}.rf.a.txt').write_text(f'{i%2} .5 .5 .8 .8')
            self.assertEqual(e.audit(root,root)['status']['pending_review'],4)
            review.generate(root,root/'audit.csv')
            with (root/'choices.csv').open('w',newline='') as f:
                writer=csv.writer(f)
                writer.writerow(['path','decision','group'])
                for i,a in enumerate(['keep','keep','none','exclude','']):
                    writer.writerow([f'images/{i}.rf.a.jpg',a,'P1'])
            e.audit(root,root,review=root/'choices.csv',six=True)
            with (root/'landmarks.csv').open() as f:
                rows=list(csv.reader(f))
            self.assertEqual([r[0] for r in rows[1:]],['snake','none','none'])
            self.assertTrue(all(len(r)==129 for r in rows))
            self.assertEqual(e.audit(root,root,review=root/'choices.csv',strict=True)['status']['single_hand'],3)
