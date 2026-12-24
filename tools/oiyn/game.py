exec(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'kit.py')).read())
AP.hide_render=True
for o in AP.children:o.hide_render=True
CX,DD,HC,PW,PX,PZ=5.0,26.0,6.5,19.6,1.0,2.1
u=.1 # 1 м
def cylm(n,prof,m,p=None,N=64,ax='z'):
    v,f=[],[]
    for r,z in prof:
        for i in range(N):
            a=i/N*2*math.pi;q=(r*math.cos(a),r*math.sin(a),z);v.append(q if ax=='z' else (q[2],q[0],q[1]) if ax=='x' else (q[0],q[2],q[1]))
    for j in range(len(prof)-1):
        for i in range(N):f.append((j*N+i,j*N+(i+1)%N,j*N+N+(i+1)%N,j*N+N+i))
    f+=[tuple(range(N-1,-1,-1)),tuple((len(prof)-1)*N+i for i in range(N))]
    o=mesh(n,v,f,m,True,p);w=o.modifiers.new('e','EDGE_SPLIT');w.split_angle=math.radians(38);return o
def torus(n,R_,r,m,p=None):
    A,B=96,20;v=[((R_+r*math.cos(b))*math.cos(a),r*math.sin(b),(R_+r*math.cos(b))*math.sin(a)) for a in[i/A*2*math.pi for i in range(A)] for b in[j/B*2*math.pi for j in range(B)]]
    return mesh(n,v,[(i*B+j,i*B+(j+1)%B,((i+1)%A)*B+(j+1)%B,((i+1)%A)*B+j) for i in range(A) for j in range(B)],m,True,p)
def text(s,loc,size,m,rx,p=None):
    c_=D.curves.new('t','FONT');c_.body=s;c_.size=size;c_.align_x='CENTER';c_.align_y='CENTER';c_.extrude=.004;c_.font=D.fonts.load('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf') if os.path.exists('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf') else c_.font
    c_.materials.append(m);o=new('t',c_,p);o.location=loc;o.rotation_euler=(rx,0,0);return o
