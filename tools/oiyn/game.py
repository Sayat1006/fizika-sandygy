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
# жеке түсірілетін заттар: суреттің ортасы (x, z) және ені; жер z=0, x=CX
SPZ={'car':(0,.30,1.2),'truck':(0,.34,1.3),'cart':(0,.3,1.2),'weight':(0,.2,.5),'barge':(0,.45,1.7),'block':(0,.5,1.4),'sub':(0,.35,1.7),'chest':(0,.24,.8),'laser':(-.36,0,1.1),'candle':(0,.42,1.0),'beam':(0,0,9.6),'stand':(0,.86,2.0),'kir':(0,.2,.56),'press':(0,.34,2.0),'plat':(0,-.42,1.4),'pump':(0,-.2,1.2),'lampb':(0,.3,1.2),'bulb':(0,.36,1.0),'crown':(0,.26,.8),'ingot':(0,.12,.8),'pan':(0,.06,1.1),'balst':(0,1.2,2.7),'balarm':(0,0,3.6),'crane':(.35,1.62,4.6),'crate':(0,.3,.8),'sam':(0,.62,1.5),'ice':(0,.27,.75),'bowl':(0,.2,1.1),'burn':(0,.1,1.1),'tube':(0,1.02,2.3),'tubeb':(0,.1,.8),'sled':(0,.25,1.3),'panel':(0,1.42,3.1)}
SPR=SHOT in('boat_s','ball') or SHOT in SPZ
# base — бос үстел; қалғаны мөлдір фондағы бөлек зат, көлеңкесімен. Аумағы: x0,x1,z0,z1
CUT={'ramp':(.2,10.5,-.75,2.9),'g30':(-1.4,1.1,-.4,1.2),'g37':(-1.4,1.1,-.4,1.2),'g45':(-1.4,1.1,-.4,1.25),'g53':(-1.4,1.1,-.4,1.3),'target':(3.2,5.4,-.35,1.2),'wall':(1.0,3.6,-.45,1.6),'tray':(4.7,10.1,-.45,.7),'tank':(.2,10.5,-.6,3.0),'mirror':(-.45,9.9,-.4,.35),'board':(7.2,8.8,-.4,3.2),'glass':(4.4,5.7,-.4,2.0),'stange':(.1,10.6,-.4,3.05)}
for q in(11,13,16,20):CUT[f'h{q}']=CUT[f'r{q}']=(2.4,5.0,-.35,{11:1.7,13:1.85,16:2.2,20:2.6}[q])
PART=SHOT in CUT;KIND='gun' if SHOT[0]=='g' and SHOT[1:].isdigit() else SHOT if PART else ''
TOP={11:1.125,13:1.28,16:1.62,20:2.0}.get(int(SHOT[1:]) if SHOT[1:].isdigit() else 0)
if not SPR:
    TB=table(1,(1,-3.4,-.15),(40,20.4,.3))
    MODE=os.environ.get('MODE','obj') # obj — тек зат; full — зат үстелде; empty — сол жердің бос үстелі
    if PART and MODE=='obj':TB.visible_camera=False;R.film_transparent=True;R.image_settings.color_mode='RGBA'
    if PART and MODE=='empty':KIND=''
    rg2=np.random.default_rng(4)
    if SHOT in('base','basecm','base0'):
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
            if m%10==0:y,z=nrm(.115);text(f'{m}' if m<100 else '100 см' if SHOT=='basecm' else '100 м',(X(m),y,z),.17,ink,tl,G)
    if SHOT=='base0':
        for o in G.children_recursive:o.hide_render=True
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
    if KIND[:1]=='r' and KIND!='ramp':
        o=torus('r',.31,.036,brass);o.location=(3,0,TOP);o.rotation_euler=(0,0,math.radians(66));cylm('p',[(.26,0),(.26,.035),(.06,.06),(.026,.09),(.026,TOP-.33)],brass).location=(3,0,0)
    if KIND=='tray':
        x0,x1,d=4.95,9.75,1.15
        boxes('tray',[(((x0+x1)/2,-d,.06),(x1-x0+.16,.08,.12),0),(((x0+x1)/2,d,.06),(x1-x0+.16,.08,.12),0),((x0,0,.06),(.08,2*d,.12),0),((x1,0,.06),(.08,2*d,.12),0)],oak,.015)
        wm,wb2=mat('water',(.008,.06,.09),.05,Specular_IOR_Level=.6);t=wm.node_tree;nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=5;nz.inputs['Detail'].default_value=3;bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.35;bp.inputs['Distance'].default_value=.05;tc=t.nodes.new('ShaderNodeTexCoord');t.links.new(tc.outputs['Object'],nz.inputs[0]);t.links.new(nz.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],wb2.inputs['Normal'])
        o=quad('wt',x1-x0,2*d,wm);o.location=((x0+x1)/2,0,.095)
