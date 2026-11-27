from pathlib import Path
import random
p=Path(__file__).parent/'assets/images';p.mkdir(exist_ok=True,parents=True)
# Original illustration studies, no real project imagery.
def wrap(body,sky='#c4c1b5',ground='#9a927e'):
 return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="{sky}"/><stop offset="1" stop-color="#e8ded0"/></linearGradient><linearGradient id="glass" x2=".2" y2="1"><stop stop-color="#57594f"/><stop offset=".6" stop-color="#a39b83"/><stop offset="1" stop-color="#4b4940"/></linearGradient><linearGradient id="light" x2="1" y2="1"><stop stop-color="#e9ddc6"/><stop offset="1" stop-color="#b3a38b"/></linearGradient><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter></defs><rect width="1600" height="1000" fill="url(#sky)"/>{body}<rect width="1600" height="1000" filter="url(#grain)" opacity=".075" style="mix-blend-mode:multiply"/></svg>'''
def poly(points,color,extra=''):return f'<polygon points="{points}" fill="{color}" {extra}/>'
def line(x,y,x2,y2,c='#6e685d',w=2,op=.6):return f'<path d="M{x} {y}L{x2} {y2}" stroke="{c}" stroke-width="{w}" opacity="{op}"/>'
def tree(x,y,scale,seed):
 r=random.Random(seed); b=f'<g transform="translate({x} {y}) scale({scale})"><path d="M0 0Q-8 -90 5 -188 M1 -82L-50 -143 M2 -105L53 -175" stroke="#514e40" stroke-width="7" fill="none"/>'
 for i in range(120):
  a=r.gauss(0,38); z=r.gauss(-155,34); rr=r.uniform(8,23); b+=f'<ellipse cx="{a:.1f}" cy="{z:.1f}" rx="{rr:.1f}" ry="{rr*.55:.1f}" fill="{r.choice(["#666b51","#888975","#4d5947","#a29c7d","#777d60"])}" opacity=".8"/>'
 return b+'</g>'
def exterior(v):
 b='<path d="M0 570Q200 505 380 555T800 530T1200 545T1600 510V1000H0Z" fill="#939380"/><path d="M0 640Q350 575 670 650T1600 575V1000H0Z" fill="#a9a08c"/>'
 b+=poly('0,810 1000,610 1600,730 1600,1000 0,1000','#bdb3a1')
 if v==0:
  b+=poly('160,465 1080,374 1440,530 495,633','#b7afa0')+poly('160,465 495,633 495,799 160,640','#77776d')+poly('495,633 1440,530 1440,695 495,799','url(#glass)')
  for i in range(10):
   x=495+i*94.5;y=633-i*10.3;b+=line(x,y,x,y+166,'#332f29',5,1)
  b+=poly('90,350 1025,246 1505,447 500,563','#e4ddd0')+poly('90,350 500,563 500,660 90,450','#b5afa1')+poly('500,563 1505,447 1505,544 500,660','#d2c7b4')
  b+=poly('90,450 500,660 1505,544 1440,565 500,675 90,468','#4f4a40')
  for i in range(1,9):
   x=500+i*111.7;y=563-i*12.9;b+=line(x,y,x,y+96,'#9d9381',1,.8)
  b+=poly('462,799 1465,686 1600,726 623,865','#d6cbb8')+poly('630,865 1600,745 1600,828 850,922','#777e77')
 elif v==1:
  b+=poly('220,360 820,202 1420,425 820,590','#e4dfd3')+poly('220,360 820,590 820,835 220,600','#b7b2a6')+poly('820,590 1420,425 1420,675 820,835','#e0d8c7')
  b+=poly('900,600 1370,470 1370,662 900,790','url(#glass)')
  for i in range(6):
   x=900+i*94;y=600-i*26;b+=line(x,y,x,y+190,'#37352e',5,1)
  b+=poly('305,440 500,515 500,720 305,644','#777970')+poly('540,530 735,605 735,810 540,734','#85867a')
  b+=poly('820,835 1420,675 1550,720 950,895','#d7cbb7')
 else:
  b+=poly('180,360 1050,290 1430,468 560,550','#e3d8c3')+poly('180,360 560,550 560,805 180,610','#a79b87')+poly('560,550 1430,468 1430,724 560,805','#d1c1a7')
  for i in range(7):
   x=600+i*115;y=550-i*10.9;b+=poly(f'{x},{y+32} {x+83},{y+24} {x+83},{y+215} {x},{y+223}','url(#glass)')
  b+=poly('545,805 1440,723 1510,750 630,860','#e0d2bc')
 b+=tree(140,870,1.65,2+v)+tree(1490,820,1.35,10+v)+tree(80,710,.8,30+v)
 r=random.Random(v+100)
 for i in range(240):
  x=r.uniform(0,1600);y=r.uniform(870,1000);l=r.uniform(3,22);b+=line(x,y,x+r.uniform(-8,8),y-l,r.choice(['#8a826b','#5d624d','#bbb092']),r.uniform(.8,2),.45)
 return wrap(b,['#a8b3b4','#bfc0b7','#b6b1a0'][v])
def interior(v):
 b=poly('0,0 1600,0 1230,258 390,258','#e4dbca')+poly('0,0 390,258 390,750 0,1000','#a99b83')+poly('390,258 1230,258 1230,750 390,750','#d6c8ad')+poly('1230,258 1600,0 1600,1000 1230,750','#beb09a')+poly('0,1000 390,750 1230,750 1600,1000','#b1a18a')
 b+=poly('410,280 870,280 870,740 410,740','url(#glass)')+poly('440,300 840,300 840,480 440,480','#c5c9b7')+poly('440,480 840,480 840,740 440,740','#818671')
 for x in [440,570,705,840]:b+=line(x,280,x,740,'#504b42',8,1)
 b+=poly('0,740 0,1000 710,1000 935,750 750,750 425,1000','#d9cbb2', 'opacity=".65"')
 for i in range(8):b+=line(0,1000-i*34,390,750,'#80725d',1,.35)
 if v==0:
  b+=poly('875,640 1370,620 1450,810 890,830','#8c7f6c')+poly('860,620 1370,600 1370,735 860,754','#b0a28c')+poly('860,754 1370,735 1450,810 890,830','#d7c6ac')+poly('890,830 1450,810 1450,870 890,890','#a69a84')
  for x in [1000,1140,1280]:b+=line(x,620,x,749,'#8d806c',2,.8)
  b+='<ellipse cx="750" cy="866" rx="200" ry="52" fill="#6b5948"/><path d="M570 865L590 942M930 865L910 942" stroke="#655744" stroke-width="9"/><ellipse cx="750" cy="850" rx="200" ry="48" fill="#a79275"/><ellipse cx="780" cy="839" rx="35" ry="11" fill="#e0d7c7"/>'
 else:
  b+=poly('920,300 1220,300 1220,720 920,720','#9d8a70')
  for x in range(925,1220,18):b+=line(x,300,x,720,'#6d5e4b',2,.65)
  b+=poly('700,730 1250,690 1410,790 865,835','#d3c7ad')+poly('865,835 1410,790 1410,900 865,950','#9d8d75')+poly('700,730 865,835 865,950 700,845','#b3a38b')
 b+='<path d="M1080 0V340" stroke="#544a3d" stroke-width="3"/><ellipse cx="1080" cy="350" rx="88" ry="25" fill="#5c5141"/><ellipse cx="1080" cy="358" rx="73" ry="10" fill="#e3cf9f"/>'
 return wrap(b)
for n,body in [('study-01',exterior(0)),('study-02',interior(0)),('study-03',exterior(1)),('study-04',interior(1)),('study-05',exterior(2))]: (p/f'{n}.svg').write_text(body)
