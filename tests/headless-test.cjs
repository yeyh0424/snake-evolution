const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];

function el(id){
  const e={
    id,style:{},dataset:{},textContent:'',innerHTML:'',outerHTML:'',title:'',
    parentElement:{style:{}},
    classList:{_s:new Set(),add(c){this._s.add(c)},remove(c){this._s.delete(c)},toggle(c,f){f?this._s.add(c):this._s.delete(c)},contains(c){return this._s.has(c)}},
    addEventListener(){},remove(){},click(){},appendChild(){},
    onclick:null,width:0,height:0
  };
  return e;
}
const grad={addColorStop(){}};
const ctxProxy=new Proxy({},{
  get(t,p){if(p in t)return t[p];if(typeof p==='string'&&p.startsWith('create'))return()=>grad;return function(){};},
  set(t,p,v){t[p]=v;return true;}
});
const els={};
const cvEl=el('cv'); cvEl.getContext=()=>ctxProxy; cvEl.toDataURL=()=>'data:image/png;base64,TEST';
els['cv']=cvEl;
const histEl=el('histcv'); histEl.width=340; histEl.height=80; histEl.getContext=()=>ctxProxy;
els['histcv']=histEl;
const lsMap={};
let rafCb=null;
const sandbox={
  console,
  document:{
    getElementById(id){if(!els[id])els[id]=el(id);return els[id];},
    createElement(tag){const e=el(tag);if(tag==='canvas'){e.getContext=()=>ctxProxy;e.toDataURL=()=>'data:image/png;base64,TEST';}return e;},
    querySelectorAll(){return{forEach(){}};},
    addEventListener(){},hidden:false,
    body:{classList:{add(){},remove(){},toggle(){}},appendChild(){}}
  },
  window:{devicePixelRatio:1,addEventListener(){}},
  localStorage:{getItem(k){return k in lsMap?lsMap[k]:null;},setItem(k,v){lsMap[k]=String(v);}},
  requestAnimationFrame(cb){rafCb=cb;return 1;},
  setInterval:()=>0,setTimeout:()=>0,clearTimeout:()=>{},
  CanvasRenderingContext2D:function(){},
  Date,Math,JSON
};
sandbox.CanvasRenderingContext2D.prototype={};
sandbox.globalThis=sandbox;
vm.createContext(sandbox);
vm.runInContext(code,sandbox,{filename:'game.js'});
const R=expr=>vm.runInContext(expr,sandbox);
let pass=0,fail=0;
function ok(name,cond){if(cond){pass++;console.log('PASS '+name);}else{fail++;console.log('FAIL '+name);}}

ok('load state menu',R('state')==='menu');
ok('45 achievements',R('ACHS.length')===45);
ok('7 ranks',R('RANKS.length')===7);
ok('7 zones',R('ZONES.length')===7);
ok('mission pool 8',R('MISSION_POOL.length')===8);

// random walk single
R('startGame(true)');
let crashes=0;
for(let i=0;i<3000;i++){
  try{
    if(R('state')!=='playing')R('startGame(true)');
    if(i%7===0)R('pushDir(DIRS[["up","down","left","right"][Math.floor(Math.random()*4)]])');
    R('tick()');
  }catch(e){crashes++;if(crashes<3)console.log('walk err',e.message);}
}
ok('single random walk 3000 ticks',crashes===0);

// poison respawn length
R('startGame(true);invuln=0;shield=false;ghostTimer=0;dir={x:1,y:0};dirQueue=[];specials=[{x:snake[0].x+1,y:snake[0].y,type:"poison",ttl:90,ttlMax:90}];tick()');
ok('poison respawn len=4',R('snake.length')===4);
ok('poison lost life',R('lives')===R('diff.lives')-1);

// bomb clears obstacles + boss -2
R('startGame(true);level=6;setupLevel();boss={x:1,y:1,hp:10,hpMax:10,flash:0,raged:false,type:"hunter"};orb=null;obstacles.push({x:13,y:12},{x:14,y:13},{x:20,y:20});var h0=snake[0];var expectClear=obstacles.filter(o=>Math.max(Math.abs(o.x-h0.x),Math.abs(o.y-h0.y))<=4).length;var obBefore=obstacles.length;applySpecial("bomb",h0)');
ok('bomb cleared near obstacles',R('obstacles.length')===R('obBefore')-R('expectClear')&&R('expectClear')>=2);
ok('bomb boss -2hp',R('boss.hp')===8);
ok('bombUsed flag',R('bombUsed')===true);
R('boss.hp=2;applySpecial("bomb",snake[0])');
ok('bomb kill boss -> levelup',R('boss')===null&&R('level')===7);

// gift 60 opens no crash
R('startGame(true);lives=99');
let giftErr=0;
for(let i=0;i<60;i++){
  try{R('invuln=0;shield=false;ghostTimer=0;lives=99;applySpecial("gift",snake[0])');}catch(e){giftErr++;if(giftErr<3)console.log('gift err',e.message);}
}
ok('gift 60 opens no crash',giftErr===0);
ok('giftUsed flag',R('giftUsed')===true);

// xp / rank / report (pre-mark missions done so XP is exact)
R('startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};stats.xp=0;score=2500;gameFood=12;gameBoss=2;maxCombo=6;sessionTime=95;gameOver()');
ok('xp gained',R('stats.xp')===2500);
ok('rank silver',R('rankOf(stats.xp)')===1);
ok('report has food/combo/boss/time/xp',/进食 12/.test(R('$("finalstats").innerHTML'))&&/x6/.test(R('$("finalstats").innerHTML'))&&/BOSS 2/.test(R('$("finalstats").innerHTML'))&&/1:35/.test(R('$("finalstats").innerHTML'))&&/\+2500 XP/.test(R('$("finalstats").innerHTML')));
ok('rankline menu',R('rankLine()').includes('白银游蛇'));

// zones
ok('zone mapping',R('level=1;zone()')===0&&R('level=6;zone()')===1&&R('level=11;zone()')===2&&R('level=16;zone()')===3&&R('level=21;zone()')===4);
ok('zone bg',R('level=6;colors().bg')==='#0d0718');
let drawErr=0;
for(const lv of [1,6,11,16,21]){try{R('level='+lv+';draw(Date.now())');}catch(e){drawErr++;console.log('zone draw',e.message);}}
ok('zone draws',drawErr===0);

// fx lite
R('fxFull=false');
try{R('draw(Date.now())');ok('lite draw',true);}catch(e){ok('lite draw',false);console.log(e.message);}
R('fxFull=true');

// versus regression
R('versus=true;startGame(true)');
let vErr=0,vOvers=0;
for(let i=0;i<1500;i++){
  try{
    if(R('state')!=='playing'){vOvers++;R('startGame(true)');}
    if(i%5===0){R('pushDir(DIRS[["up","down","left","right"][Math.floor(Math.random()*4)]])');R('pushDirP2(DIRS[["up","down","left","right"][Math.floor(Math.random()*4)]])');}
    R('tickVersus()');
  }catch(e){vErr++;if(vErr<3)console.log('versus err',e.message);}
}
ok('versus 1500 ticks',vErr===0);
console.log('  versus matches ended: '+vOvers);
R('startGame(true);p2.snake=[{x:23,y:5}];p2.prev=[{x:23,y:5}];p2.dir={x:1,y:0};p2.queue=[];p2.lives=1;p2.invuln=0;p2.shield=false;p2.ghostT=0;snake=[{x:5,y:20},{x:4,y:20},{x:3,y:20},{x:2,y:20}];prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];invuln=0;tickVersus()');
ok('forced P1 win',R('state')==='over'&&R('stats.v1')>=1);
ok('versus xp+100',R('stats.xp')>=2600);

// titan
R('versus=false;startGame(true);level=10;setupLevel()');
ok('titan hp14',R('boss.type')==='titan'&&R('boss.hp')===14);
R('hitBoss(14,snake[0])');
ok('titan defeat',R('boss')===null&&R('stats.titans')>=1&&R('level')===11);

// dragon (round 6)
R('startGame(true);level=15;setupLevel()');
ok('dragon hp27',R('boss.type')==='dragon'&&R('boss.hp')===27&&R('boss.hpMax')===27);
R('hitBoss(18,snake[0])');
ok('dragon rage at hp9',R('boss.hp')===9&&R('boss.raged')===true);
R('hitBoss(9,snake[0])');
ok('dragon defeat +300',R('boss')===null&&R('stats.dragons')>=1&&R('score')===300&&R('level')===16);
let dragonDrawErr=0;
try{R('startGame(true);level=15;setupLevel();draw(Date.now());boss.raged=true;freezeTimer=10;draw(Date.now());freezeTimer=0');}catch(e){dragonDrawErr++;console.log('dragon draw',e.message);}
ok('dragon render (normal/rage/frozen)',dragonDrawErr===0);