brass=mat('brass',(.78,.47,.16),.24,Metallic=1)[0];bronze=mat('bronze',(.30,.17,.075),.3,Metallic=1)[0];iron=mat('iron',(.05,.05,.055),.38,Metallic=1)[0]
def woodm(n,a,b_,sc=1,rough=.45):
    m,b=mat(n,a,rough);t=m.node_tree;N=t.nodes.new;L=t.links.new;tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.2*sc,12*sc,12*sc);nz=N('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=1.7;nz.inputs['Detail'].default_value=8;nz.inputs['Distortion'].default_value=.6
    cr=N('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.36;e[0].color=(*a,1);e[1].position=.68;e[1].color=(*b_,1);L(tc.outputs['Object'],mp.inputs[0]);L(mp.outputs[0],nz.inputs[0]);L(nz.outputs[0],cr.inputs[0]);L(cr.outputs[0],b.inputs['Base Color']);return m
oak=woodm('oak',(.30,.155,.065),(.56,.33,.16));wal=woodm('wal',(.10,.045,.02),(.24,.115,.05));maple=woodm('maple',(.55,.37,.2),(.72,.53,.32),.8)
# бөлме
SPR=SHOT in('boat_s','ball')
# base — бос үстел; қалғаны мөлдір фондағы бөлек зат, көлеңкесімен. Аумағы: x0,x1,z0,z1
CUT={'g30':(-1.4,1.1,-.4,1.2),'g37':(-1.4,1.1,-.4,1.2),'g45':(-1.4,1.1,-.4,1.25),'g53':(-1.4,1.1,-.4,1.3),'target':(3.2,5.4,-.35,1.2),'wall':(1.0,3.6,-.45,1.6),'tray':(4.7,10.1,-.45,.7)}
for q in(11,13,16,20):CUT[f'h{q}']=CUT[f'r{q}']=(2.4,5.0,-.35,{11:1.7,13:1.85,16:2.2,20:2.6}[q])
PART=SHOT in CUT;KIND='gun' if SHOT[0]=='g' else SHOT if PART else ''
TOP={11:1.125,13:1.28,16:1.62,20:2.0}.get(int(SHOT[1:]) if SHOT[1:].isdigit() else 0)
if not SPR:
    TB=table(1,(1,-3.4,-.15),(40,20.4,.3))
    MODE=os.environ.get('MODE','obj') # obj — тек зат; full — зат үстелде; empty — сол жердің бос үстелі
    if PART and MODE=='obj':TB.visible_camera=False;R.film_transparent=True;R.image_settings.color_mode='RGBA'
    if PART and MODE=='empty':KIND=''
    rg2=np.random.default_rng(4)
    if SHOT=='base':
        wl,wb=mat('wall',(.075,.07,.085),.95);boxes('wall',[((0,15,4),(80,.3,40),0)],wl)
        bk=[]
        for i,(x0,x1,z0) in enumerate(((-9.5,-3.2,-1.2),(9.2,16.5,-1.2))):
            boxes('sh',[(((x0+x1)/2,13.6,z0-.08),(x1-x0+.4,1.6,.16),0),(((x0+x1)/2,13.6,z0+2.75),(x1-x0+.4,1.6,.16),0)],wal,.02);x=x0
            while x<x1:
                w=.22+.3*rg2.random();h=1.5+.8*rg2.random();col=[(.16,.03,.025),(.03,.07,.12),(.25,.16,.07),(.04,.08,.05),(.30,.25,.18)][rg2.integers(5)]
                if rg2.random()>.12:boxes('b',[((x+w/2,13.4,z0+h/2),(w*.95,1.1,h),0)],mat('bk%d'%len(bk),col,.7)[0],.02);bk.append(1)
                x+=w
        for x,z,r,e in():
            gm=mat('lamp',(1,.7,.4),.5,Emission_Color=(1,.55,.22,1),Emission_Strength=e)[0];cylm('lp',[(r,0),(r*.7,r*1.1)],gm).location=(x,12.6,z)
        # сызғыш: беті көрерменге қарай еңіс
        zr=-2.0;k=(DD+zr)/DD;X=lambda m:CX+(m*u-CX)*k;tl=math.radians(52)
        G=new('rul',None);G.location=(0,zr,.0);a,b=X(-6),X(104);h=.42
        prof=[(0,0),(h*math.cos(tl),h*math.sin(tl)),(h*math.cos(tl)+.1,h*math.sin(tl)),(h*math.cos(tl)+.1,0)];mesh('rl',[(x,y,z) for x in(a,b) for y,z in prof],[(0,1,2,3),(7,6,5,4)]+[(i,4+i,4+(i+1)%4,(i+1)%4) for i in range(4)],maple,False,G)
        ink=mat('ink',(.03,.018,.01),.6)[0];nrm=lambda q,o=.003:(q*math.cos(tl)-o*math.sin(tl),q*math.sin(tl)+o*math.cos(tl))
        for m in range(0,101):
            q=.17 if m%10==0 else .11 if m%5==0 else .065;y,z=nrm(h-.02-q/2);o=boxes('tk',[((0,0,0),(.022 if m%10==0 else .011,q,.004),0)],ink,0,G);o.location=(X(m),y,z);o.rotation_euler=(tl,0,0)
            if m%10==0:y,z=nrm(.115);text(f'{m}' if m<100 else '100 м',(X(m),y,z),.17,ink,tl,G)
    if KIND=='gun':
        # зеңбірек
        AN={'g30':30,'g37':36.87,'g45':45,'g53':53.13}[SHOT];GN=new('gun',None);GN.location=(0,0,0)
        B=new('bar',None,GN);B.location=(-.12,0,.34);B.rotation_euler=(0,-math.radians(AN),0)
        pr=[(.0,-.36),(.05,-.35),(.065,-.31),(.045,-.27),(.10,-.255),(.165,-.235),(.17,-.17),(.158,-.16),(.152,.02),(.165,.03),(.165,.07),(.146,.08),(.132,.42),(.145,.43),(.145,.46),(.128,.47),(.12,.68),(.15,.73),(.155,.77),(.145,.79),(.09,.79),(.085,.6),(.0,.6)]
        cylm('barrel',pr,bronze,B,72,'x');cylm('trn',[(.045,-.27),(.045,.27)],iron,B,24,'y')
        for q in(-1,1):
            boxes('ck',[((-.17,q*.2,.2),(.62,.07,.22),0)],oak,.02,GN)
            W_=new('w',None,GN);W_.location=(-.12,q*.31,.27);torus('t',.235,.032,oak,W_);torus('t2',.262,.014,iron,W_);cylm('hub',[(.06,-.05),(.06,.05)],brass,W_,24,'y')
            for i in range(10):o=boxes('sp',[((.13,0,0),(.2,.03,.028),0)],oak,.005,W_);o.rotation_euler=(0,i*math.pi/5+.1,0)
        tr=boxes('tail',[((-.42,0,0),(.8,.16,.1),0)],oak,.02,GN);tr.location=(-.12,0,.27);tr.rotation_euler=(0,-.27,0)
        def sph(loc,r,m):
            o=cylm('s',[(r*math.sin(i/24*math.pi)+1e-4,-r*math.cos(i/24*math.pi)) for i in range(25)],m,None,48);o.modifiers.clear();o.location=loc;return o
        for x,y,z in((-1.05,.75,.1),(-.84,.75,.1),(-.945,.57,.1),(-.945,.69,.265)):sph((x,y,z),.1,iron)
    # заттар
    pt=[mat('pr',(.42,.03,.02),.5)[0],mat('pw',(.72,.66,.55),.55)[0],mat('py',(.8,.42,.06),.45)[0]]
    def target(x):
        cylm('d',[(.60,0),(.62,.015),(.62,.075),(.60,.09)],oak).location=(x,0,0)
        for i,r in enumerate((.57,.45,.33,.21,.10)):cylm('d%d'%i,[(r,0),(r,.004+.0015*i)],pt[[0,1,0,1,2][i]]).location=(x,0,.0895)
        cylm('pole',[(.014,0),(.012,.95),(.022,.955),(.022,.985),(.005,.995)],brass,None,20).location=(x+.05,.66,0)
        N=24;v=[(x+.06+.42*i/N,.66+.045*math.sin(i/N*7),z) for i in range(N+1) for z in(.62+.05*i/N,.93-.05*i/N)];o=mesh('fl',v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(N)],pt[0],True)
    if KIND=='target':target(4)
    if KIND=='wall':
        sm2,sb=mat('stone',(.30,.27,.235),.9);t=sm2.node_tree;nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=14;nz.inputs['Detail'].default_value=8;bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.6;bp.inputs['Distance'].default_value=.02;t.links.new(nz.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],sb.inputs['Normal'])
        cr=t.nodes.new('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.3;e[0].color=(.17,.15,.13,1);e[1].position=.7;e[1].color=(.42,.38,.32,1);t.links.new(nz.outputs[0],cr.inputs[0]);t.links.new(cr.outputs[0],sb.inputs['Base Color'])
        for r in range(8):
            for i in range(-5,5):
                a_=.0+rg2.random()*.03;boxes('st',[((1.73+(rg2.random()-.5)*.02,i*.23+(.115 if r%2 else 0)+.1,.0625+r*.125),(.21+a_,.222,.12),(rg2.random()-.5)*.05)],sm2,.014)
    if KIND[:1]=='h':
        o=torus('r',.32,.03,brass);o.location=(3,0,TOP);cylm('p',[(.2,0),(.2,.03),(.05,.05),(.022,.07),(.022,TOP-.345)],brass).location=(3,0,0)
    if KIND[:1]=='r':
        o=torus('r',.31,.036,brass);o.location=(3,0,TOP);o.rotation_euler=(0,0,math.radians(66));cylm('p',[(.26,0),(.26,.035),(.06,.06),(.026,.09),(.026,TOP-.33)],brass).location=(3,0,0)
    if KIND=='tray':
        x0,x1,d=4.95,9.75,1.15
        boxes('tray',[(((x0+x1)/2,-d,.06),(x1-x0+.16,.08,.12),0),(((x0+x1)/2,d,.06),(x1-x0+.16,.08,.12),0),((x0,0,.06),(.08,2*d,.12),0),((x1,0,.06),(.08,2*d,.12),0)],oak,.015)
        wm,wb2=mat('water',(.008,.06,.09),.05,Specular_IOR_Level=.6);t=wm.node_tree;nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=5;nz.inputs['Detail'].default_value=3;bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.35;bp.inputs['Distance'].default_value=.05;tc=t.nodes.new('ShaderNodeTexCoord');t.links.new(tc.outputs['Object'],nz.inputs[0]);t.links.new(nz.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],wb2.inputs['Normal'])
        o=quad('wt',x1-x0,2*d,wm);o.location=((x0+x1)/2,0,.095)
