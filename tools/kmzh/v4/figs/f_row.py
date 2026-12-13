import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import Circle, Rectangle
plt.rcParams['font.family']='DejaVu Sans'
f,ax=plt.subplots(figsize=(6.4,2.2),dpi=200); ax.set_xlim(-0.5,13); ax.set_ylim(-1.6,2.1); ax.axis('off'); ax.set_aspect('equal')
ax.add_patch(Rectangle((0,-1.2),12.2,1.0,fc='#FDE68A',ec='#92400E',lw=1.2))
for i in range(0,121):
    x=i*0.1; h=0.5 if i%10==0 else (0.35 if i%5==0 else 0.2)
    ax.plot([x,x],[-0.2,-0.2-h],color='#78350F',lw=0.6)
    if i%10==0: ax.text(x,-1.0,str(i//10),ha='center',fontsize=7,color='#78350F')
n=10; d=1.0
for i in range(n): ax.add_patch(Circle((i*d+d/2,0.3),d/2*0.98,fc='#60A5FA',ec='#1E3A8A',lw=1))
ax.annotate('',xy=(0,1.3),xytext=(n*d,1.3),arrowprops=dict(arrowstyle='<->',color='#DC2626',lw=1.5))
ax.text(n*d/2,1.5,'L – қатардың ұзындығы,  n = 10',ha='center',fontsize=10,color='#DC2626')
ax.text(11.3,0.3,'d = L / n',fontsize=12,fontweight='bold',va='center')
f.savefig('img/row.png',bbox_inches='tight',facecolor='white'); print('ok')
