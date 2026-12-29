"""Doubles the scans' resolution while keeping Vincent's own colour and grain.

usage: python tools/sharpen.py SRC_DIR WEIGHTS.pth
Reads SRC_DIR/full/<id>.jpg, writes SRC_DIR/full2/<id>.jpg. WEIGHTS is realesr-general-x4v3.pth
from https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.2.5.0 (BSD-3-Clause).
Needs numpy, opencv-python, onnx and onnxruntime. Only the walk-in world uses the result:
the pictures shown as paintings are the untouched scans.
"""
import sys, os, glob, io, pickle, zipfile
import cv2, numpy as np, onnx, onnxruntime as ort
from collections import OrderedDict
from onnx import helper as H, numpy_helper as N, TensorProto as T
SRC, WEIGHTS = sys.argv[1:3]

z=zipfile.ZipFile(WEIGHTS);root=[n for n in z.namelist() if n.endswith('data.pkl')][0][:-8]
class St: pass
def reb(st,off,size,stride,*a):
    arr=np.frombuffer(z.read(root+'data/'+st[2]),dtype=st[1]);n=int(np.prod(size)) if size else 1
    return arr[off:off+n].reshape(size).astype(np.float32)
class U(pickle.Unpickler):
    def find_class(s,m,n):
        if n=='_rebuild_tensor_v2':return reb
        if n=='_rebuild_parameter':return lambda d,*a:d
        if n=='OrderedDict':return OrderedDict
        if n=='FloatStorage':return np.float32
        if n=='HalfStorage':return np.float16
        raise Exception(m+n)
    def persistent_load(s,p):return ('s',p[1],p[2])
d=U(io.BytesIO(z.read(root+'data.pkl'))).load();d=d.get('params',d.get('params_ema',d))
keys=list(d);idx=sorted({int(k.split('.')[1]) for k in keys});nodes=[];init=[];x='in'
for i in idx:
    w=d[f'body.{i}.weight'];o=f'x{i}'
    if w.ndim==4:
        init+=[N.from_array(w,f'w{i}'),N.from_array(d[f'body.{i}.bias'],f'b{i}')];nodes.append(H.make_node('Conv',[x,f'w{i}',f'b{i}'],[o],kernel_shape=[3,3],pads=[1]*4))
    else: init.append(N.from_array(w.reshape(-1,1,1),f'w{i}'));nodes.append(H.make_node('PRelu',[x,f'w{i}'],[o]))
    x=o
init.append(N.from_array(np.array([1,1,4,4],np.float32),'sc'))
nodes+=[H.make_node('DepthToSpace',[x],['ps'],blocksize=4,mode='CRD'),H.make_node('Resize',['in','','sc'],['up'],mode='nearest',coordinate_transformation_mode='asymmetric',nearest_mode='floor'),H.make_node('Add',['ps','up'],['out'])]
g=H.make_graph(nodes,'g',[H.make_tensor_value_info('in',T.FLOAT,[1,3,None,None])],[H.make_tensor_value_info('out',T.FLOAT,[1,3,None,None])],init)
m=H.make_model(g,opset_imports=[H.make_opsetid('',13)]);m.ir_version=8;onnx.checker.check_model(m)

so=ort.SessionOptions();so.intra_op_num_threads=4;s=ort.InferenceSession(m.SerializeToString(),so)
def up(m,T=320,P=12):
    h,w=m.shape[:2];out=np.zeros((h*4,w*4,3),np.uint8);p=cv2.copyMakeBorder(m,P,P,P,P,cv2.BORDER_REFLECT)
    for y in range(0,h,T):
        for x in range(0,w,T):
            hh,ww=min(T,h-y),min(T,w-x);c=p[y:y+hh+2*P,x:x+ww+2*P,::-1].astype(np.float32)/255
            r=s.run(None,{'in':c.transpose(2,0,1)[None].copy()})[0][0].transpose(1,2,0)[P*4:(P+hh)*4,P*4:(P+ww)*4]
            out[y*4:(y+hh)*4,x*4:(x+ww)*4]=np.clip(r[...,::-1]*255,0,255)
    return out

os.makedirs(f'{SRC}/full2', exist_ok=True)
for f in sorted(glob.glob(f'{SRC}/full/*.jpg')):
    m=cv2.imread(f);h,w=m.shape[:2];q=(w*2,h*2)
    a=cv2.resize(up(m),q,interpolation=cv2.INTER_AREA).astype(np.float32);b=cv2.resize(m,q,interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    a+=cv2.GaussianBlur(b,(0,0),12)-cv2.GaussianBlur(a,(0,0),12)   # hold the scan's own colour
    cv2.imwrite(f.replace('/full/','/full2/'),np.clip(a*.58+b*.42,0,255).astype(np.uint8),[1,95])
