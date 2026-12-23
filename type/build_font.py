"""Build Rohan Hand V9. Run from the project root. No bitmap inputs required."""
from pathlib import Path
import random, string, math
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.basePen import BasePen
from fontTools.svgLib.path import parse_path
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.agl import UV2AGL
from shapely.geometry import LineString
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

paths=dict(line.split(' ',1) for line in Path('type/letters.txt').read_text().splitlines())
class Strokes(BasePen):
    def __init__(self):
        super().__init__(None)
        self.lines=[]
    def _moveTo(self,p): self.lines.append([p])
    def _lineTo(self,p): self.lines[-1].append(p)
    def _curveToOne(self,b,c,d):
        a=self.lines[-1][-1]
        for j in range(1,21):
            t=j/20
            self._lineTo(tuple((1-t)**3*x+3*(1-t)**2*t*y+3*(1-t)*t*t*z+t**3*w for x,y,z,w in zip(a,b,c,d)))
    def _endPath(self): pass

glyphs={}
metrics={}
cmap={32:'space',160:'space'}
for name,advance in [('.notdef',525),('space',362)]:
    glyphs[name]=TTGlyphPen(None).glyph()
    metrics[name]=(advance,0)
from joins import joined
from shapely.geometry import Polygon, Point
joins=joined(paths)
letters=string.ascii_letters+string.digits
runs={ch:[(0,p,1.)] for ch,p in paths.items()}
runs.update(joins)
# Rounded, open initial from the second sample. The capitals in MPAC stay angular.
runs["M.loop"]=[(0,'M4 49 C3 34 0 5 9 5 C16 5 18 22 23 37 C26 25 27 4 35 4 C43 4 42 25 49 48',.96)]
classes=[[] for _ in range(4)]
scale=14.85
def nib(line,weight,phase):
    # A tapered ballpoint. Pressure varies continuously with stroke direction.
    points=[line[0]]
    for x,y in line[1:]:
        u,v=points[-1]
        dist=math.hypot(x-u,y-v)
        if dist<.15: continue
        count=math.ceil(dist/1.8)
        points.extend((u+(x-u)*j/count,v+(y-v)*j/count) for j in range(1,count+1))
    pieces=[]
    for j,p in enumerate(points):
        x,y=p
        prev=points[max(0,j-1)]
        end=points[min(len(points)-1,j+1)]
        theta=math.atan2(end[1]-prev[1],end[0]-prev[0])
        flow=j/(len(points)-1)
        rad=weight*(.84+.19*math.sin(theta+0.32)**2+.052*math.sin(flow*9+phase))
        rad*=1-.17*abs(2*flow-1)**8
        if len(points)<4: rad*=1.3
        disc=Point(p).buffer(rad,quad_segs=5)
        if j: pieces.append(last.union(disc).convex_hull)
        last=disc
    return unary_union(pieces)