if not SPR and KIND=='tank':
    x0,x1,d,h,wl=.95,9.75,.75,2.5,1.9
    gl=mat('gl',(.75,.9,.92),.04,Alpha=.10,Specular_IOR_Level=.8)[0]
    wm,wb2=mat('water',(.01,.16,.22),.06,Alpha=.62,Specular_IOR_Level=.5);bk_=mat('wback',(.006,.10,.15),.5,Alpha=.8)[0];top,tb=mat('wtop',(.05,.34,.42),.05,Specular_IOR_Level=.7,Alpha=.85)
    t=top.node_tree;nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=4;bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.3;bp.inputs['Distance'].default_value=.05;tc=t.nodes.new('ShaderNodeTexCoord');t.links.new(tc.outputs['Object'],nz.inputs[0]);t.links.new(nz.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],tb.inputs['Normal'])
    def vq(y,z0,z1,m):mesh('vq',[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],[(0,1,2,3)],m)
    vq(d-.03,.08,wl,bk_);vq(-d+.03,.08,wl,wm);vq(d,.08,h,gl);vq(-d,.08,h,gl)
    o=quad('wt',x1-x0,2*d-.06,top);o.location=((x0+x1)/2,0,wl)
    boxes('bot',[(((x0+x1)/2,0,.04),(x1-x0+.12,2*d+.12,.08),0)],wal,.02);sand=mat('sand',(.42,.31,.18),.95)[0];boxes('sd',[(((x0+x1)/2,0,.11),(x1-x0,2*d-.08,.06),0)],sand)
    for x in(x0,x1):
        for y in(-d,d):boxes('po',[((x,y,h/2+.04),(.06,.06,h),0)],brass,.012)
        boxes('rr',[((x,0,h+.04),(.06,2*d,.05),0)],brass,.012)
    for y in(-d,d):boxes('ra',[(((x0+x1)/2,y,h+.04),(x1-x0+.06,.05,.05),0)],brass,.012)
if not SPR and KIND=='ramp':
    cs=lambda a,b,q:a+(b-a)*(1-math.cos(math.pi*min(1,max(0,q))))/2
    def zf(x):return cs(2.35,.25,(x-.6)/3.3) if x<3.9 else .25 if x<4.5 else cs(.25,1.5,(x-4.5)/3.4) if x<8.1 else cs(1.5,.10,(x-8.1)/1.9)
    d_=1.0;xs=[.45+i*9.55/220 for i in range(221)];v,f=[],[]
    for x in xs:
        z=zf(x);e_=.01;sl=(zf(x+e_)-zf(x-e_))/(2*e_);n_=math.hypot(1,sl);ox,oz=sl/n_*.07,-.07/n_
        for y in(-d_,d_):v+=[(x,y,z),(x+ox,y,z+oz)]
    for i in range(220):a=i*4;f+=[(a,a+4,a+6,a+2),(a+1,a+3,a+7,a+5),(a,a+1,a+5,a+4),(a+2,a+6,a+7,a+3)]
    f+=[(0,2,3,1),(880,881,883,882)];o=mesh('rp',v,f,maple,True);w=o.modifiers.new('e','EDGE_SPLIT');w.split_angle=math.radians(40)
    for y in(-d_-.012,d_+.012):
        v,f=[],[]
        for x in xs:
            for z in(zf(x)+.035,zf(x)-.10):
                for q in(-.022,.022):v.append((x,y+q,z))
        for i in range(220):a=i*4;f+=[(a,a+1,a+5,a+4),(a+2,a+6,a+7,a+3),(a,a+4,a+6,a+2),(a+1,a+3,a+7,a+5)]
        f+=[(0,2,3,1),(880,881,883,882)];o=mesh('ed',v,f,wal,True);w=o.modifiers.new('e','EDGE_SPLIT');w.split_angle=math.radians(40)
        for x in(.62,1.5,2.4,6.1,7.0,8.0,9.0):boxes('ps',[((x,y,(zf(x)-.08)/2),(.09,.06,zf(x)-.08),0)],oak,.01)
        boxes('bt',[((1.5,y,.03),(2.0,.09,.06),0),((7.55,y,.03),(3.1,.09,.06),0)],oak,.012)
    for x in(.62,1.5,2.4,6.1,7.0,8.0,9.0):boxes('cb',[((x,0,zf(x)-.16),(.06,2*d_,.05),0)],wal,.008)
if not SPR and KIND=='mirror':
    mr=mat('mr',(.82,.88,.92),.03,Metallic=1)[0]
    boxes('fr',[((4.7,0,.05),(9.9,1.3,.10),0)],wal,.025);boxes('mi',[((4.7,0,.103),(9.7,1.1,.012),0)],mr,.004)
