import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, numpy as np
plt.rcParams['font.family']='DejaVu Sans'
def G(name,lines,xl,yl,xmax,ymax,xt,yt,size=(4.2,3.0),labels=True,hl=None):
    f,ax=plt.subplots(figsize=size,dpi=200)
    ax.set_xlim(0,xmax); ax.set_ylim(0,ymax)
    ax.set_xticks(np.arange(0,xmax+1e-9,xt)); ax.set_yticks(np.arange(0,ymax+1e-9,yt))
    ax.grid(True,color='#CBD5E1',lw=0.7)
    for s in ['top','right']: ax.spines[s].set_visible(False)
    ax.set_xlabel(xl,fontsize=11,loc='right'); ax.set_ylabel(yl,fontsize=11,loc='top',rotation=0,labelpad=-10)
    ax.yaxis.set_label_coords(0.0,1.04)
    for xs,ys,c,lab in lines:
        ax.plot(xs,ys,color=c,lw=2.6)
        if labels and lab: ax.text(xs[-1],ys[-1],' '+lab,color=c,fontsize=12,fontweight='bold',va='center')
    if hl: hl(ax)
    f.tight_layout(); f.savefig(f'img/{name}.png',facecolor='white'); plt.close(f)
B,R,Gn='#2563EB','#DC2626','#16A34A'
G('st_13',[([0,6],[0,36],R,'1'),([0,10],[0,30],B,'2'),([0,2,4,6],[0,8,8,20],Gn,'3')],'t, с','s, м',10,40,1,5)
G('st_14',[([0,30],[0,300],B,'1'),([0,30],[300,150],R,'2')],'t, с','x, м',30,300,5,50,
  hl=lambda ax:(ax.plot([20],[200],'ko',ms=6),ax.plot([20,20],[0,200],'k:',lw=1),ax.plot([0,20],[200,200],'k:',lw=1)))
G('st_16',[([0,10],[0,80],R,'A'),([0,10],[0,30],B,'B')],'t, с','s, м',10,90,1,10)
G('vt_14',[([0,8],[4,4],B,'')],'t, с','υ, м/с',8,6,1,1,
  hl=lambda ax:(ax.fill_between([0,8],0,4,color='#93C5FD',alpha=0.6),ax.text(4,2,'s = υ·t',ha='center',fontsize=13,fontweight='bold')))
print('ok')
G('st_15',[([0,2,4,6],[0,10,10,20],B,'')],'t, с','s, м',7,25,1,5,size=(3.6,2.4))
