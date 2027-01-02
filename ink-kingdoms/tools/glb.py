import json,struct,io,numpy as np
from PIL import Image
CT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,path):
        d=open(path,'rb').read()
        if path.endswith('.glb'):
            L=struct.unpack('<I',d[12:16])[0]; s.j=json.loads(d[20:20+L]); s.b=[d[20+L+8:]]
            im=s.j['images'][0]; bv=s.j['bufferViews'][im['bufferView']]; o=bv.get('byteOffset',0); s.img=Image.open(io.BytesIO(s.b[0][o:o+bv['byteLength']])).convert('RGB')
        else:
            import os; s.j=json.loads(d); r=os.path.dirname(path); s.b=[open(r+'/'+b['uri'],'rb').read() for b in s.j['buffers']]; s.img=Image.open(r+'/'+s.j['images'][0]['uri']).convert('RGB')
        s.tex=np.asarray(s.img)
    def acc(s,i):
        a=s.j['accessors'][i]; bv=s.j['bufferViews'][a['bufferView']]; t=np.dtype('<'+CT[a['componentType']]); n=NC[a['type']]; o=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride') or t.itemsize*n; raw=s.b[bv['buffer']]
        r=np.frombuffer(raw,np.uint8,count=st*(a['count']-1)+t.itemsize*n,offset=o); r=np.lib.stride_tricks.as_strided(r,(a['count'],t.itemsize*n),(st,1)).copy().view(t).reshape(a['count'],n)
        return r
    def sample(s,uv):
        h,w,_=s.tex.shape; x=np.clip((uv[:,0]%1)*w,0,w-1).astype(int); y=np.clip((uv[:,1]%1)*h,0,h-1).astype(int); return s.tex[y,x]