// hunter rage
R('startGame(true);level=5;setupLevel()');
ok('hunter at 5',R('boss.type')==='hunter');
R('hitBoss(4,snake[0])');
ok('hunter rage',R('boss.raged')===true);

// victory
R('startGame(true);level=20;levelUp()');
ok('victory win state',R('state')==='win'&&R('level')===21);

// fever exact
R('startGame(true);comboCount=4;comboTimer=10;food={x:snake[0].x+1,y:snake[0].y};dir={x:1,y:0};dirQueue=[];tick()');
ok('fever +55',R('score')===55);
let feverErr=0;
try{R('comboCount=6;draw(Date.now());comboCount=0');}catch(e){feverErr++;console.log('fever draw',e.message);}
ok('fever golden vignette draw',feverErr===0);

// ghost wrap
R('startGame(true);ghostTimer=10;snake=[{x:23,y:12},{x:22,y:12},{x:21,y:12},{x:20,y:12}];prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];tick()');
ok('ghost wrap x=0',R('snake[0].x')===0);

// double
R('startGame(true);doubleTimer=10;food={x:snake[0].x+1,y:snake[0].y};dir={x:1,y:0};dirQueue=[];tick()');
ok('double +20',R('score')===20);

// magnet
R('startGame(true);magnetTimer=10;food={x:snake[0].x+5,y:snake[0].y};dir={x:1,y:0};dirQueue=[];tick()');
ok('magnet pull',R('food.x')===R('snake[0].x')+3);

// freeze
R('startGame(true);boss={x:2,y:2,hp:5,hpMax:5,flash:0,raged:false,type:"hunter"};freezeTimer=10;invuln=999;dir={x:1,y:0};dirQueue=[];var bx=boss.x,by=boss.y;for(var i=0;i<8;i++)tick()');
ok('freeze boss immobile',R('boss.x===bx&&boss.y===by'));

// daily determinism
R('daily=true;versus=false;startGame(true);var f1=JSON.stringify(food);startGame(true);var f2=JSON.stringify(food)');
ok('daily seed deterministic',R('f1')===R('f2'));
R('daily=false');

// ===== round 6: save / resume =====
R('startGame(true);score=777;level=4;lives=2;gameFood=9;maxCombo=3;saveGame()');
ok('save written',R('hasSave()')===true);
R('goMenu()');
ok('menu shows resume',R('state')==='menu'&&R('$("resumesavebtn").style.display')==='');
R('resumeGame()');
ok('resume restores state',R('state')==='countdown'&&R('score')===777&&R('level')===4&&R('lives')===2&&R('gameFood')===9&&R('maxCombo')===3);
ok('resume invuln>=10',R('invuln')>=10);
R('startGame(true)');
ok('startGame clears save',R('hasSave()')===false);
R('score=50;saveGame();gameOver()');
ok('gameOver clears save',R('hasSave()')===false);
R('versus=true;startGame(true);saveGame()');
ok('versus not saved',R('hasSave()')===false);
R('versus=false');

// ===== round 6: daily missions =====
ok('todayMissions 3 deterministic',R('JSON.stringify(todayMissions().map(m=>m.id))')===R('JSON.stringify(todayMissions().map(m=>m.id))')&&R('todayMissions().length')===3);
R('startGame(true);missions={date:String(dailySeed()),done:[]};snake=[];for(var i=0;i<30;i++)snake.push({x:i%24,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));score=99999;gameFood=999;maxCombo=99;level=20;gameBoss=99;gameSpecials=99;sessionTime=9999;var xpBefore=stats.xp;var xpSum=todayMissions().reduce((a,m)=>a+m.xp,0);checkMissions()');
ok('all 3 missions done',R('missions.done.length')===3);
ok('mission xp awarded',R('stats.xp')===R('xpBefore')+R('xpSum'));
R('var xp2=stats.xp;checkMissions()');
ok('missions no double award',R('stats.xp')===R('xp2'));
ok('missionLine renders',R('missionLine()').includes('3/3')&&R('missionLine()').includes('✅'));

// ===== round 6: history sparkline =====
R('store.set("hist",[100,350,220,800,610])');
let histErr=0;
try{R('drawHist()');}catch(e){histErr++;console.log('hist err',e.message);}
ok('hist sparkline draw',histErr===0);
R('store.set("hist",[42])');
try{R('drawHist()');ok('hist <2 points guard',true);}catch(e){ok('hist <2 points guard',false);console.log(e.message);}
let achErr=0;
try{R('store.set("hist",[100,350,220]);renderAch()');}catch(e){achErr++;console.log('renderAch err',e.message);}
ok('renderAch with hist+missions',achErr===0&&R('$("statline").innerHTML').includes('今日任务'));
ok('gameOver pushes hist',R('startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};score=4242;gameOver();store.get("hist",[]).slice(-1)[0]')===4242);

// share card
try{R('score=123;makeShareCard()');ok('share card',true);}catch(e){ok('share card',false);console.log(e.message);}

// countdown via rAF
R('startGame()');
ok('countdown state',R('state')==='countdown');
let t0=Date.now()+100000;
for(let i=1;i<=4;i++){if(rafCb)rafCb(t0+i*800);}
ok('countdown -> playing',R('state')==='playing');

// full render paths
let rErr=0;
try{
  R('startGame(true);level=8;setupLevel();spawnSpecial("gold");spawnSpecial("bomb");spawnSpecial("gift");spawnSpecial("magnet");spawnSpecial("freeze");spawnSpecial("ghost");spawnSpecial("double");spawnSpecial("shield");spawnSpecial("slow");spawnSpecial("poison");goldenRush();draw(Date.now())');
  R('light=true;draw(Date.now());light=false');
  R('versus=true;startGame(true);tickVersus();draw(Date.now());versus=false');
  R('state="win";draw(Date.now());state="playing"');
}catch(e){rErr++;console.log('render err',e.message);}
ok('all render paths',rErr===0);

// report counters via eatNormal
R('startGame(true);food={x:snake[0].x+1,y:snake[0].y};dir={x:1,y:0};dirQueue=[];tick()');
ok('gameFood counter',R('gameFood')===1&&R('maxCombo')>=1);
ok('gameSpecials counter',R('startGame(true);var s0=gameSpecials;specials=[{x:snake[0].x+1,y:snake[0].y,type:"gold",ttl:70,ttlMax:70}];dir={x:1,y:0};dirQueue=[];tick();gameSpecials')===R('s0')+1);

// ===== round 7: map expansion =====
ok('MAP_SIZES 3 tiers',R('Object.keys(MAP_SIZES).length')===3&&R('MAP_SIZES.wide.n')===32&&R('MAP_SIZES.giant.n')===40&&R('MAP_SIZES.giant.mult')===1.5);
R('mapKey="wide";versus=false;daily=false;startGame(true)');
ok('wide 32x32',R('COLS')===32&&R('ROWS')===32&&R('WORLD')===960);
ok('wide center spawn',R('snake[0].x')===16&&R('snake[0].y')===16);
ok('wide gain x1.25',R('gain(10)')===13);
ok('wide randCell in bounds',R('var inb=true;for(var i=0;i<200;i++){var c=randCell();if(!c||c.x<0||c.x>=32||c.y<0||c.y>=32)inb=false;}inb')===true);

// camera clamp + follow + snap
R('snake=[{x:0,y:0},{x:1,y:0}];prevSnake=snake.map(s=>({x:s.x,y:s.y}));var ct0=camTarget()');
ok('cam clamp left-top',R('ct0.x')===0&&R('ct0.y')===0);
R('snake=[{x:31,y:31},{x:30,y:31}];prevSnake=snake.map(s=>({x:s.x,y:s.y}));var ct1=camTarget()');
ok('cam clamp right-bottom',R('ct1.x')===240&&R('ct1.y')===240);
R('cam.x=0;cam.y=0;updateCam(120)');
ok('cam follow k=1',R('cam.x')===240&&R('cam.y')===240);
R('snapCam()');
ok('snapCam exact',R('cam.x')===240&&R('cam.y')===240);

// wide render: camera + minimap + edge hints (food/orb/boss offscreen), dark/light/lite
let bigDrawErr=0;
try{
  R('level=8;setupLevel();spawnSpecial("gold");spawnSpecial("poison");food={x:31,y:0};boss={x:0,y:0,hp:5,hpMax:5,flash:0,raged:false,type:"dragon"};orb={x:2,y:2};draw(Date.now())');
  R('light=true;draw(Date.now());light=false');
  R('fxFull=false;draw(Date.now());fxFull=true');
}catch(e){bigDrawErr++;console.log('big draw',e.message);}
ok('wide render (cam+minimap+hints dark/light/lite)',bigDrawErr===0);

// terrain scales with map
R('mapKey="wide";startGame(true);level=8;setupLevel();var obWide=obstacles.length');
R('mapKey="classic";startGame(true);level=8;setupLevel();var obClassic=obstacles.length');
ok('wide terrain more obstacles',R('obWide')>R('obClassic'));

