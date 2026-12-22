import json,math,random
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f=TTFont('InterDisplay-Black.otf'); gs=f.getGlyphSet(); cm=f.getBestCmap(); u=f['head'].unitsPerEm; L={}
for ch in 'САБҚТ':
    g=gs[cm[ord(ch)]]; b=BoundsPen(gs); g.draw(b); k=1000/u; p=SVGPathPen(gs,lambda v:str(round(v))); g.draw(TransformPen(p,(k,0,0,-k,0,0))); L[ch]=dict(d=p.getCommands(),w=round(g.width*k),b=[round(v*k) for v in b.bounds])
print({k:(v['w'],v['b']) for k,v in L.items()})
def ridge(y,amp,seed,rough,n=7,peaks=None):
    random.seed(seed); P=[(-60,y)]+[(x,y-h) for x,h in peaks]+[(1340,y)]
    for it in range(n-3):
        Q=[P[0]]
        for a,b in zip(P,P[1:]): d=b[0]-a[0]; Q+=[((a[0]+b[0])/2+random.uniform(-.1,.1)*d,(a[1]+b[1])/2+random.uniform(-rough,rough)*d),b]
        P=Q
    return P
path=lambda P:'M-60 760'+''.join(f'L{x:.0f} {y:.0f}' for x,y in P)+'L1340 760Z'
def shade(P,peaks,y):
    o=''
    for px,h in peaks:
        i=min(range(len(P)),key=lambda i:abs(P[i][0]-px)+abs(P[i][1]-(y-h))); x0,y0=P[i]; side=-1 if px<640 else 1; e=[]; k=i; low=y0
        while 0<=k+side<len(P) and len(e)<60:
            k+=side; q=P[k]
            if q[1]<low-16: break
            low=max(low,q[1]); e.append(q)
        while e and e[-1][1]<max(a[1] for a in e): e.pop()
        if len(e)<2: continue
        random.seed(int(px)); D=max(30,(e[-1][1]-y0)*1.25); n=6; z=[(x0+side*abs(e[-1][0]-x0)*.55*t/n+(random.uniform(-7,7) if t<n else 0)-side*8*(t%2),y0+D*t/n) for t in range(n+1)]
        o+='M'+'L'.join(f'{a:.0f} {b:.0f}' for a,b in z+e[::-1])+'Z'
    return o
pk1=[(60,95),(190,150),(330,105),(455,60),(600,34),(720,40),(850,85),(985,165),(1120,110),(1240,140)]; m1=ridge(505,0,5,.16,7,pk1)
pk2=[(20,70),(150,45),(280,82),(420,40),(560,22),(690,18),(830,46),(960,30),(1090,88),(1230,60)]; m2=ridge(552,0,8,.15,7,pk2)
hill=lambda y,a,ph:'M-60 760'+''.join(f'L{x} {y+a*math.sin(x/260+ph)+a*.4*math.sin(x/97+ph):.0f}' for x in range(-60,1350,20))+'L1340 760Z'
random.seed(2); grass=''.join(f'M{x:.0f} 730q{random.uniform(-3,3):.0f} {-h*.6:.0f} {random.uniform(-9,9):.0f} {-h:.0f}' for x,h in [(random.uniform(-40,1320),random.uniform(22,58)) for _ in range(230)])
stars=''.join(f'M{random.uniform(0,1280):.0f} {random.uniform(0,330):.0f}h.1' for _ in range(90))
json.dump(dict(L=L,m1=path(m1),s1=shade(m1,pk1,505),m2=path(m2),s2=shade(m2,pk2,552),h1=hill(585,12,.6),h2=hill(632,12,2.2),grass=grass,stars=stars),open('d.json','w'),ensure_ascii=False)
