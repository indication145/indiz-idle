import sys,os;F=sys.argv[1];sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../theia_red'))
from inf import *
from PIL import ImageDraw
os.chdir(os.path.join(os.environ.get('D',os.path.dirname(os.path.abspath(__file__))),F));h=Image.open('head.png').convert('RGB')
def box(*B):
  m=Image.new('L',(1024,1024));d=ImageDraw.Draw(m)
  for b in B:d.rounded_rectangle(b,12,fill=255)
  return m
E,M={'base':(((436,458,560,540),(604,498,686,552)),(440,608,624,704)),'purple':(((412,428,556,506),(592,470,684,522)),(424,588,604,700)),'red':(((392,476,504,532),(544,500,618,552)),(392,616,560,704))}[F]
b='1boy, solo, close-up portrait, adult man, rugged handsome, long golden blonde hair, '+('gold laurel wreath, ' if F!='base' else '')+'{anime coloring}, clean lineart, '
for s in(1,2,3):
  infill(h,box(*E),b+'{{{sleeping, closed eyes, eyelashes pointing down}}}, calm, peaceful, downward curved eyelid line, gentle smile',f'blk{s}.png',s*7,', open eyes, happy, ^_^, wink, blush');time.sleep(.5)
for s in(1,2,3):infill(h,box(M),b+'{{open mouth grin}}, confident cheerful smile, upper teeth',f'mth{s}.png',s,', beard, fangs');time.sleep(.5)