// giant terrain daily determinism (zone 4 random islands use seeded rng)
R('mapKey="giant";daily=true;startGame(true);level=21;setupLevel();var t1=JSON.stringify(obstacles);startGame(true);level=21;setupLevel();var t2=JSON.stringify(obstacles)');
ok('giant terrain deterministic',R('t1')===R('t2')&&R('obstacles.length')>0);
R('daily=false');

// giant dragon unchanged + render
R('mapKey="giant";startGame(true);level=15;setupLevel()');
ok('giant dragon hp27',R('boss.type')==='dragon'&&R('boss.hp')===27);
let gDrawErr=0;
try{R('draw(Date.now());boss.raged=true;draw(Date.now())');}catch(e){gDrawErr++;console.log('giant dragon draw',e.message);}
ok('giant dragon render',gDrawErr===0);

// giant random walk + smooth cam
R('startGame(true)');
let gErr=0;
for(let i=0;i<1500;i++){
  try{
    if(R('state')!=='playing')R('startGame(true)');
    if(i%7===0)R('pushDir(DIRS[["up","down","left","right"][Math.floor(Math.random()*4)]])');
    R('tick()');R('updateCam(16)');
  }catch(e){gErr++;if(gErr<3)console.log('giant walk err',e.message);}
}
ok('giant random walk 1500 ticks + cam',gErr===0);

// versus wide: fit-zoom, cam pinned 0, scaled spawns
R('mapKey="wide";versus=true;startGame(true)');
ok('versus wide spawn scaled',R('snake[0].x')===Math.round(32*5/24)&&R('p2.snake[0].x')===Math.round(32*18/24));
let vwErr=0;
try{R('tickVersus();updateCam(16);draw(Date.now())');}catch(e){vwErr++;console.log('versus wide',e.message);}
ok('versus wide fit-zoom render + cam=0',vwErr===0&&R('cam.x')===0&&R('cam.y')===0);
R('versus=false');

// save v9 wide roundtrip
R('mapKey="wide";startGame(true);score=555;level=6;setupLevel();saveGame()');
ok('save v11 + mapKey',R('store.get("save",null).v')===11&&R('store.get("save",null).mapKey')==='wide');
R('goMenu();mapKey="classic";resumeGame()');
ok('resume restores wide map',R('COLS')===32&&R('mapKey')==='wide'&&R('score')===555&&R('level')===6&&R('invuln')>=10);

// legacy v6 save (no mapKey) -> classic 24
R('var s6=store.get("save",null);s6.v=6;delete s6.mapKey;s6.snake=[{x:12,y:12},{x:11,y:12},{x:10,y:12},{x:9,y:12}];s6.food={x:5,y:5};s6.obstacles=[];s6.portals=[];s6.boss=null;s6.orb=null;store.set("save",s6);goMenu();resumeGame()');
ok('legacy v6 save -> classic 24',R('COLS')===24&&R('mapKey')==='classic'&&R('state')==='countdown');

// map achievements
R('mapKey="giant";startGame(true);level=5;score=3000;unlocked=[];unlockAch()');
ok('map achievements unlock',R('unlocked.includes("mapwide")')&&R('unlocked.includes("mapgiant5")')&&R('unlocked.includes("mapgiant3k")'));

// zone extension + endless cycle
ok('new zones lv26/31 + cycle lv36',R('level=26;zone()')===5&&R('level=31;zone()')===6&&R('level=36;zone()')===0);
ok('zone names',R('ZONES[5].name')==='远古遗迹'&&R('ZONES[6].name')==='量子海');
let nzErr=0;
try{R('level=26;draw(Date.now());level=31;draw(Date.now())');}catch(e){nzErr++;console.log('new zone draw',e.message);}
ok('new zone renders',nzErr===0);

// HUD map chip + finalstats map tag
R('mapKey="giant";updateHUD()');
ok('mapchip shows 40',R('$("mapchip").textContent').includes('40×40'));
R('mapKey="wide";startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};score=100;gameOver()');
ok('finalstats map tag',R('$("finalstats").innerHTML').includes('32×32'));

// classic restored
R('mapKey="classic";startGame(true)');
ok('classic restored 24',R('COLS')===24&&R('WORLD')===720&&R('gain(10)')===10);

// ===== round 8: evolution / dash / skins / records =====
ok('7 skins',R('Object.keys(SKINS).length')===7);
ok('skin gates',R('high=0;stats.xp=0;unlocked=[];stats.dragons=0;skinUnlocked(SKINS.neon)')===true
  &&R('skinUnlocked(SKINS.gold)')===false
  &&R('high=1000;skinUnlocked(SKINS.gold)')===true
  &&R('stats.xp=5999;skinUnlocked(SKINS.abyss)')===false
  &&R('stats.xp=6000;skinUnlocked(SKINS.abyss)')===true
  &&R('unlocked=new Array(15).fill("x");skinUnlocked(SKINS.sakura)')===true
  &&R('stats.dragons=1;skinUnlocked(SKINS.mecha)')===true);

// evo stage thresholds
R('startGame(true);snake=[];for(var i=0;i<9;i++)snake.push({x:0,y:0})');
ok('evo stage0 len9',R('evoStage()')===0);
R('snake.push({x:0,y:0})');
ok('evo stage1 len10',R('evoStage()')===1);
R('while(snake.length<25)snake.push({x:0,y:0})');
ok('evo stage2 len25',R('evoStage()')===2);
R('while(snake.length<40)snake.push({x:0,y:0})');
ok('evo stage3 len40',R('evoStage()')===3);

// canDash gates
R('startGame(true);versus=false;state="playing";dashCd=0;snake=[];for(var i=0;i<5;i++)snake.push({x:12,y:12})');
ok('canDash len<10 false',R('canDash()')===false);
R('while(snake.length<12)snake.push({x:12,y:12})');
ok('canDash len>=10 true',R('canDash()')===true);
R('dashCd=5');
ok('canDash cooldown false',R('canDash()')===false);
R('dashCd=0;versus=true');
ok('canDash versus false',R('canDash()')===false);
R('versus=false;state="paused"');
ok('dash paused blocked',R('dash()')===false);
R('state="playing"');

// dash moves 2 cells, no eat
R('mapKey="classic";startGame(true);level=1;setupLevel();obstacles=[];portals=[];boss=null;orb=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];growPending=0;invuln=0;dashCd=0;comboCount=0;food={x:20,y:20};var dB=stats.dashes||0;dash()');
ok('dash moves 2 cells',R('snake[0].x')===14&&R('snake.length')===12);
ok('dash cooldown 50 + used',R('dashCd')===50&&R('dashUsed')===true&&R('stats.dashes')===R('dB')+1);

// dash eats food along path -> net +1 length
R('startGame(true);obstacles=[];portals=[];boss=null;orb=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];growPending=0;invuln=0;dashCd=0;comboCount=0;food={x:13,y:12};gameFood=0;var lenB=snake.length;dash()');
ok('dash eats food +1 len',R('gameFood')===1&&R('snake.length')===R('lenB')+1&&R('score')>0);

// dash into wall -> damage + respawn
R('startGame(true);obstacles=[];portals=[];boss=null;orb=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:22-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];growPending=0;invuln=0;dashCd=0;shield=false;ghostTimer=0;lives=3;food={x:5,y:5};dash()');
ok('dash wall damage respawn',R('lives')===2&&R('snake.length')===4&&R('state')==='playing');

// dash through portal
R('startGame(true);obstacles=[];boss=null;orb=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:5-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];growPending=0;invuln=0;dashCd=0;portals=[{a:{x:6,y:12},b:{x:20,y:20},hue:185}];food={x:1,y:1};dash()');
ok('dash through portal',R('snake[0].x')===21&&R('snake[0].y')===20);

// fever dash cd 25 + flag
R('startGame(true);obstacles=[];portals=[];boss=null;orb=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];growPending=0;invuln=0;dashCd=0;comboCount=5;food={x:20,y:20};dash()');
ok('fever dash cd25 + flag',R('dashCd')===25&&R('feverDashUsed')===true);

// evo3 dash cd reduction (50*.8=40)
R('startGame(true);obstacles=[];portals=[];boss=null;orb=null;specials=[];snake=[{x:5,y:5}];for(var i=1;i<40;i++)snake.push({x:5,y:6+((i-1)%18)});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];growPending=0;invuln=0;dashCd=0;comboCount=0;food={x:20,y:20};dash()');
ok('evo3 dash cd40',R('dashCd')===40&&R('evoStage()')===3);

// dashCd decrements in tick
R('startGame(true);obstacles=[];portals=[];boss=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];invuln=99;food={x:20,y:20};dashCd=5;tick()');
ok('dashCd decrements',R('dashCd')===4);

// comboWindow stage2 = 45
R('startGame(true);snake=[];for(var i=0;i<25;i++)snake.push({x:12,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));comboTimer=0;comboCount=0;eatNormal(snake[0])');
ok('comboWindow stage2=45',R('comboTimer')===45);

