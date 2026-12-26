# shared helpers for the project cover renders (Blender 5, Cycles)
import bpy, math, random, sys, os
from mathutils import Vector, Matrix
C=bpy.context; D=bpy.data
HERE=os.path.dirname(os.path.abspath(__file__))
def hexc(h,k=1):
    h=h.lstrip('#'); f=lambda v:(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)
    return tuple(f(int(h[i:i+2],16)/255)*k for i in (0,2,4))+(1,)
def reset(bg='#05070c',strength=1):
    GLOSS[0]=strength>.7
    bpy.ops.wm.read_factory_settings(use_empty=True)
    w=D.worlds.new('w'); C.scene.world=w; w.use_nodes=True
    n=w.node_tree.nodes; b=n.get('Background') or n.new('ShaderNodeBackground')
    b.inputs[0].default_value=hexc(bg); b.inputs[1].default_value=strength
    o=n.get('World Output') or n.new('ShaderNodeOutputWorld'); w.node_tree.links.new(b.outputs[0],o.inputs[0])
_m={}
def mat(color='#888888',rough=.4,metal=0,emit=None,es=0,trans=0,alpha=1,coat=0,key=None):
    m=D.materials.new('m'); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; I=p.inputs
    I['Base Color'].default_value=hexc(color); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal
    I['Transmission Weight'].default_value=trans; I['Alpha'].default_value=alpha; I['Coat Weight'].default_value=coat
    if emit: I['Emission Color'].default_value=hexc(emit); I['Emission Strength'].default_value=es
    return m
def glow(c,s=5): return mat('#000000',1,emit=c,es=.55+s*.16)
def img(path,emit=1,rough=.35):
    m=mat('#000000',rough); t=m.node_tree; i=t.nodes.new('ShaderNodeTexImage'); i.image=D.images.load(os.path.join(HERE,path)); i.extension='EXTEND'
    p=t.nodes['Principled BSDF']; t.links.new(i.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=emit
    return m
def add(o,m=None,loc=(0,0,0),rot=(0,0,0),scale=None,smooth=True,parent=None):
    if o.name not in C.scene.collection.objects: C.scene.collection.objects.link(o)
    o.location=loc; o.rotation_euler=[math.radians(r) for r in rot]
    if scale is not None: o.scale=scale if hasattr(scale,'__len__') else (scale,)*3
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if smooth and o.type=='MESH': o.data.shade_smooth()
    if parent: o.parent=parent
    return o
def last(m=None,smooth=True,parent=None):
    o=C.object
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if smooth and o.type=='MESH': o.data.shade_smooth()
    if parent: o.parent=parent
    return o
def bevel(o,w=.03,s=4):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=s; b.limit_method='ANGLE'; return o
def box(size,loc=(0,0,0),m=None,bev=.03,rot=(0,0,0),parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=[math.radians(r) for r in rot]); o=C.object; o.scale=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); last(m,parent=parent)
    if bev: bevel(o,bev)
    return o
def sphere(r,loc,m=None,seg=48,parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=loc,segments=seg,ring_count=seg//2); return last(m,parent=parent)
def cyl(r,h,loc,m=None,rot=(0,0,0),r2=None,bev=0,v=64,parent=None):
    bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r if r2 is None else r2,depth=h,location=loc,rotation=[math.radians(x) for x in rot],vertices=v); o=last(m,False,parent)
    if bev: bevel(o,bev)
    o.data.shade_auto_smooth(angle=.6) if hasattr(o.data,'shade_auto_smooth') else None
    return o
