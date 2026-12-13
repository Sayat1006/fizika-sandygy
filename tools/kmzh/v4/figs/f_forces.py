import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, FancyArrow
plt.rcParams['font.family']='DejaVu Sans'
f,axs=plt.subplots(1,2,figsize=(6.4,2.0),dpi=200)
def arr(ax,x,y,dx,c,t,ty=0.18):
    ax.annotate('',xy=(x+dx,y),xytext=(x,y),arrowprops=dict(arrowstyle='-|>',color=c,lw=2.4,mutation_scale=16))
    ax.text(x+dx/2,y+ty,t,color=c,ha='center',fontsize=10,fontweight='bold')
for ax,title in zip(axs,['бір бағытта','қарама-қарсы']):
    ax.set_xlim(-3.2,3.2); ax.set_ylim(-1.3,1.1); ax.axis('off'); ax.set_aspect('equal')
    ax.add_patch(Rectangle((-0.35,-0.35),0.7,0.7,fc='#E5E7EB',ec='#374151'))
    ax.text(0,0.85,title,ha='center',fontsize=10)
a,b=axs
arr(a,0.35,0.12,1.2,'#2563EB','F₁'); arr(a,0.35,-0.15,0.8,'#16A34A','F₂',-0.38)
arr(a,-0.1,-0.85,2.0,'#DC2626','R = F₁ + F₂',-0.38)
arr(b,0.35,0,1.6,'#2563EB','F₁'); arr(b,-0.35,0,-1.0,'#16A34A','F₂')
arr(b,-0.1,-0.85,0.6,'#DC2626','R = F₁ − F₂',-0.38)
f.tight_layout(); f.savefig('img/forces_add.png',facecolor='white',bbox_inches='tight'); print('ok')
