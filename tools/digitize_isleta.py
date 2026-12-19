"""Vectorización manual de ejes visibles en la ortofoto del repositorio.
La imagen está anotada y no tiene transformada geográfica; coordenadas en píxeles.
Las huellas se generan dentro de manzanas obtenidas por sustracción de calzadas,
NO se extraen del Catastro. Reproducible, sin descargar datos externos.
"""
from PIL import Image,ImageDraw
from scipy import ndimage
import numpy as np, math,json,random
from pathlib import Path
root=Path(__file__).resolve().parents[1]
# Ejes trazados a partir de la ortofoto 905x555. Vías secundarias de anchura estilizada.
R=[]
def road(kind,*pts): R.append(dict(kind=kind,points=pts))
# Tejido residencial: ejes diagonales, cambios de dirección y conexiones costeras.
road('main',(61,42),(105,57),(166,78),(220,93),(265,105),(317,103),(366,106),(418,117),(493,146),(525,159),(562,181),(619,205),(664,225))
road('street',(76,82),(122,93),(170,98),(216,108),(245,118),(268,130),(325,129),(398,138),(482,151),(525,159))
road('street',(69,107),(111,114),(155,121),(202,119),(244,115),(285,113),(329,119),(379,126),(435,132),(484,137))
road('street',(25,153),(67,138),(113,137),(159,137),(208,145),(251,153),(304,153),(366,152),(431,162),(488,170),(523,182))
road('street',(78,161),(117,161),(165,167),(208,171),(255,179),(311,183),(365,176),(427,180),(493,196),(523,200))
road('street',(56,178),(94,181),(126,184),(168,187),(199,191),(224,205),(252,220),(293,202),(332,198),(380,197),(420,201),(470,213),(523,216),(553,218))
road('street',(63,212),(104,215),(146,217),(185,217),(223,226),(251,247),(290,235),(327,228),(375,229),(423,220),(486,236),(525,236),(579,238))
road('street',(81,236),(115,241),(158,243),(195,244),(237,255),(272,264),(312,252),(357,258),(400,246),(448,245),(493,251),(545,259),(601,263))
road('street',(94,278),(133,276),(176,274),(213,271),(245,276),(287,285),(328,278),(379,264),(421,265),(471,274),(521,280),(562,286),(623,284))
road('street',(93,303),(130,308),(171,300),(211,296),(253,299),(296,310),(339,301),(383,289),(434,278),(476,293),(514,306),(568,303),(623,294))
road('street',(78,334),(114,323),(157,319),(196,319),(240,326),(284,329),(330,320),(376,311),(425,302),(471,311),(521,318),(578,318),(632,313))
road('street',(35,359),(79,346),(121,348),(163,340),(206,342),(246,349),(289,351),(342,338),(386,335),(433,323),(474,328),(532,340),(593,335),(642,329))
road('street',(60,387),(107,365),(149,363),(184,365),(225,361),(263,367),(300,368),(329,363),(375,355),(423,344),(472,342),(521,351),(579,350),(629,346))
road('street',(105,400),(151,392),(190,387),(229,389),(269,390),(309,389),(346,378),(392,369),(433,360),(485,356))
road('street',(132,419),(167,419),(205,412),(244,410),(285,405),(329,399),(379,393))
# Ejes norte-sur, cruzando las calles laterales sin imponer una cuadrícula recta.
road('street',(77,48),(75,94),(77,140),(82,177),(94,215),(101,248),(103,278),(95,309),(75,347))
road('street',(101,57),(105,95),(109,136),(111,179),(119,214),(124,267),(132,309),(126,345),(134,383),(146,421))
road('street',(128,65),(130,99),(136,143),(141,185),(147,217),(156,259),(160,301),(158,335),(168,366),(179,407),(184,435))
road('street',(155,76),(157,116),(166,167),(168,186),(174,219),(184,263),(179,300),(188,339),(200,368),(211,402),(225,430))
road('street',(178,87),(181,124),(187,154),(190,186),(200,223),(205,250),(213,299),(218,342),(227,374),(235,411))
road('street',(205,93),(206,133),(211,169),(221,199),(229,225),(240,265),(243,301),(253,347),(259,378),(270,412))
road('street',(231,99),(238,143),(247,180),(251,214),(259,250),(272,283),(280,328),(282,361),(290,401))
road('street',(258,104),(271,130),(280,170),(285,202),(291,235),(301,281),(305,320),(310,357),(318,392))
road('street',(288,105),(301,151),(308,192),(320,226),(329,276),(334,305),(339,341),(346,375))
road('street',(317,104),(322,129),(327,165),(334,193),(343,228),(354,257),(360,298),(370,333),(378,361))
road('street',(345,106),(353,149),(362,178),(368,207),(378,247),(389,287),(393,317),(402,349),(403,379))
road('street',(372,110),(380,150),(389,193),(397,223),(408,254),(417,277),(423,305),(433,341),(444,369))
road('street',(400,115),(408,151),(417,193),(424,226),(437,260),(443,285),(452,311),(460,346))
road('street',(430,124),(437,160),(445,196),(453,220),(462,254),(473,286),(480,320),(486,346))
road('street',(459,135),(467,168),(475,201),(484,238),(491,270),(501,303),(510,340))
road('street',(487,145),(495,179),(504,217),(513,254),(522,280),(532,317),(538,346))
road('street',(517,157),(523,184),(535,220),(538,252),(548,286),(557,316))
road('street',(547,172),(554,201),(566,239),(573,268),(584,303),(589,326))
road('street',(578,188),(587,219),(595,248),(605,281),(611,313),(617,337))
road('street',(609,203),(618,232),(626,260),(635,291),(643,321))
# Puerto, acceso y El Sebadal
road('main',(191,453),(230,439),(288,423),(360,417),(425,412),(493,404),(531,395))
road('main',(601,378),(630,362),(663,339),(690,300),(709,255),(720,204),(745,156),(783,109),(816,66),(864,0))
road('main',(565,351),(564,316),(549,270),(537,225),(525,183),(517,151),(500,114),(478,70),(448,0))
road('main',(567,431),(568,476),(560,555))
road('main',(735,0),(736,72),(735,145),(735,211),(734,275),(736,347),(737,416),(737,450),(763,487),(818,530),(857,555))
road('main',(240,452),(338,459),(425,459),(515,460),(568,477),(645,460),(737,451))
road('main',(737,451),(790,399),(836,353),(879,315),(905,290))
road('street',(567,25),(610,29),(673,27),(735,31),(791,29),(860,32))
road('street',(572,70),(630,72),(696,75),(735,76))
road('street',(566,111),(604,146),(640,161),(695,164),(735,153))
road('street',(575,151),(620,196),(666,211),(706,211))
road('street',(654,8),(650,50),(650,91),(635,128),(618,161),(612,190))
road('street',(701,7),(700,52),(690,108),(676,145),(663,180),(656,220),(665,254),(669,300),(656,340))
road('street',(780,171),(820,199),(862,230),(900,254))
road('street',(757,255),(799,281),(842,310),(874,344))
road('street',(772,365),(796,390),(825,420))
road('street',(580,483),(630,483),(690,483),(738,484))
road('street',(330,477),(330,555))
road('street',(410,471),(410,555))
road('street',(650,479),(648,555))
road('main',*((565+33*math.cos(i*math.tau/40),392+32*math.sin(i*math.tau/40)) for i in range(41)))
land=[[(42,0),(448,0),(905,0),(905,342),(858,385),(823,425),(786,469),(829,504),(905,548),(905,555),(731,555),(731,482),(658,482),(658,555),(548,555),(548,477),(420,477),(420,555),(381,555),(381,502),(279,498),(272,555),(207,555),(202,479),(171,438),(131,430),(105,407),(59,413),(26,390),(36,356),(82,330),(91,302),(80,264),(61,246),(53,226),(34,220),(42,185),(17,163),(25,147),(60,136),(73,119),(71,91),(48,57),(35,40)]]
parks=[[(565+24*math.cos(i*math.tau/32),392+23*math.sin(i*math.tau/32)) for i in range(32)],[(169,155),(193,150),(197,183),(169,187)],[(177,250),(200,250),(205,272),(181,277)],[(330,364),(372,357),(386,398),(344,407)],[(365,364),(399,359),(402,392),(382,397)],[(422,365),(483,354),(494,401),(438,407)]]
# Raster: physically divide street spaces, then produce in-block footprints only.
S=3; W,H=905*S,555*S
mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask)
def pp(a): return [(round(x*S),round(y*S)) for x,y in a]
for poly in land:d.polygon(pp(poly),fill=255)
for rd in R:
 d.line(pp(rd['points']),fill=0,width=round((12 if rd['kind']=='main' else 4.4)*S),joint='curve')
