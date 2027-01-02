// ตัวตรวจหน้าจอ: เปิดทุกหน้าของเกมในเบราว์เซอร์จริงหลายขนาดจอ 2 ภาษา แล้วหาปุ่มทับกัน ข้อความล้น ทับ จาง ปุ่มเล็ก และหน้าพัง
// ใช้: node tests/ui-check.js [หน้า,หน้า|all] [จอ,จอ|all] [โฟลเดอร์ภาพ]   เช่น  node tests/ui-check.js quest_day,tower
// หน้าใหม่ใส่ใน PAGES (tests/screens.test.js เตือนถ้าลืม)  ต้องมี Playwright จึงไม่อยู่ในเทสต์ตอนขึ้นเว็บ
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), { Game, DATA, newSave } = require('../game/core.js'), ROOT = path.resolve(process.env.GAME || path.join(__dirname, '../game')) + path.sep; // GAME = โฟลเดอร์เกมชุดอื่น เช่นชุดที่ย่อภาพแล้ว
const ids=Object.keys(DATA.heroes),H={};ids.forEach((i,k)=>H[i]={lv:[200,870,35][k%3],star:[4,8,12,1,3][k%5],dup:k%4*3});const g=new Game({...newSave(),eco:2,stage:236,best:236,heroes:H,team:ids.slice(0,4),name:'ผู้เล่นทดสอบ',news:DATA.news,guide:99});const ks=Object.keys(DATA.runes.sets);
for(let i=0;i<150;i++){const r=g.newRune(4+i%3,ks[i%ks.length]);r.lv=i%3===2?15:i%2?9:0;if(i%30===5)g.giveRow4(r);g.s.runes.list.push(r)}g.autoEquip(ids[0]);g.autoEquip(ids[1]);
Object.assign(g.s,{gold:8.4e14,gems:123456,ticket:37,tower:44});for(const k in g.s.mats||{})g.s.mats[k]=4321;
const peers=`[...Array(9)].map((_,i)=>({name:['Kana','ผู้เล่นชื่อยาวมากๆ','AI สายบุก','Somchai99'][i%4],icon:Object.keys(H)[i],star:11-i,lv:900-i*40,best:275-i*9,kills:1e6,tower:120-i*7,pts:1800-i*50,code:'ABCD234'+'EFGHJKLMN'[i],team:Object.keys(H).slice(i,i+4).map(id=>({id,star:12,lv:761,runes:[[0,'rage',6,15],[1,'rage',6,12]]}))}))`;
const hid = ids[0], T = t => `openTab('${t}')`, HP = i => `hid='${hid}';openTab('hero');document.querySelectorAll('#subnav [data-sub]')[${i}].click()`;
// [ชื่อหน้า, คำสั่งเปิด, แท็บที่ต้องอยู่ก่อน]
// สถิติการต่อสู้: ใส่ตัวเลขยาวให้เลย ไม่งั้นรอบเพิ่งเริ่มเป็น 0 หมดแล้วมองไม่เห็นว่าล้น
const DPS = (k, more = '', old = '') => `{const m=structuredClone(game.meter);m.t=131;m.tap=1.61e10;m.boss=1.33e10;m.bossT=31;m.gate=m.gate||game.bossGate();m.gate.dps=2.6e8;Object.values(m.who).forEach((w,i)=>Object.assign(w,{out:[2.23e9,9.82e10,3.5e9,4.8e8,1e9][i],in:[5.7e10,1.2e9,1e9,7.2e8,1e8][i],block:3.1e9,heal:[2.6e9,3.9e8,7.5e8,2.2e9,1e8][i],leech:[2.6e9,3.9e8,7.5e8,2.2e8,0][i]}));${more || 'game.meter=m;'}dpsShow(${old});dpsTab("${k}")}`;
// ผลอารีน่า: กำหนดผลเอง (ไม่แตะเซฟ) แล้วสู้กับคู่ซ้อมและกดข้าม ให้เห็นทั้งชนะและแพ้พร้อมเลขยาว
const FIGHT = o => `document.querySelector('#panel [data-foe]').click();{const pts=game.s.arena.pts,coin=game.s.arena.coin;Object.assign(game.s.arena,{pts:2345,coin:12345});game.arenaDone=()=>(${o});arenaUI.act.arenaGo();delete game.arenaDone;arenaUI.act.arenaSkip();Object.assign(game.s.arena,{pts,coin})}`;
// แผนที่ที่ทีมยืนด่าน n มีป้ายผู้เล่นอื่นบางหมุดรวมหมุดที่ยืน (เข้าบัญชีแล้ว) ตัวตรวจคืนด่านเดิมให้ก่อนเปิดหน้าถัดไป
// ตู้กาชาที่ตั้งจากหน้าแอดมิน: 4 ตู้เต็มแถบ ชื่อยาวสุด เลือกตู้ id  ตู้ off ปิดแล้วแต่มีรางวัลรอรับ  คืนตู้เดิมหลังวาดเสร็จ
const BAN = (id, en = 'The Queen of Silver Moon') => `{const B=structuredClone(DATA.banners),t=now(),m=(id,up,h,name)=>({id,name:name||'ราชินีแห่งดวงจันทร์เงิน',en:'${en}',up,ssr:['artemis','orion','selene','lycaon','suriyan','tharawadi'].filter(i=>i!==up).slice(0,4),start:1,stop:t+h*36e5});Core.setBanners([m('up_a','selene',300.5),m('up_b','artemis',30.5),m('up_c','lycaon',.5),m('up_off','suriyan',-1)],document.documentElement.lang==='en');game.s.mile.up_off={n:120,got:1};game.s.banner='${id}';openTab('gacha');const o=Object.values(B).slice(1).map((b,i)=>({...b,id:Object.keys(B)[i+1]}));setTimeout(()=>{Core.setBanners(o);game.bannerFix();delete game.s.mile.up_off},2500)}`;
const MAP = n => `{window.ST=game.s.stage;game.s.stage=${n};const c=chapOf(${n});peers[Member.email+':'+c]={at:Date.now(),list:[...Array(10)].map((_,i)=>({...MP[i%9],best:c*CH+1+i,n:i+2})).filter(p=>(p.best-${n})%3===0)};openTab('map');toPage(c)}`;
// เขาวงกต: สร้างรอบที่เดินไปแล้ว n ห้อง อยู่ในห้องชนิด t (ตัวตรวจเปิดจาก localhost = เซิร์ฟเวอร์ทดสอบ จึงเปิดอยู่)
const MZ = (n, t, f, more = '') => `{const g=game;g.mazeBox().n=0;g.s.maze.run=null;g.mazeStart(3,byPower(g.owned()).slice(0,8));const r=g.s.maze.run;for(let i=0;i<${n};i++){const c=g.mazeNext();g.mazeGo(c[c.length-1]);r.open=''}r.open='${t}';r.coin=128;r.turn=3;r.boons={bolt:2,guard:1,wall:3,forge:1};r.squad.forEach((id,i)=>{r.hp[id]=[.82,.31,0,1,.5,0,.67,.09][i]});${more}openTab('maze');${f}}`;
const SL = `DATA.souls.list.s_heracles.start={1:'2020-01-01',2:'2020-01-01'};DATA.souls.days=9999;`, HE = st => `game.s.heroes.heracles={lv:60,star:${st},dup:1};hid='heracles';`;
const PAGES = [['battle',`openTab('battle')`],...['heroes','relics','map','gacha','shop','tower','arena','raid','maze','dgall','dungeon','mats','golds','runes'].map(t=>[t,T(t)]),
['gacha_theia',`{const B=structuredClone(DATA.banners);Core.setBanners([{id:'up_theia_1',name:'มารดาแห่งแสง',en:'Mother of Light',up:'theia',ssr:['theia','suriyan','selene','tharawadi','lycaon'],start:1,stop:now()+9e8},...Object.keys(B).slice(1).map(id=>({...B[id],id}))],document.documentElement.lang==='en');game.s.mile.up_theia_1={n:64,got:0};game.s.banner='up_theia_1';openTab('gacha')}`],['news_up',`{const B=structuredClone(DATA.banners);Core.setBanners([{id:'up_theia_1',name:'มารดาแห่งแสง',en:'Mother of Light',up:'theia',ssr:['theia','suriyan','selene','tharawadi','lycaon'],start:1,stop:now()+9e8},...Object.keys(B).slice(1).map(id=>({...B[id],id}))],document.documentElement.lang==='en');game.s.mile.up_theia_1={n:64,got:0};game.s.banner='up_theia_1';newsShow()}`],['gacha4',BAN('up_a')],['gachaoff',BAN('up_off')],['gachaall',BAN('all')],['hero_info',HP(0)],
  ['hero_rune',HP(1)],
  ['hero_star',HP(2)],
  ['settings','settings()'], ['wipe', "game.s.name='ผู้เล่นชื่อยาวมากๆ';wipeShow();$('wname').value=game.s.name;$('wname').dispatchEvent(new Event('input',{bubbles:true}))"],
  ['maze_map',MZ(2,'','')],
  ['maze_prize',`game.s.maze.run=null;game.mazeBox().best[2]=14;openTab('maze');mazeUI.click({mz:'prize'})`],['maze_due',MZ(2,'','','game.mazeBox().best[1]=6;')],['maze_out',`game.s.maze.run=null;game.mazeBox().n=9;game.mazeBox().best[1]=6;openTab('maze')`],
  ['maze_squad',`game.s.maze.run=null;openTab('maze');mazeUI.mzSquad()`],
  ['maze_map2',MZ(1,'','','r.fl=1;')],['maze_map3',MZ(4,'','','r.fl=2;')],['maze_up',MZ(6,'rare','mazeUI.mzRoom()')],['maze_top',MZ(5,'fight','mazeUI.mzRoom()','r.fl=2;r.path=[0,0,0,0,0,0];')],
  ['maze_team',MZ(1,'fight','mazeUI.mzRoom()')],
  ['maze_see',MZ(1,'','mazeUI.mzSee(5,0)')],
  ['maze_boon',MZ(1,'boon','mazeUI.mzRoom()')],
  ['maze_spring',MZ(3,'spring','mazeUI.mzRoom()')],
  ['maze_chest',MZ(2,'chest','mazeUI.mzRoom()')],
  ['maze_shop',MZ(3,'shop','mazeUI.mzRoom()')],
  ['maze_quiz',MZ(3,'quiz','mazeUI.mzRoom()')],
  ['maze_boons',MZ(2,'',"mazeUI.click({mz:'boons'})")],
  ['maze_help',MZ(2,'',"mazeUI.click({mz:'help'})")],
  ['maze_end',MZ(6,'','mazeUI.mzEnd()',"r.fl=2;r.end='win';")],
  ['quest_day','questShow("day")'],
  ['quest_1','questShow()'],
  ['fest','festShow()'],
  ['check','checkShow()'],
  ['mail',`game.putMail&&0;mailShow()`],
  ['mailold',`game.putMail([{id:901,title:'ของขวัญฮีโร่ใหม่',ops:{add:{'hero.newgod.dup':1,gems:500}}},{id:902,title:'ของขวัญ',ops:{add:{gems:500}}}]);mailAll()`],
  ['code','codeShow()'],
  ['news','newsShow()'],
  ['sack','sackShow()'],
  ['book','bookShow()'],
  ['dps',DPS('o')],
  ['dps_i',DPS('i')],
  ['dps_h',DPS('h')],
  ['dps_old',DPS('o','m.dg={id:"s_circe",f:1};m.end="win";m.boss=0;game.meterOld=m;','true')],
  ['pow','powShow()'],
  ['node','nodeInfo(45)'],
  ['profile','pickIcon()'],
  ['naming','naming()'],
  ['team','teamEdit()'],['team_lv',`teamOpen(0);{const l=game.owned().filter(i=>!draft.includes(i)),o=draft[0];game.s.heroes[o].lv=900;game.s.heroes[l[0]].lv=1;game.s.heroes[l[0]].star=1;teamPut(l[0],0)}`],
  ['bond','bondInfo()'],
  ['cap','capHelp()'],
  ['capUp',`capShow('${hid}')`],
  ['resetLv',`hid='${ids[1]}';resetLvShow()`],
  ['reset',`hid='${ids[1]}';resetShow()`],
  ['feed',`hid='${ids[1]}';feedShow(true)`],
  ['starHelp','starHelp()'],
  ['melt','meltShow()'],
  ['skill',`skillShow('circe')`],
  ['rates','rates()'],
  ['give',`giveShow('${hid}')`],
  ['runeInfo','runeInfo(game.s.runes.list[2].id)'],
  ['runeX4','runeInfo(game.s.runes.list[5].id)'],
  ['roll','rollShow(game.s.runes.list[2].id)'],
  ['setInfo','setInfo()'],
  ['x4','x4Info()'],
  ['runeDg','runeDg()'],
  ['matDg','matDgInfo()'],
  ['goldDg','goldDg()'],
  ['bagAsk',`bagAsk(Object.keys(DATA.dungeons)[0],1,'enter')`],
  ['runeGot','runeGot(game.s.runes.list[2])'],
  ['runes_pick',`byTouch=true;bagC='red';openTab('runes');{const t=[...document.querySelectorAll('#panel .bag [data-rune]')],x=t.find(b=>game.rune(+b.dataset.rune).x&&game.rune(+b.dataset.rune).by)||t.find(b=>game.rune(+b.dataset.rune).x)||t[0];x.click()}`],
  ['runesGot','runesGot({runes:game.s.runes.list.slice(0,5),gems:300})'],
  ['dgInfo',`dgInfo(Object.keys(DATA.dungeons)[0])`],
  ['dgInfoM',`dgInfo('m_fire')`],
  ['floor',`{const k=Object.keys(DATA.dungeons)[0];game.s.runes.floor[k]=3;floorInfo(k,3)}`], ['floor_plus',`{const k=Object.keys(DATA.dungeons)[0],w=game.s.shop,o=[w.plus,w.until];game.s.runes.floor[k]=3;w.plus=w.until=now()+864e5;floorInfo(k,3);[w.plus,w.until]=o}`], ['sweep',`sweepAsk(Object.keys(DATA.dungeons)[0],3)`],
  ['towerI','towerInfo(45)'],
  ['towerI2','towerInfo(130)'],
  ['towerWon','towerWon({f:44,prize:{gems:500,ticket:10}})'],
  ['soul',`soulInfo('s_circe')`],
  ['raidInfo',`raidShow('s_circe')`],
  // ดันพิเศษตัวที่สองและฮีโร่ประจำดัน (ยังไม่เปิดจริง จึงตั้งวันเปิดให้เฉพาะตอนตรวจ)
  ['soul2',SL+`openTab('dungeon')`],['soul2_in',SL+`soulInfo('s_heracles')`],['soul2_raid',SL+`raidShow('s_heracles')`],['soul2_won',SL+`soulWon({id:'s_heracles',hero:{id:'heracles',isNew:true}})`],
  ['skill2',`skillShow('heracles')`],['hero2',HE(2)+`openTab('hero')`],['hero2_red',HE(12)+`openTab('hero')`],['hero2_star',HE(2)+`openTab('hero');document.querySelectorAll('#subnav [data-sub]')[2].click()`],
  ['soulWon',`soulWon({id:'s_circe',hero:{id:'circe',isNew:true}})`],
  ['peer','peerList(()=>{});peerShow(MP[1])'],
  ['look','peerList(()=>{});peerShow(MP[0]);dlg.querySelector("[data-look]").click()'],
  ['friend','friendShow()'],
  ['help',`helpShow('s_circe')`],
  ...['stage','tower','arena'].map(t=>['rank_'+t,`{const old=[Member.rank,Member.map];Member.map=Member.rank=async()=>MPL().map((o,i)=>({...o,f:140-i*3,best:600-i*9,pts:2400-i*90,win:30-i,lose:i}));for(const k in peers)delete peers[k];rankShow('${t}').finally(()=>{[Member.rank,Member.map]=old;for(const k in peers)delete peers[k]})}`]),
  ['rank','rankShow()'],
  ['aprep','arenaUI.act.arenaGo&&0;document.querySelector("#panel [data-foe]")?.click()','arena'],
  ['ashop','arenaUI.act.arenaShop()'],
  ['aprize','arenaUI.act.arenaPrize()'],
  ['adef','arenaUI.act.arenaDef()'],
  ['ahelp','arenaUI.act.arenaHelp()'],
  ['rprep','raidUI.act.raidPrep()'],
  ['rprize','raidUI.act.raidPrize()'],
  ['rhelp','raidUI.act.raidHelp()'],
  ['pack','packShow()'],['packwait',`{const r=Pay.rows;Pay.rows=[{id:'1',item:'helios1',baht:35,state:'pending',at:new Date().toISOString()}];packShow();Pay.rows=r}`],
  // ร้านที่ขายด้วยเงินจริง: มีคำเตือนเรื่องล้างเซฟ
  ['shoplive',`{const o=[Pay.mode,Pay.slip,Pay.ways];Object.assign(Pay,{mode:'live',slip:true,ways:['slip']});openTab('shop');[Pay.mode,Pay.slip,Pay.ways]=o}`],['buylive',`{const o=[Pay.mode,Pay.slip,Pay.ways];Object.assign(Pay,{mode:'live',slip:true,ways:['slip']});confirmBuy(DATA.shop.find(p=>p.days));[Pay.mode,Pay.slip,Pay.ways]=o}`],['buyhero',`{const o=[Pay.mode,Pay.slip,Pay.ways];Object.assign(Pay,{mode:'live',slip:true,ways:['slip']});confirmBuy(DATA.shop.find(p=>p.star));[Pay.mode,Pay.slip,Pay.ways]=o}`],
  ['buy','confirmBuy(DATA.shop[0]||Object.values(DATA.shop)[0])'],
  ['home','homeShow()'],
  ['srv','srvShow()'],
  ['signup','signup()'],
  ['gift','giftShow()'],
  ['bulk', 'runeBulk()'], ['slotPick', `hid='${hid}';slotList(0,'red')`], ['boxPick', `boxPick('artemis')`], ['thanks', `thanks([{ id: 'x', gems: 3000, gold: 0, days: 30 }])`], ['greet', 'greet(30000, { gold: 5e9, sec: 28800, cap: 28800, mul: 2 })'],
  ['slip', `slipShow(DATA.shop.find(p => !p.off), { pp: '0812345678', name: 'Test', baht: 149, test: true })`], ['fail', `fail('ต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง')`], ['loot', `lootShow({ id: Object.keys(DATA.dungeons)[0], f: 2, runes: game.s.runes.list.slice(0, 5), first: true })`],
  ['arank', 'arenaUI.act.arenaRank()'], ...['arena','raid'].map(t=>[t[0]+'rankm', `{const old=Member.rank;Object.defineProperty(Member,'judged',{get:()=>true,configurable:true});Member.rank=async()=>MPL().map((o,i)=>({...o,dmg:9e5-i*7e4,pts:2400-i*90,win:30-i,lose:i}));for(const k in peers)if(k.endsWith(':${t}'))delete peers[k];${t}UI.act.${t}Rank().finally(()=>{Member.rank=old;Object.defineProperty(Member,'judged',{get:()=>false,configurable:true})})}`]), ['rrank', 'raidUI.act.raidRank()'],
  ['starShow',`hid=game.owned().find(id=>{const c=game.starCost(id);return c&&!c.mat&&game.starReady(id)})||hid;starUp()`],
  ['tale','tale(1)'],
  ['pull','doPull(10)'],
  ['acc2',`((em)=>Object.defineProperties(Member,{email:{get:()=>em,configurable:true},device:{get:()=>'name.surname.long@example.com',configurable:true}}))('name.surname.long@example.com');Member.savedAt=Date.now();Member.open=true;settings()`],
  ['kicked2',`((em)=>Object.defineProperties(Member,{email:{get:()=>em,configurable:true},device:{get:()=>'name.surname.long@example.com',configurable:true}}))('');kickNote()`],
  ['dgfight',`dlg.close();openTab('battle');game.enterDungeon(Object.keys(DATA.dungeons)[0],1,0)`],
  ['afight','dlg.close();arenaUI.act.arenaGo()','arena'],
  ['awin',FIGHT('{win:true,delta:24,gems:200,coin:150,first:game.prize(DATA.arena.win1)}'),'arena'],
  ['alose',FIGHT('{win:false,delta:-18,gems:100,coin:50}'),'arena'],
  ['apal',`{const old=Member.friend;Member.friend=async()=>({foe:ArenaCore.snapOf({...game.s,name:'ผู้เล่นชื่อยาวมากๆ'},game.s.team)});arenaUI.palDuel('ABCD2345','Kana').then(()=>{Member.friend=old;arenaUI.act.arenaGo();arenaUI.act.arenaSkip()})}`],
  ['aweek',`game.arenaBox();game.arenaWon={tier:DATA.arena.tiers.at(-1).name,gems:5000,coin:12345};arenaUI.weekly()`],
  ['rfight','raidUI.act.raidPrep();raidUI.act.raidGo()','raid'],
  ['rdone','raidUI.act.raidPrep();raidUI.act.raidGo();raidUI.act.raidSkip()','raid'],
  ['rweek',`game.raidBox();game.raidWon={gems:2500,ticket:3,mat:{soul:120},gold:8.4e14};raidUI.weekly()`],
  ...[3,15,24,33,46,55,63].map(n=>['map_'+n,MAP(n)]), ['battle_shut',`if(dlg.open)dlg.close();if(game.dg)game.leaveDungeon();openTab('battle');ribShut('l',true);ribShut('r',true)`]];
