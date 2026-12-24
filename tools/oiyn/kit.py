import bpy,sys,math,os
import numpy as np
from mathutils import Vector,Matrix,Euler
SHOT,OUT,W,H,SPP,FR=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),sys.argv[6]
HERE=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;D=bpy.data
S.render.engine='CYCLES';c=S.cycles;c.samples=SPP;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.adaptive_threshold=.06;c.max_bounces=3;c.diffuse_bounces=2;c.glossy_bounces=2;c.transmission_bounces=2;c.sample_clamp_indirect=4;c.caustics_reflective=c.caustics_refractive=False
R=S.render;R.resolution_x,R.resolution_y,R.resolution_percentage=W,H,100;R.use_persistent_data=True;R.fps=24;R.use_motion_blur=True;c.denoising_quality='BALANCED';c.use_light_tree=False;c.tile_size=4096;R.motion_blur_shutter=.5;R.image_settings.file_format='PNG'
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
sm=lambda a,b,x:(lambda u:u*u*(3-2*u))(min(1,max(0,(x-a)/(b-a))));lerp=lambda a,b,k:a+(b-a)*k
def mat(n,col=(.8,.8,.8),rough=.5,**k):
    m=D.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    return m,b
def new(n,d,p=None):
    o=D.objects.new(n,d);S.collection.objects.link(o);o.parent=p;return o
def mesh(n,v,f,m,smooth=False,p=None):
    me=D.meshes.new(n);me.from_pydata(v,[],f);me.materials.append(m)
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return new(n,me,p)
CUBE=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
def boxes(n,L,m,bev=0,p=None):
    v,f=[],[]
    for (x,y,z),(a,b,h),r in L:
        k=len(v);cs,sn=math.cos(r),math.sin(r)
        for i in(-.5,.5):
            for j in(-.5,.5):
                for l in(-.5,.5):v.append((x+a*i*cs-b*j*sn,y+a*i*sn+b*j*cs,z+h*l))
        f+=[tuple(k+q for q in t) for t in CUBE]
    o=mesh(n,v,f,m,False,p)
    if bev:
        q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=4
        o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def img(m,b,path=None,im=None,emit=False):
    t=m.node_tree;n=t.nodes.new('ShaderNodeTexImage');n.image=im or D.images.load(path);n.extension='EXTEND'
    t.links.new(n.outputs[0],b.inputs['Emission Color' if emit else 'Base Color']);return n
def quad(n,w,h,m,p=None):
    o=mesh(n,[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],m,p=p);u=o.data.uv_layers.new()
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]):u.data[i].uv=q
    return o
def area(n,loc,at,size,pw,col,sy=None):
    l=D.lights.new(n,'AREA');l.size=size;l.energy=pw;l.color=col
    if sy:l.shape='RECTANGLE';l.size_y=sy
    o=new(n,l);o.location=loc;o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
# ---- алма
rg=np.random.default_rng(5);TW,TH=2048,1024
def pn(sx,sy):
    fx=np.fft.fftfreq(TW)[None];fy=np.fft.fftfreq(TH)[:,None];q=np.fft.ifft2(np.fft.fft2(rg.standard_normal((TH,TW)))*np.exp(-2*(np.pi**2)*((fx*sx)**2+(fy*sy)**2))).real;return q/q.std()
V=np.linspace(0,1,TH)[:,None];st=.45*pn(4,70)+.35*pn(2,30)+.6*pn(26,34);big=pn(120,90)
a=np.clip(.5+.16*st+.28*big,0,1)[...,None];red=np.array([.50,.008,.010])*(1-a)+np.array([.74,.05,.022])*a
yl=np.array([.72,.42,.07]);y=np.clip((V-.86)*9+.22*st*np.clip((V-.6)*3,0,1)+.12*big,0,1);y=np.maximum(y,np.clip((.10-V)*9+.15*st,0,1))
y=np.maximum(y,.16*np.clip(st-1.1,0,1))[...,None];col=red*(1-y)+yl*y
dots=np.zeros((TH,TW));yy=(np.arccos(1-2*rg.random(900)*.98-.01)/np.pi*TH).astype(int);xx=rg.integers(0,TW,900)
YY,XX=np.mgrid[-4:5,-9:10]
for yy_,xx_ in zip(yy,xx):
    s=1/max(.25,math.sin(yy_/TH*math.pi));k=.35+.65*rg.random();dots[(yy_+YY)%TH,(xx_+XX)%TW]=np.maximum(dots[(yy_+YY)%TH,(xx_+XX)%TW],k*np.exp(-(YY**2+(XX/s)**2)/2.2))
