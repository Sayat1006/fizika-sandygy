import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
plt.rcParams['font.family']='DejaVu Sans'
L=['ауа','ағаш\n(қарағай)','мұз','су','алюминий','темір','мыс','алтын']; V=[1.29,400,900,1000,2700,7800,8900,19300]
f,ax=plt.subplots(figsize=(5.4,2.8),dpi=200)
b=ax.bar(L,V,color=['#CBD5E1','#D6A56B','#93C5FD','#3B82F6','#9CA3AF','#6B7280','#D97706','#EAB308'])
for r,v in zip(b,V): ax.text(r.get_x()+r.get_width()/2,v+300,f'{v:g}'.replace('.',','),ha='center',fontsize=8)
ax.set_ylabel('ρ, кг/м³'); ax.set_ylim(0,21500); ax.tick_params(axis='x',labelsize=8)
for s in ['top','right']: ax.spines[s].set_visible(False)
f.tight_layout(); f.savefig('img/rho_bar.png',facecolor='white')
