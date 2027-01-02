import json,re,sys,os,shutil
R='/home/user/indiz-idle/';F=sys.argv[1];os.chdir(os.environ.get('D',os.path.join(os.path.dirname(os.path.abspath(__file__)),F)));NAME=dict(base='theia',purple='theia_purple')[F]
j=json.load(open('atlas.json'));n=lambda v:int(v) if v==int(v) else v
at=', '.join(f'{k}: {json.dumps([n(q) for q in v])}' for k,v in j['parts'].items())
FACE="""face: { on: 'head', z: 1, grid: 11 }, hairF: { on: 'head', z: 1.2, grid: 11 },
      scL: { on: 'head', z: 1 }, irL: { on: 'head', z: 1 }, laL: { on: 'head', z: 1 }, lnL: { on: 'head', z: 1 }, scR: { on: 'head', z: 1 }, irR: { on: 'head', z: 1 }, laR: { on: 'head', z: 1 }, lnR: { on: 'head', z: 1 }, mouth: { on: 'head', z: 1.02, grid: 10 },"""
B=dict(base="""chest: [420, 400], head: { pivot: [420, 240], at: [420, 160], r: 84, k: .5 }, flare: ['mirror', 628, 275, 72],
    atlas: { %s },
    order: ['shL', 'shR', 'halo', 'hairB', 'ribL', 'ribR', 'cape', 'legs', 'red', 'white', 'torso', 'armL', 'mirror', '@flare', 'neck', 'face', '@eyes', '@mouth', 'hairF'],
    eyes: [{ s: 'L', y: 170.5, ix: 1.3, iy: .7 }, { s: 'R', y: 170.5, ix: 1.3, iy: .7 }],
    parts: {
      shL: { grid: 90, bone: { at: [160, 340], amp: .022, sp: .8, ph: .4, up: 7 } }, shR: { grid: 90, bone: { at: [660, 250], amp: .018, sp: .7, ph: 2.2, up: 5 } },
      halo: { on: 'head', grid: 60 },
      hairB: { neck: [560, 235], grid: 22, edge: 1, cloth: [{ box: [-9, 420], at: [385, 250], len: 720, amp: 17, sp: 1.6, k: 3, lag: .6 }, { box: [420.01, 900], at: [455, 250], len: 720, amp: 17, sp: 1.6, k: 3, ph: .5, lag: .6 }] },
      ribL: { on: 'head', grid: 14, cloth: [{ at: [345, 165], len: 270, amp: 17, sp: 2, k: 2.8, lag: .6 }] }, ribR: { on: 'head', grid: 14, cloth: [{ at: [494, 165], len: 290, amp: 15, sp: 1.9, k: 2.8, ph: 1.1, lag: .6 }] },
      cape: { grid: 26, glow: 1, edge: 1, cloth: [{ at: [520, 330], len: 720, amp: 17, sp: 1.6, k: 3, ph: .5, dir: [-1, -.15] }] },
      legs: { grid: 40 }, red: { grid: 24, cloth: [{ at: [420, 470], len: 480, amp: 9, sp: 1.6, k: 2.6, ph: -.1, dir: [-1, -.1] }] }, white: { grid: 24, cloth: [{ at: [420, 470], len: 470, amp: 12, sp: 1.6, k: 2.6, ph: .1, dir: [-1, -.12] }] },
      torso: { grid: 24 },
      armL: { grid: 24, bone: { at: [342, 288], amp: .016, sp: .9, ph: -.9, br: .007, hop: .04, fore: { at: [322, 435], amp: .028 } } },
      mirror: { grid: 40, glow: 1, bone: { at: [510, 345], amp: .018, sp: .9, ph: -1.4, br: -.007, hop: -.04 } },
      neck: { neck: [254, 224], grid: 8 }, """,
purple="""chest: [435, 400], head: { pivot: [428, 300], at: [430, 228], r: 84, k: .5 }, embers: [[10, 220], [620, 820]], flare: ['mirror', 613, 294, 80],
    atlas: { %s },
    order: ['shL', 'shR', 'halo', 'hairB', 'cape', 'legs', 'skirt', 'torso', 'armL', 'pad', 'mirror', '@flare', 'neck', 'face', '@eyes', '@mouth', 'hairF'],
    eyes: [{ s: 'L', y: 227, ix: 1.3, iy: .7 }, { s: 'R', y: 236, ix: 1.3, iy: .7 }],
    parts: {
      shL: { grid: 90, bone: { at: [170, 240], amp: .022, sp: .8, ph: .4, up: 7 } }, shR: { grid: 90, bone: { at: [670, 240], amp: .02, sp: .7, ph: 2.2, up: 7 } },
      halo: { on: 'head', grid: 60 },
      hairB: { neck: [520, 300], grid: 20, edge: 1, cloth: [{ box: [-9, 430], at: [385, 290], len: 470, amp: 14, sp: 1.6, k: 2.2, lag: .5 }, { box: [430.01, 900], at: [475, 290], len: 470, amp: 14, sp: 1.6, k: 2.2, ph: .4, lag: .5 }] },
      cape: { grid: 26, glow: 1, edge: 1, cloth: [{ box: [-9, 430], at: [400, 380], len: 760, amp: 20, sp: 1.6, k: 3.2, dir: [-1, -.2] }, { box: [430.01, 900], at: [460, 380], len: 760, amp: 20, sp: 1.6, k: 3.2, ph: .5, dir: [-1, .2] }] },
      legs: { grid: 40 }, skirt: { grid: 20, cloth: [{ at: [430, 560], len: 230, amp: 8, sp: 1.8, k: 2.4, ph: .4, dir: [1, .15] }] },
      torso: { grid: 24 }, pad: { grid: 60 },
      armL: { grid: 24, bone: { at: [350, 352], amp: .018, sp: .9, ph: -.9, br: .007, hop: .04, fore: { at: [318, 470], amp: .03 } } },
      mirror: { grid: 40, glow: 1, bone: { at: [512, 412], amp: .018, sp: .9, ph: -1.4, br: -.007, hop: -.04 } },
      neck: { neck: [312, 292], grid: 8 }, """)[F]
e="  %s: {\n    size: [832, 1216], sheet: %s, "%(NAME,j['size'])+B%at+FACE+"\n    },\n  },\n"
p=R+'game/pup.js';s=open(p).read();s=re.sub(r"  "+NAME+r": \{\n.*?\n  \},\n",'',s,flags=re.S);assert s.rstrip().endswith('};');i=s.rstrip().rfind('};');open(p,'w').write(s[:i]+e+'};\n')
shutil.copy('atlas.webp',R+f'game/assets/heroes/puppets/{NAME}.webp')