col=col*(1-.7*dots[...,None])+np.array([.9,.66,.42])*.7*dots[...,None]
im=D.images.new('skin',TW,TH,float_buffer=True);im.colorspace_settings.name='Linear Rec.709' if 'Linear Rec.709' in [i.name for i in bpy.types.ColorManagedInputColorspaceSettings.bl_rna.properties['name'].enum_items] else im.colorspace_settings.name
im.pixels.foreach_set(np.concatenate([col,np.ones((TH,TW,1))],2).astype('f').ravel());im.update()
AR=.38;nu,nv=160,110;v,f,uv=[],[],[]
def prof(k,th):
    ph=k*math.pi;s=math.sin(ph);co=-math.cos(ph);r=AR*s**.93*(1+.075*co);z=AR*.93*co;q=r/AR
    if co>0:z-=AR*.34*math.exp(-(q/.27)**2)
    else:z+=AR*.2*math.exp(-(q/.24)**2)
    lob=math.cos(5*th+.4);z+=AR*.022*lob*(math.exp(-((q-.42)/.2)**2))*(1 if co<0 else .7);r*=1+.012*lob+.014*math.cos(2*th+1);return r*math.cos(th),r*math.sin(th),z
for j in range(nv+1):
    for i in range(nu+1):v.append(prof(min(max(j/nv,.0005),.9995),i/nu*2*math.pi));uv.append((i/nu,j/nv))
for j in range(nv):
    for i in range(nu):k=j*(nu+1)+i;f.append((k,k+1,k+nu+2,k+nu+1))
am,ab=mat('apple',(.5,.02,.02),.34,Subsurface_Weight=.08,Subsurface_Scale=.05,Coat_Weight=.3,Coat_Roughness=.2,Specular_IOR_Level=.45);img(am,ab,im=im).extension='REPEAT'
t=am.node_tree;nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=26;bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.05;bp.inputs['Distance'].default_value=.02;tc=t.nodes.new('ShaderNodeTexCoord');t.links.new(tc.outputs['Object'],nz.inputs[0]);t.links.new(nz.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],ab.inputs['Normal'])
AP=mesh('apple',v,f,am,True);u=AP.data.uv_layers.new();idx=[l.vertex_index for l in AP.data.loops]
for l,q in zip(u.data,idx):l.uv=uv[q]
sm_,_=mat('stem',(.09,.045,.02),.75);v,f=[],[]
for j in range(13):
    k=j/12;cx=.05*k*k;z=AR*.56+.3*k;r=.017*(1+.5*(k>.85)*(k-.85)/.15*1.2+.35*(1-k)**3)
    for i in range(12):v.append((cx+r*math.cos(i*math.pi/6),.02*k*k+r*math.sin(i*math.pi/6),z))
for j in range(12):
    for i in range(12):f.append((j*12+i,j*12+(i+1)%12,j*12+12+(i+1)%12,j*12+12+i))
f.append(tuple(144+i for i in range(12)));mesh('stem',v,f,sm_,True,AP)
VS=np.array([p.co[:] for p in AP.data.vertices])[::7]
def ground(o=AP):
    m=np.array(o.rotation_euler.to_matrix());return -float((VS@m[2]).min())
