import numpy as np
rng=np.random.default_rng(42)
r=44100
b=0.5
N=r*40
mix=np.zeros((N,2))
def put(beat,sig,pan=0):
 i=round(beat*r*b)
 n=min(len(sig),N-i)
 if n>0: mix[i:i+n]+=sig[:n,None]*np.array([1-pan,1+pan])
def note(at,midi,v,length,mode='key',pan=0):
 t=np.arange(round(r*length))/r
 x=2*np.pi*440*(2**((midi-69)/12))*t
 if mode=='key':
  env=(1-np.exp(-t*190))*np.exp(-2.2*t)
  sig=(np.sin(x+.38*np.sin(2*x)*np.exp(-6*t))+.34*np.sin(x*1.003)+.16*np.sin(x*2.002)+.07*np.sin(3*x)*np.exp(-t*8))*env
 elif mode=='pad':
  sig=(np.sin(x*.997)+np.sin(x*1.002)+.28*np.sin(2*x))*np.sin(np.pi*t/length)**1.3
 elif mode=='bass':
  sig=(np.sin(x)+.29*np.sin(2*x))*(1-np.exp(-t*65))*np.exp(-.9*t)
 sig*=v*np.minimum(1,(length-t)*12)
 put(at,sig,pan)
 if mode=='key':
  for i in range(1,5):put(at+i*.75,sig*(.25**i),(-1)**i*.55)
progression=[[41,53,57,60,64,67],[43,55,59,62,69,71],[40,52,55,59,62,67],[45,52,57,60,64,71],[41,53,57,60,64,67],[43,50,55,59,62,69],[48,55,59,62,64,67],[48,55,57,60,64,67]]
lead=[[76,74,72,69],[71,74,79,76],[74,71,67,64],[69,72,76,79],[81,79,76,72],[74,79,74,71],[72,76,79,83],[81,79,76,72]]
for i in range(20):
 c=progression[i%8]
 a=i*4
 for j,m in enumerate(c[1:]):
  note(a+j*.026,m,.052,3.8,'key',(j-2)*.21)
  note(a,m,.019,3.25,'pad',(j%2-.5)*.8)
 note(a,c[0]-12,.15,1.8,'bass')
 note(a+2.55,c[0],.075,.7,'bass')
 for j in range(4):
  if i%4==3 and j==3:continue
  note(a+[0,1.5,2,2.75][j],lead[i%8][j],.092 if j==0 else .058,2.7,'key',.14)
 if i>=2 and i<19:
  for k in [0,2.5]:
   t=np.arange(int(r*.45))/r
   put(a+k,.34*np.exp(-12*t)*np.sin(2*np.pi*(51*t+2.5*(1-np.exp(-40*t)))))
  for k in [1.01,3.01]:
   t=np.arange(int(r*.22))/r
   noise=rng.normal(size=len(t))
   put(a+k,.085*np.exp(-24*t)*(.68*noise+.55*np.sin(2*np.pi*185*t)))
  for k in range(8):
   t=np.arange(int(r*.11))/r
   put(a+k*.5+.03,np.diff(rng.normal(size=len(t)+1))*.012*np.exp(-t*(40 if k%2 else 72)),.32)
mix*=np.minimum(1,(N-np.arange(N))[:,None]/(r*1.8))
np.tanh(1.7*mix).astype('float32').tofile('demo.raw')
