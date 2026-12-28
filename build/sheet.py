import sys
from PIL import Image
n=sys.argv[2:];w=600;im=[Image.open(f'shots/{k}.png').convert('RGB') for k in n];h=int(w*im[0].height/im[0].width);W=Image.new('RGB',(w*3,h*((len(n)+2)//3)))
for i,k in enumerate(im):W.paste(k.resize((w,h)),(i%3*w,i//3*h))
W.save(f'shots/{sys.argv[1]}.png')