// checkEvo stage-up tracking
R('startGame(true);lastEvo=0;snake=[];for(var i=0;i<10;i++)snake.push({x:12,y:12});checkEvo()');
ok('checkEvo stage1',R('lastEvo')===1);
R('while(snake.length<25)snake.push({x:12,y:12});checkEvo()');
ok('checkEvo stage2',R('lastEvo')===2);

// double-tap pushDir triggers dash
R('startGame(true);obstacles=[];portals=[];boss=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];invuln=0;dashCd=0;food={x:20,y:20};lastTapT=0;lastTapDir=null;var dB2=stats.dashes||0;pushDir(DIRS.right);pushDir(DIRS.right)');
ok('double-tap dash',R('stats.dashes')===R('dB2')+1);

// stats.dist increments
R('startGame(true);var d0=stats.dist||0;invuln=99;obstacles=[];portals=[];boss=null;specials=[];food={x:20,y:20};snake=[];for(var i=0;i<4;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];tick()');
ok('stats.dist increments',R('stats.dist')===R('d0')+1);

// save v9 dash fields + resume
R('mapKey="classic";startGame(true);score=321;dashCd=33;dashUsed=true;feverDashUsed=true;saveGame()');
ok('save v11 dash fields',R('store.get("save",null).v')===11&&R('store.get("save",null).dashCd')===33);
R('goMenu();dashCd=0;resumeGame()');
ok('resume restores dashCd',R('dashCd')===33&&R('dashUsed')===true&&R('state')==='countdown');

// legacy v7 save (no dash fields) -> dashCd 0
R('var s7=store.get("save",null);s7.v=7;delete s7.dashCd;delete s7.dashUsed;delete s7.feverDashUsed;delete s7.lastEvo;s7.snake=[{x:12,y:12},{x:11,y:12},{x:10,y:12},{x:9,y:12}];s7.food={x:5,y:5};s7.obstacles=[];s7.portals=[];s7.boss=null;s7.orb=null;store.set("save",s7);goMenu();dashCd=99;resumeGame()');
ok('legacy v7 -> dashCd 0',R('dashCd')===0&&R('state')==='countdown');

// mapBest + statline
R('mapKey="wide";startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};score=888;gameOver()');
ok('mapBest wide updated',R('mapBest.wide')===888);
ok('statline map best + dist',R('renderAch();$("statline").innerHTML').includes('地图最佳')&&R('$("statline").innerHTML').includes('累计爬行'));

// new achievements
R('startGame(true);unlocked=[];stats.dashes=1;feverDashUsed=true;snake=[];for(var i=0;i<40;i++)snake.push({x:12,y:12});unlockAch()');
ok('dash/evo/fever achievements',R('unlocked.includes("dash1")')&&R('unlocked.includes("evo3")')&&R('unlocked.includes("dashfever")'));

// evo visuals render dark/light all stages
let evoDrawErr=0;
try{
  R('mapKey="classic";startGame(true);snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));draw(Date.now())');
  R('while(snake.length<25)snake.push({x:0,y:0});draw(Date.now())');
  R('while(snake.length<40)snake.push({x:0,y:0});draw(Date.now())');
  R('light=true;draw(Date.now());light=false');
}catch(e){evoDrawErr++;console.log('evo draw',e.message);}
ok('evo visuals render dark/light',evoDrawErr===0);

// dash chip HUD
R('startGame(true);snake=[];for(var i=0;i<12;i++)snake.push({x:12,y:12});dashCd=0;updateHUD()');
ok('dashchip ready',R('$("dashchip").style.display')===''&&R('$("dashstate").textContent')==='就绪');
R('dashCd=20;updateHUD()');
ok('dashchip cooldown',R('$("dashstate").textContent')==='20');

// ===== round 9: fog expedition =====
ok('fog default off',R('fog')===false);
ok('lantern special name',R('SPECIAL_NAMES.lantern')==='🔦 灯笼');
ok('lantern in gift opts',R('applySpecial.toString()').includes('lantern'));

// visionRadius: base 3 (evo0), +evo, +lantern
R('mapKey="classic";versus=false;fog=false;startGame(true);snake=[];for(var i=0;i<4;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));lanternTimer=0');
ok('visionRadius base 3',R('visionRadius()')===3);
R('while(snake.length<10)snake.push({x:0,y:0})');
ok('visionRadius evo1 = 4',R('visionRadius()')===4);
R('while(snake.length<40)snake.push({x:0,y:0})');
ok('visionRadius evo3 = 6',R('visionRadius()')===6);
R('snake=[];for(var i=0;i<4;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));lanternTimer=70');
ok('visionRadius lantern +3',R('visionRadius()')===6);
R('lanternTimer=0');

// markVision no-op when fog off
R('fog=false;explored=new Set();markVision()');
ok('markVision noop fog off',R('explored.size')===0);

// markVision explores when fog on (head vision square + body)
R('fog=true;startGame(true);explored=new Set();snake=[{x:12,y:12},{x:11,y:12},{x:10,y:12},{x:9,y:12}];prevSnake=snake.map(s=>({x:s.x,y:s.y}));markVision()');
ok('markVision head center explored',R('explored.has("12,12")')===true);
ok('markVision radius corner explored',R('explored.has("15,15")')===true&&R('explored.has("9,9")')===true);
ok('markVision body explored',R('explored.has("9,12")')===true);
ok('markVision outside radius not explored',R('explored.has("16,12")')===false);
ok('explored grows >0',R('explored.size')>0);

// explorePct classic 576
R('explored=new Set();for(var y=0;y<24;y++)for(var x=0;x<24;x++)explored.add(x+","+y)');
ok('explorePct full = 100',R('explorePct()')===100);
R('explored=new Set();for(var i=0;i<288;i++)explored.add(i+",0")');
ok('explorePct half = 50',R('explorePct()')===50);

// explored resets per level
R('fog=true;startGame(true);level=2;setupLevel();var sz2=explored.size;level=3;setupLevel();var sz3=explored.size');
ok('explored reset per level',R('sz2')>0&&R('sz3')>0&&R('sz3')<=R('visionRadius()*2+1')**2);

// lantern applySpecial
R('fog=true;startGame(true);lanternTimer=0;lanternUsed=false;applySpecial("lantern",snake[0])');
ok('lantern sets timer 70',R('lanternTimer')===70);
ok('lanternUsed flag',R('lanternUsed')===true);
ok('lantern expands vision',R('visionRadius()')===6);

// lanternTimer decrements in tick
R('startGame(true);fog=true;obstacles=[];portals=[];boss=null;orb=null;specials=[];invuln=999;food={x:20,y:20};snake=[];for(var i=0;i<4;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];lanternTimer=5;tick()');
ok('lanternTimer decrements',R('lanternTimer')===4);

// drawFog render dark + light + lite
let fogDrawErr=0;
try{
  R('fog=true;mapKey="classic";startGame(true);level=6;setupLevel();draw(Date.now())');
  R('light=true;draw(Date.now());light=false');
  R('fxFull=false;draw(Date.now());fxFull=true');
}catch(e){fogDrawErr++;console.log('fog draw',e.message);}
ok('drawFog render dark/light/lite',fogDrawErr===0);

// fog + giant minimap render
let fogBigErr=0;
try{R('fog=true;mapKey="giant";startGame(true);level=8;setupLevel();food={x:39,y:0};boss={x:0,y:0,hp:5,hpMax:5,flash:0,raged:false,type:"dragon"};orb={x:2,y:2};draw(Date.now())');}catch(e){fogBigErr++;console.log('fog big draw',e.message);}
ok('fog giant minimap render',fogBigErr===0);
R('mapKey="classic"');

// fog versus disabled: markVision + drawFog guard
R('fog=true;versus=true;startGame(true);explored=new Set(["1,1"]);markVision()');
ok('markVision versus guard',R('explored.size')===1);
let fogVsErr=0;
try{R('drawFog();draw(Date.now())');}catch(e){fogVsErr++;console.log('fog versus draw',e.message);}
ok('drawFog versus guard render',fogVsErr===0);
R('versus=false');

// fog achievements: fog5 / explore95 / lantern
R('fog=true;mapKey="classic";startGame(true);level=5;lanternUsed=true;explored=new Set();for(var y=0;y<24;y++)for(var x=0;x<24;x++)explored.add(x+","+y);unlocked=[];unlockAch()');
ok('fog5 achievement',R('unlocked.includes("fog5")')===true);
ok('explore95 achievement',R('unlocked.includes("explore95")')===true);
ok('lantern achievement',R('unlocked.includes("lantern")')===true);

// fog achievements NOT unlocked when fog off
R('fog=false;level=5;lanternUsed=true;explored=new Set();for(var y=0;y<24;y++)for(var x=0;x<24;x++)explored.add(x+","+y);unlocked=[];unlockAch()');
ok('fog5 requires fog',R('unlocked.includes("fog5")')===false);
ok('explore95 requires fog',R('unlocked.includes("explore95")')===false);

