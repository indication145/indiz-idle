import sys; sys.path.insert(0,'/tmp/claude-0/s/171418906850/scratchpad')
from act import *
from concurrent.futures import ThreadPoolExecutor
W={
'A':'{{deep emerald forest green hood with large fox ears, hood up, thin gold trim}}, golden leaf brooch with green gem, {{long emerald green cape with dark teal lining}}, {{cream tunic with buttons}}, brown leather belt with pouches, brown leather gloves, brown pants, brown boots, quiver of white feather arrows on back',
'B':'{{deep purple hood with large fox ears with inner brown fur, hood up, silver trim, hanging lilac wisteria flowers on hood}}, silver leaf brooch, {{long deep purple starry cape with silver edge}}, {{navy blue leather vest over white shirt}}, black belt, {{ornate silver bracers}}, dark pants, silver armored boots, quiver of white feather arrows on back',
'C':'{{emerald green hood with large brown fox ears, hood up, gold trim}}, {{{big branching golden deer antlers with small hanging emeralds}}}, {{golden leaf fur collar, golden leaf pauldrons, large emerald brooch}}, {{long emerald green cape with gold embroidery edge, bright green leaf hem}}, {{white and gold plate armor}}, white pants with gold armor, golden boots, golden arrows quiver on back'}
BO={'A':'large brown wooden recurve bow with small green leaves','B':'large ornate white silver recurve bow with glowing violet crystals','C':'large magnificent golden recurve bow with glowing emerald crystal tips'}
G={'A':'wooden arrow','B':'glowing violet arrow','C':'glowing emerald green arrow'}
def P(f,k):
    b=BO[f]
    if k=='idle': return CP+W[f]+', {{{holding one %s in his outstretched hand on the right, the entire tall bow fully visible beside him from top tip to bottom tip, bow upright, vertical}}}'%b+CT
    pose={'run':'{{{running to the right, legs wide apart mid stride}}}, cape flowing behind to the left, {{holding one %s in front hand}}, whole bow visible'%b,
     'wind':'{{{drawing the bow, aiming to the right, bow arm extended straight to the right, other hand pulling bowstring back to cheek}}}, {{one %s, vertical, whole bow visible}}, %s nocked, bowstring bent, face fully visible, feet on ground, determined'%(b,G[f]),
     'attack':'{{{just released an arrow, bow arm extended straight to the right, other hand open behind head, empty hand}}}, {{one %s, vertical, whole bow visible}}, bowstring straight, open mouth shouting, face fully visible, feet on ground, cape blowing back to the left'%b}[k]
    return CP+W[f]+', '+pose+', {{side view, facing right, from side, three-quarter side view}}, simple background, transparent background, very aesthetic, masterpiece, no text'
U=CU.replace(', holding arrow, drawing bow','').replace('1girl, tail, antlers, ','1girl, tail, ')+', facing left, broken bow, half bow, lime green, neon'
def job(f,k,s): gen(f'{f}{k}',P(f,k),U+('' if f=='C' else ', antlers'),832,832,s)
if __name__=='__main__':
    J=[('C','idle',s) for s in(1,2,3,4)]+[(f,k,s) for f in'ABC' for k,n in(('run',4),('wind',3),('attack',3)) for s in range(1,n+1)]
    if len(sys.argv)>1: J=[(a.split(':')[0][0],a.split(':')[0][1:],int(s)) for a in sys.argv[1:] for s in a.split(':')[1].split(',')]
    with ThreadPoolExecutor(2) as e: list(e.map(lambda a:job(*a),J))
