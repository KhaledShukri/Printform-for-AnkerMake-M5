"""Cloud 3D engine: the same bounded scene JSON as the Blender driver, built with Manifold (no Blender on the free Space).
Every shape is closed by construction; the checks below mirror blender_driver.py (one connected body, M5 bounds, mesh limit)."""
import math,struct
import numpy as np
import manifold3d as m
try:from .core import validate_scene,DesignError
except ImportError:from core import validate_scene,DesignError
M5=[235,235,250]
# Natural size of each unit primitive (what Blender creates before obj.dimensions is applied).
BASE={'box':(1,1,1),'sphere':(2,2,2),'cylinder':(2,2,2),'cone':(2,2,2),'torus':(2.5,2.5,.5),'wedge':(1,1,1),'triprism':(1,1,1),'pyramid':(1,1,1),'capsule':(1,1,1)}
def primitive(shape,size=(1,1,1)):
 if shape=='box':return m.Manifold.cube((1,1,1),True)
 if shape=='sphere':return m.Manifold.sphere(1,48)
 if shape=='cylinder':return m.Manifold.cylinder(2,1,1,64,True)
 if shape=='cone':return m.Manifold.cylinder(2,1,0,64,True)
 if shape=='torus':return m.Manifold.revolve(m.CrossSection.circle(.25,24).translate((1,0)),64)
 if shape=='capsule':   # already built at its final size: round ends of radius min(width,depth)/2, cylinder between them
  w,d,h=size;c=min(min(w,d)/2,h/2);length=h-2*c;cap=lambda z:m.Manifold.sphere(1,48).scale((w/2,d/2,c)).translate((0,0,z))
  if length<1e-6:return cap(0)
  return m.Manifold.cylinder(length,1,1,64,True).scale((w/2,d/2,1))+cap(length/2)+cap(-length/2)
 def hull(points):return m.Manifold.hull_points(points)
 sides=(-.5,.5)   # y of the two triangle faces; the triangle lies in the x-z plane, base on z=-.5
 if shape=='wedge':tri=[(-.5,-.5),(.5,-.5),(-.5,.5)]
 elif shape=='triprism':tri=[(-.5,-.5),(.5,-.5),(0,.5)]
 else:return hull([(x,y,-.5) for x in (-.5,.5) for y in (-.5,.5)]+[(0,0,.5)])
 return hull([(x,y,z) for y in sides for x,z in tri])
def build(scene):
 scene=validate_scene(scene);body=None
 for p in scene['parts']:
  base=p['size'] if p['shape']=='capsule' else BASE[p['shape']];obj=primitive(p['shape'],p['size']).scale(tuple(p['size'][i]/base[i] for i in range(3)))
  obj=obj.rotate(tuple(p['rotation'])).translate(tuple(p['position']))
  if body is None:body=obj
  else:body=body+obj if p['operation']=='add' else body-obj
 if body.is_empty() or str(body.status())!='Error.NoError' or abs(body.volume())<1e-6:raise DesignError('geometry')
 if len(body.decompose())!=1:raise DesignError('geometry')   # one approval/export = one connected object
 return body
def to_stl(body):
 lo=body.bounding_box();size=[lo[3+i]-lo[i] for i in range(3)]
 if any(not 0<size[i]<=M5[i]+.001 for i in range(3)):raise DesignError('geometry')
 mesh=body.to_mesh();verts=np.asarray(mesh.vert_properties,dtype=np.float64)[:,:3];tris=np.asarray(mesh.tri_verts,dtype=np.int64)
 if len(tris)>200000:raise DesignError('mesh_limit')
 offset=np.array([(lo[0]+lo[3])/2,(lo[1]+lo[4])/2,lo[2]])   # centre on the bed, sit on the floor (same as the Blender driver)
 points=verts[tris]-offset
 normals=np.cross(points[:,1]-points[:,0],points[:,2]-points[:,0]);length=np.linalg.norm(normals,axis=1,keepdims=True);normals=normals/np.where(length==0,1,length)
 record=np.dtype([('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')]);data=np.zeros(len(tris),dtype=record)
 data['n']=normals;data['v']=points
 out=b'Printform AI Manifold mm'.ljust(80,b'\0')+struct.pack('<I',len(tris))+data.tobytes()
 if not 84<len(out)<=10*1024*1024:raise DesignError('mesh_limit')
 return out
def render_scene(scene):return to_stl(build(scene))