// save v9 fog fields + resume
R('fog=true;mapKey="classic";startGame(true);score=654;level=3;setupLevel();lanternTimer=40;lanternUsed=true;explored=new Set(["5,5","6,6","7,7"]);saveGame()');
ok('save v11 fog fields',R('store.get("save",null).v')===11&&R('store.get("save",null).fog')===true&&R('store.get("save",null).lanternTimer')===40);
ok('save explored array',R('Array.isArray(store.get("save",null).explored)')===true&&R('store.get("save",null).explored.length')===3);
R('goMenu();fog=false;explored=new Set();lanternTimer=0;lanternUsed=false;resumeGame()');
ok('resume restores fog',R('fog')===true&&R('lanternTimer')===40&&R('lanternUsed')===true&&R('state')==='countdown');
ok('resume restores explored',R('explored.has("5,5")')===true&&R('explored.has("7,7")')===true);

// legacy v8 save (no fog fields) -> fog false / explored empty
R('var s8=store.get("save",null);s8.v=8;delete s8.fog;delete s8.explored;delete s8.lanternTimer;delete s8.lanternUsed;s8.snake=[{x:12,y:12},{x:11,y:12},{x:10,y:12},{x:9,y:12}];s8.food={x:5,y:5};s8.obstacles=[];s8.portals=[];s8.boss=null;s8.orb=null;store.set("save",s8);goMenu();fog=true;resumeGame()');
ok('legacy v8 -> fog false',R('fog')===false&&R('explored.size')>=0&&R('lanternTimer')===0&&R('state')==='countdown');

// fogbtn toggle + refreshMenu sel
R('fog=false;versus=false;$("fogbtn").onclick()');
ok('fogbtn toggles on',R('fog')===true&&R('store.get("fog",false)')===true);
ok('fogbtn sel class',R('refreshMenu();$("fogbtn").classList.contains("sel")')===true);
R('$("fogbtn").onclick()');
ok('fogbtn toggles off',R('fog')===false);

// explorechip + lanternchip HUD
R('fog=true;startGame(true);explored=new Set();for(var i=0;i<288;i++)explored.add(i+",0");lanternTimer=0;updateHUD()');
ok('explorechip shows pct',R('$("explorechip").style.display')===''&&R('$("explorepct").textContent')==='50%');
ok('lanternchip hidden no timer',R('$("lanternchip").style.display')==='none');
R('lanternTimer=30;updateHUD()');
ok('lanternchip shows with timer',R('$("lanternchip").style.display')==='');
R('fog=false;updateHUD()');
ok('explorechip hidden fog off',R('$("explorechip").style.display')==='none');

// versus hides explore/lantern chips
R('fog=true;versus=true;startGame(true);updateHUD()');
ok('versus hides explorechip',R('$("explorechip").style.display')==='none'&&R('$("lanternchip").style.display')==='none');
R('versus=false');

// finalstats + statline + share card fog tags
R('fog=true;mapKey="classic";startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};explored=new Set();for(var i=0;i<288;i++)explored.add(i+",0");score=200;gameOver()');
ok('finalstats exploration tag',R('$("finalstats").innerHTML').includes('探索 50%'));
R('fog=true;startGame(true);explored=new Set();for(var i=0;i<288;i++)explored.add(i+",0");lanternUsed=true;renderAch()');
ok('statline fog exploration',R('$("statline").innerHTML').includes('迷雾探索')&&R('$("statline").innerHTML').includes('50%'));
let fogCardErr=0;
try{R('fog=true;score=321;makeShareCard()');}catch(e){fogCardErr++;console.log('fog card',e.message);}
ok('share card fog render',fogCardErr===0);

// fog random walk stability (fog on, classic)
R('fog=true;mapKey="classic";startGame(true)');
let fogWalkErr=0;
for(let i=0;i<800;i++){
  try{
    if(R('state')!=='playing')R('startGame(true)');
    if(i%7===0)R('pushDir(DIRS[["up","down","left","right"][Math.floor(Math.random()*4)]])');
    R('tick()');
  }catch(e){fogWalkErr++;if(fogWalkErr<3)console.log('fog walk err',e.message);}
}
ok('fog random walk 800 ticks',fogWalkErr===0);
R('fog=false');

// ===== round 10: chrono echo (rewind / replay) =====
ok('rewind constants',R('HISTORY_MAX')===48&&R('REWIND_TICKS')===24&&R('REWIND_CD')===80&&R('REWIND_CHARGES')===3);
ok('replay default off',R('replayOn')===false);

// pushHistory grows + cap
R('mapKey="classic";versus=false;fog=false;startGame(true);ghostTimer=999;invuln=999;obstacles=[];portals=[];boss=null;orb=null;specials=[];food={x:0,y:0};history=[];for(var i=0;i<30;i++)tick()');
ok('pushHistory grows 30',R('history.length')===30);
R('for(var i=0;i<40;i++)tick()');
ok('history cap 48',R('history.length')===48);
ok('curPath records ticks',R('curPath.length')>0);

// pushHistory versus guard
R('versus=true;var hb=history.length;pushHistory();var ha=history.length;versus=false');
ok('pushHistory versus guard',R('hb')===R('ha'));

// controlled rewind restore (deterministic snapshots)
R('startGame(true);history=[];rewindCharges=3;rewindCd=0;gameRewinds=0;rewindClutch=false;for(var i=0;i<30;i++){snake=[{x:i,y:12},{x:i-1,y:12}];prevSnake=snake.map(s=>({x:s.x,y:s.y}));score=i*10;lives=3;foodsEaten=i;pushHistory();}var tgt=history[history.length-24];var tx=tgt.snake[0].x;var tsc=tgt.score;var rw=rewind()');
ok('rewind returns true',R('rw')===true);
ok('rewind restores head',R('snake[0].x')===R('tx'));
ok('rewind restores score',R('score')===R('tsc'));
ok('rewind charges 3->2',R('rewindCharges')===2);
ok('rewind cd 80',R('rewindCd')===80);
ok('rewind gameRewinds 1',R('gameRewinds')===1);
ok('rewind stats.rewinds',R('stats.rewinds')>=1);
ok('rewind history truncated',R('history.length')===6);
ok('rewind invuln>=12',R('invuln')>=12);
ok('canRewind false on cooldown',R('canRewind()')===false);

// rewindCd decrements in tick
R('startGame(true);ghostTimer=999;invuln=999;obstacles=[];portals=[];boss=null;specials=[];food={x:0,y:0};rewindCd=5;tick()');
ok('rewindCd decrements',R('rewindCd')===4);

// canRewind gates
R('startGame(true);history=[];rewindCharges=3;rewindCd=0;for(var i=0;i<30;i++)pushHistory()');
ok('canRewind ready',R('canRewind()')===true);
R('rewindCharges=0');
ok('canRewind no charges',R('canRewind()')===false);
R('rewindCharges=3;versus=true');
ok('canRewind versus false',R('canRewind()')===false);
R('versus=false;state="paused"');
ok('rewind paused blocked',R('rewind()')===false);
R('state="playing";history=[]');
ok('canRewind short history',R('canRewind()')===false);

// clutch flag + lives restore
R('startGame(true);history=[];rewindCharges=3;rewindCd=0;rewindClutch=false;lives=2;for(var i=0;i<30;i++){snake=[{x:5,y:12}];score=100;pushHistory();}lives=1;rewind()');
ok('rewind clutch flag',R('rewindClutch')===true);
ok('rewind restores lives 2',R('lives')===2);

// setupLevel resets charges + history
R('startGame(true);level=2;setupLevel()');
ok('setupLevel resets rewind',R('rewindCharges')===3&&R('history.length')===0);

// startGame resets run counters
R('gameRewinds=5;rewindClutch=true;startGame(true)');
ok('startGame resets rewind counters',R('gameRewinds')===0&&R('rewindClutch')===false&&R('history.length')===0);

// rewind restores explored (fog)
R('fog=true;startGame(true);history=[];rewindCharges=3;rewindCd=0;explored=new Set(["1,1"]);for(var i=0;i<30;i++){snake=[{x:5,y:5}];pushHistory();}explored=new Set(["9,9"]);rewind()');
ok('rewind restores explored',R('explored.has("1,1")')===true&&R('explored.has("9,9")')===false);
R('fog=false');

// ===== replay =====
R('$("replaybtn").onclick()');
ok('replaybtn toggles on',R('replayOn')===true&&R('store.get("replay",false)')===true);
ok('replaybtn sel class',R('refreshMenu();$("replaybtn").classList.contains("sel")')===true);

// curPath records head per tick
R('startGame(true);curPath=[];ghostTimer=999;invuln=999;obstacles=[];portals=[];boss=null;specials=[];food={x:0,y:0};tick()');
ok('curPath one per tick',R('curPath.length')===1&&R('curPath[0].x')===R('snake[0].x'));