def rest(x,y,rot=(.12,.2,.5),z=0):AP.rotation_euler=rot;AP.location=(x,y,z+ground())
def wood(dark=1):
    tm,tb=mat('table',(.2,.12,.07),.42);t=tm.node_tree;N=t.nodes.new;L=t.links.new
    tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.35,7,1);n1=N('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=1.6;n1.inputs['Detail'].default_value=9;n1.inputs['Distortion'].default_value=.5
    m2=N('ShaderNodeMapping');m2.inputs['Scale'].default_value=(1.6,90,1);n2=N('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=1.4;n2.inputs['Detail'].default_value=4;mx=N('ShaderNodeMath');mx.operation='MULTIPLY_ADD';mx.inputs[1].default_value=.38
    cr=N('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.52;e[0].color=(.052,.026,.014,1);e[1].position=.86;e[1].color=(.21,.115,.06,1)
    L(tc.outputs['Object'],mp.inputs[0]);L(tc.outputs['Object'],m2.inputs[0]);L(mp.outputs[0],n1.inputs[0]);L(m2.outputs[0],n2.inputs[0]);L(n2.outputs[0],mx.inputs[0]);L(n1.outputs[0],mx.inputs[2]);L(mx.outputs[0],cr.inputs[0]);L(cr.outputs[0],tb.inputs['Base Color'])
    bp=N('ShaderNodeBump');bp.inputs['Strength'].default_value=.12;bp.inputs['Distance'].default_value=.02;L(n2.outputs[0],bp.inputs['Height']);L(bp.outputs[0],tb.inputs['Normal'])
    for e_ in cr.color_ramp.elements:c_=e_.color;e_.color=(c_[0]*dark,c_[1]*dark,c_[2]*dark,1)
    return tm
def table(dark=1,loc=(0,.4,-.15),size=(15,6.2,.3)):return boxes('table',[(loc,size,0)],wood(dark),.03)
def look(o,p,a):o.location=p;o.rotation_euler=(Vector(a)-Vector(p)).to_track_quat('-Z','Y').to_euler()
def world(col,st):
    w=D.worlds.new('w');S.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(*col,1);b.inputs[1].default_value=st;return b
def spot(n,loc,at,pw,col,deg,soft=.05):
    l=D.lights.new(n,'SPOT');l.energy=pw;l.color=col;l.spot_size=math.radians(deg);l.shadow_soft_size=soft;o=new(n,l);look(o,loc,at);return o
def window(src,at,k=.36,sx=1,sy=1):
    g=new('gobo',None);g.location=src.location.lerp(Vector(at),k);g.rotation_euler=src.rotation_euler;gm=mat('g',(0,0,0),1)[0]
    G=[((0,0,0),(.05,2.3*sy,.02),0),((0,.25*sy,0),(1.7*sx,.05,.02),0)]+[((q*(3+.8*sx),0,0),(6,9,.02),0) for q in(-1,1)]+[((0,q*(3.5+1.1*sy),0),(9,7,.02),0) for q in(-1,1)];o=boxes('gb',G,gm,0,g);o.visible_camera=False
SCR=[]
def scrm(path,st):
    m,b=mat('screen',(.003,.003,.004),.12)
    if path:img(m,b,path,emit=True)
    b.inputs['Emission Strength'].default_value=st if path else 0;return m,b
def laptop(loc,rz,path=None,st=1,tilt=17):
    al=mat('alu',(.42,.43,.45),.34,Metallic=1)[0];bk=mat('key',(.012,.012,.014),.5)[0];gl=mat('bezel',(.004,.004,.005),.09)[0]
    LP=new('lap',None);LP.location=loc;LP.rotation_euler=(0,0,rz)
    boxes('base',[((0,0,.06),(3.1,2.15,.085),0)],al,.035,LP);boxes('pad',[((0,-.68,.1035),(1.15,.68,.004),0)],mat('pad',(.36,.37,.39),.28,Metallic=1)[0],0,LP)
    boxes('keys',[((-1.28+.197*i,.72-.195*j,.108),(.168,.166,.022),0) for j in range(5) for i in range(14)],bk,.01,LP)
    LID=new('lid',None,LP);LID.location=(0,1.06,.1);LID.rotation_euler=(math.radians(90-tilt),0,0)
    boxes('shell',[((0,1.0,-.022),(3.1,2.02,.04),0)],al,.018,LID);q=quad('bez',3.04,1.96,gl,LID);q.location=(0,1.0,.0005)
    m,b=scrm(path,st);q=quad('scr',2.9,1.8125,m,LID);q.location=(0,1.02,.002);SCR.append(('lap',q,2.9,1.8125));return LP,b
def phone(loc,rz,path=None,st=1,tilt=0,name='ph'):
    P=new(name,None);P.location=loc;P.rotation_euler=(tilt,0,rz);w,h=.72,1.48
    def rr(w,h,r,z,n=8):return [(sx*(w/2-r)+r*math.cos(a),sy*(h/2-r)+r*math.sin(a),z) for sx,sy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)) for a in[math.radians(a0+90*i/n) for i in range(n+1)]]
    N=36;v=rr(w-.02,h-.02,.10,0)+rr(w,h,.11,.012)+rr(w,h,.11,.066)+rr(w-.02,h-.02,.10,.078)
    f=[tuple(range(N-1,-1,-1)),tuple(range(3*N,4*N))]+[(j*N+i,j*N+(i+1)%N,j*N+N+(i+1)%N,j*N+N+i) for j in range(3) for i in range(N)]
    o=mesh('body',v,f,mat('pb',(.03,.03,.034),.3,Metallic=.8)[0],False,P);o.data.materials.append(mat('pg',(.004,.004,.005),.07)[0]);o.data.polygons[1].material_index=1
    m,b=scrm(path,st);W_,H_=.66,1.354;vv=rr(W_,H_,.07,.0795);q=mesh('scr',vv,[tuple(range(N))],m,False,P);u=q.data.uv_layers.new()
    for l,vi in zip(u.data,[l.vertex_index for l in q.data.loops]):l.uv=(vv[vi][0]/W_+.5,vv[vi][1]/H_+.5)
    SCR.append((name,q,W_,H_,.0795));return P,b
def panel(loc,w,path=None,st=1,rx=90):
    h=w*9/16;P=new('panel',None);P.location=loc;P.rotation_euler=(math.radians(rx),0,0);boxes('pf',[((0,0,-.3*w/19),(w*1.035,h*1.06,.5*w/19),0)],mat('pf',(.012,.012,.014),.35)[0],.12*w/19,P)
    m,b=scrm(path,st);q=quad('scr',w,h,m,P);q.location=(0,0,.01);SCR.append(('panel',q,w,h));return P,b
def sheet(path,loc,rz,w=2.1,h=2.97,z=.004,rough=.8,p=None):
    m,b=mat('sh',(1,1,1),rough);img(m,b,path);bk=mat('shb',(.8,.78,.74),.85)[0]
    o=boxes('she',[((0,0,0),(w,h,z),0)],bk,0,p);o.location=(loc[0],loc[1],loc[2]+z/2);o.rotation_euler=(0,0,rz);q=quad('shq',w,h,m,o);q.location=(0,0,z/2+.0006);return o
cd=D.cameras.new('c');C=new('c',cd);S.camera=C;cd.sensor_width=36;cd.dof.use_dof=True;FO=new('fo',None);cd.dof.focus_object=FO
def cam(p,a,lens,focus=None,f=2.4):look(C,p,a);cd.lens=lens;FO.location=focus or a;cd.dof.aperture_fstop=f*.42
def corners():
    from bpy_extras.object_utils import world_to_camera_view as wc
    bpy.context.view_layer.update();r={}
    for e in SCR:
        n,q,w,h=e[:4];z=e[4] if len(e)>4 else 0;r[n]=[[ (p:=wc(S,C,q.matrix_world@Vector((x*w/2,y*h/2,z)))).x*W,(1-p.y)*H] for x,y in((-1,1),(1,1),(1,-1),(-1,-1))]
    return r
def shoot(DUR,pose,objs,cuts=()):
    import time,json
    if ':' in FR or '-' in FR:
        a,q=FR.split('-');st=1
        if ':' in q:q,st=q.split(':')
        fr_=list(range(int(a),int(q),int(st)))
    else:fr_=[int(float(x)*24) for x in FR.split(',')]
    co={}
    for fr in fr_:
        o=f'{OUT}_{fr:04d}.png'
        if os.path.exists(o) and '-' in FR:continue
        t=fr/24;nxt=min([c for c in cuts if c>t+1e-6] or [DUR]);OB=[C,FO]+list(objs)
        for ob in OB:ob.animation_data_clear()
        for i,q in((0,t),(1,min(t+1/24,nxt-1e-4))):
            pose(q)
            for ob in OB:ob.keyframe_insert('location',frame=fr+i);ob.keyframe_insert('rotation_euler',frame=fr+i)
        R.motion_blur_position='START';pose(t);S.frame_set(fr);co[fr]=corners();R.filepath=o;T=time.time();bpy.ops.render.render(write_still=True);print('FR',SHOT,fr,round(time.time()-T,1),flush=True)
    json.dump(co,open(f'{OUT}_{fr_[0]}_c.json','w'))
def plate():
    import time,json
    R.use_motion_blur=False;R.filepath=OUT+'.png';json.dump(corners(),open(OUT+'.json','w'));T=time.time();bpy.ops.render.render(write_still=True);print('PL',SHOT,round(time.time()-T,1),flush=True)
