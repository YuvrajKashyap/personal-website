import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
which=sys.argv[sys.argv.index('--')+1].split(',')

def brackets(c,s,m,r=.022,L=.28):
    """eight corner brackets of a 3D lock box"""
    x,y,z=[v/2 for v in s]
    for sx in(-1,1):
        for sy in(-1,1):
            for sz in(-1,1):
                p=Vector((c[0]+sx*x,c[1]+sy*y,c[2]+sz*z))
                for ax,l in((0,s[0]),(1,s[1]),(2,s[2])):
                    q=p.copy(); q[ax]-=(sx,sy,sz)[ax]*l*L; tube([p,q],r,m,False)
                sphere(r,p,m,16)

def ball(loc,r,m,seam,rot=(20,30,10)):
    e=empty(loc,rot); sphere(r,(0,0,0),m,64,e)
    pts=[]
    for i in range(121):
        t=i/120*math.tau; a=.44; x=math.cos(t)+a*math.cos(3*t)*.0; 
        b=math.pi/2-(math.pi/2-a)*math.cos(t); c=t/2*0
        A=.75;B=.25;cc=2*math.sqrt(A*B); v=Vector((A*math.cos(t)+B*math.cos(3*t),A*math.sin(t)-B*math.sin(3*t),cc*math.sin(2*t))).normalized()*r*1.002; pts.append(v)
    tube(pts,r*.035,seam,False,e); return e

def vision_lock():
    reset('#070b14',.5)
    floor(mat('#0b1220',.28,.2,coat=.3))
    felt=mat('#c6e02a',.85); seam=mat('#f4f7ee',.7)
    pos=(.15,0,1.55); ball(pos,.62,felt,seam)
    red=glow('#ff4326',9); brackets(pos,(1.72,1.72,1.72),red,.026)
    torus(1.02,.008,(pos[0],pos[1]-1.0,pos[2]),glow('#ff6a4a',6),(90,0,0))
    for a in range(4):
        d=Vector((math.cos(a*math.pi/2),0,math.sin(a*math.pi/2))); p=Vector((pos[0],pos[1]-1,pos[2])); tube([p+d*.96,p+d*1.16],.012,red,False)
    # where it has been
    tr=[(-4.4,1.6,.75),(-3.3,1.25,1.7),(-2.35,.9,2.12),(-1.45,.52,2.1),(-.7,.25,1.9)]
    tube(tr+[pos],.012,glow('#ff5a3c',4))
    for i,p in enumerate(tr): sphere(.3+.05*i,p,mat('#c6e02a',.8,alpha=.07+.075*i),48)
    # the other things in frame, seen but not locked
    cy=glow('#39c6e8',3)
    white=mat('#e8edf2',.35,coat=.4); 
    m=(2.75,.9,.55); cyl(.42,.98,m,white,bev=.03); torus(.25,.055,(m[0]+.5,m[1],m[2]),white,(90,0,0)); cyl(.36,.02,(m[0],m[1],m[2]+.485),mat('#3a2114',.2)); brackets((m[0]+.12,m[1],m[2]),(1.45,1.1,1.2),cy,.011,.2)
    b=(-2.5,-.35,.17); box((1.25,.9,.3),b,mat('#25508f',.5),.03,(0,0,18)); box((1.2,.86,.24),(b[0],b[1]-.015,b[2]),mat('#efe9dc',.8),.0,(0,0,18)); brackets((b[0],b[1],b[2]+.03),(1.6,1.35,.55),cy,.011,.2)
    area((-4,-4,6),pos,4,520,'#bcd4ff'); area((4,3,4),pos,3,520,'#ff8a5c'); area((0,-5,2.2),pos,3,60,'#ffffff')
    cam((0,-8.6,2.5),(.05,0,1.42),39,pos,1.6); render('vision-lock',.1)

