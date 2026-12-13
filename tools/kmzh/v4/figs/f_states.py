import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, numpy as np
from matplotlib.patches import Rectangle, Circle
plt.rcParams['font.family']='DejaVu Sans'
rng=np.random.default_rng(3)
f,axs=plt.subplots(1,3,figsize=(6.4,2.3),dpi=200)
for ax,t in zip(axs,['қатты','сұйық','газ']):
    ax.set_xlim(0,10); ax.set_ylim(-1.6,10); ax.axis('off'); ax.set_aspect('equal')
    ax.add_patch(Rectangle((0,0),10,10,fill=False,ec='#374151',lw=1.5)); ax.text(5,-1.2,t,ha='center',fontsize=12,fontweight='bold')
r=0.55
for i in range(8):
    for j in range(8): axs[0].add_patch(Circle((0.9+i*1.17,0.9+j*1.17),r,fc='#3B82F6',ec='#1E3A8A',lw=0.6))
pts=[]
for j in range(5):
    for i in range(8):
        if rng.random()<0.12: continue
        pts.append(np.array([0.9+i*1.17+rng.uniform(-0.12,0.12)+(0.5 if j%2 else 0)*0.6, 0.8+j*1.12+rng.uniform(-0.1,0.1)]))
for p in pts: axs[1].add_patch(Circle(p,r,fc='#3B82F6',ec='#1E3A8A',lw=0.6))
pts=[]
while len(pts)<10:
    p=rng.uniform([0.8,0.8],[9.2,9.2])
    if all(np.hypot(*(p-q))>2.2 for q in pts): pts.append(p)
for p in pts:
    axs[2].add_patch(Circle(p,r,fc='#3B82F6',ec='#1E3A8A',lw=0.6)); a=rng.uniform(0,6.28)
    axs[2].annotate('',xy=(p[0]+1.4*np.cos(a),p[1]+1.4*np.sin(a)),xytext=p,arrowprops=dict(arrowstyle='->',color='#DC2626',lw=1))
f.tight_layout(); f.savefig('img/states.png',facecolor='white',bbox_inches='tight'); print('ok')
