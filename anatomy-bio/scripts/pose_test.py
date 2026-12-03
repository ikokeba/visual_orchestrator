import bpy, numpy as np, sys, json
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath="rig.blend")
ao=bpy.data.objects["rig"]
POSES=json.load(open("poses.json"))
def apply(pose):
    for pb in ao.pose.bones: pb.rotation_mode='QUATERNION'; pb.rotation_quaternion=(1,0,0,0)
    bpy.context.view_layer.update()
    for bn,tgt in pose.items():
        pb=ao.pose.bones[bn]; bpy.context.view_layer.update()
        M=ao.matrix_world@pb.matrix; d=(M.to_3x3()@Vector((0,1,0))).normalized()
        q_world=d.rotation_difference(Vector(tgt).normalized())
        R=M.to_3x3().to_quaternion()
        pb.rotation_quaternion=(R.inverted()@q_world@R)@pb.rotation_quaternion
        bpy.context.view_layer.update()
name=sys.argv[-1]; apply(POSES[name])
dg=bpy.context.evaluated_depsgraph_get(); out={}
for n in ["skin","arteries","veins","heart","joints"]:
    ob=bpy.data.objects[n].evaluated_get(dg); me=ob.to_mesh()
    V=np.array([ (ob.matrix_world@v.co)[:] for v in me.vertices]); F=np.array([tri for p in me.polygons for tri in ([p.vertices[:3]] if len(p.vertices)==3 else [[p.vertices[0],p.vertices[i],p.vertices[i+1]] for i in range(1,len(p.vertices)-1)])])
    out[n+"V"]=V; out[n+"F"]=F
out["bonesN"]=np.array([pb.name for pb in ao.pose.bones]); out["bonesH"]=np.array([(ao.matrix_world@pb.head)[:] for pb in ao.pose.bones]); out["bonesT"]=np.array([(ao.matrix_world@pb.tail)[:] for pb in ao.pose.bones])
np.savez_compressed(f"posed_{name}.npz",**out)