if SHOT=='ball':
    R.film_transparent=True;o=cylm('s',[(1*math.sin(i/48*math.pi)+1e-4,-math.cos(i/48*math.pi)) for i in range(49)],mat('bw',(.8,.8,.8),.16,Coat_Weight=.6)[0],None,96);o.modifiers.clear();o.location=(CX,0,0)
if SHOT=='boat_s':
    R.film_transparent=True;x=7.0;secs=[(-.60,.012,.335),(-.52,.06,.30),(-.4,.13,.235),(-.2,.19,.2),(.05,.205,.19),(.3,.19,.2),(.46,.15,.22)];v,f=[],[]
    for sx,w,zt in secs:
        for j in range(13):a_=j/12*math.pi;v.append((x+sx,-w*math.cos(a_),zt-(zt+.03-(.17 if sx<-.55 else .07 if sx<-.45 else 0))*math.sin(a_)**.8 if 0<j<12 else zt))
    for i in range(6):
        for j in range(12):f.append((i*13+j,i*13+j+1,(i+1)*13+j+1,(i+1)*13+j))
    f.append(tuple(78+j for j in range(13)));o=mesh('hull',v,f,oak,True);o.location.z=.095;q=o.modifiers.new('s','SOLIDIFY');q.thickness=.025
    boxes('dk',[((x,0,.255),(.8,.28,.02),0)],maple,0);cylm('ms',[(.016,.2),(.012,1.25)],wal,None,16).location=(x+.02,0,0)
    cl_=mat('sail',(.86,.80,.68),.8,Transmission_Weight=0)[0]
    for a0,s in((0,1),(1,-1)):
        N=14;v,f=[],[]
        for i in range(N+1):
            for j in range(N+1):
                h_=i/N;w=(1-h_)*(.5 if s>0 else .4)*j/N;v.append((x+.035*s+.0+w*s,-.10*math.sin(math.pi*j/N)*(1-h_),.36+h_*(.85 if s>0 else .7)))
        for i in range(N):
            for j in range(N):k_=i*(N+1)+j;f.append((k_,k_+1,k_+N+2,k_+N+1))
        mesh('sl',v,f,cl_,True)
