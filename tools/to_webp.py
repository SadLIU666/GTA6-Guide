from PIL import Image
import os, glob
jobs=[]
for f in glob.glob('src/tiles/*/*/*.jpg'):
    jobs.append((f, f[:-4]+'.webp', 80))
for name,q in [('map-1200',82),('map-2400',82),('map-4200',82),('map-full',82),('game-overview',85)]:
    jobs.append((f'src/{name}.jpg', f'src/{name}.webp', q))
done=skip=0; sj=sw=0
for src,dst,q in jobs:
    sj+=os.path.getsize(src)
    if os.path.exists(dst) and os.path.getsize(dst)>0:
        skip+=1; sw+=os.path.getsize(dst); continue
    Image.open(src).convert('RGB').save(dst,'WEBP',quality=q,method=4)
    done+=1; sw+=os.path.getsize(dst)
print(f'converted={done} skipped={skip} jpg={sj/1048576:.1f}MiB webp={sw/1048576:.1f}MiB ratio={sw/sj:.0%}')