// ขนาดจอ: ตั้งปกติ เล็ก เล็กสุด, นอน 2 ขนาด, อังกฤษจอเล็กทั้งตั้งและนอน
const V = { P: [390, 844, 'th'], s: [360, 640, 'th'], x: [320, 568, 'th'], L: [844, 340, 'th'], N: [667, 375, 'th'], i: [402, 714, 'th'], se: [360, 640, 'en'], Ne: [667, 375, 'en'] };
const measure=()=>{ // ในหน้าเกม
 const W=innerWidth,Hh=innerHeight,top=document.querySelector('dialog[open]')||[document.querySelector('#cover')].find(e=>e&&e.checkVisibility())||document.body,out={tap:[],txt:[],cover:[]};
 const fix=[...top.querySelectorAll('.go,.sinfo,.thead,.x,.plaque')].filter(e=>/sticky|fixed/.test(getComputedStyle(e).position)||top.matches('dialog')&&!e.closest('.paper')).map(e=>[e,e.getBoundingClientRect()]),under=(e,c)=>fix.some(([f,q])=>!f.contains(e)&&c.b>q.top-26&&c.t<q.bottom+4&&c.r>q.left&&c.l<q.right);
 const sticky=e=>{for(;e&&e!==top;e=e.parentElement)if(getComputedStyle(e).position==='sticky')return true;return false};
 const vis=e=>{if(!e.checkVisibility({contentVisibilityAuto:true}))return false;const c=getComputedStyle(e);return c.visibility!=='hidden'&&+c.opacity>.05};
 const clip=(e,r)=>{let a={l:r.left,t:r.top,r:r.right,b:r.bottom};for(let p=e.parentElement;p;p=p.parentElement){const c=getComputedStyle(p);if(c.opacity==='0'||c.visibility==='hidden')return null;if(/hidden|auto|scroll|clip/.test(c.overflow+c.overflowX+c.overflowY)){const q=p.getBoundingClientRect();a.l=Math.max(a.l,q.left);a.r=Math.min(a.r,q.right);a.t=Math.max(a.t,q.top);a.b=Math.min(a.b,q.bottom)}}a.l=Math.max(0,a.l);a.t=Math.max(0,a.t);a.r=Math.min(W,a.r);a.b=Math.min(Hh,a.b);return a.r-a.l>2&&a.b-a.t>2?a:null};
 const nm=e=>{let s=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,3).join('.'):'');const d=Object.keys(e.dataset)[0];return s+(d?`[${d}]`:'')};
 const path=e=>{let s=[];for(let p=e,i=0;p&&p!==document.body&&i<3;p=p.parentElement,i++)s.unshift(nm(p));return s.join('>')};
 const Q='button,a[href],input,select,textarea,summary,label[for],[role=button]';
 for(const e of top.querySelectorAll(Q)){if(e.disabled||!vis(e))continue;const r=e.getBoundingClientRect(),c=clip(e,r);if(!c||c.b-c.t<r.height*.9||c.r-c.l<r.width*.9)continue;const x=(r.left+r.right)/2,y=(r.top+r.bottom)/2,own=(px,py)=>{const h=document.elementFromPoint(px,py);return h&&(e===h||e.contains(h)||(h.closest(Q)===e))};if(!own(x,y)){const h=document.elementFromPoint(x,y);if(h&&top.contains(h)&&!h.contains(e)&&!sticky(h))out.cover.push({p:path(e),by:path(h),t:(e.getAttribute('aria-label')||e.innerText||'').trim().slice(0,24)});continue}
  const ext=(dx,dy)=>{let n=0;for(;n<30&&own(x+dx*(n+1),y+dy*(n+1));n++);return n};const w=ext(1,0)+ext(-1,0)+1,h=ext(0,1)+ext(0,-1)+1;if(!/LABEL|SUMMARY|^A$/.test(e.tagName)&&Math.min(w,h)<28)out.tap.push({p:path(e),t:(e.getAttribute('aria-label')||e.innerText||'').trim().slice(0,24),w,h,r:[r.left,r.top,r.width,r.height].map(Math.round)})}
 const st=document.createElement('style');st.textContent='*{pointer-events:auto!important}';document.head.append(st);
 const w=document.createTreeWalker(top,NodeFilter.SHOW_TEXT);let n,nid=0;while(n=w.nextNode()){nid++;const t=n.nodeValue.trim();if(!t)continue;const e=n.parentElement;if(/STYLE|SCRIPT|TITLE|OPTION/.test(e.tagName)||!vis(e))continue;const g=document.createRange();g.selectNodeContents(n);for(const r of g.getClientRects()){if(r.width<3)continue;const c=clip(n,r);if(!c||under(e,c)||c.b-c.t<r.height*.6)continue;const x=(c.l+c.r)/2,y=(c.t+c.b)/2,h=document.elementFromPoint(x,y);if(!h||!(h===e||e.contains(h)||h.contains(e)))continue;const cs=getComputedStyle(e);let btn=e.closest('button,.btn,.tile'),bo=0;if(btn&&!/^inline$/.test(getComputedStyle(btn).display)){const q=btn.getBoundingClientRect();bo=Math.max(q.left-r.left,r.right-q.right,q.top-r.top-3,r.bottom-q.bottom-3)}
   out.txt.push({id:nid,p:path(e),t:t.slice(0,40),fs:parseFloat(cs.fontSize),fw:+cs.fontWeight,col:cs.webkitTextFillColor||cs.color,sh:cs.textShadow!=='none'||parseFloat(cs.webkitTextStrokeWidth)>0,dis:!!e.closest(':disabled'),bgc:cs.webkitBackgroundClip==='text',cut:Math.round(Math.max(c.l-r.left,r.right-c.r)),ell:cs.textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth+1,bo:Math.round(bo),r:[r.left,r.top,r.right,r.bottom],c:[c.l,c.t,c.r,c.b]})}}
 const mn=document.querySelector('main'),mb=mn&&mn.getBoundingClientRect().bottom;out.low=[...document.querySelectorAll('#panel .scroll')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().bottom>mb+2).map(e=>path(e)+' '+Math.round(e.getBoundingClientRect().bottom-mb)+'px');st.remove();out.sx=document.documentElement.scrollWidth>W;return out};

