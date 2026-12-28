# Turns a Standard Ebooks "single page" text into the small file the cabin's book reads. python -I build/book.py in.xhtml site/books/x.json "Title" "Author"
import re,sys,json,html
s=open(sys.argv[1],encoding='utf8').read()
def clean(t):
    t=re.sub(r'<(i|em)\b[^>]*>(.*?)</\1>',lambda m:' '.join('\u0002'+w for w in m[2].split()),t,flags=re.S)
    t=html.unescape(re.sub('<[^>]+>','',t)).replace('\u2060','').replace('\u200a','').replace('\ufeff','')
    return re.sub(r'[ \t\r\n]+',' ',t).strip()
P=[]
e=re.search(r'<section[^>]*id="epigraph".*?</section>',s,re.S)
P+=[['v',clean(x)] for x in re.findall(r'<span[^>]*>(.*?)</span>',e[0],re.S)]
for c in re.findall(r'<section[^>]*id="chapter-\d+".*?</section>',s,re.S):
    h=re.search(r'<hgroup>.*?<h2[^>]*>(.*?)</h2>\s*<p[^>]*>(.*?)</p>.*?</hgroup>',c,re.S);P.append(['h',clean(h[1]),clean(h[2])])
    for m in re.finditer(r'<p\b[^>]*>(.*?)</p>|<hr\s*/>',c[h.end():],re.S):P.append(['p',clean(m[1])] if m[1] else ['b','*'])
P.append(['n','The Call of the Wild, by Jack London, was first published in 1903. This text comes from the Standard Ebooks edition, which was made from a transcription by Project Gutenberg and scans at the Internet Archive. It is believed to be in the public domain in the United States.'])
json.dump({'title':sys.argv[3],'author':sys.argv[4],'text':P},open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(len(P),sum(len(p[-1].split()) for p in P if p[0]=='p'),[p[1:] for p in P if p[0]=='h'],P[:4],sum(1 for p in P if p[0]=='b'))
