import json,re,sys,os,shutil
R='/home/user/indiz-idle/';F=sys.argv[1];os.chdir(os.path.join(os.environ.get('D',os.path.dirname(os.path.abspath(__file__))),F));NAME=dict(base='heracles',purple='heracles_purple',red='heracles_red')[F]
j=json.load(open('atlas.json'));n=lambda v:int(v) if v==int(v) else v
at=', '.join(f'{k}: {json.dumps([n(q) for q in v])}' for k,v in j['parts'].items())
FACE="""face: { on: 'head', z: 1, grid: 11 }, hairF: { on: 'head', z: 1.15, grid: 11%s },
      scL: { on: 'head', z: 1 }, irL: { on: 'head', z: 1 }, laL: { on: 'head', z: 1 }, lnL: { on: 'head', z: 1 }, scR: { on: 'head', z: 1 }, irR: { on: 'head', z: 1 }, laR: { on: 'head', z: 1 }, lnR: { on: 'head', z: 1 }, mouth: { on: 'head', z: 1.02, grid: 10 },"""%(', glow: .45' if F=='red' else '')
ARM=dict(base="at: [322, 262], amp: .012, sp: .9, ph: -.9, br: .004, hop: .03, fore: { at: [290, 430], amp: .011 }",purple="at: [300, 250], amp: .012, sp: .9, ph: -.9, br: .004, hop: .03, fore: { at: [240, 440], amp: .01 }",red="at: [330, 330], amp: .018, sp: .9, ph: -.9, br: .006, hop: .04, fore: { at: [320, 430], amp: .026 }")[F]
B=dict(base="""chest: [430, 320], head: { pivot: [440, 218], at: [450, 128], r: 80, k: .5 },
    atlas: { %s },
    order: ['hairB', 'pelt', 'armR', 'legs', 'skirt', 'tass', 'sash', 'torso', 'club', 'leaf', 'armL', 'pad', 'lock', 'neck', 'face', '@eyes', '@mouth', 'hairF'],
    eyes: [{ s: 'L', y: 127, ix: 1, iy: .5 }, { s: 'R', y: 136, ix: .8, iy: .5 }],
    parts: {
      hairB: { neck: [430, 195], grid: 18, cloth: [{ box: [-9, 470], at: [392, 150], len: 330, amp: 15, sp: 1.7, k: 2.8, lag: .55 }, { box: [470.01, 900], at: [500, 150], len: 120, amp: 2, sp: 1.9, k: 2 }] },
      lock: { neck: [430, 195], grid: 12, cloth: [{ at: [392, 150], len: 330, amp: 15, sp: 1.7, k: 2.8, lag: .55 }] },
      pelt: { grid: 18, cloth: [{ at: [600, 230], len: 210, amp: 7, sp: 1.6, k: 2.4, ph: .6 }] },
      armR: { grid: 24, bone: { at: [566, 300], amp: .014, sp: .9, ph: 1.2, br: -.005, hop: -.03 } },
      legs: { grid: 40 }, skirt: { grid: 22, cloth: [{ at: [430, 640], len: 340, amp: 9, sp: 1.6, k: 2.4, ph: .2, dir: [-1, -.08] }] }, tass: { grid: 20, cloth: [{ at: [530, 480], len: 230, amp: 5, sp: 1.8, k: 2.2, ph: .5, dir: [1, .1] }] },
      sash: { grid: 20, cloth: [{ at: [450, 500], len: 620, amp: 26, sp: 1.5, k: 3.4 }] },
      torso: { grid: 24 }, pad: { grid: 30, bone: { at: [540, 260], amp: .008, sp: .9, ph: .6, br: -.006 } },
      armL: { grid: 24, bone: { ARM } }, club: { grid: 24, bone: { ARM } },
      leaf: { grid: 16, bone: { ARM }, cloth: [{ at: [600, 860], len: 190, amp: 5, sp: 2.1, k: 2.2, ph: .8 }] },
      neck: { neck: [246, 196], grid: 8 }, """,
purple="""chest: [450, 330], head: { pivot: [440, 236], at: [455, 140], r: 80, k: .5 }, embers: [[20, 230], [600, 815]], hue: 1, flare: ['club', 640, 900, 88],
    atlas: { %s },
    order: ['cape', 'hairB', 'armR', 'legs', 'skirt', 'tass', 'torso', 'club', '@flare', 'leaf', 'armL', 'pad', 'lock', 'neck', 'face', '@eyes', '@mouth', 'hairF'],
    eyes: [{ s: 'L', y: 139.5, ix: 1, iy: .5 }, { s: 'R', y: 149, ix: .8, iy: .5 }],
    parts: {
      cape: { grid: 24, cloth: [{ box: [-9, 430], at: [420, 400], len: 740, amp: 24, sp: 1.5, k: 3.2, dir: [-1, -.2] }, { box: [430.01, 900], at: [440, 400], len: 740, amp: 24, sp: 1.5, k: 3.2, ph: .5, dir: [-1, .2] }] },
      hairB: { neck: [430, 200], grid: 18, cloth: [{ box: [-9, 470], at: [385, 150], len: 360, amp: 17, sp: 1.7, k: 2.8, lag: .55 }, { box: [470.01, 900], at: [500, 190], len: 260, amp: 8, sp: 1.8, k: 2.4, ph: .5, lag: .3 }] },
      lock: { neck: [430, 200], grid: 12, cloth: [{ at: [385, 150], len: 360, amp: 17, sp: 1.7, k: 2.8, lag: .55 }] },
      armR: { grid: 24, bone: { at: [560, 280], amp: .018, sp: .9, ph: 1.2, br: -.006, hop: -.04, fore: { at: [590, 470], amp: .03 } } },
      legs: { grid: 40 }, skirt: { grid: 22, cloth: [{ at: [440, 620], len: 350, amp: 9, sp: 1.6, k: 2.4, ph: .2, dir: [-1, -.08] }] }, tass: { grid: 18, cloth: [{ at: [450, 490], len: 230, amp: 8, sp: 1.8, k: 2.2, ph: .5, dir: [1, .1] }] },
      torso: { grid: 24 }, pad: { grid: 30, bone: { at: [320, 250], amp: .01, sp: .9, ph: -.6, br: .006 } },
      armL: { grid: 24, bone: { ARM } }, club: { grid: 24, glow: 2, bone: { ARM } },
      leaf: { grid: 16, glow: 2, bone: { ARM }, cloth: [{ at: [560, 830], len: 210, amp: 4.5, sp: 2.1, k: 2.2, ph: .8 }] },
      neck: { neck: [262, 206], grid: 8 }, """,
red="""chest: [490, 360], head: { pivot: [482, 240], at: [478, 142], r: 80, k: .5 }, embers: [[20, 220], [560, 815]], hue: 1, flare: ['club', 720, 930, 110],
    atlas: { %s },
    order: ['cape', 'hairB', 'skirtB', 'legs', 'skirt', 'club', '@flare', 'leaf', 'armR', 'tass', 'torso', 'armL', 'pad', 'lock', 'neck', 'face', '@eyes', '@mouth', 'hairF'],
    eyes: [{ s: 'L', y: 148.5, ix: 1, iy: .5 }, { s: 'R', y: 155.5, ix: .8, iy: .5 }],
    parts: {
      cape: { grid: 24, cloth: [{ at: [360, 380], len: 800, amp: 30, sp: 1.5, k: 3.4, dir: [-1, -.25] }] },
      hairB: { neck: [340, 210], grid: 14, glow: .45, cloth: [{ at: [410, 125], len: 120, amp: 7, sp: 2.2, k: 2.4, lag: .4 }] },
      lock: { on: 'head', grid: 12, glow: .45, cloth: [{ at: [530, 150], len: 210, amp: 7, sp: 1.9, k: 2.4, lag: .6 }] },
      skirtB: { grid: 22, cloth: [{ at: [430, 620], len: 360, amp: 9, sp: 1.6, k: 2.4, ph: .5, dir: [-1, -.06] }] }, legs: { grid: 40 }, skirt: { grid: 22, cloth: [{ at: [450, 560], len: 400, amp: 11, sp: 1.6, k: 2.4, ph: .2, dir: [-1, -.08] }] },
      tass: { grid: 16, cloth: [{ at: [490, 510], len: 240, amp: 8, sp: 1.8, k: 2.2, ph: .5, dir: [1, .08] }] },
      torso: { grid: 24 }, armR: { grid: 24 }, club: { grid: 24, glow: 2 }, leaf: { grid: 14, cloth: [{ box: [-9, 680], at: [620, 900], len: 160, amp: 7, sp: 2.1, k: 2 }, { box: [680.01, 900], at: [735, 900], len: 190, amp: 8, sp: 2, k: 2, ph: .7 }] },
      armL: { grid: 24, bone: { ARM } }, pad: { grid: 24, bone: { at: [350, 260], amp: .012, sp: .9, ph: -.5, br: .008, hop: .02 } },
      neck: { neck: [268, 214], grid: 8 }, """)[F].replace('{ ARM }','{ '+ARM+' }')
e="  %s: {\n    size: [832, 1216], sheet: %s, "%(NAME,j['size'])+B%at+FACE+"\n    },\n  },\n"
p=os.environ.get('PUP',R+'game/pup.js');s=open(p).read();s=re.sub(r"  "+NAME+r": \{\n.*?\n  \},\n",'',s,flags=re.S);assert s.rstrip().endswith('};');i=s.rstrip().rfind('};');open(p,'w').write(s[:i]+e+'};\n')
shutil.copy('atlas.webp',os.environ.get('OUT',R+'game/assets/heroes/puppets/')+NAME+'.webp')