if not SPR and KIND=='board':
    pw=mat('pw2',(.80,.75,.66),.7)[0];boxes('b',[((8.06,0,1.5),(.10,1.0,2.9),0)],pw,.02);boxes('ft',[((8.06,0,.05),(.6,1.1,.1),0)],wal,.02)
    for y in(-.53,.53):boxes('fr',[((8.06,y,1.5),(.14,.06,3.0),0)],oak,.015)
    boxes('fr',[((8.06,0,2.98),(.14,1.1,.06),0)],oak,.015)
if not SPR and KIND=='glass':
    mr=mat('mr',(.82,.88,.92),.03,Metallic=1)[0];G2=new('gg',None);G2.location=(5,0,0);G2.rotation_euler=(0,0,math.radians(0))
    boxes('mi',[((-.0,0,.95),(.03,1.3,1.5),0)],mr,.004,G2);boxes('ft',[((0,0,.05),(.5,1.5,.1),0)],wal,.02,G2)
    for y in(-.68,.68):boxes('fr',[((0,y,.95),(.10,.07,1.75),0)],oak,.015,G2)
    boxes('fr',[((0,0,1.8),(.10,1.43,.07),0),((0,0,.16),(.10,1.43,.07),0)],oak,.015,G2)
if not SPR and KIND=='stange':
    for x in(.75,9.95):
        boxes('ft',[((x,0,.05),(.34,1.7,.10),0)],wal,.025);cylm('po',[(.05,.1),(.05,2.72)],brass,None,32).location=(x,0,0)
    boxes('tp',[((5.35,0,2.78),(9.7,.20,.13),0)],oak,.025)
