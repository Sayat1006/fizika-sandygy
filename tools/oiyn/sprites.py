# Заттың мөлдір суреті + көлеңкесі: көлеңке = (зат тұрған үстел) / (бос үстел)
import sys,os
import numpy as np
from PIL import Image,ImageFilter
d,out=sys.argv[1:3]
L=lambda p,m:np.asarray(Image.open(p).convert(m)).astype(float)/255
for n in sys.argv[3:]:
    o=L(f'{d}/{n}_obj.png','RGBA');f=L(f'{d}/{n}_full.png','RGB').mean(2);e=L(f'{d}/{n}_empty.png','RGB').mean(2);M=o[...,3];h,w=M.shape
    q=np.clip(1-f/np.maximum(e,.02),0,1);bl=lambda x,r:np.asarray(Image.fromarray((x*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
    W=(M<.02).astype(float);q=bl(q*W,1.6)/np.maximum(bl(W,1.6),.05);q=np.clip((q-.035)/.965,0,.9)
    ed=np.minimum(np.minimum(np.arange(w),np.arange(w)[::-1])[None]/30,np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]/12).clip(0,1);q=q*ed
    A=M+(1-M)*q;c=np.where(A[...,None]>1e-4,o[...,:3]*M[...,None]/np.maximum(A,1e-4)[...,None],0)
    Image.fromarray((np.dstack([c,A])*255).round().clip(0,255).astype('uint8')).save(f'{out}/{n}.webp',quality=92);print(n,q.max().round(2))
