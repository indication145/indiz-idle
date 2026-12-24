// จำลองเล่น 15 นาที 4 รอบ: node tests/balance.js suriyan,tharawadi,chandra,phana  ตัวเลขแรกคือด่านสูงสุดเฉลี่ย
const {Game,DATA}=require('../game/core.js');
const T=process.argv[2].split(','),lab=T.map(i=>DATA.heroes[i].name).join('+');let st=[],ult={};
for(let k=0;k<4;k++){let x=k*7+1;const g=new Game({heroes:Object.fromEntries(T.map(i=>[i,{lv:1,star:1}])),team:T},()=>{x=(x*16807)%2147483647;return x/2147483647});
for(let i=0;i<900*20;i++){g.tick(.05);for(const e of g.ev)if(e.type==='skill')ult[e.id]=(ult[e.id]||0)+1;else if(e.type==='fail')g.s.push=true;g.ev.length=0;if(i%20===0)for(let q=0;q<50;q++){const id=T.slice().sort((a,b)=>g.cost(a)-g.cost(b))[0];if(!g.levelUp(id,1))break}}st.push(g.s.best)}
console.log((st.reduce((a,b)=>a+b)/4).toFixed(1),st.join(),lab,'| อัลติ/15นาที',T.map(i=>Math.round((ult[i]||0)/4)).join('/'));
