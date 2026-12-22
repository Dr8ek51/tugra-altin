# Taranmış fotoğraf dokularını (CC0) dükkânın renklerine getirir ve site/dokular.js içine paketler.
# Kullanım: python araclar/doku.py <indirilen_dosyalar> site/dokular.js
import sys,io,json,base64,numpy as np,cv2
from PIL import Image
src,out=sys.argv[1:3]; D={}
def L(n,s): 
    a=Image.open(f'{src}/{n}_{s}.jpg').convert('RGB'); m=min(a.size); return np.asarray(a.crop((0,0,m,m)).resize((2048,2048),3)).astype(np.float32)
def put(k,a,n,q):
    b=io.BytesIO(); Image.fromarray(np.clip(a,0,255).astype(np.uint8)).resize((n,n),3).save(b,'WEBP',quality=q,method=4); D[k]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode(); print(k,n,len(b.getvalue())//1024,'KB')
lum=lambda a:(a@np.array([.3,.59,.11],np.float32))[...,None]
def grade(a,mean,con=1.,sat=1.):
    m=a.mean((0,1),dtype=np.float64).astype(np.float32); r=a/m; g=lum(r); r=g+(r-g)*sat; return np.array(mean,np.float32)*np.power(np.clip(r,.02,4),con)
gray=lambda r:np.repeat(r[...,:1],3,2)
# ceviz
put('walnut_c',grade(L('walnut_veneer','c'),(110,73,50),1.7,1.0),2048,82); put('walnut_n',L('walnut_veneer','n'),1024,84); r=L('walnut_veneer','r'); put('walnut_r',gray(r)*.42+18,1024,75)
# traverten: plaka kesimi ve derz gölgelendiricide (shade.js)
c=grade(L('travertine','c'),(221,199,166),1.25,1.05); n=L('travertine','n'); r=gray(L('travertine','r'))*1.2+26
put('travertine_c',c,2048,80); put('travertine_n',n,1024,84); put('travertine_r',r,512,75)
# zemin: gerçek mermer karolarından 60 cm'lik düzgün döşeme (3x3 = 1.8 m)
m=L('marble_01','c'); rng=np.random.default_rng(4); T=682; F=np.zeros((T*3,T*3,3),np.float32); H=np.ones((T*3,T*3),np.float32)
spots=[(60,8,400),(760,8,400),(1420,8,400),(170,455,430),(500,455,430),(1450,455,430),(1260,940,430),(160,1460,460),(680,1460,460)]; rng.shuffle(spots)
def fb(n,o,sd,base=3):
    g=np.random.default_rng(sd); s=np.zeros((n,n),np.float32)
    for i in range(o): k=base*2**i; s+=cv2.resize(g.standard_normal((k+3,k+3)).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC)*.5**i
    return s
yy,xx=np.mgrid[0:T,0:T].astype(np.float32)/T
for i,(x,y,w) in enumerate(spots):
    p=cv2.resize(m[y:y+w,x:x+w],(T,T),interpolation=cv2.INTER_LANCZOS4); p=np.rot90(p,rng.integers(4)).copy(); lo=cv2.GaussianBlur(p,(0,0),T/5); p=p/lo; g=lum(p); p=g+(p-g)*.8; p=np.power(np.clip(p,.3,2),1.25)
    col=np.array((231,217,194),np.float32)*rng.uniform(.965,1.03)
    cl=fb(T,5,i*7+1)[...,None]; t=p*col*(1+.009*cl)
    for v in range(3): # damarlar
        a=rng.uniform(0,3.14); d=(xx-rng.uniform(.1,.9))*np.cos(a)+(yy-rng.uniform(.1,.9))*np.sin(a)+fb(T,6,i*31+v+50)*.075
        w0=(.0022,.0045,.0015)[v]*(1+.8*fb(T,3,i*13+v+90)); k=np.exp(-np.abs(d)/np.clip(w0,.0006,1))*np.clip(.55+.5*fb(T,4,i*17+v+9),0,1)+.22*np.exp(-np.abs(d)/.03); t=t*(1-k[...,None]*np.array((.24,.33,.42),np.float32)*(1.,.75,.6)[v])
    Y,X=divmod(i,3); F[Y*T:Y*T+T,X*T:X*T+T]=t
for q in range(3):
    F[q*T:q*T+2,:]=(168,150,126);F[:,q*T:q*T+2]=(168,150,126);H[q*T:q*T+3,:]=0;H[:,q*T:q*T+3]=0
put('marble_c',F,2048,82); h=cv2.GaussianBlur(H,(0,0),1.2)*3; gx=np.roll(h,1,1)-np.roll(h,-1,1); gy=np.roll(h,-1,0)-np.roll(h,1,0); nn=np.stack([gx*.4,gy*.4,np.ones_like(h)],2); nn/=np.linalg.norm(nn,axis=2,keepdims=True); put('marble_n',nn*127.5+127.5,1024,86)
rr=26+np.abs(fb(T*3,6,77,4))*7+(1-H)*130; put('marble_r',np.repeat(rr[...,None],3,2),512,75)
# cephe taşı
a=L('beige_wall_001','c'); l=lum(a); put('stone_c',np.array((216,197,176),np.float32)*np.power(np.clip(l/l.mean(dtype=np.float64),.5,1.5),4.5),1024,86); put('stone_n',(L('beige_wall_001','n')-127.5)*np.array((3.2,3.2,1))+127.5,1024,86); put('stone_r',gray(L('beige_wall_001','r')),512,75)
# parke: koyu tuğlayı dükkân önündeki bej tona çevir, taneciği koru
a=L('brick_pavement_04','c'); l=lum(a)/lum(a).mean(dtype=np.float64); tone=a/np.maximum(lum(a),1); tone=tone/tone.mean((0,1),dtype=np.float64); put('paving_c',np.array((184,162,144),np.float32)*np.power(np.clip(l,.12,3),.62)*np.power(tone,.45),1536,68); put('paving_n',L('brick_pavement_04','n'),1024,84); put('paving_r',gray(L('brick_pavement_04','r')),512,70)
# kabuk: yosun yeşilini al
a=L('tree_bark_03','c'); l=lum(a); put('bark_c',np.array((126,108,88),np.float32)*np.power(l/l.mean(dtype=np.float64),1.2),1024,80); put('bark_n',L('tree_bark_03','n'),1024,80); put('bark_r',gray(L('tree_bark_03','r')),256,70)
# kadife: yalnızca tüy dokusu
a=L('velour_velvet','c'); l=lum(a); l=l/cv2.GaussianBlur(l[...,0],(0,0),160)[...,None]; put('velvet_c',np.repeat(226*np.power(l,1.4),3,2),1024,80); put('velvet_n',L('velour_velvet','n'),1024,80)
# meydan panoraması: HDR -> 8 bit sıkıştırılmış (açılımı gölgelendiricide)
h=cv2.imdecode(np.fromfile(f'{src}/piazza.hdr',np.uint8),cv2.IMREAD_UNCHANGED)[...,::-1].astype(np.float32); print('hdr',h.shape,h.mean(),np.median(h)); h=h/np.median(h)*.45; v=np.power(h/(1+h),1/2.2)*255; b=io.BytesIO(); Image.fromarray(np.clip(v,0,255).astype(np.uint8)).save(b,'WEBP',quality=90); D['piazza']='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
s='window.TUGRA_DOKU='+json.dumps(D,separators=(',',':'))+';'; open(out,'w').write(s); print('toplam',round(len(s)/1e6,2),'MB')
