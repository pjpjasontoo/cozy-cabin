# Turns the original recording (32-bit stereo) into the smaller mono file the page plays.
import sys,wave,array,math
w=wave.open(sys.argv[1]);n=w.getnframes();sr=w.getframerate();assert w.getsampwidth()==4 and w.getnchannels()==2
a=array.array('i',w.readframes(n));L=[x/2147483648 for x in a[0::2]];R=[x/2147483648 for x in a[1::2]]
rms=lambda v:math.sqrt(sum(x*x for x in v)/len(v))
M=[(l+r)/2 for l,r in zip(L,R)];print('rms L R mono',rms(L),rms(R),rms(M),'peak',max(map(abs,L)),max(map(abs,M)))
print('per second',[round(rms(M[i:i+sr])*1000) for i in range(0,n-sr,sr)])
pk=max(map(abs,M));k=.93/pk;o=array.array('h',[int(max(-1,min(1,x*k))*32767) for x in M])
f=wave.open(sys.argv[2],'wb');f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(o.tobytes());f.close()
# how crackly: energy by band from a simple one-pole split, and count of sharp clicks
lo=hi=0;p=0;c=1-math.exp(-6.283*500/sr)
for x in M:p+=(x-p)*c;lo+=p*p;hi+=(x-p)**2
d=[abs(M[i]-M[i-1]) for i in range(1,n)];md=sorted(d)[n//2];cl=0;last=-9999
for i,v in enumerate(d):
    if v>md*14 and i-last>900:cl+=1;last=i
print('low/high energy',lo/(lo+hi),'crackles per second',cl/(n/sr))