for p in parks:d.polygon(pp(p),fill=0)
arr=np.array(mask)>0
labels,n=ndimage.label(arr)
objects=ndimage.find_objects(labels)
blocks=[]; rng=random.Random(46122)
for k,sl in enumerate(objects,1):
 if sl is None:continue
 a=labels[sl]==k;yy,xx=np.where(a);area=len(xx)/S**2
 if area<62:continue
 x=(xx.mean()+sl[1].start)/S;y=(yy.mean()+sl[0].start)/S
 # Only fully or substantially delineated residential blocks. Larger surroundings handled separately.
 if not (x<655 and 42<y<425 and area<4600 and math.hypot(x-565,y-392)>36):continue
 M=np.cov(np.stack([xx,yy]));v=np.linalg.eigh(M)[1][:,-1];ang=math.atan2(v[1],v[0])
 # sample compact building rectangles oriented along each block's main axis.
 # Each sampled rectangle must be completely within the residual block.
 co,si=math.cos(ang),math.sin(ang);features=[]
 dist=ndimage.distance_transform_edt(a)/S
 for step in (8,5):
  for u in range(-65,66,step):
   for t in range(-45,46,step):
    bx=x+u*co-t*si;by=y+u*si+t*co
    bw=step*.94;bd=step*.91
    corners=[(bx+co*i*bw/2-si*j*bd/2,by+si*i*bw/2+co*j*bd/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    samples=corners+[(bx,by)]
    if not all(0<=round(px*S)<W and 0<=round(py*S)<H and labels[round(py*S),round(px*S)]==k for px,py in samples):continue
    if any(math.hypot(bx-f['x'],by-f['y'])<(bw+f['w'])*.51 for f in features):continue
    features.append(dict(x=round(bx,2),y=round(by,2),w=round(bw,2),poly=[[round(px,2),round(py,2)] for px,py in corners],floors=rng.choice([1,2,2,3,3,4])))
 if not features:continue
 # outline is traced residual raster approximation, used only for block hit bounding.
 blocks.append(dict(x=round(x,2),y=round(y,2),area=round(area,1),buildings=features))
# Place industrial sheds (approximation from image, not survey).
for x,y,w,h,ang in [(102,26,34,14,.34),(140,30,27,19,.3),(240,38,26,17,.2),(268,26,33,23,.4),(400,42,29,25,.35),(430,55,33,29,.5),(482,29,30,24,.4),(510,49,32,55,.52),(551,84,25,40,.5),(600,43,50,24,.02),(674,45,43,28,.02),(708,104,35,38,.36),(638,136,35,65,.66),(790,77,32,55,.75),(842,137,32,62,.72),(792,211,42,38,.7),(860,264,40,58,.68),(638,268,30,34,0),(690,400,35,24,0),(800,402,30,35,.6),(850,355,25,45,.7),(374,444,55,18,0),(482,441,52,18,0),(620,489,48,13,0)]:
 co,si=math.cos(ang),math.sin(ang); corners=[[round(x+co*i*w/2-si*j*h/2,2),round(y+si*i*w/2+co*j*h/2,2)] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 blocks.append(dict(x=x,y=y,area=w*h,industrial=True,buildings=[dict(x=x,y=y,w=w,poly=corners,floors=2,industrial=True)]))
data=dict(source='Trazado manual sobre ortofoto GRAFCAN 2023, recorte publicado en el repositorio',bounds=[0,0,905,555],roads=R,land=land,parks=parks,blocks=blocks)
(root/'lab/trace.js').write_text('window.IsletaTrace='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
print(f"{len(R)} ejes, {len(blocks)} conjuntos, {sum(len(b['buildings']) for b in blocks)} huellas ilustrativas")