def aletheia():
    reset('#060818',.6); random.seed(4)
    floor(mat('#080b1c',.22,.3,coat=.4),-1.35)
    # keywords come in from the left as exact tiles, meaning comes in from the right as a cloud
    blue=mat('#16357e',.3,emit='#2f6bff',es=.55); 
    words=['exact','name','term','AND','query','match','index','id','title']
    for i,w in enumerate(words):
        x=(-4.35,-3.25,-2.3)[i%3]+random.uniform(-.1,.1); y=(1.1,.5,.0)[i%3]; z=2.05-.78*(i//3)-(.36 if i%3==1 else 0)
        rot=(90,0,random.uniform(-4,14)); card(1.0,.4,.08,.1,(x,y,z),rot,blue); text(w,.21,(x,y-.055,z),rot,glow('#dfe9ff',3.2),'CENTER')
    vm=[glow('#a66bff',3.2),glow('#d58bff',3.4),glow('#6e7bff',3)]
    P=[]
    for i in range(130):
        t=random.random(); s=1.0*t+.22; p=(1.95+2.5*t,random.gauss(.3+.5*t,.4*s),1.05+max(-1,min(1,random.gauss(0,.55)))*s); P.append(p); sphere(random.choice([.025,.04,.06,.085]),p,random.choice(vm),12)
    lm=glow('#7f63e8',.8)
    for i,p in enumerate(P):
        for q in sorted(P,key=lambda q:(Vector(q)-Vector(p)).length)[1:3]: tube([p,q],.004,lm,False)
    # one ranked answer
    glass=[mat('#1b2145',.25,emit='#4a5bd0',es=.10,coat=.5) for _ in range(4)]
    gold=mat('#7a4f0c',.25,.4,emit='#ffb531',es=.5,coat=.5)
    for i in range(5):
        z=2.08-.62*i; w=2.5-.12*i; y=-.42+.16*i; m=gold if i==0 else glass[i-1]
        card(w,.5,.09,.12,(0,y,z),(90,0,0),m); ink=glow('#fff3d6' if i==0 else '#9fb0ff',3.0 if i==0 else 1.4-.22*i)
        text(str(i+1),.27,(-w/2+.27,y-.06,z),(90,0,0),ink,'CENTER')
        for k,l in enumerate((1.45-.16*i,.95-.1*i)): card(l,.055,.01,.027,(-w/2+.55+l/2,y-.06,z+.08-.16*k),(90,0,0),ink)
    for z in(.35,1.1,1.8): 
        tube([(-1.85,.2,z),(-1.6,0,z*.6+.7),(-1.28,-.2,1.6)],.012,glow('#4f8bff',6)); tube([(2.2,.3,z),(1.8,0,z*.6+.7),(1.28,-.2,1.6)],.012,glow('#b77bff',6))
    area((0,-5,5),(0,0,1),4,260,'#ffffff'); area((-5,-2,3),(-3,0,1),3,160,'#4f86ff'); area((5,-2,3),(3,0,1),3,160,'#a76bff')
    cam((0,-9.6,1.6),(0,0,.78),36.5,(0,-.4,1.2),2.8); render('aletheia',.35)

def atlas():
    reset('#04100a',.55); random.seed(9)
    R=1.95; c=Vector((0,0,.1))
    sphere(R*.93,c,mat('#06160d',.35,.3,coat=.3),96)
    page=[mat('#dff3cf',.55,emit='#dff3cf',es=.10),mat('#a9c99b',.55,emit='#a9c99b',es=.05),mat('#12301d',.45,emit='#2c6b3b',es=.15)]
    lime=mat('#7fb51a',.4,emit='#b6f23a',es=1.9); ink=mat('#16331f',.7)
    n=150; nodes=[]
    for i in range(n):
        y=1-2*(i+.5)/n; r=math.sqrt(1-y*y); t=i*2.399963; d=Vector((math.cos(t)*r,math.sin(t)*r,y)); q=d.to_track_quat('Z','Y'); lit=(i%11==0); p=c+d*(R+(.17 if lit else random.uniform(0,.05)))
        e=empty(p); e.rotation_euler=q.to_euler(); w=.3; h=.38
        card(w,h,.022,.03,(0,0,0),(0,0,0),lime if lit else random.choices(page,[4,3,4])[0],e)
        for k in range(3): card(.2-.05*(k==2),.022,.004,.01,(-.0,.1-.085*k,.017),(0,0,0),ink,e)
        nodes.append((d,lit))
        # a changed page keeps its older copies behind it
        if lit:
            for k in(1,2): card(w,h,.014,.03,(.045*k,.045*k,-.075*k),(0,0,0),page[1],e)
    L=[d for d,l in nodes if l]; g=glow('#b6f23a',5)
    for a in L:
        for b in sorted(L,key=lambda b:(a-b).length)[1:4]:
            pts=[]; 
            for k in range(13):
                v=a.lerp(b,k/12).normalized(); pts.append(c+v*(R+.2+.42*math.sin(math.pi*k/12)))
            tube(pts,.007,g,False)
    for k,(rr,rx,ry) in enumerate(((2.95,74,8),(3.35,80,-13))):
        torus(rr,.006,c,glow('#86c22c',2.2),(rx,ry,0))
        e=empty(c,(rx,ry,0)); 
        for a in ((20,200,265),(100,320,235))[k]: a=math.radians(a); sphere(.065,(rr*math.cos(a),rr*math.sin(a),0),glow('#d6ff70',9),24,e)
    for i in range(170): d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*random.uniform(6,14); d.y=abs(d.y)+3; sphere(random.uniform(.008,.022),d,glow('#bfe8a0',2),8)
    area((-4,-5,5),c,3,560,'#f2ffe0'); area((4,3,2),c,3,620,'#9be83a'); area((0,-6,-3),c,4,60,'#8fffb0')
    cam((0,-9.4,1.3),(0,0,.08),42); render('atlas',.35)

def legacydiff():
    reset('#dde3f3',.95)
    floor(mat('#cdd6ef',.6),0,120)
    E=empty((0,0,.0)); plate=mat('#fbfcff',.4,coat=.25); dark=mat('#10131c',.6); grey=mat('#2e3a57',.8); blue=mat('#2f6df6',.3,emit='#2f6df6',es=1.2); teal=mat('#10a39a',.3,emit='#10a39a',es=1); green=mat('#17a45b',.3,emit='#17a45b',es=1)
    def node(x,y,w,h,num,title,sub,z=.55,frame=None,m=plate,ink=dark,big=.37):
        if frame: card(w+.14,h+.14,.10,.2,(x,y,z-.03),(0,0,0),frame)
        card(w,h,.16,.15,(x,y,z),(0,0,0),m); t=z+.09
        if num: text(num,.15,(x-w/2+.2,y+h/2-.22,t),(0,0,0),grey,font='consolab.ttf'); card(.16,.16,.02,.079,(x+w/2-.26,y+h/2-.22,t),(0,0,0),green)
        text(title,big,(x-w/2+.2,y-.02 if sub else y,t),(0,0,0),ink); 
        if sub: text(sub,.19,(x-w/2+.2,y-h/2+.25,t),(0,0,0),grey,font='segoeui.ttf')
    node(0,1.45,2.9,1.2,'01','Orchestrator','splits up the work',1.0,mat('#0c1020',.35),big=.44)
    node(-3.05,-.75,2.6,1.15,'02','Behavior','what changed',.6); node(0,-.75,2.6,1.15,'03','Policy','what was intended',.6); node(3.05,-.75,2.6,1.15,'04','Regression','what to test',.6)
    def pill(x,y,w,s,m,ink): card(w,.72,.14,.35,(x,y,.62),(0,0,0),m); text(s,.265,(x,y,.70),(0,0,0),ink,'CENTER')
    pill(-3.75,1.45,1.95,'Old vs new',mat('#1a2140',.4,coat=.3),mat('#ffffff',.5,emit='#ffffff',es=.7)); pill(3.8,1.45,2.15,'Human approves',mat('#12a058',.35,emit='#12a058',es=.25,coat=.3),mat('#ffffff',.5,emit='#ffffff',es=.7))
    def link(pts,m,beads): 
        tube(pts,.03,m)
        for t in beads:
            i=t*(len(pts)-1); k=min(int(i),len(pts)-2); p=Vector(pts[k]).lerp(Vector(pts[k+1]),i-k); sphere(.085,p,m,24)
    link([(-2.77,1.45,.62),(-2.1,1.45,.75),(-1.5,1.45,.95)],blue,(.5,)); link([(1.5,1.45,.95),(2.1,1.45,.78),(2.75,1.45,.62)],green,(.5,))
    for x,m in((-3.05,blue),(0,teal),(3.05,blue)): link([(x*.22,.83,.95),(x*.42,.45,.92),(x*.9,.12,.78),(x,-.16,.62)],m,(.35,.72))
    area((-5,-3,8),(0,0,0),3.5,900,'#fff6ea'); area((6,2,6),(0,0,0),4,420,'#bcd0ff'); 
    cam((0,-5.6,9.4),(0,.3,.45),38); render('legacydiff',.05)

def jarvis():
    reset('#030711',.5)
    floor(mat('#070d1b',.16,.35,coat=.5),0)
    c=(0,0,1.62); cy=glow('#58d6ff',7)
    # the assistant: one core, the same on every device
    sphere(.44,c,glow('#aeeaff',7),64); sphere(.72,c,mat('#1a5f9a',.05,trans=1,alpha=.35),64)
    for R,r,rot,s in((.95,.02,(78,8,0),7),(1.12,.009,(60,-24,0),4),(1.3,.013,(96,20,0),5),(1.52,.006,(84,-10,0),3)): torus(R,r,c,glow('#58c8ff',s),rot)
    for i in range(64):
        a=i/64*math.tau; h=.05+.11*abs(math.sin(a*5)*math.cos(a*2+1)); p=Vector((math.cos(a),0,math.sin(a))); o=Vector((c[0],c[1]+.25,c[2])); tube([o+p*1.72,o+p*(1.72+h)],.012,glow('#3d8dff',4),False)
    body=mat('#1a2130',.3,.85); scr=mat('#081629',.2,emit='#0d3158',es=.7); ink=glow('#bfe9ff',2.4); dim=glow('#3f7db5',1.2); amber=glow('#ffb84d',5)
    def bars(e,w,z0,items,y=-.05):
        for (l,al,zz,m) in items: card(l,.085,.008,.042,((-w/2+.14+l/2) if al<0 else (w/2-.14-l/2),zz+z0,.066),(0,0,0),m,e)
    # desktop
    e=empty((-2.75,.25,1.36),(90,0,26)); card(2.55,1.66,.07,.08,(0,0,0),(0,0,0),body,e); card(2.41,1.52,.02,.05,(0,0,.036),(0,0,0),scr,e)
    bars(e,2.41,0,[(1.1,-1,.5,ink),(1.55,-1,.32,dim),(.9,1,.05,ink),(1.4,-1,-.2,dim),(.8,-1,-.36,dim)])
    card(.5,.19,.012,.09,(.83,-.56,.062),(0,0,0),amber,e); card(.42,.19,.012,.09,(.3,-.56,.062),(0,0,0),dim,e)
    cyl(.05,.5,(-2.75,.3,.3),body); cyl(.42,.04,(-2.75,.3,.03),body,bev=.01)
    # phone
    e=empty((2.55,-.1,1.12),(90,0,-24)); card(1.02,2.06,.09,.16,(0,0,0),(0,0,0),body,e); card(.94,1.98,.02,.13,(0,0,.046),(0,0,0),scr,e)
    bars(e,.94,0,[(.5,-1,.72,ink),(.62,-1,.5,dim),(.5,1,.24,ink),(.6,-1,.0,dim),(.42,-1,-.17,dim)]); card(.6,.2,.012,.1,(0,-.66,.075),(0,0,0),amber,e)
    for s,x in((-1,-1.62),(1,1.98)): 
        for k in(-.18,0,.18): tube([(s*.75,.05,c[2]+k*.6),(s*1.25,-.1,c[2]+k*1.5),(x,.0 if s<0 else -.2,1.35+k*1.2)],.008,cy)
    area((0,-5,5),c,4,230,'#cfe6ff'); area((-5,1,3),(-2.5,0,1),3,260,'#3f7dff'); area((5,1,3),(2.5,0,1),3,260,'#46d4ff')
    cam((0,-9.2,1.95),(-.05,0,1.42),39,(0,-.3,1.5),2.8); render('jarvis',.2)

def worldstate():
    reset('#05100f',.5)
    floor(mat('#071614',.35,.2,coat=.2),-.02)
    g=mat('#0f3b36',.6,emit='#1f8f80',es=.35)
    for i in range(-14,15): tube([(i*.5,-7,-.01),(i*.5,7,-.01)],.005,g,False); tube([(-7,i*.5,-.01),(7,i*.5,-.01)],.005,g,False)
    # the desk
    wood=mat('#5b3a25',.45,coat=.25); box((4.5,2.5,.12),(0,0,.95),wood,.03)
    for x in(-2.1,2.1):
        for y in(-1.1,1.1): box((.1,.1,.9),(x,y,.45),mat('#1c2322',.4,.6),.01)
    T=1.01; teal=glow('#5ff5d6',5); vio=glow('#a58bff',4.5)
    # what is there now
    white=mat('#e9efe9',.3,coat=.5); cyl(.27,.62,(1.35,-.15,T+.31),white,bev=.025); torus(.17,.04,(1.68,-.15,T+.31),white,(90,0,0)); cyl(.23,.01,(1.35,-.15,T+.6),mat('#2c1710',.2))
    box((1.0,.72,.16),(-.1,-.35,T+.08),mat('#c2452d',.5),.02,(0,0,-14)); box((.96,.69,.11),(-.1,-.365,T+.08),mat('#f1ead8',.8),0,(0,0,-14))
    box((.42,.82,.05),(-1.45,-.25,T+.03),mat('#11151c',.2,.5,coat=.6),.02,(0,0,16)); box((.37,.76,.01),(-1.45,-.25,T+.056),mat('#0c2a3a',.1,emit='#3aa6d8',es=.8),0,(0,0,16))
    def wire(cc,s,m,rz=0,r=.008):
        e=empty(cc,(0,0,rz)); x,y,z=[v/2 for v in s]; P=[(a*x,b*y,d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)]
        for i,p in enumerate(P):
            for q in P[i+1:]:
                if sum(abs(u-v)>1e-6 for u,v in zip(p,q))==1: tube([p,q],r,m,False,e)
    wire((1.45,-.15,T+.33),(.95,.72,.8),teal,0,.011); wire((-.1,-.35,T+.1),(1.16,.88,.34),teal,-14,.011); wire((-1.45,-.25,T+.06),(.56,.96,.22),teal,16,.011)
    # where each thing used to be
    wire((.55,.78,T+.33),(.75,.62,.7),vio,0,.006); wire((-.85,.75,T+.1),(1.1,.8,.24),vio,10,.006); wire((-1.95,.7,T+.05),(.46,.86,.12),vio,-6,.006)
    def path(a,b,h):
        for k in range(1,15):
            t=k/15; p=Vector(a).lerp(Vector(b),t); p.z+=h*math.sin(math.pi*t); sphere(.021,p,vio if t<.5 else teal,12)
    path((.55,.78,T+.4),(1.35,-.15,T+.7),.75); path((-.85,.75,T+.15),(-.1,-.35,T+.2),.6); path((-1.95,.7,T+.1),(-1.45,-.25,T+.1),.45)
    # the camera doing the remembering
    e=empty((0,1.7,2.85),(0,0,0)); box((.5,.34,.34),(0,1.7,2.85),mat('#e6ece8',.35,coat=.4),.05,(-38,0,0)); cyl(.13,.2,(0,1.48,2.68),mat('#0a0d10',.1,.5,coat=1),(52,0,0)); cyl(.085,.012,(0,1.395,2.615),glow('#7dffe4',8),(52,0,0))
    beam=mat('#5ff5d6',1,emit='#5ff5d6',es=.16,alpha=.035); ap=Vector((0,1.4,2.62)); cs=[Vector(v) for v in((-2.2,-1.15,T+.01),(2.2,-1.15,T+.01),(2.2,1.15,T+.01),(-2.2,1.15,T+.01))]
    me=D.meshes.new('f'); me.from_pydata([ap]+cs,[],[(0,1,2),(0,2,3),(0,3,4),(0,4,1)]); add(D.objects.new('f',me),beam,smooth=False)
    for q in cs: tube([ap,q],.006,glow('#5ff5d6',1.6),False)
    area((-4,-4,6),(0,0,1),3,420,'#eafff8'); area((4,3,4),(0,0,1),3,320,'#8f7bff'); area((0,-6,2),(0,0,1),4,50)
    cam((3.7,-7.2,4.6),(.0,.2,1.45),43); render('worldstate',.35)

def beyond_chat():
    reset('#c6d6c8',.85)
    floor(mat('#9dbba4',.6),0,120); green=mat('#1f5a41',.35,coat=.3); cream=mat('#fffdf7',.5,coat=.15); ink=mat('#1c2621',.7); soft=mat('#a9b3a6',.7); lite=mat('#d3ddd0',.6); gold=mat('#d99a2b',.35,coat=.3); mint=mat('#8fc7a6',.5)
    # the chat
    e=empty((-2.75,.35,1.75),(90,0,20)); 
    def bub(w,h,x,y,m,lines,lm,s):
        card(w,h,.16,.24,(x,y,0),(0,0,0),m,e); card(.34,.34,.14,.03,(x+s*(w/2-.3),y-h/2+.02,0),(0,0,45),m,e)
        for i,l in enumerate(lines): card(l,.085,.02,.042,(x-w/2+.26+l/2,y+h/2-.27-.2*i,.09),(0,0,0),lm,e)
    bub(2.25,.95,-.1,.95,green,(1.6,1.75,1.0),mat('#dff0e4',.6),1); bub(1.95,.75,.2,-.15,cream,(1.35,.9),soft,-1); bub(1.5,.55,-.35,-1.05,green,(.95,),mat('#dff0e4',.6),1)
    # what is left when the chat is over
    def doc(loc,rot,w,h,kind):
        e=empty(loc,rot); card(w,h,.07,.09,(0,0,0),(0,0,0),cream,e); z=.045
        card(w*.5,.12,.015,.03,(-w/2+.2+w*.25,h/2-.27,z),(0,0,0),ink,e); card(w*.32,.06,.012,.03,(-w/2+.2+w*.16,h/2-.46,z),(0,0,0),gold,e)
        if kind=='bars':
            for i,v in enumerate((.35,.55,.48,.8,1.02)): card(.19,v,.05,.03,(-w/2+.36+i*.33,-h/2+.62+v/2,z),(0,0,0),green if i==4 else mint,e)
            for i,l in enumerate((w-.4,w*.6)): card(l,.06,.012,.03,(-w/2+.2+l/2,-h/2+.4-.15*i,z),(0,0,0),soft,e)
        if kind=='list':
            for i in range(4): y=h/2-.8-i*.38; cyl(.095,.03,(-w/2+.31,y,z),green if i<3 else lite,parent=e); card(w*.58,.07,.012,.035,(-w/2+.52+w*.29,y,z),(0,0,0),soft,e)
        if kind=='table':
            for r in range(5):
                for c in range(3): card(w*.25,.19,.012,.03,(-w/2+.2+w*.125+c*w*.29,h/2-.8-r*.29,z),(0,0,0),(mint if c==2 and r else lite) if r else green,e)
    doc((2.75,1.0,1.55),(86,0,-20),1.9,2.6,'table'); doc((.15,.75,1.62),(87,0,-3),1.9,2.6,'list'); doc((1.45,-.25,1.5),(84,0,-12),2.0,2.75,'bars')
    for i in range(5): t=i/4; sphere(.05+.012*i,(-1.32+.42*i*.8,-.25-.1*i,1.95+.34*math.sin(t*math.pi)),gold,24)
    area((-5,-5,8),(0,0,1),3.5,950,'#fff2dc'); area((6,0,5),(0,0,1),4,260,'#d6ecff')
    cam((0,-9,2.5),(-.02,0,1.55),37); render('beyond-chat',0)

def studio():
    reset('#efece6',.9)
    floor(mat('#d9d4ca',.42,coat=.1),0,120); black=mat('#121212',.35,coat=.3)
    def win(w,h,loc,rot,f,r=.09):
        e=empty(loc,rot); card(w+.07,h+.07,.09,r+.03,(0,0,0),(0,0,0),black,e); card(w,h,0,r,(0,0,.066),(0,0,0),None,e,img(f,1.0)); return e
    win(4.0,2.5,(-1.75,.85,1.72),(90,0,13),'kinetic-type-d.webp'); win(3.7,2.31,(1.85,.35,1.5),(90,0,-17),'particle-sculpt-d.webp')
    win(.98,2.12,(.02,-1.0,1.14),(90,0,-3),'kinetic-type-m.webp',.14); win(.8,1.73,(3.6,-.75,.95),(90,0,-20),'particle-sculpt-m.webp',.12)
    # taken apart: outline frames lifting off
    red=mat('#ff4b22',.4,emit='#ff4b22',es=.6)
    for k,(w,h,x,y,z,rz) in enumerate(((4.35,2.85,-1.85,1.5,1.98,13),(1.5,1.0,-3.95,-.4,.62,16))):
        e=empty((x,y,z),(90,0,rz)); P=[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)]
        for i in range(4): tube([P[i],P[(i+1)%4]],.011,red,False,e); box((.1,.1,.03),P[i],red,.005,parent=e)
    sphere(.24,(-2.95,-1.15,.24),mat('#ffb3dd',.35,coat=.4)); box((.42,.42,.42),(2.2,-1.55,.21),mat('#1b3dff',.35,coat=.4),.04,(0,0,28))
    area((-5,-5,8),(0,0,1),3.5,900,'#fff4e6'); area((6,1,5),(0,0,1),4,250,'#d8e4ff')
    cam((0,-9.2,2.35),(-.05,0,1.5),34.5); render('frontend-lab',.1)