// เจอแล้วตั้งใจให้เป็นแบบนั้น: [ชนิด, ข้อความที่อยู่ในรายงาน]
const OK = [['ล้นปุ่ม', 'span.tag'], ['ล้นปุ่ม', '.orb.big'], ['สีจาง', '.lv'], ['สีจาง', 'div.none>div.tile']]; // ป้ายแบนเนอร์ยื่นออก ชื่อใต้ปุ่มกลม เลขเลเวลมีขอบดำ ช่องว่างในทีม
const NAME = /^(ผู้เล่นชื่อยาว|Somchai)/; // ชื่อที่ผู้เล่นตั้งเอง ยาวแล้วย่อเป็น ... ได้
const shotCss = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;-webkit-text-stroke-color:transparent!important;transition:none!important}';
// ความต่างสีของตัวหนังสือกับพื้นจริงในภาพ
const ratios = async ([u, l]) => { const im = new Image(); im.src = 'data:image/png;base64,' + u; await im.decode(); const c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const lin = a => { a /= 255; return a <= .03928 ? a / 12.92 : ((a + .055) / 1.055) ** 2.4; }, lum = (r, g, b) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
  return l.map(t => { const m = t.col.match(/[\d.]+/g).map(Number), [a, b, d, e] = t.c.map(Math.round), px = x.getImageData(a, b, Math.max(1, d - a), Math.max(1, e - b)).data, n = px.length / 4, s = [0, 0, 0]; for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) s[k] += px[i + k] / n;
    const al = m[3] ?? 1, f = lum(...s.map((v, k) => m[k] * al + v * (1 - al))), B = lum(...s); return (Math.max(f, B) + .05) / (Math.min(f, B) + .05); }); };
