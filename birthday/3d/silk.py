# чёрный шёлк: python silk.py lo|hi out.png
from lib import *
from scipy.ndimage import gaussian_filter as G
lo=sys.argv[1]=='lo'; n=700 if lo else 1300
Y,X=np.mgrid[0:n,0:n].astype(F)/n; rng=np.random.default_rng(11)
def ns(s,sx,sy): a=G(rng.normal(size=(n,n)).astype(F),(sy*n,sx*n),mode='wrap'); return a/a.std()
w1,w2,w3=ns(1,.16,.16),ns(1,.10,.12),ns(1,.05,.07)
u=(X*.80+Y*.60)+w1*.055; q=u*2*np.pi
h=.115*np.sin(q*2.1+w2*.9)+.055*np.sin(q*4.3+w1*1.6+1.)+.020*np.sin(q*9.+w2*2.4+w3*.8)+.006*w3
h=h-.03*np.abs(np.sin(q*2.1+w2*.9))**.5
x=(X-.5)*4; y=(Y-.5)*4; V=np.stack([x,y,h*1.25],-1).reshape(-1,3); i=np.arange((n-1)*n).reshape(n-1,n)[:,:-1].ravel(); T=np.stack([i,i+1,i+n+1,i+n],1)
m=mat('silk',(.0065,.006,.0065),0,.36); B=m.node_tree.nodes['Principled BSDF']; B.inputs['Anisotropic'].default_value=.55; B.inputs['Specular IOR Level'].default_value=.62; B.inputs['Sheen Weight'].default_value=.10; B.inputs['Sheen Roughness'].default_value=.35; B.inputs['Sheen Tint'].default_value=(.8,.7,.6,1)
o=mesh('silk',V,T,m)
light((-3.6,2.2,1.9),(0,0,0),.9,150,(1,.80,.55),3.4); light((3.8,-1.6,1.7),(0,0,0),.5,60,(.82,.88,1),3.4); light((0,4.2,2.4),(0,.4,0),3.,46,(1,.93,.82),.5)
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=24 if lo else 64; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.max_bounces=3; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - High Contrast'; s.render.threads_mode='FIXED'; s.render.threads=1
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0
c=bpy.data.cameras.new('c'); c.lens=50; co=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(co); co.location=(0,0,4.6); s.camera=co
k=.5 if lo else 1; s.render.resolution_x=int(1500*k); s.render.resolution_y=int(1500*k); s.render.filepath=sys.argv[2]; t=time.time(); bpy.ops.render.render(write_still=True); print('silk',round(time.time()-t))