def register2park():
    reset('#04100d',.5)
    asph=mat('#141a1b',.55,coat=.25); floor(asph)
    paint=mat('#dfe9e4',.6,emit='#dfe9e4',es=.12); grn=glow('#33f0a0',6)
    for x in(-4.35,-1.45,1.45,4.35): box((.09,4.4,.01),(x,.6,.005),paint,0)
    for a,b in(((-1.3,-1.45,.03),(1.3,-1.45,.03)),((1.3,-1.45,.03),(1.3,2.65,.03)),((1.3,2.65,.03),(-1.3,2.65,.03)),((-1.3,2.65,.03),(-1.3,-1.45,.03))): tube([a,b],.022,grn,False)
    def car(x,y,bodyc,lit=True):
        e=empty((x,y,0)); m=mat(bodyc,.22,.35,coat=1); gl=mat('#0a1215',.05,.4,coat=1); tyre=mat('#0b0b0c',.8); rim=mat('#aeb8bb',.25,.9)
        def prism(prof,w,mt,bev,taper=1):
            n=len(prof); V=[(-w/2*(taper if z>.85 else 1),yy,z) for yy,z in prof]+[(w/2*(taper if z>.85 else 1),yy,z) for yy,z in prof]; F=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
            me=D.meshes.new('p'); me.from_pydata(V,[],F); me.update(); o=add(D.objects.new('p',me),mt,smooth=False,parent=e); bevel(o,bev,5); o.data.shade_auto_smooth(angle=.7) if hasattr(o.data,'shade_auto_smooth') else None; return o
        prism([(-1.85,.28),(-1.9,.6),(-1.72,.76),(-.85,.86),(1.45,.86),(1.86,.78),(1.88,.3)],1.62,m,.09)
        prism([(-.95,.84),(-.38,1.32),(.95,1.34),(1.5,.84)],1.46,gl,.06,.84); prism([(-.36,1.30),(.93,1.32),(.88,1.38),(-.28,1.37)],1.22,m,.03)
        for yy in(-1.18,1.18):
            for s in(-1,1): cyl(.33,.22,(s*.74,yy,.33),tyre,(0,90,0),bev=.04,parent=e); cyl(.2,.235,(s*.745,yy,.33),rim,(0,90,0),bev=.02,parent=e)
        for s in(-1,1): box((.34,.05,.1),(s*.56,-1.86,.62),glow('#f2fff8',9 if lit else 0.4),.02,parent=e)
        box((.62,.03,.15),(0,-1.915,.44),mat('#e9efe9',.5),.01,parent=e); box((.9,.04,.07),(0,-1.9,.6),mat('#0b0f10',.3),.01,parent=e)
        return e
    car(0,.65,'#e9efe9'); car(-2.9,.85,'#22384a',False); car(2.9,.85,'#3a4644',False)
    # the filled form, waiting for a person
    e=empty((1.75,-1.75,1.5),(80,0,-14)); card(1.72,2.02,.05,.12,(0,0,0),(0,0,0),mat('#0d2a20',.25,emit='#0f3a2b',es=.5,coat=.5),e); ink=glow('#c9ffe6',2.2); fld=mat('#164736',.4,emit='#1d6b50',es=.45)
    card(.8,.09,.01,.045,(-.3,.78,.035),(0,0,0),ink,e)
    for i in range(3):
        y=.45-.36*i; card(1.42,.27,.012,.06,(0,y,.035),(0,0,0),fld,e); card((.8,.62,.95)[i],.07,.008,.035,(-.6+(.8,.62,.95)[i]/2,y,.05),(0,0,0),ink,e)
        tube([(.48,y+.0,.06),(.53,y-.05,.06),(.63,y+.07,.06)],.014,grn,False,e)
    card(1.42,.32,.03,.1,(0,-.74,.045),(0,0,0),mat('#19b877',.3,emit='#25e09a',es=1.1),e); text('Review',.19,(0,-.74,.07),(0,0,0),mat('#04140d',.6),'CENTER',parent=e)
    area((-3,-4,7),(0,0,.5),3,520,'#dcfff0'); area((4,4,5),(0,0,.5),3,480,'#33f0a0'); area((-6,0,2.5),(0,0,.5),2.5,160,'#5aa8ff')
    cam((-2.1,-8.4,4.0),(.42,-.1,.85),43); render('register2park-automation',.3)

def aws():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(os.environ['AWS_HACK26_REPO'],'assets/machining-cell.blend'))
    for o in list(D.objects):
        if o.type in('LIGHT','CAMERA'): D.objects.remove(o)
    bed=D.objects['Monolithic bed'].data.materials[0]; bed.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=hexc('#5b9db0'); bed.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.1
    w=C.scene.world or D.worlds.new('w'); C.scene.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background'); b.inputs[0].default_value=hexc('#2a3d49'); b.inputs[1].default_value=.75
    floor(mat('#223440',.5,.1,coat=.15),-.05,120); g=mat('#3c5563',.8,emit='#3c5563',es=.12)
    for i in range(-20,21): tube([(i*.5,-10,-.045),(i*.5,10,-.045)],.005,g,False); tube([(-10,i*.5,-.045),(10,i*.5,-.045)],.005,g,False)
    area((-4,-6,8),(0,0,1.2),3,1000,'#fff0dc'); area((6,2,5),(0,0,1.2),4,520,'#8fd0e6'); area((0,-7,2),(0,0,1.2),4,130)
    cam((5.3,-8.9,5.3),(.05,0,1.3),49); render('aws-hack26',.55)

for n in which: globals()[n]()
