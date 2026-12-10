import json,re,io,os,time,urllib.parse,urllib.request
from PIL import Image
def slug(f):
    s=re.sub(r'[^A-Za-z0-9]','_',f)[:80];h=0
    for c in f:h=(h*31+ord(c))%1000000007
    return (s if f.isascii() else s[:69]+'_'+str(h))+'.jpg'
fs=json.load(open('tools/photos.json',encoding='utf-8'));os.makedirs('photos',exist_ok=True)
for f in fs:
    out='photos/'+slug(f)
    if os.path.exists(out):continue
    u='https://commons.wikimedia.org/wiki/Special:FilePath/'+urllib.parse.quote(f)+'?width=600'
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'japan-2027-map/1.0 (personal trip map)'}),timeout=60).read()
        im=Image.open(io.BytesIO(r)).convert('RGB');im.thumbnail((600,600));im.save(out,'JPEG',quality=72)
    except Exception as e:print('fail',f,e)
    time.sleep(3)
