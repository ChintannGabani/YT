import os,subprocess,sys
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../engine/assets/sounds/'); END=16.4
ev=[('crickets-far.ogg',0,-15,0,8.45),('crickets-far.ogg',13.0,-22,0,3.4)]
st=['step-mud.1','step-mud.3','step-mud.2','step-mud.5','step-mud.4','step-mud.6','step-mud.1','step-mud.3']
for i,t in enumerate([.28,.98,1.67,2.32,3.0,3.67,4.22]): ev.append((st[i]+'.flac',t,-7 if i%2 else -9,-0.15+0.06*i))
for i,t in enumerate([.55,1.62,2.72,3.85]): ev+= [('step-wood.%d.flac'%(i%4+1),t,-10,-.1+.08*i),('ghungroo.1.flac',t+.01,-21,-.1+.08*i)]
ev+=[('swing.1.flac',.7,-20,-.6),('swing.1.flac',2.9,-21,-.6),('owl.1.flac',1.95,-15,.6),('dog.2.flac',3.3,-25,-.7),('creak.1.flac',4.12,-6,.55),('cloth.1.flac',5.75,-11,-.3),('cloth.3.flac',6.2,-13,-.2),('dark-swell.1.flac',5.65,-9,0),
 ('switch.1.flac',9.51,-20,0),('boom.1.flac',9.58,-4,0),('creak.2.flac',10.35,-9,.2),('heartbeat.1.flac',10.2,-3,0),('heartbeat.1.flac',11.5,-1,0),('gasp.1.flac',11.62,-4,0),
 ('whoosh.1.flac',13.02,-12,.2),('glass-break.1.flac',13.40,-7,.35),('boom.2.flac',14.72,-3,0),('dark-swell.1.flac',13.1,-10,0),('boom.3.flac',15.28,-5,0),('ghungroo.2.flac',15.55,-19,-.3)]
for i,t in enumerate([13.62,13.86,14.08,14.30,14.55,14.77,14.98,15.2,15.42]): ev.append((st[i%8]+'.flac',t,-6-i*1.3,-.1-.1*i))
a=['ffmpeg','-v','error','-y']; f=[]
for i,e in enumerate(ev):
    n,t,db,p=e[:4]; a+=['-i',S+n]; cut=f'atrim=0:{e[4]},afade=t=out:st={e[4]-0.12}:d=0.12,' if len(e)>4 else ''; l,r=min(1,1-p),min(1,1+p); ms=int(t*1000)
    f.append(f'[{i}:a]{cut}aresample=48000,aformat=channel_layouts=mono,volume={db}dB,pan=stereo|c0={l:.2f}*c0|c1={r:.2f}*c0,adelay={ms}|{ms}[a{i}]')
f.append(''.join(f'[a{i}]' for i in range(len(ev)))+f'amix=inputs={len(ev)}:normalize=0:duration=longest,aecho=0.8:0.5:60|110:0.10|0.06,volume={sys.argv[1] if len(sys.argv)>1 else 0}dB,alimiter=limit=0.89,atrim=0:{END},afade=t=out:st={END-0.35}:d=0.35[o]')
subprocess.run(a+['-filter_complex',';'.join(f),'-map','[o]','-c:a','pcm_s16le','sound.wav'],check=True)