// gameOver stores ghost path on new best
R('mapKey="classic";replayOn=false;startGame(true);curPath=[{x:1,y:1},{x:2,y:2}];mapBest.classic=0;score=500;gameOver()');
ok('ghost path stored on best',R('store.get("ghost_classic",[]).length')===2);

// ghost NOT stored when not best
R('startGame(true);curPath=[{x:9,y:9}];mapBest.classic=1000;score=500;gameOver()');
ok('ghost not stored when not best',R('store.get("ghost_classic",[]).length')===2);

// startGame loads replayPath when replayOn
R('replayOn=true;store.set("ghost_classic",[{x:3,y:3},{x:4,y:4},{x:5,y:5}]);mapKey="classic";startGame(true)');
ok('startGame loads replayPath',R('replayPath.length')===3&&R('replayIdx')===0);

// replayIdx advances per tick
R('ghostTimer=999;invuln=999;obstacles=[];portals=[];boss=null;specials=[];food={x:0,y:0};tick()');
ok('replayIdx advances',R('replayIdx')===1);

// drawReplay render + versus guard
let replayDrawErr=0;
try{R('replayOn=true;replayPath=[{x:3,y:3},{x:4,y:4},{x:5,y:5}];replayIdx=2;draw(Date.now())');R('light=true;draw(Date.now());light=false');}catch(e){replayDrawErr++;console.log('replay draw',e.message);}
ok('drawReplay render dark/light',replayDrawErr===0);
R('versus=true;startGame(true);replayOn=true;replayPath=[{x:1,y:1}];drawReplay();draw(Date.now());versus=false');
ok('drawReplay versus guard',true);

// replayWatched flag at gameOver
R('replayOn=true;startGame(true);replayPath=[{x:1,y:1},{x:2,y:2}];replayWatched=false;missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};score=50;gameOver()');
ok('replayWatched flag',R('replayWatched')===true);

// replaychip HUD
R('replayOn=true;startGame(true);replayPath=[{x:1,y:1}];updateHUD()');
ok('replaychip shows',R('$("replaychip").style.display')==='');
R('replayOn=false;updateHUD()');
ok('replaychip hidden off',R('$("replaychip").style.display')==='none');

// ===== achievements =====
R('startGame(true);unlocked=[];stats.rewinds=1;rewindClutch=true;replayWatched=true;gameRewinds=3;unlockAch()');
ok('rewind1 achievement',R('unlocked.includes("rewind1")')===true);
ok('rewindclutch achievement',R('unlocked.includes("rewindclutch")')===true);
ok('replaywatch achievement',R('unlocked.includes("replaywatch")')===true);
ok('chronomaster achievement',R('unlocked.includes("chronomaster")')===true);

// ===== save v11 rewind fields =====
R('mapKey="classic";startGame(true);score=432;rewindCharges=2;rewindCd=33;gameRewinds=2;rewindClutch=true;saveGame()');
ok('save v11 rewind fields',R('store.get("save",null).v')===11&&R('store.get("save",null).rewindCharges')===2&&R('store.get("save",null).rewindCd')===33);
R('goMenu();rewindCharges=3;rewindCd=0;gameRewinds=0;resumeGame()');
ok('resume restores rewind',R('rewindCharges')===2&&R('rewindCd')===33&&R('gameRewinds')===2&&R('state')==='countdown');
ok('resume history empty',R('history.length')===0);

// legacy v9 save (no rewind fields) -> charges 3
R('var s9=store.get("save",null);s9.v=9;delete s9.rewindCharges;delete s9.rewindCd;delete s9.gameRewinds;delete s9.rewindClutch;delete s9.replayWatched;s9.snake=[{x:12,y:12},{x:11,y:12},{x:10,y:12},{x:9,y:12}];s9.food={x:5,y:5};s9.obstacles=[];s9.portals=[];s9.boss=null;s9.orb=null;store.set("save",s9);goMenu();rewindCharges=0;resumeGame()');
ok('legacy v9 -> charges 3',R('rewindCharges')===3&&R('state')==='countdown');

// ===== HUD / report =====
R('startGame(true);rewindCharges=3;rewindCd=0;updateHUD()');
ok('rewindchip charges',R('$("rewindchip").style.display')===''&&R('$("rewindstate").textContent')==='×3');
R('rewindCd=20;updateHUD()');
ok('rewindchip cooldown',R('$("rewindstate").textContent')==='冷却20');
R('versus=true;startGame(true);updateHUD()');
ok('versus hides rewind/replay chips',R('$("rewindchip").style.display')==='none'&&R('$("replaychip").style.display')==='none');
R('versus=false');
R('startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};gameRewinds=2;score=100;gameOver()');
ok('finalstats rewind tag',R('$("finalstats").innerHTML').includes('回溯 2'));
R('stats.rewinds=5;renderAch()');
ok('statline rewind count',R('$("statline").innerHTML').includes('回溯 5'));
let cardErr10=0;
try{R('gameRewinds=2;score=321;makeShareCard()');}catch(e){cardErr10++;console.log('card10',e.message);}
ok('share card rewind render',cardErr10===0);

// rewind random walk stability
R('replayOn=true;fog=false;mapKey="classic";startGame(true)');
let rwWalkErr=0;
for(let i=0;i<800;i++){
  try{
    if(R('state')!=='playing')R('startGame(true)');
    if(i%7===0)R('pushDir(DIRS[["up","down","left","right"][Math.floor(Math.random()*4)]])');
    R('tick()');
    if(i%50===0)R('rewind()');
  }catch(e){rwWalkErr++;if(rwWalkErr<3)console.log('rewind walk err',e.message);}
}
ok('rewind random walk 800 ticks',rwWalkErr===0);
R('replayOn=false');

// ===== round 11: gene mutation (roguelite draft) =====
ok('12 mutations',R('MUTATIONS.length')===12);
ok('mutation default off',R('mutationOn')===false&&R('mutTotal()')===0&&R('mutCount("score")')===0);

// mutationbtn toggle + sel
R('versus=false;$("mutationbtn").onclick()');
ok('mutationbtn toggles on',R('mutationOn')===true&&R('store.get("mutation",false)')===true&&R('versus')===false);
ok('mutationbtn sel class',R('refreshMenu();$("mutationbtn").classList.contains("sel")')===true);
R('$("mutationbtn").onclick()');
ok('mutationbtn toggles off',R('mutationOn')===false);

// openDraft: 3 distinct choices, state draft
R('mutationOn=true;mapKey="classic";startGame(true);level=2;openDraft()');
ok('openDraft state',R('state')==='draft'&&R('draftOpen')===true&&R('draftLevel')===2);
ok('draft 3 distinct choices',R('draftChoices.length')===3&&R('new Set(draftChoices.map(c=>c.id)).size')===3);
ok('draft choices valid ids',R('draftChoices.every(c=>MUTATIONS.some(m=>m.id===c.id))')===true);
ok('renderDraft cards html',R('renderDraft();$("draftcards").innerHTML').includes('draftcard'));
ok('draftov shown',R('$("draftov").classList.contains("hidden")')===false);

// pickMutation applies + closes
R('var pickId=draftChoices[0].id;pickMutation(pickId)');
ok('pickMutation stacks 1',R('mutations[pickId]')===1&&R('mutTotal()')===1);
ok('pickMutation closes draft',R('draftOpen')===false&&R('state')==='countdown'&&R('$("draftov").classList.contains("hidden")')===true);
R('var mt=mutTotal();pickMutation("score")');
ok('pickMutation noop when closed',R('mutTotal()')===R('mt'));

// skipDraft
R('startGame(true);level=3;openDraft();var mt2=mutTotal();skipDraft()');
ok('skipDraft closes no stack',R('draftOpen')===false&&R('mutTotal()')===R('mt2')&&R('state')==='countdown');

// levelUp opens draft when mutationOn
R('mutationOn=true;startGame(true);levelUp()');
ok('levelUp opens draft',R('state')==='draft'&&R('level')===2);
R('mutationOn=false;startGame(true);levelUp()');
ok('levelUp no draft when off',R('state')==='playing'&&R('level')===2);
R('mutationOn=true;versus=true;startGame(true);levelUp()');
ok('levelUp no draft versus',R('state')!=='draft');
R('versus=false');

// eatNormal -> levelUp -> draft integration
R('mutationOn=true;startGame(true);foodsEaten=7;food={x:snake[0].x+1,y:snake[0].y};dir={x:1,y:0};dirQueue=[];tick()');
ok('eat triggers draft at levelup',R('state')==='draft'&&R('level')===2);

// mutation effects: score
R('mutationOn=true;startGame(true);mutations={score:1}');
ok('score mutation x1.15',R('gain(10)')===12);
R('mutations={score:2}');
ok('score mutation x1.3 stacked',R('gain(10)')===13);