def torus(R,r,loc,m=None,rot=(0,0,0),parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=loc,rotation=[math.radians(x) for x in rot],major_segments=160,minor_segments=12); return last(m,parent=parent)
def card(w,h,d=.05,r=.12,loc=(0,0,0),rot=(0,0,0),m=None,parent=None,front=None):
    """rounded plate, standing in local XY, facing +Z. front: image material for its face"""
    c=D.curves.new('c','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; s=c.splines.new('POLY'); pts=[]
    for cx,cy,a0 in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for k in range(13): a=math.radians(a0+k*7.5); pts.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,0,1)
    s.use_cyclic_u=True
    if not front: c.extrude=d/2; c.bevel_depth=min(.012,d/4); c.bevel_resolution=3
    o=D.objects.new('card',c); add(o,m or front,loc,rot,parent=parent)
    if front:
        C.view_layer.update(); me=D.meshes.new_from_object(o); [me.uv_layers.remove(u) for u in list(me.uv_layers)]; uv=me.uv_layers.new(name='UVMap'); uv.active_render=True
        for l in me.loops: v=me.vertices[l.vertex_index].co; uv.data[l.index].uv=(v.x/w+.5,v.y/h+.5)
        D.objects.remove(o); o=D.objects.new('face',me); add(o,front,loc,rot,parent=parent)
    return o
def tube(pts,r=.02,m=None,bez=True,parent=None):
    c=D.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; c.resolution_u=24
    if bez:
        s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
        for b,p in zip(s.bezier_points,pts): b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
    else:
        s=c.splines.new('POLY'); s.points.add(len(pts)-1)
        for b,p in zip(s.points,pts): b.co=(*p,1)
    c.use_fill_caps=True
    return add(D.objects.new('tube',c),m,parent=parent)
def text(t,size=.3,loc=(0,0,0),rot=(0,0,0),m=None,align='LEFT',font='segoeuib.ttf',d=.004,parent=None):
    c=D.curves.new('x','FONT'); c.body=t; c.size=size; c.align_x=align; c.align_y='CENTER'; c.extrude=d
    c.font=D.fonts.load('C:/Windows/Fonts/'+font,check_existing=True); return add(D.objects.new('text',c),m,loc,rot,parent=parent)
def empty(loc=(0,0,0),rot=(0,0,0),scale=1):
    o=D.objects.new('e',None); return add(o,None,loc,rot,scale)
GLOSS=[True]
def area(loc,target=(0,0,0),size=4,power=300,color='#ffffff',sy=None):
    l=D.lights.new('l','AREA'); l.size=size; l.energy=power; l.color=hexc(color)[:3]
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=D.objects.new('l',l); add(o,None,loc); o.visible_glossy=GLOSS[0]; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def floor(m,z=0,size=80):
    bpy.ops.mesh.primitive_plane_add(size=size,location=(0,0,z)); return last(m)
def cam(loc,target,lens=50,dof=None,f=2.8):
    c=D.cameras.new('c'); c.lens=lens; o=D.objects.new('c',c); add(o,None,loc); o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); C.scene.camera=o
    if dof is not None: c.dof.use_dof=True; c.dof.focus_distance=(Vector(dof)-Vector(loc)).length; c.dof.aperture_fstop=f
    return o
def fog(density=.02,color='#8899ff',size=30,aniso=.4):
    bpy.ops.mesh.primitive_cube_add(size=size); o=C.object; m=D.materials.new('fog'); m.use_nodes=True; t=m.node_tree; t.nodes.clear()
    v=t.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value=density; v.inputs['Color'].default_value=hexc(color); v.inputs['Anisotropy'].default_value=aniso
    out=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(v.outputs[0],out.inputs['Volume']); o.data.materials.append(m); return o
def render(name,exposure=0,look='AgX - Medium High Contrast',samples=None,view='Khronos PBR Neutral'):
    s=C.scene; draft='--draft' in sys.argv; s.render.engine='CYCLES'; p=C.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
    for d in p.devices: d.use=d.type=='OPTIX'
    s.cycles.device='GPU'; s.cycles.samples=48 if draft else (samples or 256); s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.max_bounces=8; s.cycles.sample_clamp_indirect=8
    s.render.resolution_x,s.render.resolution_y=(800,500) if draft else (1920,1200); s.view_settings.view_transform=view; s.view_settings.look=look if view=='AgX' else 'None'; s.view_settings.exposure=exposure
    s.render.image_settings.file_format='PNG'; s.render.filepath=os.path.join(HERE,'out',name+('-draft' if draft else '')+'.png'); bpy.ops.render.render(write_still=True)
