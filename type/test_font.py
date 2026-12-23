from pathlib import Path
import string,uharfbuzz as hb
font=hb.Font(hb.Face(Path("type/RohanHandV9-Regular.ttf").read_bytes()))
def shape(text,liga=True):
    b=hb.Buffer()
    b.add_str(text)
    b.guess_segment_properties()
    hb.shape(font,b,{"liga":liga})
    return [font.get_glyph_name(info.codepoint) for info in b.glyph_infos],sum(p.x_advance for p in b.glyph_positions)/1000
for sample in ['Python 3.13','Education','Software engineer, builder, lifelong learner.', '11111111','AAAAaaaa','Rohan Mistry','mistryrohan222@gmail.com','September 2026 — Present','Software Engineer','Thanks for','Résumé (PDF)','Projects','Reach out','Copy email']:
    print(sample,*shape(sample))
for c in string.ascii_letters+string.digits:assert len(set(shape(4*c,False)[0]))==4
assert len(set(shape('eeeeeeee')[0]))==4
from joins import joined
for group in joined(dict(line.split(' ',1) for line in Path("type/letters.txt").read_text().splitlines())):
    forms=shape(group)[0]
    assert forms==['_'.join(group)],(forms,group)
    assert len(shape(group,False)[0])==len(group)
assert shape("Python")[0][1].startswith("y_t_h") and shape("the")[0][0]=="t_h"
assert shape("Mistry")[0][0]=="M.loop" and shape("MPAC")[0][0]=="M"
print('Passed single-character alternates and connected groups')
from fontTools.ttLib import TTFont
from html.parser import HTMLParser
woff=TTFont('src/assets/fonts/rohan.woff2')
covered=set(woff.getBestCmap())
class Proof(HTMLParser):
    def handle_data(self,text):
        assert all(ord(c) in covered or c.isspace() for c in text),text
path=Path('dist/index.html')
if path.exists():
    Proof().feed(path.read_text().split('<body>')[1].split('<script>')[0])
    print('All website text is covered.')