# жарық
area('key',(-4,-7,10),(3,0,0),2.2,1500,(1,.80,.58));area('rim',(13,8,7),(5,0,.5),4,900,(.62,.76,1));area('fill',(6,-16,9),(5,0,1),9,330,(1,.93,.85))
world((.05,.06,.09),.5)
if not SPR:
    w=area('win',(-9,2,13),(3,1.5,0),.5,2600,(1,.70,.40));window(w,(3,1.5,0),.3,.9,.8)
    area('bg',(3,7,9),(2,15,3),4,260,(1,.62,.38))
S.view_settings.exposure=.45;C.rotation_euler=(math.pi/2,0,0);C.location=(CX,-DD,HC);cd.lens=36*DD/PW;cd.shift_x=(PX-CX)/PW;cd.shift_y=(PZ-HC)/PW;FO.location=(CX,-.3,HC);cd.dof.aperture_fstop=.085
if SHOT=='ball':C.location=(CX,-DD,2.6);cd.lens=36*DD/2.1;cd.shift_x=0;cd.shift_y=-2.6/2.1;cd.dof.use_dof=False
if SHOT=='boat_s':cd.lens=36*DD/2.0;cd.shift_x=(7-CX)/2.0;cd.shift_y=(.7-HC)/2.0;cd.dof.use_dof=False
if not SPR and PART:
    a,b,c0,d=CUT[SHOT];PHH=PW*H/W;R.use_border=R.use_crop_to_border=True;R.border_min_x=(a-PX)/PW+.5;R.border_max_x=(b-PX)/PW+.5;R.border_min_y=(c0-PZ)/PHH+.5;R.border_max_y=(d-PZ)/PHH+.5
plate()
