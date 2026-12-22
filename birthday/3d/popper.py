from lib import *
# хлопушка: конус из красно-золотой фольги, чёрная лаковая рукоять, золотые кольца, внутри конфетти
R0,R1,H0,H1=.105,.185,.20,.74; nu,nv=720,420; U,W=np.meshgrid(np.linspace(0,1,nu,endpoint=False),np.linspace(0,1,nv)); a=U*2*np.pi; r=R0+(R1-R0)*W+.0014*np.sin(a*11+W*17)
V=np.stack([r*np.cos(a),r*np.sin(a),H0+W*(H1-H0)],-1).reshape(-1,3).astype(F); I=np.arange(nu*nv).reshape(nv,nu); J=np.roll(I,-1,1); T=np.stack([I[:-1],J[:-1],J[1:],I[1:]],-1).reshape(-1,4)
u,w=U.ravel().astype(F),W.ravel().astype(F); n=len(V); b=np.modf(u*4+w*1.5+8)[0]; e=np.minimum(np.abs(b-.5),np.minimum(b,1-b))
col=np.where((b<.5)[:,None],np.array((.42,.006,.018),F),np.array((.95,.52,.10),F)).astype(F); met=np.full(n,.95,F); k=e<.03; col[k]=(.85,.84,.80); met[k]=.15
o=mesh('tube',V,T,body_mat()); attr(o,'col',col); attr(o,'pbr',np.stack([met,np.full(n,.24,F),np.zeros(n,F)],1)); attr(o,'fx',np.stack([np.zeros(n),np.zeros(n),np.full(n,.8)],1))
gold=mat('g',(1.,.62,.17),1,.20,noise=14); blk=mat('b',(.010,.010,.012),0,.16,coat=1); dk=mat('d',(.02,.008,.008),0,.8)
lathe('grip',[(0,-.012),(.080,-.012),(.092,0),(.094,.02),(.099,.19),(.104,.20)],blk); 
for z_,r_ in((.012,.095),(.198,.106),(H1,R1)): lathe('ring',[(r_-.006,-.014),(r_+.008,-.011),(r_+.013,0),(r_+.008,.011),(r_-.006,.014)],gold,(0,0,z_))
lathe('in',[(R1-.004,0),(R1-.016,-.10),(0,-.10)],dk,(0,0,H1))
g=np.random.default_rng(3); cols=[gold,mat('r',(.62,.012,.03),1,.26),mat('s',(.80,.80,.82),1,.22)]
for i in range(150):
    an,rr=g.uniform(0,6.28),(R1-.035)*math.sqrt(g.random()); box('c',(rr*math.cos(an),rr*math.sin(an),H1-.055+g.uniform(0,.05)),(.017,.010,.0008),cols[i%3],.0003,tuple(g.uniform(-70,70,3)))
tube('str',[(0,0,-.01),(.012,0,-.05),(-.012,0,-.09),(.006,0,-.13)],.005,gold); lathe('bead',[(0,-.016),(.012,-.011),(.016,0),(.012,.011),(0,.016)],gold,(.006,0,-.14))
for ob in list(bpy.data.objects):
    if ob.type in('MESH','CURVE') :
        from mathutils import Matrix; ob.matrix_world=Matrix.Rotation(math.radians(20),4,'X')@ob.matrix_basis
main('popper',(-.27,.27,-.20,.86),420,720,56,env=.34)