if SHOT in SPZ:
    R.film_transparent=True;G=new('sp',None);G.location=(CX,0,0)
    wp=mat('paint',(.80,.78,.75),.22,Coat_Weight=.7,Coat_Roughness=.06)[0];gls=mat('gls',(.02,.03,.04),.08,Specular_IOR_Level=.8)[0];rub=mat('rub',(.02,.02,.02),.75)[0];chrome=mat('chr',(.75,.74,.72),.18,Metallic=1)[0]
    def prism(pts,hw,m,bev=.03,y=0,n=5):
        N=len(pts);v=[(x,y+s*hw,z) for s in(-1,1) for x,z in pts];o=mesh('pr',v,[tuple(range(N)),tuple(range(2*N-1,N-1,-1))]+[(i,N+i,N+(i+1)%N,(i+1)%N) for i in range(N)],m,True,G);q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=n;q.limit_method='ANGLE';q.angle_limit=math.radians(25);o.modifiers.new('w','WEIGHTED_NORMAL');return o
    def wheel(x,y,r,w,z=None):
        z=r if z is None else z
        for m,pr in((rub,[(r*.86,-w/2),(r,-w/2+.012),(r,w/2-.012),(r*.86,w/2)]),(chrome,[(r*.62,-w/2-.006),(r*.62,w/2+.006)]),(iron,[(r*.2,-w/2-.014),(r*.2,w/2+.014)])):o=cylm('wh',pr,m,G,48,'y');o.location=(x,y,z)
    def ball(loc,r,m,sc=(1,1,1)):
        o=cylm('s',[(r*math.sin(i/32*math.pi)+1e-4,-r*math.cos(i/32*math.pi)) for i in range(33)],m,G,64);o.modifiers.clear();o.location=loc;o.scale=sc;return o
    if SHOT=='car':
        prism([(-.47,.13),(-.47,.27),(-.44,.31),(-.20,.325),(.18,.315),(.42,.27),(.47,.22),(.47,.13)],.20,wp,.035)
        prism([(-.34,.31),(-.24,.455),(.05,.46),(.20,.315)],.155,gls,.03);prism([(-.25,.44),(-.22,.478),(.03,.48),(.07,.445)],.15,wp,.018)
        boxes('pl',[((-.10,0,.39),(.03,.325,.13),0)],wp,.006,G)
        for x in(-.29,.29):
            for y in(-.185,.185):wheel(x,y,.105,.075)
        for y in(-.13,.13):ball((.462,y,.225),.035,mat('lm%s'%y,(1,.9,.7),.2,Emission_Color=(1,.85,.55,1),Emission_Strength=1.2)[0]);boxes('tl',[((-.472,y,.245),(.012,.07,.035),0)],mat('tl%s'%y,(.6,.02,.02),.3)[0],.004,G)
        boxes('bm',[((.475,0,.145),(.03,.38,.035),0),((-.475,0,.145),(.03,.38,.035),0)],chrome,.012,G)
    if SHOT=='truck': # солға қарап тұр
        prism([(-.52,.13),(-.52,.34),(-.46,.55),(-.20,.56),(-.20,.13)],.21,wp,.035);prism([(-.475,.37),(-.43,.52),(-.26,.52),(-.26,.37)],.214,gls,.01)
        boxes('bd',[((.17,0,.40),(.66,.46,.44),0)],oak,.02,G);boxes('ch',[((0,0,.13),(1.0,.3,.06),0)],iron,.01,G)
        for i in range(4):boxes('pl',[((.17,0,.24+.107*i),(.67,.468,.008),0)],wal,0,G)
        for x in(-.36,.12,.36):
            for y in(-.19,.19):wheel(x,y,.115,.08)
        for y in(-.14,.14):ball((-.515,y,.21),.035,mat('lm%s'%y,(1,.9,.7),.2,Emission_Color=(1,.85,.55,1),Emission_Strength=1.2)[0])
    if SHOT=='cart':
        boxes('bs',[((0,0,.17),(.80,.42,.07),0)],oak,.018,G);boxes('sd',[((0,-.19,.29),(.76,.03,.19),0),((0,.19,.29),(.76,.03,.19),0),((-.365,0,.29),(.03,.38,.19),0),((.365,0,.29),(.03,.38,.19),0)],wp,.012,G)
        boxes('fl',[((0,0,.21),(.72,.36,.02),0)],wal,0,G)
        for x in(-.26,.26):
            for y in(-.2,.2):wheel(x,y,.10,.06)
        for x in(-.425,.425):cylm('bf',[(.045,-.02),(.045,.02)],brass,G,32,'x').location=(x,0,.17)
    if SHOT=='weight':
        cylm('w',[(.13,0),(.145,.015),(.145,.20),(.12,.235),(.045,.25),(.04,.28),(.065,.30),(.065,.335),(.04,.355)],brass,G,64)
    if SHOT=='barge':
        P_=[(-.70,.90),(-.58,.0),(.58,.0),(.70,.90)]
        prism(P_,.02,wp,.012,-.34);prism(P_,.02,wp,.012,.34);prism([(-.70,.9),(-.58,0),(-.54,0),(-.66,.9)],.34,wp,.01);prism([(.70,.9),(.58,0),(.54,0),(.66,.9)],.34,wp,.01);boxes('dk',[((0,0,.62),(1.24,.66,.03),0)],oak,.004,G)
        for z in(.2,.4,.6,.8):w_=.58+.12*z/.9;boxes('sm',[((0,-.362,z),(2*w_-.03,.006,.010),0)],mat('sm%s'%z,(.25,.24,.22),.7)[0],0,G)
        boxes('rl',[((0,-.35,.90),(1.44,.07,.05),0),((0,.35,.90),(1.44,.07,.05),0),((-.70,0,.90),(.07,.7,.05),0),((.70,0,.90),(.07,.7,.05),0)],oak,.014,G)
    if SHOT=='block':
        boxes('b',[((0,0,.5),(1.0,.62,1.0),0)],wp,.03,G)
        for z in(.25,.5,.75):boxes('sm',[((0,-.312,z),(.9,.004,.006),0)],mat('sm%s'%z,(.4,.38,.35),.7)[0],0,G)
    if SHOT=='sub':
        ball((0,0,.30),.24,wp,(2.7,1,1));prism([(-.17,.48),(-.12,.68),(.10,.68),(.18,.48)],.075,wp,.03);cylm('pp',[(.018,.6),(.018,.82)],brass,G,20);boxes('ph',[((.035,0,.82),(.09,.036,.036),0)],brass,.01,G)
        for x in(-.24,0,.24):cylm('pw',[(.075,-.245+abs(x)*.05),(.075,-.225)],brass,G,40,'y').location=(x,0,.31);cylm('pg',[(.052,-.25+abs(x)*.05),(.052,-.225)],gls,G,40,'y').location=(x,0,.31)
        boxes('fn',[((-.60,0,.30),(.12,.02,.36),0),((-.60,0,.30),(.12,.36,.02),0)],brass,.008,G)
    if SHOT=='chest':
        boxes('b',[((0,0,.14),(.56,.36,.28),0)],oak,.015,G);o=cylm('ld',[(.18,-.28),(.18,.28)],oak,G,64,'x');o.location=(0,0,.27)
        for x in(-.22,0,.22):boxes('st',[((x,0,.14),(.05,.376,.285),0)],brass,.006,G);o=cylm('sr',[(.189,-.025),(.189,.025)],brass,G,64,'x');o.location=(x,0,.27)
        boxes('lk',[((0,-.19,.27),(.09,.03,.10),0)],iron,.01,G)
    if SHOT=='laser': # оқпанының ұшы (CX, 0), бойымен солға
        cylm('b',[(.075,-.72),(.10,-.70),(.10,-.12),(.085,-.10),(.085,-.04),(.05,-.03),(.05,0),(.03,0)],mat('lb',(.045,.045,.055),.3,Metallic=.7)[0],G,64,'x')
        for x in(-.62,-.2):cylm('rg',[(.107,x-.02),(.107,x+.02)],brass,G,64,'x')
        cylm('pv',[(.05,-.12),(.05,.12)],brass,G,32,'y').location=(-.4,0,0)
    steel=mat('steel',(.62,.64,.67),.42,Metallic=.55)[0]
    if SHOT=='beam': # ұзындығы 90 см, ортасы — тірек
        boxes('b',[((0,0,0),(9.0,.22,.15),0)],oak,.025,G)
        for i in range(-9,10):
            if i:boxes('tk',[((i*.5,-.112,.03),(.016,.004,.09 if i%2==0 else .05),0)],mat('ink2%d'%i,(.03,.018,.01),.6)[0],0,G)
        for x in(-4.47,4.47):boxes('cp',[((x,0,0),(.09,.24,.17),0)],brass,.012,G)
        cylm('c',[(.07,-.13),(.07,.13)],brass,G,40,'y')
    if SHOT=='stand': # жоғарғы ұшы z=1.62
        cylm('bs',[(.42,0),(.44,.02),(.44,.07),(.40,.10),(.10,.13),(.06,.2),(.055,1.36),(.09,1.40)],brass,G,72);boxes('sh',[((0,0,.03),(1.2,.9,.06),0)],wal,.025,G)
        prism([(-.16,1.38),(0,1.62),(.16,1.38)],.16,brass,.012)
    if SHOT=='kir':
        cylm('w',[(.15,0),(.165,.015),(.165,.24),(.15,.262),(.05,.275)],wp,G,72);cylm('k',[(.03,.26),(.03,.31),(.045,.32),(.045,.345),(.02,.355)],brass,G,32);o=torus('h',.045,.012,brass,G);o.location=(0,0,.39)
    if SHOT=='press':
        boxes('b',[((0,0,.05),(1.84,.8,.10),0)],wal,.03,G);cylm('p',[(.075,-.62),(.075,.34)],brass,G,40,'x').location=(0,0,.2)
        for x,q in((-.62,.17),(.34,.44)):
            o=cylm('c',[(q,.10),(q,.545),(q-.03,.575),(q*.6,.575)],wp,G,96);o.location=(x,0,0)
            for z in(.13,.50):t_=cylm('r',[(q-.02,z-.035),(q+.022,z-.03),(q+.03,z),(q+.022,z+.03),(q-.02,z+.035)],bronze if z<.3 else brass,G,96);t_.location=(x,0,0)
    if SHOT=='plat': # үсті z=0
        boxes('t',[((0,0,-.04),(1.16,.56,.08),0)],steel,.02,G);cylm('s',[(.30,-1.05),(.30,-.08)],steel,G,72)
    if SHOT=='pump':
        cylm('s',[(.05,-.78),(.05,-.05)],steel,G,40);cylm('h',[(.13,-.06),(.15,-.04),(.15,.0),(.12,.02)],oak,G,48)
    if SHOT=='lampb':
        boxes('b',[((0,0,.17),(.92,.56,.34),0)],wp,.045,G);cylm('s',[(.17,.33),(.17,.40),(.13,.42),(.13,.555),(.115,.565)],brass,G,64)
        for x in(-.34,.34):cylm('t',[(.05,.33),(.05,.38),(.025,.39),(.025,.45)],brass,G,32).location=(x,-.12,0)
    if SHOT=='bulb': # цоколінің үсті z=0
        g_,gb=mat('bg',(.96,.98,1),.03,Alpha=.22,Specular_IOR_Level=.9)
        pr=[(.10,0),(.105,.05),(.13,.12),(.20,.22),(.255,.32),(.275,.42),(.26,.52),(.20,.62),(.11,.68),(.01,.70)];o=None
        P_=np.array([(0.10,-.02)]+pr);t_=np.arange(len(P_));T_=np.linspace(0,len(P_)-1,90)
        def cr_(c):
            M=np.gradient(c);i=np.clip(T_.astype(int),0,len(c)-2);f=T_-i;return (2*f**3-3*f**2+1)*c[i]+(f**3-2*f**2+f)*M[i]+(-2*f**3+3*f**2)*c[i+1]+(f**3-f**2)*M[i+1]
        o=cylm('gl',list(zip(np.maximum(cr_(P_[:,0]),.004),cr_(P_[:,1]))),g_,G,96);o.modifiers.clear()
        cylm('st',[(.045,0),(.04,.14),(.02,.2)],g_,G,32)
        for x in(-1,1):o=cylm('w',[(.007,.1),(.007,.42)],chrome,G,12);o.location=(x*.06,0,0);o.rotation_euler=(0,x*.12,0)
    lm=mat('lmet',(.93,.93,.93),.27,Metallic=.5,Specular_IOR_Level=.8)[0]
    if SHOT in('pan','balst','balarm'):brass=mat('brass2',(.86,.56,.20),.34,Metallic=.5)[0]
    if SHOT=='crown':
        N=160;v=[];tri=lambda q:1-abs(((q*8)%1)*2-1)
        for i in range(N):
            a_=i/N*2*math.pi+math.pi/2;h_=.17+.25*tri(i/N)**1.15
            for t_ in range(9):q=t_/8;r_=.255+.055*q;v.append((r_*math.cos(a_),r_*math.sin(a_),.03+(h_-.03)*q))
        o=mesh('cr',v,[(i*9+j,((i+1)%N)*9+j,((i+1)%N)*9+j+1,i*9+j+1) for i in range(N) for j in range(8)],lm,True,G);q=o.modifiers.new('s','SOLIDIFY');q.thickness=.018
        for z,r_ in((.035,.265),(.13,.272)):cylm('bd',[(r_-.01,z-.028),(r_+.012,z-.02),(r_+.018,z),(r_+.012,z+.02),(r_-.01,z+.028)],lm,G,96)
        for i in range(8):
            a_=(i+.5)/8*2*math.pi+math.pi/2;ball((.315*math.cos(a_),.315*math.sin(a_),.445),.034,lm);a_=i/8*2*math.pi+math.pi/2;ball((.288*math.cos(a_),.288*math.sin(a_),.085),.026,mat('jw%d'%i,((.5,.01,.015),(.01,.05,.4))[i%2],.05,Specular_IOR_Level=.9)[0])
    if SHOT=='ingot':
        a_,b_,h_=.30,.23,.22;v=[(-a_,-.17,0),(a_,-.17,0),(a_,.17,0),(-a_,.17,0),(-b_,-.11,h_),(b_,-.11,h_),(b_,.11,h_),(-b_,.11,h_)];o=mesh('ig',v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],lm,True,G);q=o.modifiers.new('b','BEVEL');q.width=.025;q.segments=5;o.modifiers.new('w','WEIGHTED_NORMAL')
    if SHOT=='pan':cylm('p',[(.08,-.02),(.28,-.005),(.42,.05),(.475,.115),(.49,.12),(.49,.13),(.47,.13),(.41,.065),(.27,.012),(.01,.0)],brass,G,96)
    if SHOT=='balst':
        boxes('sh',[((0,0,.05),(1.5,.8,.10),0)],wal,.03,G);cylm('bs',[(.30,.10),(.31,.13),(.26,.17),(.10,.21),(.06,.28),(.05,.5),(.075,.56),(.05,.62),(.042,1.9),(.07,1.95),(.045,2.0),(.045,2.22),(.07,2.26),(.02,2.36)],brass,G,72)
        for x in(-.62,.62):ball((x,-.28,.12),.04,brass)
    if SHOT=='balarm':
        prism([(-1.6,-.03),(-1.6,.03),(-.12,.075),(.12,.075),(1.6,.03),(1.6,-.03),(.12,-.06),(-.12,-.06)],.028,brass,.012);cylm('c',[(.085,-.07),(.095,-.06),(.095,.06),(.085,.07)],brass,G,48,'y')
        for x in(-1.6,1.6):ball((x,0,0),.052,brass)
        prism([(-.02,-.05),(.02,-.05),(.004,-.62),(-.004,-.62)],.008,iron,.003)
    if SHOT=='crane':
        yl=mat('yl',(.62,.33,.03),.34,Coat_Weight=.5,Coat_Roughness=.15)[0]
        def bar(a_,b_,t_,m=yl):
            a_,b_=Vector(a_),Vector(b_);d_=b_-a_;o=boxes('br',[((0,0,0),(t_,t_,d_.length),0)],m,.006,G);o.location=(a_+b_)/2;o.rotation_euler=d_.to_track_quat('Z','Y').to_euler()
        boxes('bs',[((0,0,.06),(1.0,.9,.12),0)],wal,.03,G);boxes('b2',[((0,0,.17),(.6,.6,.10),0)],iron,.02,G);q=.13;n_=9;zz=lambda i:.2+i*.262
        for sx in(-1,1):
            for sy in(-1,1):bar((sx*q,sy*q,.2),(sx*q,sy*q,2.6),.045)
        for i in range(n_):
            for sy in(-1,1):bar((-q,sy*q,zz(i)),(q,sy*q,zz(i+1)),.026);bar((q,sy*q,zz(i)),(-q,sy*q,zz(i+1)),.026)
            for sx in(-1,1):bar((sx*q,-q,zz(i)),(sx*q,q,zz(i+1)),.026)
        z0=2.72;z1=2.98
        for sy in(-1,1):bar((-1.25,sy*.1,z0),(2.35,sy*.1,z0),.042)
        bar((-.1,0,z1),(2.3,0,z0+.07),.042)
        for i in range(12):
            a_=.02+i*.185
            for sy in(-1,1):bar((a_,sy*.1,z0),(a_+.09,0,z1-(z1-z0-.07)*(a_+.19)/2.4),.022);bar((a_+.185,sy*.1,z0),(a_+.09,0,z1-(z1-z0-.07)*(a_+.19)/2.4),.022)
        bar((0,0,2.7),(0,0,3.42),.06);bar((0,0,3.4),(1.75,0,2.8),.016,iron);bar((0,0,3.4),(-1.2,0,2.75),.016,iron)
        boxes('cw',[((-1.05,0,2.60),(.34,.34,.34),0)],iron,.02,G);prism([(.14,2.32),(.14,2.66),(.44,2.66),(.44,2.48),(.36,2.32)],.14,yl,.02,-.12);prism([(.24,2.44),(.24,2.61),(.448,2.61),(.448,2.49),(.42,2.44)],.144,gls,.008,-.12)
        boxes('tr',[((1.95,0,2.68),(.26,.26,.07),0)],iron,.012,G)
        for x in(1.87,2.03):cylm('pl',[(.04,-.03),(.04,.03)],brass,G,24,'y').location=(x,0,2.63)
    if SHOT=='crate':
        boxes('b',[((0,0,.27),(.50,.46,.46),0)],wp,.01,G)
        for z in(.06,.48):boxes('rl',[((0,-.24,z),(.56,.03,.085),0),((0,.24,z),(.56,.03,.085),0),((-.26,0,z),(.03,.5,.085),0),((.26,0,z),(.03,.5,.085),0)],wp,.01,G)
        for x in(-.24,.24):boxes('rl',[((x,-.246,.27),(.085,.03,.5),0)],wp,.01,G)
        o=boxes('dg',[((0,0,0),(.085,.02,.56),0)],wp,.008,G);o.location=(0,-.243,.27);o.rotation_euler=(0,math.radians(47),0)
        for x in(-.24,.24):
            for z in(.06,.48):cylm('n',[(.012,-.268),(.012,-.258)],iron,G,12,'y').location=(x,0,z)
        cylm('hk',[(.02,.5),(.02,.54)],iron,G,16)
    if SHOT=='sam':
        cylm('ft',[(.24,.0),(.25,.02),(.25,.06),(.20,.08),(.10,.12),(.09,.18),(.16,.24)],brass,G,72);cylm('bd',[(.15,.23),(.24,.28),(.34,.42),(.385,.60),(.37,.78),(.33,.88),(.35,.90),(.35,.925),(.31,.94)],wp,G,96);cylm('ld',[(.32,.935),(.33,.95),(.24,1.0),(.13,1.03),(.12,1.12),(.15,1.13),(.15,1.155),(.10,1.16)],brass,G,72)
        for z,r_ in((.42,.345),(.78,.375)):cylm('rg',[(r_-.02,z-.015),(r_+.006,z),(r_-.02,z+.015)],brass,G,96)
        for sx in(-1,1):o=torus('h',.10,.018,brass,G);o.location=(sx*.42,0,.72);o.scale=(.75,1,1.15)
        cylm('tp',[(.035,-.52),(.035,-.33)],brass,G,24,'y').location=(0,0,.40);cylm('tv',[(.028,.27),(.028,.42)],brass,G,24).location=(0,-.50,0);boxes('tk',[((0,-.50,.46),(.13,.03,.03),0)],brass,.01,G);cylm('tn',[(.012,.42),(.012,.47)],brass,G,16).location=(0,-.5,0)
        for x in(-.31,.31):ball((x,-.05,1.0),.028,wal)
    if SHOT=='ice':
        ic,ib=mat('ic',(.70,.87,.95),.10,Alpha=.92,Specular_IOR_Level=.9,Coat_Weight=.6);t=ic.node_tree;nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=7;nz.inputs['Detail'].default_value=6;bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.35;bp.inputs['Distance'].default_value=.03;t.links.new(nz.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],ib.inputs['Normal'])
        cr=t.nodes.new('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.4;e[0].color=(.42,.74,.95,1);e[1].position=.65;e[1].color=(.95,.99,1,1);t.links.new(nz.outputs[0],cr.inputs[0]);t.links.new(cr.outputs[0],ib.inputs['Base Color'])
        o=boxes('b',[((0,0,.24),(.50,.46,.48),0)],ic,.05,G);o.rotation_euler=(0,0,.35)
    if SHOT=='bowl':
        g_=mat('bg2',(.85,.95,1),.03,Alpha=.09,Specular_IOR_Level=.9)[0];cylm('b',[(.40,.0),(.44,.02),(.45,.06),(.45,.42),(.465,.44),(.45,.45),(.435,.44),(.435,.06),(.40,.03),(.01,.03)],g_,G,96)
        o=torus('r',.452,.012,mat('rm',(.85,.95,1),.05,Alpha=.75)[0],G);o.location=(0,0,.44);o.rotation_euler=(math.pi/2 if abs(o.rotation_euler.x)<.1 else 0,0,0)
    if SHOT=='burn':
        cylm('b',[(.40,0),(.42,.02),(.42,.13),(.39,.155),(.01,.155)],wp,G,96);cylm('p',[(.33,.15),(.33,.175),(.31,.185),(.01,.185)],iron,G,96);cylm('k',[(.045,-.45),(.045,-.41)],brass,G,32,'y').location=(0,0,.075)
    if SHOT=='tube':
        g_=mat('bg2',(.85,.95,1),.03,Alpha=.13,Specular_IOR_Level=.9)[0];cylm('b',[(.215,.14),(.215,1.95),(.20,1.95),(.20,.14)],g_,G,96)
        cylm('r',[(.20,1.90),(.23,1.92),(.23,1.97),(.20,1.985)],brass,G,96)
        for z in(.55,.9,1.25,1.6):boxes('t',[((.05,-.216,z),(.12,.004,.012),0)],mat('ttk%s'%z,(.9,.9,.85),.6)[0],0,G)
    if SHOT=='tubeb':
        cylm('b',[(.31,0),(.33,.02),(.33,.10),(.30,.125),(.24,.13),(.24,.17),(.215,.175),(.01,.175)],wp,G,96);cylm('p',[(.17,.17),(.17,.195),(.01,.2)],brass,G,64)
    if SHOT=='panel':
        boxes('bk',[((0,.02,1.55),(2.5,.08,2.5),0)],wal,.01,G);boxes('fr',[((0,0,2.83),(2.74,.18,.13),0),((0,0,.27),(2.74,.18,.13),0),((-1.305,0,1.55),(.13,.18,2.56),0),((1.305,0,1.55),(.13,.18,2.56),0)],oak,.02,G)
        for x in(-.95,.95):boxes('ft',[((x,0,.10),(.14,.16,.24),0),((x,0,.035),(.2,.9,.07),0)],oak,.015,G)
        dk=mat('dk',(.012,.008,.006),.5)[0]
        for i in range(8):
            for j in range(8):
                x,z=(i-3.5)*.29,1.55+(j-3.5)*.29;cylm('h',[(.098,-.03),(.098,-.022)],dk,G,32,'y').location=(x,0,z);torus('hr',.10,.011,brass,G).location=(x,-.028,z)
    if SHOT=='sled':
        P_=[(-.50,.0),(.34,.0),(.47,.05),(.55,.16),(.56,.30),(.53,.30),(.51,.18),(.44,.085),(.33,.035),(-.50,.035)]
        for y in(-.17,.17):prism(P_,.016,iron,.006,y)
        for x in(-.32,.0,.28):
            for y in(-.17,.17):boxes('l',[((x,y,.12),(.04,.035,.18),0)],oak,.008,G)
            boxes('c',[((x,0,.205),(.05,.42,.03),0)],oak,.008,G)
        for i in range(4):boxes('s',[((-.02,-.16+i*.107,.235),(.92,.092,.032),0)],wp,.01,G)
        boxes('f',[((.535,0,.29),(.035,.38,.035),0)],oak,.01,G)
    if SHOT=='candle':
        cylm('c',[(.105,.05),(.11,.06),(.11,.50),(.095,.52),(.03,.505)],mat('wax',(.85,.78,.66),.5,Subsurface_Weight=.3,Subsurface_Scale=.05)[0],G,64);cylm('h',[(.24,0),(.25,.02),(.24,.04),(.13,.045),(.13,.10),(.115,.10)],brass,G,64);cylm('wk',[(.008,.5),(.006,.57)],rub,G,12)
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
if SHOT in SPZ:a,b,c0=SPZ[SHOT];cd.lens=36*DD/c0;cd.shift_x=a/c0;cd.shift_y=(b-HC)/c0;cd.dof.use_dof=False
if not SPR and PART:
    a,b,c0,d=CUT[SHOT];PHH=PW*H/W;R.use_border=R.use_crop_to_border=True;R.border_min_x=(a-PX)/PW+.5;R.border_max_x=(b-PX)/PW+.5;R.border_min_y=(c0-PZ)/PHH+.5;R.border_max_y=(d-PZ)/PHH+.5
plate()