// สรุปเฉพาะที่ผิด: คืน { 'ชนิด | จุด': [ตัวอย่าง] }
function judge(shots) {
  const bad = {}, add = (kind, at, ex) => { const k = `${kind} | ${at}`; if (!OK.some(([a, b]) => a === kind && k.includes(b))) (bad[k] = bad[k] || []).push(ex); }, end = p => p.split('>').slice(-2).join('>');
  for (const s of shots) { const w = `${s.v}:${s.k}`; if (s.err) { add('หน้าพัง', s.k || '-', `${w} ${s.err}`); continue; }
    for (const t of s.low || []) add('ล้นใต้เมนูล่าง', s.k, `${w} ${t}`);
    if (s.sx) add('หน้าเลื่อนข้างได้', s.k, w);
    if (!s.i) for (const t of s.tap.filter(t => t.r[2] < 28 || t.r[3] < 28 || t.w < 24 || t.h < 24 && t.r[1] + t.r[3] < V[s.v][1] * .8)) add('ปุ่มเล็ก', end(t.p), `${w} ${t.w}x${t.h} «${t.t}»`);
    for (const t of s.cover) add('ปุ่มถูกบัง', `${end(t.p)} ใต้ ${end(t.by)}`, `${w} «${t.t}»`);
    s.txt.forEach((t, i) => { const at = end(t.p), ex = `${w} «${t.t.slice(0, 24)}»`;
      if (s.cr && t.c[3] - t.c[1] > (t.r[3] - t.r[1]) * .95 && !t.dis && !t.bgc && s.cr[i] < (t.sh ? 2 : 3)) add('สีจาง', at, `${ex} ${s.cr[i].toFixed(1)} ภาพ ${s.i} y=${Math.round(t.c[1])}`);
      if (t.cut > 3 && !NAME.test(t.t)) add('ข้อความถูกตัด', at, `${ex} ${t.cut}px`); if (t.bo > 3) add('ล้นปุ่ม', at, `${ex} ${t.bo}px`);
      for (let j = i + 1; j < s.txt.length; j++) { const a = t.c, b = s.txt[j].c, x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (s.txt[j].id !== t.id && x > 3 && y > .45 * Math.min(a[3] - a[1], b[3] - b[1])) add('ข้อความทับกัน', `${end(t.p)} กับ ${end(s.txt[j].p)}`, `${ex} «${s.txt[j].t.slice(0, 14)}» ${Math.round(x)}px`); } }); }
  return bad;
}
async function main() {
  const { chromium } = require('playwright'), [want = 'all', view = 'all', dir = path.join(os.tmpdir(), 'indiz-ui')] = process.argv.slice(2), pick = want === 'all' ? null : want.split(','), views = view === 'all' ? Object.keys(V) : view.split(',');
  const miss = (pick || []).filter(k => !['cover', 'srv0', 'login', 'login2'].includes(k) && !PAGES.some(p => p[0] === k)); if (miss.length) { console.log('ไม่มีหน้า', miss.join(' '), '\nหน้าที่มี:', PAGES.map(p => p[0]).join(' ')); process.exit(2); }
  fs.mkdirSync(dir, { recursive: true }); require('child_process').execFileSync('node', [path.join(__dirname, '../tools/make_en.js')]);
  const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', webp: 'image/webp', png: 'image/png' };
  const lost = new Set(); // ภาพที่เกมเรียกแต่ไม่มีไฟล์
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) return r.writeHead(403).end(); let b; try { b = fs.readFileSync(f); } catch { if (q.url.includes('assets/')) lost.add(q.url); return r.writeHead(404).end(); }
    if (f.endsWith(path.sep + 'ui.js') && !f.includes('admin')) b = String(b).replace('window.__game =', 'window.EV=s=>eval(s);window.__game ='); r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream' }).end(b); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://localhost:${srv.address().port}/index.html`, b = await chromium.launch(), shots = [], part = pick && pick.length < 20 ? 1 : 2, left = views.flatMap(v => Array.from({ length: part }, (_, i) => [v, i]));
  const one = async ([v, no]) => { const [w, h, lg] = V[v], c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), p = await c.newPage(), A = await c.newPage(), put = o => shots.push({ v, ...o }); let now = 'cover';
    p.on('pageerror', e => put({ k: now, err: e.message })); await p.addInitScript(([s, l]) => { localStorage.setItem('indiz-idle-lang', l); localStorage.getItem('indiz-idle-save') || localStorage.setItem('indiz-idle-save', s); }, [JSON.stringify({ ...g.s, last: Date.now() }), lg]);
    await p.goto(url); await p.waitForFunction(() => window.EV); await p.waitForTimeout(1200);
    const run = async k => { for (let i = 0; i < 4; i++) { const m = await p.evaluate(measure); await p.screenshot({ path: `${dir}/${v}_${k}_${i}.jpg`, type: 'jpeg', quality: 85 });
      if (/^[PL]$/.test(v) && m.txt.length) { const s = await p.addStyleTag({ content: shotCss }), q = await p.screenshot(); await s.evaluate(e => e.remove()); m.cr = await A.evaluate(ratios, [q.toString('base64'), m.txt]); }
      put({ k, i, ...m });
      const more = await p.evaluate(() => { const top = document.querySelector('dialog[open]') || document.querySelector('#panel') || document.body; let mv = false; for (const e of [top, ...top.querySelectorAll('*')]) if (e.scrollHeight > e.clientHeight + 12 && e.clientHeight > 60 && /auto|scroll/.test(getComputedStyle(e).overflowY)) { const a = e.scrollTop; e.scrollTop += e.clientHeight * .8; if (e.scrollTop > a + 8) mv = true; } return mv; }); if (!more) break; await p.waitForTimeout(100); } };
    for (const [k, s] of [['cover', ''], ['srv0', 'srvShow()'], ['login', 'loginShow()'], ['login2', "Object.defineProperties(Member,{device:{get:()=>'name.surname.long@example.com'},open:{value:true}});loginShow('ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง')"]]) { if (no || pick && !pick.includes(k)) continue; now = k; if (s) await p.evaluate(s => EV(s), s).catch(e => put({ k, err: e.message })); await p.waitForTimeout(300); await run(k); }
    await p.evaluate(() => EV('guest=true;started||start()')); await p.waitForTimeout(1300);
    await p.evaluate(s => EV(`window.MP=${s}.map(o=>({...cleanPeer(o),code:o.code}));window.MPL=()=>[...MP,...MP,...MP].slice(0,23).map((o,i)=>({...o,me:i===4,frame:['','vip','plus','ny2027'][i%4]}));Member.friend=async()=>({code:'ABCD2345',friends:MP.slice(0,3),asks:MP.slice(3,5),sent:MP.slice(5,6),more:MP.slice(6)});Member.map=async()=>MP`), peers);
    const who = on => p.evaluate(on => EV(`Object.defineProperties(Member,{email:{get:()=>'${on ? 't@t.t' : ''}',configurable:true},google:{get:()=>true,configurable:true}})`), on);
    for (const [k, s, tab] of PAGES.filter((_, i) => i % part === no)) { if (pick && !pick.includes(k)) continue; now = k; let bad = 0;
      try { await p.evaluate(() => { for (let i = 0; i < 9 && EV('dlg.open'); i++) EV('dlg.close()'); if (window.ST) { EV('game.s.stage=ST'); window.ST = 0; } }); if (tab) { await p.evaluate(t => EV(`openTab('${t}')`), tab); await p.waitForTimeout(300); } await who(/^(friend|help|rank|rank_[a-z]+|map_\d+)$/.test(k)); await p.evaluate(s => { const r = EV(s); if (r && r.then) r.catch(() => {}); }, s); }
      catch (e) { bad = 1; put({ k, err: e.message.split('\n')[0] }); }
      await p.waitForTimeout(/fight|pull|starShow|apal/.test(k) ? 1800 : 300); if (!bad) await run(k); await who(false); }
    await c.close(); };
  await Promise.all([0, 1, 2, 3].map(async () => { while (left.length) await one(left.shift()); })); await b.close(); srv.close();
  const bad = judge(shots), l = Object.entries(bad).sort((a, b) => a[0] < b[0] ? -1 : 1); for (const [k, ex] of l) console.log(`${k}  (${ex.length})\n    ${ex.slice(0, 3).join('\n    ')}`);
  if (lost.size) console.log(`ไฟล์ภาพหาย ${lost.size}: ${[...lost].slice(0, 8).join(' ')}`);
  console.log(`\nตรวจ ${shots.length} ภาพ จอ ${views.join(' ')} เจอ ${l.length} จุด  ภาพอยู่ที่ ${dir}`); process.exit(l.length || lost.size ? 1 : 0);
}
// ฟังก์ชันที่เปิดหน้าต่างแต่ไม่ได้เรียกตรงใน PAGES: เข้าผ่านหน้าไหน หรือทำไมไม่ต้องตรวจ
const SKIP = { mileTap: 'กล่องแบบเดียวกับ swapShow ต้องสุ่มครบก่อน', kicked: 'ข้อความสั้น', joined: 'เลือกเซฟ ต้องมีบัญชีจริง', wakeUp: 'หน้าเดียวกับ greet', mailAll: 'ข้อความจากทีมงาน', pay: 'มีหน้าจ่ายค้าง ข้อความสั้น', slipSend: 'ข้อความสั้น', beat: 'เปิดซ้ำแท็บอื่น ข้อความสั้น', loginShow: 'ตรวจแล้วเป็นหน้า login', swapShow: 'ของชดเชยครั้งเดียว',
  prep: 'aprep rprep', palDuel: 'aprep apal', result: 'awin alose apal rdone', shop: 'ashop', defend: 'adef', help: 'ahelp rhelp', prize: 'rprize', prizeShow: 'aprize', rankShow: 'arank rrank', weekRank: 'arankm rrankm', go: 'afight', weekly: 'aweek rweek' };
Object.assign(SKIP, { teamForm: 'team', mzHelp: 'maze_help', mzPrize: 'maze_prize', mzBoons: 'maze_boons', mzTeam: 'maze_team' });
module.exports = { PAGES, SKIP }; if (require.main === module) main();
