# The engine for the small speaker of a phone, one file for both of its loops: python3 tools/engine-sound.py takes/idle.mp3 0.3 takes/pull.mp3 0.3 src/game/engine.mp3
# The takes of the modern diesel that the owner chose, of 2 Jan 2027 (mi1.mp3 from 0.1, mr2.mp3 from 0.3: "Modern diesel sedan idling steadily, heard from the driver's seat with the window open, soft even diesel rattle" and
# "Modern diesel sedan engine at a steady 2000 rpm, driving at constant speed, heard from the driver's seat, smooth diesel hum with light rattle") are made with ElevenLabs (eleven_text_to_sound_v3, 8 s, loop); the number is where in each to begin, in seconds.
# In the file: the idling engine, then the same one pulling, each a round that repeats without a seam, with a bit more of it at both ends, because some browsers begin an mp3 a few hundredths late. It prints the times for src/game/engine.js.
import numpy as np, subprocess, sys
R=44100; LONG,OVER,ROOM=3.6,.4,.2   # seconds: one round, how long its end runs into its beginning, and what it has more at both ends
LOUD=.06                            # how loud each is above 400 Hz, which is all that such a speaker plays
def read(n,af): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',n,'-af',af,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
def round_of(n,at):
    a=int(float(at)*R); l,o,r=(int(s*R) for s in (LONG,OVER,ROOM))
    cut=lambda af: read(n,af)[a:a+l+o]
    x=cut('highpass=f=150,lowpass=f=5000')
    assert len(x)==l+o,'the take is too short'
    y=x[:l].copy(); t=np.linspace(0,np.pi/2,o); y[:o]=y[:o]*np.sin(t)+x[l:]*np.cos(t)
    y*=LOUD/np.sqrt((cut('highpass=f=400,highpass=f=400')**2).mean())
    return np.concatenate([y[-r:],y,y[:r]])
*takes,out=sys.argv[1:]
parts=[round_of(*takes[i:i+2]) for i in (0,2)]; z=np.concatenate(parts); at=0
for name,p in zip(('idle','pull'),parts): print(f'{name}: [{at/R+ROOM:.2f}, {(at+len(p))/R-ROOM:.2f}]'); at+=len(p)
print('highest',round(np.abs(z).max(),2)); z=np.clip(z,-.98,.98)
subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ar',str(R),'-ac','1','-i','-','-b:a','80k','-map_metadata','-1',out],input=z.tobytes(),check=True)
