import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
plt.rcParams['font.family']='DejaVu Sans'
f,ax=plt.subplots(figsize=(5.6,1.9),dpi=200); ax.axis('off')
for y,xs,lab,c in [(1,[0,1.2,2.4,3.6,4.8,6.0],'бірқалыпты: s₁ = s₂ = s₃','#2563EB'),(0,[0,0.3,0.9,1.8,3.0,4.5,6.3],'бірқалыпсыз: s₁ < s₂ < s₃','#DC2626')]:
    ax.plot([-.2,6.6],[y-0.18,y-0.18],color='#9CA3AF',lw=1)
    ax.plot(xs,[y]*len(xs),'o',color=c,ms=8)
    ax.text(6.8,y,lab,va='center',fontsize=10,color=c)
ax.set_xlim(-0.3,11); ax.set_ylim(-0.5,1.5)
ax.text(0,1.35,'тамшылар бірдей уақыт сайын тамады',fontsize=9,color='#374151')
f.savefig('img/drops.png',bbox_inches='tight',facecolor='white')