// grow
R('startGame(true);mutations={grow:2};growPending=0;eatNormal(snake[0])');
ok('grow mutation +2',R('growPending')===3);

// combo window
R('startGame(true);mutations={combo:1};snake=[];for(var i=0;i<4;i++)snake.push({x:12,y:12})');
ok('combo mutation +12',R('comboWindow()')===47);
R('mutations={combo:2}');
ok('combo mutation +24 stacked',R('comboWindow()')===59);

// dash cooldown
R('startGame(true);mutations={dashcd:1};obstacles=[];portals=[];boss=null;orb=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];invuln=0;dashCd=0;comboCount=0;food={x:20,y:20};dash()');
ok('dashcd mutation -20%',R('dashCd')===40);
R('startGame(true);mutations={dashcd:2};obstacles=[];portals=[];boss=null;orb=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];invuln=0;dashCd=0;comboCount=0;food={x:20,y:20};dash()');
ok('dashcd mutation -40% stacked',R('dashCd')===30);

// shield per level
R('startGame(true);mutations={shield:1};shield=false;setupLevel()');
ok('shield mutation per level',R('shield')===true);

// rewind charges per level
R('startGame(true);mutations={rewind:2};setupLevel()');
ok('rewind mutation +2 charges',R('rewindCharges')===5);

// vision radius
R('fog=true;startGame(true);mutations={vision:1};snake=[];for(var i=0;i<4;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));lanternTimer=0');
ok('vision mutation +2',R('visionRadius()')===5);
R('fog=false');

// bomb radius
R('startGame(true);mutations={bomb:1};boss=null;orb=null;obstacles=[{x:17,y:12},{x:18,y:12},{x:19,y:12}];applySpecial("bomb",{x:12,y:12})');
ok('bomb mutation radius 6',R('obstacles.length')===1&&R('obstacles[0].x')===19);

// ghost / magnet / freeze durations
R('startGame(true);mutations={ghost:1};applySpecial("ghost",snake[0])');
ok('ghost mutation +50%',R('ghostTimer')===83);
R('startGame(true);mutations={magnet:1};applySpecial("magnet",snake[0])');
ok('magnet mutation +50%',R('magnetTimer')===105);
R('startGame(true);mutations={freeze:1};applySpecial("freeze",snake[0])');
ok('freeze mutation +50%',R('freezeTimer')===90);

// life mutation immediate +1
R('startGame(true);lives=3;mutationOn=true;draftOpen=true;draftChoices=[MUTATIONS.find(m=>m.id==="life")];pickMutation("life")');
ok('life mutation +1',R('lives')===4&&R('mutations.life')===1);

// stacking same mutation
R('startGame(true);mutationOn=true;draftOpen=true;draftChoices=[MUTATIONS.find(m=>m.id==="score")];pickMutation("score");draftOpen=true;draftChoices=[MUTATIONS.find(m=>m.id==="score")];pickMutation("score")');
ok('mutation stacks 2',R('mutations.score')===2&&R('mutTotal()')===2);
ok('renderDraft shows stack',R('draftOpen=true;draftChoices=[MUTATIONS.find(m=>m.id==="score")];renderDraft();$("draftcards").innerHTML').includes('×2'));

// achievements
R('startGame(true);unlocked=[];mutations={score:3,grow:2,life:3};unlockAch()');
ok('mut1 achievement',R('unlocked.includes("mut1")')===true);
ok('mut5 achievement',R('unlocked.includes("mut5")')===true);
ok('mut8 achievement',R('unlocked.includes("mut8")')===true);
ok('mutstack achievement',R('unlocked.includes("mutstack")')===true);

// save v11 mutation fields + resume
R('startGame(true);mutationOn=true;mutations={score:2,life:1};score=100;saveGame()');
ok('save v11 mutation fields',R('store.get("save",null).v')===11&&R('store.get("save",null).mutations.score')===2&&R('store.get("save",null).mutationOn')===true);
R('goMenu();mutations={};mutationOn=false;resumeGame()');
ok('resume restores mutations',R('mutations.score')===2&&R('mutations.life')===1&&R('mutationOn')===true&&R('state')==='countdown');

// legacy v10 save (no mutation fields) -> empty
R('var s10=store.get("save",null);s10.v=10;delete s10.mutations;delete s10.mutationOn;s10.snake=[{x:12,y:12},{x:11,y:12},{x:10,y:12},{x:9,y:12}];s10.food={x:5,y:5};s10.obstacles=[];s10.portals=[];s10.boss=null;s10.orb=null;store.set("save",s10);goMenu();mutations={score:9};mutationOn=true;resumeGame()');
ok('legacy v10 -> mutations empty',R('mutTotal()')===0&&R('mutationOn')===false&&R('state')==='countdown');

// HUD mutationchip
R('startGame(true);mutationOn=true;mutations={score:1};updateHUD()');
ok('mutationchip shows',R('$("mutationchip").style.display')===''&&R('$("mutationcount").textContent')==='×1');
R('mutations={};updateHUD()');
ok('mutationchip hidden no stacks',R('$("mutationchip").style.display')==='none');
R('mutations={score:1};mutationOn=false;updateHUD()');
ok('mutationchip hidden mode off',R('$("mutationchip").style.display')==='none');
R('mutationOn=true;versus=true;startGame(true);mutations={score:1};updateHUD()');
ok('versus hides mutationchip',R('$("mutationchip").style.display')==='none');
R('versus=false');

// report tags
R('mutationOn=true;startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};mutations={score:2};score=100;gameOver()');
ok('finalstats mutation tag',R('$("finalstats").innerHTML').includes('突变 2'));
R('mutationOn=true;startGame(true);mutations={score:2,life:1};renderAch()');
ok('statline mutation line',R('$("statline").innerHTML').includes('基因突变')&&R('$("statline").innerHTML').includes('3 层'));
let cardErr11=0;
try{R('mutations={score:2};score=321;makeShareCard()');}catch(e){cardErr11++;console.log('card11',e.message);}
ok('share card mutation render',cardErr11===0);

// draw during draft state (dark/light)
let draftDrawErr=0;
try{R('mutationOn=true;startGame(true);level=4;setupLevel();openDraft();draw(Date.now())');R('light=true;draw(Date.now());light=false');}catch(e){draftDrawErr++;console.log('draft draw',e.message);}
ok('draw during draft dark/light',draftDrawErr===0);

// startGame resets mutations
R('mutations={score:5};draftOpen=true;startGame(true)');
ok('startGame resets mutations',R('mutTotal()')===0&&R('draftOpen')===false);

// mutation random walk: auto-pick drafts, progress levels
R('mutationOn=true;fog=false;mapKey="classic";startGame(true)');
let mutWalkErr=0;
for(let i=0;i<1200;i++){
  try{
    if(R('state')==='draft')R('pickMutation(draftChoices[0].id)');
    else if(R('state')==='countdown')R('state="playing"');
    else if(R('state')!=='playing')R('startGame(true)');
    if(i%7===0)R('pushDir(DIRS[["up","down","left","right"][Math.floor(Math.random()*4)]])');
    R('tick()');
  }catch(e){mutWalkErr++;if(mutWalkErr<3)console.log('mutation walk err',e.message);}
}
ok('mutation random walk 1200 ticks + drafts',mutWalkErr===0);
R('mutationOn=false;mutations={};draftOpen=false');

// ===== round 12: snake coin shop (meta progression) =====
ok('6 shop items',R('SHOP_ITEMS.length')===6);
ok('shop items well-formed',R('SHOP_ITEMS.every(it=>it.id&&it.ic&&it.name&&it.desc&&it.max>0&&it.cost>0)')===true);
ok('shop defaults empty',R('shopLevel("wealth")')===0&&R('shopTotal()')===0);
ok('coins numeric non-negative',R('typeof coins==="number"&&coins>=0&&typeof coinsEarned==="number"&&coinsEarned>=0')===true);
R('coins=0;coinsEarned=0');

// shopCost scaling base*(lv+1)
ok('shopCost base',R('shop={};shopCost(SHOP_ITEMS.find(x=>x.id==="life"))')===120);
ok('shopCost lv1',R('shop={life:1};shopCost(SHOP_ITEMS.find(x=>x.id==="life"))')===240);
ok('shopCost lv2',R('shop={life:2};shopCost(SHOP_ITEMS.find(x=>x.id==="life"))')===360);
R('shop={};coins=0;coinsEarned=0');

// wealth gain multiplier
R('startGame(true);mutations={};shop={wealth:1};doubleTimer=0;mapKey="classic";diff=DIFFS.normal');
ok('wealth gain +5%',R('gain(20)')===21);
R('shop={wealth:2}');ok('wealth gain +10%',R('gain(20)')===22);
R('shop={wealth:3}');ok('wealth gain +15%',R('gain(20)')===23);
R('shop={}');ok('wealth gain baseline',R('gain(20)')===20);

