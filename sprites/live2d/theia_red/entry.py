
import json,re
R='/home/user/indiz-idle/';j=json.load(open('atlas.json'));n=lambda v:int(v) if v==int(v) else v
at=', '.join(f'{k}: {json.dumps([n(q) for q in v])}' for k,v in j['parts'].items())
e="""  art_theia_red: {
    size: [832, 1216], sheet: %s, chest: [450, 420], head: { pivot: [442, 322], at: [434, 250], r: 84, k: .5 }, embers: [[10, 200], [650, 820]], flare: ['mirror', 600, 295, 88],
    atlas: { %s },
    order: ['train', 'halo', 'shL', 'shR', 'ribbon', 'hairB', 'skL', 'skR', 'torso', 'armL', 'mirror', '@flare', 'neck', 'face', '@eyes', '@mouth', 'hairF'],
    eyes: [{ s: 'L', y: 253.5, ix: 1.3, iy: .7 }, { s: 'R', y: 261, ix: 1.3, iy: .7 }],
    parts: {
      train: { grid: 26, glow: 1, fire: [990, 790, 430, 170, 300], cloth: [{ box: [-9, 430], at: [400, 760], len: 430, amp: 15, sp: 1.6, k: 3, dir: [1, .2] }, { box: [430.01, 900], at: [460, 760], len: 430, amp: 15, sp: 1.6, k: 3, ph: .5, dir: [1, -.2] }] },
      halo: { on: 'head', grid: 60 }, ribbon: { on: 'head', grid: 14, cloth: [{ at: [335, 315], len: 160, amp: 13, sp: 2.2, k: 2.6, lag: .6 }] },
      shL: { grid: 90, bone: { at: [180, 220], amp: .022, sp: .8, ph: .4, up: 7 } }, shR: { grid: 90, bone: { at: [640, 200], amp: .02, sp: .7, ph: 2.2, up: 7 } },
      hairB: { neck: [620, 300], grid: 20, glow: 1, cloth: [{ box: [-9, 430], at: [395, 300], len: 480, amp: 21, sp: 1.7, k: 3, lag: .9 }, { box: [430.01, 900], at: [475, 300], len: 480, amp: 21, sp: 1.6, k: 3, ph: 1.2, lag: .9 }] },
      skL: { grid: 22, cloth: [{ at: [410, 500], len: 520, amp: 16, sp: 1.7, k: 2.8, ph: .6, dir: [1, .15] }] }, skR: { grid: 22, cloth: [{ at: [580, 660], len: 330, amp: 11, sp: 1.8, k: 2.2, ph: 1.8, dir: [1, -.1] }] },
      torso: { grid: 24 },
      armL: { grid: 24, bone: { at: [362, 352], amp: .02, sp: .9, ph: -.9, br: .008, hop: .04, fore: { at: [340, 462], amp: .03 } } },
      mirror: { grid: 40, glow: 1, bone: { at: [518, 385], amp: .018, sp: .9, ph: -1.4, br: -.007, hop: -.04 } },
      neck: { neck: [338, 306], grid: 8 }, face: { on: 'head', z: 1, grid: 11 }, hairF: { on: 'head', z: 1.2, grid: 11 },
      scL: { on: 'head', z: 1 }, irL: { on: 'head', z: 1 }, laL: { on: 'head', z: 1 }, lnL: { on: 'head', z: 1 }, scR: { on: 'head', z: 1 }, irR: { on: 'head', z: 1 }, laR: { on: 'head', z: 1 }, lnR: { on: 'head', z: 1 }, mouth: { on: 'head', z: 1.02, grid: 10 },
    },
  },
"""%(j['size'],at)
p=R+'game/pup.js';s=open(p).read();s=re.sub(r"  art_theia_red: \{\n.*?\n  \},\n",'',s,flags=re.S);assert s.rstrip().endswith('};');i=s.rstrip().rfind('};');open(p,'w').write(s[:i]+e+'};\n')
import shutil;shutil.copy('atlas.webp',R+'game/assets/pup_art_theia_red.webp')
