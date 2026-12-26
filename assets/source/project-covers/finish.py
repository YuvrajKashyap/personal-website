# bloom, a breath of color in the empty dark, then webp at card size
from PIL import Image, ImageFilter
import numpy as np, os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; OUT=HERE+'../../../public/media/project-previews/'
tint={'vision-lock':((120,34,30),(.5,.42)),'aletheia':((52,44,140),(.5,.35)),'atlas':((40,92,34),(.5,.45)),'jarvis':((22,74,140),(.5,.45)),'worldstate':((20,88,86),(.52,.4)),'register2park-automation':((14,86,62),(.42,.3))}
for f in sorted(os.listdir(HERE+'out')):
    n=f[:-4]
    if not f.endswith('.png') or 'draft' in f: continue
    im=Image.open(HERE+'out/'+f).convert('RGB'); a=np.asarray(im).astype(np.float32)/255
    if n in tint:
        c,(cx,cy)=tint[n]; h,w,_=a.shape; y,x=np.mgrid[0:h,0:w]; d=np.sqrt(((x/w-cx)/.62)**2+((y/h-cy)/.6)**2); g=np.clip(1-d,0,1)**1.5
        a=1-(1-a)*(1-g[...,None]*np.array(c)/255*.62)
        hi=np.clip(a-.42,0,1)*1.35; H=Image.fromarray((np.clip(hi,0,1)*255).astype(np.uint8))
        for r,k in((10,.30),(34,.30),(90,.26)): a=1-(1-a)*(1-np.asarray(H.filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255*k)
    rng=np.random.default_rng(1); a=a+rng.normal(0,.0035,a.shape[:2])[...,None]
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).resize((1280,800),Image.LANCZOS); im.save(OUT+n+'.webp',quality=84,method=6); print(n,os.path.getsize(OUT+n+'.webp')//1024,'KB')