// chrono rewind charges
R('shop={chrono:1};startGame(true)');ok('chrono rewind +1',R('rewindCharges')===4);
R('shop={chrono:2};startGame(true)');ok('chrono rewind +2',R('rewindCharges')===5);
R('shop={chrono:1};mutations={rewind:1};setupLevel()');ok('chrono+mutation rewind stack',R('rewindCharges')===5);
R('shop={};mutations={}');

// dash cooldown shop reduction
R('startGame(true);shop={dash:1};obstacles=[];portals=[];boss=null;orb=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];invuln=0;dashCd=0;comboCount=0;food={x:20,y:20};dash()');
ok('dash shop -8%',R('dashCd')===46);
R('startGame(true);shop={dash:2};obstacles=[];portals=[];boss=null;orb=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];invuln=0;dashCd=0;comboCount=0;food={x:20,y:20};dash()');
ok('dash shop -16%',R('dashCd')===42);
R('startGame(true);shop={dash:3};obstacles=[];portals=[];boss=null;orb=null;specials=[];snake=[];for(var i=0;i<12;i++)snake.push({x:12-i,y:12});prevSnake=snake.map(s=>({x:s.x,y:s.y}));dir={x:1,y:0};dirQueue=[];invuln=0;dashCd=0;comboCount=0;food={x:20,y:20};dash()');
ok('dash shop -24%',R('dashCd')===38);
R('shop={}');

// life initial lives
R('shop={life:1};startGame(true)');ok('life shop +1',R('lives')===R('diff.lives')+1);
R('shop={life:3};startGame(true)');ok('life shop +3',R('lives')===R('diff.lives')+3);
R('versus=true;shop={life:3};startGame(true)');ok('life shop no versus bonus',R('lives')===R('diff.lives'));
R('versus=false;shop={};startGame(true)');

// glory XP multiplier (pre-mark missions done)
R('startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};shop={glory:1};stats.xp=0;score=100;gameOver()');
ok('glory xp +10%',R('stats.xp')===110);
R('startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};shop={glory:3};stats.xp=0;score=100;gameOver()');
ok('glory xp +30%',R('stats.xp')===130);
R('shop={}');

// coin earn at gameOver
R('startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};shop={};coins=0;coinsEarned=0;score=100;gameOver()');
ok('coin earn score/10',R('coins')===10&&R('coinsEarned')===10);
R('startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};shop={greed:1};coins=0;coinsEarned=0;score=100;gameOver()');
ok('greed coin +15%',R('coins')===12);
R('startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};shop={greed:3};coins=0;coinsEarned=0;score=100;gameOver()');
ok('greed coin +45%',R('coins')===15);
R('shop={};coins=0;coinsEarned=0;score=0;gameOver()');
ok('zero score no coins',R('coins')===0);
// coins accumulate across runs
R('startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};coins=0;coinsEarned=0;score=100;gameOver();startGame(true);score=200;gameOver()');
ok('coins accumulate',R('coins')===30&&R('coinsEarned')===30);
ok('coins persisted',R('store.get("coins")')===30&&R('store.get("coinsEarned")')===30);

// buyShop success / deduct / level
R('coins=500;shop={};store.set("coins",500);store.set("shop",{})');
ok('buyShop success',R('buyShop("wealth")')===true);
ok('buyShop deduct+level',R('coins')===420&&R('shopLevel("wealth")')===1);
ok('buyShop persisted',R('store.get("coins")')===420&&R('store.get("shop").wealth')===1);
ok('buyShop cost scales',R('buyShop("wealth")')===true&&R('coins')===260&&R('shopLevel("wealth")')===2);
ok('buyShop to max',R('buyShop("wealth")')===true&&R('coins')===20&&R('shopLevel("wealth")')===3);
ok('buyShop maxed blocked',R('buyShop("wealth")')===false&&R('coins')===20);
ok('buyShop insufficient',R('coins=10;shop={};buyShop("life")')===false&&R('coins')===10&&R('shopLevel("life")')===0);
ok('buyShop unknown id',R('buyShop("nope")')===false);
R('coins=0;shop={};store.set("coins",0);store.set("shop",{})');

// renderShop
R('coins=1000;shop={};renderShop()');
ok('renderShop 6 cards',(R('$("shoplist").innerHTML').match(/shopcard/g)||[]).length===6);
ok('renderShop coins display',R('$("shopcoins").textContent')===1000);
ok('renderShop buy buttons',R('$("shoplist").innerHTML').includes('🪙 80 购买'));
R('coins=0;renderShop()');ok('renderShop disabled poor',R('$("shoplist").innerHTML').includes('disabled'));
R('coins=1000;shop={wealth:3};renderShop()');ok('renderShop maxed label',R('$("shoplist").innerHTML').includes('已满级')&&R('$("shoplist").innerHTML').includes('maxed'));
R('shop={}');

// openShop / closeShop guards
R('state="menu";openShop()');ok('openShop from menu',R('$("shopov").classList.contains("hidden")')===false);
R('closeShop()');ok('closeShop hides',R('$("shopov").classList.contains("hidden")')===true);
R('state="playing";openShop()');ok('openShop blocked playing',R('$("shopov").classList.contains("hidden")')===true);
R('state="over";openShop()');ok('openShop from over',R('$("shopov").classList.contains("hidden")')===false);
R('closeShop();state="menu"');

// shop achievements
ok('shop1 ach',R('shop={};ACHS.find(a=>a.id==="shop1").chk()')===false&&R('shop={wealth:1};ACHS.find(a=>a.id==="shop1").chk()')===true);
ok('coin1k ach',R('coinsEarned=999;ACHS.find(a=>a.id==="coin1k").chk()')===false&&R('coinsEarned=1000;ACHS.find(a=>a.id==="coin1k").chk()')===true);
ok('coin5k ach',R('coinsEarned=4999;ACHS.find(a=>a.id==="coin5k").chk()')===false&&R('coinsEarned=5000;ACHS.find(a=>a.id==="coin5k").chk()')===true);
ok('shopmax ach',R('shop={wealth:2};ACHS.find(a=>a.id==="shopmax").chk()')===false&&R('shop={wealth:3};ACHS.find(a=>a.id==="shopmax").chk()')===true);
ok('shopmax chrono max2',R('shop={chrono:2};ACHS.find(a=>a.id==="shopmax").chk()')===true);
R('shop={};coinsEarned=0');

// menu coin line / statline / share card / finalstats
R('coins=123;coinsEarned=456;shop={wealth:1};refreshMenu()');
ok('coinline text',R('$("coinline").textContent').includes('🪙 蛇币 123')&&R('$("coinline").textContent').includes('商店强化 1 级'));
R('renderAch()');ok('statline shop line',R('$("statline").innerHTML').includes('🪙 蛇币 123')&&R('$("statline").innerHTML').includes('🛒 商店 1 级'));
let cardErr12=0;
try{R('coins=50;score=100;makeShareCard()');}catch(e){cardErr12++;console.log('card12',e.message);}
ok('share card shop render',cardErr12===0);
R('startGame(true);missions={date:String(dailySeed()),done:todayMissions().map(m=>m.id)};shop={glory:1,greed:1};coins=0;coinsEarned=0;stats.xp=0;score=100;gameOver()');
ok('finalstats coin tag',R('$("finalstats").innerHTML').includes('🪙+12'));
ok('finalstats glory xp',R('$("finalstats").innerHTML').includes('+110 XP'));
R('shop={};coins=0;coinsEarned=0');

// startGame keeps coins/shop (persistent, not run-scoped)
R('coins=77;coinsEarned=99;shop={wealth:2};startGame(true)');
ok('startGame keeps coins/shop',R('coins')===77&&R('coinsEarned')===99&&R('shopLevel("wealth")')===2);
R('coins=0;coinsEarned=0;shop={};store.set("coins",0);store.set("coinsEarned",0);store.set("shop",{})');

// shop random walk: upgrades active + mutation drafts, 1200 ticks
R('shop={life:1,wealth:1,chrono:1};mutationOn=true;fog=false;mapKey="classic";startGame(true)');
let shopWalkErr=0;
for(let i=0;i<1200;i++){
  try{
    if(R('state')==='draft')R('pickMutation(draftChoices[0].id)');
    else if(R('state')==='countdown')R('state="playing"');
    else if(R('state')!=='playing')R('startGame(true)');
    if(i%7===0)R('pushDir(DIRS[["up","down","left","right"][Math.floor(Math.random()*4)]])');
    R('tick()');
  }catch(e){shopWalkErr++;if(shopWalkErr<3)console.log('shop walk err',e.message);}
}
ok('shop random walk 1200 ticks',shopWalkErr===0);
R('mutationOn=false;mutations={};shop={};coins=0;coinsEarned=0;store.set("shop",{});store.set("coins",0);store.set("coinsEarned",0)');

console.log('\n==== '+pass+' PASS / '+fail+' FAIL ====');
process.exit(fail?1:0);