for ch,run in runs.items():
    base='_'.join(UV2AGL.get(ord(c),'uni%04X'%ord(c)) for c in ch)
    if ch=='M.loop': base=ch
    if len(ch)==1: cmap[ord(ch)]=base
    variants=4 if ch in letters or ch in joins or ch=='M.loop' else 1
    for i in range(variants):
        name=base+('.v%d'%i if i else '')
        if variants==4: classes[i].append(name)
        r=random.Random('V8-'+ch+str(i))
        shear=[.06,.093,.03,.076][i]+r.uniform(-.008,.008)
        sy=r.uniform(.987,1.018)
        width=.99 if ch=='M.loop' else .86 if ch in string.ascii_uppercase else .88
        sx=width*r.uniform(.975,1.022)
        bow=r.uniform(-.46,.46)
        dy=r.uniform(-.46,.46)
        tilt=r.uniform(-.013,.013)/len(ch)
        pressure=r.uniform(2.01,2.13)
        def shift(x,y):
            # Raise the x-height and shorten descenders while preserving
            # the baseline and cap line. Use the same map for pen joins.
            if ch.islower() or ch=='Sep':
                if y<24: y*=.80
                elif y<=50: y=50-(50-y)*1.185
                else: y=50+(y-50)*.86
            return (sx*x+shear*(50-y)+bow*math.sin(y*.08)+.32*math.cos(.12*x+i),
                    sy*(y-50)+dy+tilt*(x-13)+.30*math.sin(.115*x+i))
        outlines=[]
        for offset,d,factor in run:
            strokes=Strokes()
            if ch=='1' and i in [1,3]: d='M1 13 L10 5 Q10 36 15 48'
            if ch=='M' and i in [1,3]: d='M4 49 C0 23 0 6 6 6 Q8 5 19 38 Q21 44 27 10 C34 -14 39 20 47 48'
            parse_path(d,strokes)
            for line in strokes.lines:
                coords=[shift(x+offset,y) for x,y in line]
                outlines.append(nib(coords,pressure*factor,r.uniform(0,6)))
        shape=unary_union(outlines).buffer(.19).buffer(-.19).simplify(.083)
        left,_,right,_=shape.bounds
        side=3.15 if ch not in 'iljI' else 3.68
        if ch in '.,!?':side=4.3
        w=round((right-left+side*2)*scale)
        if ch.isdigit():
            sx=min(1,33/(right-left))
            side=(39-(right-left)*sx)/2
            w=round(39*scale)
        else: sx=1
        pen=TTGlyphPen(None)
        for poly in getattr(shape,'geoms',[shape]):
            poly=orient(poly,1)
            for ring in [poly.exterior,*poly.interiors]:
                if ring.length<3: continue
                pts=[(round(((x-left)*sx+side)*scale),round(-y*scale)) for x,y in list(ring.coords)[:-1]]
                pen.moveTo(pts[0])
                for pt in pts[1:]: pen.lineTo(pt)
                pen.closePath()
        glyphs[name]=pen.glyph()
        metrics[name]=(w,round(side*scale))
fb=FontBuilder(1000,isTTF=True)
fb.setupGlyphOrder(list(glyphs))
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=925,descent=-370)
fb.setupNameTable(dict(familyName='Rohan Hand V9',styleName='Regular',uniqueFontIdentifier='RohanHandV9-Regular-4.000',fullName='Rohan Hand V9 Regular',psName='RohanHandV9-Regular',version='Version 4.000',designer='Based on Rohan Mistry’s handwriting'))
fb.setupOS2(version=4,sTypoAscender=925,sTypoDescender=-370,sTypoLineGap=0,usWinAscent=1000,usWinDescent=400,sxHeight=455,sCapHeight=720,fsSelection=192)
fb.setupPost()
fb.font['head'].fontRevision=4
# Alternate after previous shapes and vary the start of words by the prior letter.
fea='languagesystem DFLT dflt; languagesystem latn dflt;\n'
for i,group in enumerate(classes): fea+=f"@v{i} = [{' '.join(group)}];\n"
# Use full pen runs before short joins. Alternates then apply to the entire run.
fea+='feature liga {\n'
for seq in sorted(joins,key=len,reverse=True):
    fea+=f"sub {' '.join(seq)} by {'_'.join(seq)};\n"
fea+='} liga;\n'
fea+="feature calt {\nlookup Initial { sub M' i s by M.loop; } Initial;\nlookup Variants {\n"
for i in range(3):
    fea+=f"sub @v{i} @v0' by @v{i+1};\n"
    fea+=f"sub @v{i} space @v0' by @v{(i+1)%3+1};\n"
fea+='} Variants; } calt;\n'
addOpenTypeFeaturesFromString(fb.font,fea)
fb.save('type/RohanHandV9-Regular.ttf')
fb.font.flavor='woff2'
fb.save('src/assets/fonts/rohan.woff2')
