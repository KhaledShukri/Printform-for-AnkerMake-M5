"""Fixed trusted Blender script. Input is validated JSON, never generated Python."""
import sys,json,math,struct
from pathlib import Path
import bpy,bmesh
sys.path.insert(0,str(Path(__file__).resolve().parent))
from core import validate_scene
args=sys.argv[sys.argv.index('--')+1:]
scene=validate_scene(json.loads(Path(args[0]).read_text(encoding='utf-8')))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
body=None
for p in scene['parts']:
 shape=p['shape']
 if shape=='box':bpy.ops.mesh.primitive_cube_add(size=1)
 elif shape=='sphere':bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=1)
 elif shape=='cylinder':bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=1,depth=2)
 elif shape=='cone':bpy.ops.mesh.primitive_cone_add(vertices=64,radius1=1,radius2=0,depth=2)
 elif shape=='torus':bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=24,major_radius=1,minor_radius=.25)
 else:
  # Wedge / triangular prism / pyramid / capsule are built as closed meshes with the same natural size as the Cloud engine.
  bm0=bmesh.new()
  if shape=='capsule':
   # Built at its final size: round ends of radius min(width,depth)/2, straight cylinder between them (same as the Cloud engine).
   w,d,h=p['size'];c=min(min(w,d)/2,h/2);half=(h-2*c)/2
   bmesh.ops.create_uvsphere(bm0,u_segments=48,v_segments=24,radius=1)
   for v in bm0.verts:v.co=(v.co.x*w/2,v.co.y*d/2,v.co.z*c+(half if v.co.z>=-1e-9 else -half))
  else:
   if shape=='pyramid':
    points=[(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),(0,0,.5)];faces=[(0,3,2,1),(0,1,4),(1,2,4),(2,3,4),(3,0,4)]
   else:
    tri=[(-.5,-.5),(.5,-.5),(-.5,.5)] if shape=='wedge' else [(-.5,-.5),(.5,-.5),(0,.5)]
    points=[(x,y,z) for y in (-.5,.5) for x,z in tri];faces=[(0,2,1),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)]
   verts=[bm0.verts.new(c) for c in points]
   for f in faces:bm0.faces.new([verts[i] for i in f])
  bmesh.ops.recalc_face_normals(bm0,faces=list(bm0.faces))
  made=bpy.data.meshes.new(shape);bm0.to_mesh(made);bm0.free()
  holder=bpy.data.objects.new(shape,made);bpy.context.collection.objects.link(holder)
  bpy.ops.object.select_all(action='DESELECT');holder.select_set(True);bpy.context.view_layer.objects.active=holder
 obj=bpy.context.object;obj.dimensions=p['size'];bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 obj.rotation_euler=[math.radians(n) for n in p['rotation']];obj.location=p['position']
 if body is None:body=obj;continue
 bpy.context.view_layer.objects.active=body
 modifier=body.modifiers.new(name='CSG',type='BOOLEAN');modifier.operation='UNION' if p['operation']=='add' else 'DIFFERENCE';modifier.solver='EXACT';modifier.object=obj
 bpy.ops.object.modifier_apply(modifier=modifier.name);bpy.data.objects.remove(obj,do_unlink=True)
bpy.context.view_layer.update()
mesh=body.data;bm=bmesh.new();bm.from_mesh(mesh);bm.verts.ensure_lookup_table();bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
if not bm.verts or any(len(e.link_faces)!=2 for e in bm.edges) or abs(bm.calc_volume())<1e-6:raise ValueError('Open or empty mesh')
# Reject separate disconnected bodies: one approval/export represents one connected object.
seen=set();pending=[bm.verts[0]]
while pending:
 v=pending.pop()
 if v in seen:continue
 seen.add(v);pending.extend(e.other_vert(v) for e in v.link_edges if e.other_vert(v) not in seen)
if len(seen)!=len(bm.verts):raise ValueError('Disconnected parts')
bmesh.ops.triangulate(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free();mesh.calc_loop_triangles()
vertices=[body.matrix_world@v.co for v in mesh.vertices]
minimum=[min(v[i] for v in vertices) for i in range(3)];maximum=[max(v[i] for v in vertices) for i in range(3)]
if any(not 0<maximum[i]-minimum[i]<=[235,235,250][i]+.001 for i in range(3)) or len(mesh.loop_triangles)>200000:raise ValueError('M5 bounds/mesh limit')
offset=[(minimum[i]+maximum[i])/2 if i<2 else minimum[i] for i in range(3)]
with Path(args[1]).open('xb') as out:
 out.write(b'Printform AI Blender mm'.ljust(80,b'\0'));out.write(struct.pack('<I',len(mesh.loop_triangles)))
 for triangle in mesh.loop_triangles:
  points=[[vertices[j][i]-offset[i] for i in range(3)] for j in triangle.vertices]
  normal=(body.matrix_world.to_3x3()@triangle.normal).normalized()
  out.write(struct.pack('<12fH',*normal,*points[0],*points[1],*points[2],0))
