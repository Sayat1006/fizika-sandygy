import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, numpy as np
plt.rcParams['font.family']='DejaVu Sans'
f,ax=plt.subplots(figsize=(5.2,2.6),dpi=200); ax.axis('off'); ax.set_aspect('equal')
t=np.linspace(0,1,200); x=t*8; y=1.6*np.sin(np.pi*t)+0.4*np.sin(3*np.pi*t)
ax.plot(x,y,'--',color='#2563EB',lw=2.2); ax.text(3.3,2.15,'траектория, жол s (скаляр)',color='#2563EB',fontsize=10)
ax.annotate('',xy=(8,0),xytext=(0,0),arrowprops=dict(arrowstyle='-|>',color='#DC2626',lw=2.4,mutation_scale=18))
ax.text(4,-0.55,'орын ауыстыру (вектор)',color='#DC2626',fontsize=10,ha='center')
for (px,l) in [(0,'A'),(8,'B')]: ax.plot(px,0,'ko',ms=6); ax.text(px,0.25,l,fontsize=13,fontweight='bold',ha='center')
ax.set_xlim(-0.6,8.6); ax.set_ylim(-0.9,2.5)
f.savefig('img/path.png',bbox_inches='tight',facecolor='white')
