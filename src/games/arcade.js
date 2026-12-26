const W=640,H=480;
const rand=n=>Math.floor(Math.random()*n);
const choose=a=>a[rand(a.length)];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const keyMap={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
const blocks=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]]];
const mazeMap=[
 "####################",
 "#........#.........#",
 "#.##.##..#.##.##.#..#",
 "#..................#",
 "#.##.#.######.#.##.#",
 "#....#...##...#....#",
 "####.##......##.####",
 "#......#....#.......#",
 "#.##.#.#.##.#.#.##..#",
 "#....#...##...#.....#",
 "##.###.#....#.###.###",
 "#........#..........#",
 "#.##.#..##..##.#.##..#",
 "#....#........#.....#",
 "#.####.######.####..#",
 "#..................#",
 "####################"
].map(row=>row.padEnd(21,"#").slice(0,21));
const mazeWidth=mazeMap[0].length;
const mazeOpen=(x,y)=>mazeMap[y]?.[x]!==undefined&&mazeMap[y][x]!=="#";
const localized=(fa,en)=>typeof document!=="undefined"&&document.documentElement.lang==="fa"?fa:en;
function solvedSudoku(grid){
  const valid=values=>new Set(values).size===9&&values.every(value=>value>=1&&value<=9);
  for(let i=0;i<9;i++){if(!valid(grid[i]))return false;if(!valid(grid.map(row=>row[i])))return false;}
  for(let r=0;r<9;r+=3)for(let c=0;c<9;c+=3){const box=[];for(let y=0;y<3;y++)for(let x=0;x<3;x++)box.push(grid[r+y][c+x]);if(!valid(box))return false;}
  return true;
}

export function createArcade(id,canvas,onchange=()=>{}){
  canvas.width=W;canvas.height=H;
  let s, frame=0, last=0, raf=0, paused=false, message="";
  function fresh(){
    frame=0;last=0;paused=false;message="";
    if(id==="snake")s={body:[[10,9],[9,9],[8,9]],dir:[1,0],next:[1,0],food:[rand(20)+2,rand(14)+2],score:0,over:false};
    else if(id==="pacman")s={x:1,y:1,dir:[0,0],dots:mazeMap.map(row=>row.split("").map(ch=>ch===".")),ghosts:[[10,3],[15,11],[10,14]],score:0,over:false};
    else if(id==="tetris")s={grid:Array.from({length:20},()=>Array(10).fill(0)),piece:null,next:null,score:0,lines:0,over:false};
    else if(id==="breakout"||id==="brick")s={x:320,y:395,vx:3,vy:-3,paddle:320,bricks:Array.from({length:5},(_,r)=>Array(10).fill(1)),score:0,over:false,lives:3};
    else if(id==="minesweeper")s={cells:Array.from({length:100},()=>({mine:false,open:false,flag:false})),ready:false,over:false,score:0};
    else if(id==="2048")s={grid:Array.from({length:4},()=>Array(4).fill(0)),score:0,over:false};
    else if(["flappy","color"].includes(id))s={y:220,vy:0,obstacles:[],score:0,over:false,started:false};
    else if(["dino","runner"].includes(id))s={y:405,vy:0,obstacles:[],score:0,over:false,started:false};
    else if(id==="sudoku"){const grid=["530070000","600195000","098000060","800060003","400803001","700020006","060000280","000419005","000080079"].map(row=>row.split("").map(Number));s={grid,original:grid.map(row=>row.slice()),selected:0,score:0,over:false};}
    else if(id==="memory"){const deck=Array.from({length:8},(_,i)=>i+1).flatMap(x=>[x,x]).sort(()=>Math.random()-.5);s={deck,open:[],matched:[],score:0,over:false,lock:0};}
    else if(id==="lights"){s={grid:Array.from({length:5},()=>Array(5).fill(false)),solution:[],score:0,over:false};for(let n=0;n<12;n++){const x=rand(5),y=rand(5);s.solution.push([x,y]);[[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{if(s.grid[y+dy]?.[x+dx]!==undefined)s.grid[y+dy][x+dx]=!s.grid[y+dy][x+dx];});}}
    else if(id==="reaction")s={phase:"ready",startAt:0,score:0,over:false,elapsed:0};
    else if(id==="pong")s={x:320,y:200,vx:3,vy:3,paddle:240,score:0,over:false};
    else if(id==="invaders")s={player:320,shots:[],enemies:Array.from({length:3},(_,r)=>Array.from({length:8},(_,c)=>({x:95+c*60,y:55+r*45,alive:true}))).flat(),score:0,over:false,dir:1};
    else if(id==="whack")s={mole:-1,score:0,over:false,until:0,clock:0};
    else if(id==="simon"){const seq=[rand(4)];s={seq,input:[],showing:true,showIndex:0,until:frame+20,score:0,over:false,lit:seq[0]};}
    else if(id==="wordle"){const words=typeof document!=="undefined"&&document.documentElement.lang==="fa"?["باران","بهاری","مدرسه","پرنده","لبخند","گلزار","سفرها"]:["PLANT","BRAVE","CLOUD","GAMES","PIXEL","GRAPE","MUSIC","NIGHT"];s={answer:choose(words),guess:"",rows:[],score:0,over:false};}
    else if(id==="solitaire")s=newSolitaire();
    else if(id==="maze")s={x:1,y:1,score:0,over:false};
    else s={score:0,over:false};
    if(id==="2048")addTile(); if(id==="solitaire")s.score=0;
  }
  function addTile(){const empty=[];s.grid.forEach((r,y)=>r.forEach((v,x)=>{if(!v)empty.push([x,y]);}));if(empty.length){const [x,y]=choose(empty);s.grid[y][x]=Math.random()<.9?2:4;}}
  function newSolitaire(){
    const deck=Array.from({length:52},(_,i)=>({rank:i%13+1,suit:Math.floor(i/13),face:false})).sort(()=>Math.random()-.5), piles=Array.from({length:7},()=>[]);
    for(let c=0;c<7;c++)for(let r=0;r<=c;r++){const card=deck.pop();card.face=r===c;piles[c].push(card);}
    return {piles,stock:deck,waste:[],foundations:[[],[],[],[]],selected:null,score:0,over:false};
  }
  let ctx=canvas.getContext("2d");
  function tile(x,y,w,h,color,stroke){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.strokeRect(x,y,w,h);}}
  function text(str,x,y,size=18,color="#f4f6ea",align="center"){ctx.font=`600 ${size}px sans-serif`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(str,x,y);}
  function draw(){
    ctx.clearRect(0,0,W,H);ctx.fillStyle="#17251c";ctx.fillRect(0,0,W,H);
    if(id==="snake")drawSnake();
    else if(id==="pacman")drawPacman();
    else if(id==="tetris")drawTetris();
    else if(id==="breakout"||id==="brick")drawBreakout();
    else if(id==="minesweeper")drawMines();
    else if(id==="2048")draw2048();
    else if(["flappy","color"].includes(id))drawFlappy();
    else if(["dino","runner"].includes(id))drawDino();
    else if(id==="sudoku")drawSudoku();
    else if(id==="memory")drawMemory();
    else if(id==="lights")drawLights();
    else if(id==="reaction")drawReaction();
    else if(id==="pong")drawPong();
    else if(id==="invaders")drawInvaders();
    else if(id==="whack")drawWhack();
    else if(id==="simon")drawSimon();
    else if(id==="wordle")drawWordle();
    else if(id==="solitaire")drawSolitaire();
    else if(id==="maze")drawMaze();
    else drawPong();
    if(s.over){ctx.fillStyle="rgba(7,14,9,.72)";ctx.fillRect(0,0,W,H);text(id==="minesweeper"&&s.score===1?"🎉":localized("بازی تمام شد","GAME OVER"),W/2,H/2-12,32);text(localized("برای شروع دوباره کلیک کن یا Enter بزن","Click or press Enter to play again"),W/2,H/2+28,15,"#c3d4c6");}
  }
  function drawSnake(){tile(35,30,570,420,"#20352a","#41664c");s.body.forEach(([x,y],i)=>{tile(40+x*23,35+y*23,21,21,i?"#59a86b":"#a0e77e");});text("●",40+s.food[0]*23+10,35+s.food[1]*23+10,16,"#fa675a");}
  function drawTetris(){const cw=24,ox=200,oy=0;tile(ox-4,oy,248,480,"#0d1812","#4b6452");s.grid.forEach((row,y)=>row.forEach((v,x)=>{if(v)tile(ox+x*cw+1,oy+y*cw+1,cw-2,cw-2,`hsl(${v*43%360} 55% 55%)`,"#14281b");}));if(s.piece)for(let r=0;r<s.piece.shape.length;r++)for(let c=0;c<s.piece.shape[r].length;c++)if(s.piece.shape[r][c])tile(ox+(s.piece.x+c)*cw+1,oy+(s.piece.y+r)*cw+1,cw-2,cw-2,"#73d68a");text(`${localized("امتیاز","SCORE")} ${s.score}`,320,455,15);}
  function drawBreakout(){s.bricks.forEach((row,r)=>row.forEach((v,c)=>{if(v)tile(32+c*57,40+r*23,51,15,`hsl(${105+r*18} 55% 45%)`);}));tile(s.paddle-48,420,96,12,"#a7db77");ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(s.x,s.y,8,0,7);ctx.fill();text(`${localized("امتیاز","SCORE")} ${s.score} · ♥ ${s.lives}`,320,455,15);}
  function drawMines(){for(let i=0;i<100;i++){const c=i%10,r=i/10|0,x=130+c*38,y=42+r*38,cell=s.cells[i];tile(x,y,35,35,cell.open?(cell.mine?"#a94444":"#35493b"):"#728a74","#203529");if(cell.flag)text("⚑",x+18,y+18,17,"#f5d659");else if(cell.open&&cell.mine)text("✹",x+18,y+18,18);else if(cell.open&&cell.n)text(String(cell.n),x+18,y+18,16,"#d7ed8d");}text(localized("کلیک راست: پرچم","RIGHT CLICK TO FLAG"),320,445,12,"#b8c5b9");}
  function draw2048(){for(let r=0;r<4;r++)for(let c=0;c<4;c++){const v=s.grid[r][c],x=152+c*86,y=60+r*86;tile(x,y,78,78,v?`hsl(${Math.min(160,28+Math.log2(v)*9)} 42% ${v<8?65:45}%)`:"#324338","#1c2b21");if(v)text(String(v),x+39,y+40,24,v>8?"#fff":"#23352a");}text(`${localized("امتیاز","SCORE")} ${s.score}`,320,430,17);}
  function drawFlappy(){ctx.fillStyle="#9ac882";ctx.fillRect(0,405,640,75);s.obstacles.forEach(o=>{tile(o.x,0,58,o.gap,"#52a96a");tile(o.x,o.gap+135,58,345-o.gap,"#52a96a");});ctx.fillStyle="#f5d452";ctx.beginPath();ctx.arc(160,s.y,17,0,7);ctx.fill();text(String(s.score),320,45,24);}
  function drawDino(){ctx.fillStyle="#657967";ctx.fillRect(0,405,640,3);s.obstacles.forEach(o=>tile(o.x,405-o.h,25,o.h,"#60b574"));tile(115,s.y-36,34,36,"#c9dc93");ctx.fillStyle="#fff";ctx.fillRect(140,s.y-28,4,4);text(String(s.score),570,35,19);}
  function drawSudoku(){for(let r=0;r<9;r++)for(let c=0;c<9;c++){const x=140+c*40,y=55+r*40;tile(x,y,39,39,s.selected===r*9+c?"#5c815f":"#263a2d","#67806a");if(s.grid[r][c])text(localized(String(s.grid[r][c]).replace(/[0-9]/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]),String(s.grid[r][c])),x+20,y+20,20,s.grid[r][c]===s.original?.[r]?.[c]?"#fff":"#b9e78b");}text(localized("خانه را انتخاب کن · عدد ۱ تا ۹ را بزن","Select a cell · press 1–9"),320,440,14);}
  function drawMemory(){s.deck.forEach((v,i)=>{const x=117+(i%4)*103,y=35+(i/4|0)*105,open=s.open.includes(i)||s.matched.includes(i);tile(x,y,90,92,open?"#b7d992":"#426a4e","#d4e2ca");if(open)text(["","●","◆","♥","★","⬟","☀","♣","♫"][v],x+45,y+47,30,v===3?"#de584e":"#27412e");});text(`${localized("جفت","PAIRS")} ${s.matched.length/2}/8`,320,455,16);}
  function drawLights(){for(let r=0;r<5;r++)for(let c=0;c<5;c++){const x=190+c*53,y=95+r*53;tile(x,y,47,47,s.grid[r][c]?"#ecd873":"#34463a","#71836f");if(s.grid[r][c])text("✦",x+23,y+24,20,"#75652b");}text(localized("همه چراغ‌ها را خاموش کن","Turn every light off"),320,420,16);}
  function drawReaction(){text(s.phase==="ready"?localized("وقتی سبز شد کلیک کن","CLICK WHEN GREEN"):s.phase==="wait"?localized("صبر کن...","WAIT..."):s.phase==="go"?`${s.elapsed} ms`:localized("زود بود!","TOO SOON!"),320,225,30,s.phase==="go"?"#a6ed87":"#e9f0db");}
  function drawPong(){tile(35,35,570,410,"#20352a","#41664c");tile(s.paddle,405,100,12,"#a9df80");ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(s.x,s.y,9,0,7);ctx.fill();text(`${localized("امتیاز","SCORE")} ${s.score}`,320,20,15);}
  function drawInvaders(){s.enemies.forEach(e=>{if(e.alive)text("👾",e.x,e.y,23);});tile(s.player-18,432,36,25,"#a8de79");s.shots.forEach(b=>tile(b.x-2,b.y,4,13,"#e9dc70"));text(`${localized("امتیاز","SCORE")} ${s.score}`,60,28,15);}
  function drawWhack(){for(let i=0;i<9;i++){const x=170+(i%3)*150,y=105+(i/3|0)*105;ctx.fillStyle="#573b29";ctx.beginPath();ctx.ellipse(x,y+15,38,20,0,0,7);ctx.fill();if(s.mole===i)text("🐹",x,y-4,35);}text(`${localized("امتیاز","SCORE")} ${s.score}   ${Math.max(0,30-Math.floor(frame/60))}`,320,40,20);}
  function drawSimon(){const colors=["#ef6a60","#79c96b","#e7ca58","#638ada"];for(let i=0;i<4;i++){const x=i%2?330:100,y=i>1?245:45;tile(x,y,210,185,s.lit===i?colors[i]:"#34443a","#6a796a");}text(`${localized("مرحله","LEVEL")} ${s.seq.length}`,320,450,15);}
  function drawWordle(){for(let r=0;r<6;r++)for(let c=0;c<5;c++){const x=190+c*54,y=35+r*55,guess=s.rows[r]||"";let color="#25362a";if(s.rows[r])color=guess[c]===s.answer[c]?"#44894d":s.answer.includes(guess[c])?"#a98e39":"#4a554b";tile(x,y,48,48,color,"#819082");if(guess[c])text(guess[c],x+24,y+24,22);}text(s.guess,320,405,22);}
  function drawSolitaire(){s.piles.forEach((pile,c)=>pile.forEach((card,r)=>{const x=35+c*82,y=125+r*19;tile(x,y,72,96,card.face?"#e5eadb":"#52775e","#9db39b");if(card.face)text(`${"A23456789TJQK"[card.rank-1]}${["♠","♥","♦","♣"][card.suit]}`,x+36,y+28,17,card.suit===1||card.suit===2?"#b63f3f":"#26352a");}));tile(35,20,72,94,"#43664c");text(`${localized("دسته","STOCK")} ${s.stock.length}`,71,67,11);s.waste.slice(-1).forEach(card=>{tile(120,20,72,94,"#e5eadb");text(`${"A23456789TJQK"[card.rank-1]}${["♠","♥","♦","♣"][card.suit]}`,156,67,18);});for(let i=0;i<4;i++)tile(390+i*54,20,48,62,"#304337","#879a82");}
  function drawMaze(){const map=mazeMap,w=map[0].length,cell=24,ox=(W-w*cell)/2,oy=(H-map.length*cell)/2;map.forEach((row,y)=>row.split("").forEach((ch,x)=>tile(ox+x*cell,oy+y*cell,cell,cell,ch==="#"?"#45684c":"#1a291f")));ctx.fillStyle="#efd86c";ctx.beginPath();ctx.arc(ox+s.x*cell+12,oy+s.y*cell+12,9,0,7);ctx.fill();text(localized("خروج ←","EXIT →"),570,450,13);}
  function drawPacman(){const cell=23,ox=(W-mazeWidth*cell)/2,oy=35;mazeMap.forEach((row,y)=>row.split("").forEach((ch,x)=>{if(ch==="#")tile(ox+x*cell,oy+y*cell,cell,cell,"#315e9a");else if(s.dots[y][x]){ctx.fillStyle="#f5e8b0";ctx.beginPath();ctx.arc(ox+x*cell+cell/2,oy+y*cell+cell/2,2.5,0,7);ctx.fill();}}));ctx.fillStyle="#f4d54e";ctx.beginPath();ctx.arc(ox+s.x*cell+cell/2,oy+s.y*cell+cell/2,cell*.43,.18,Math.PI*1.82);ctx.lineTo(ox+s.x*cell+cell/2,oy+s.y*cell+cell/2);ctx.fill();s.ghosts.forEach((g,i)=>{ctx.fillStyle=["#ed5c68","#5acde0","#d884e5"][i];ctx.beginPath();ctx.arc(ox+g[0]*cell+cell/2,oy+g[1]*cell+cell/2,cell*.42,Math.PI,0);ctx.lineTo(ox+(g[0]+1)*cell,oy+(g[1]+1)*cell);ctx.lineTo(ox+g[0]*cell,oy+(g[1]+1)*cell);ctx.fill();});}
  function spawnPiece(){const shape=(s.next||choose(blocks)).map(r=>r.slice());s.piece={shape,x:3,y:0,v:rand(6)+1};s.next=choose(blocks).map(r=>r.slice());if(collide(s.piece))s.over=true;}
  function collide(p){return p.shape.some((row,r)=>row.some((v,c)=>v&&(p.x+c<0||p.x+c>=10||p.y+r>=20||p.y+r>=0&&s.grid[p.y+r][p.x+c])));}
  function lockPiece(){const p=s.piece;p.shape.forEach((row,r)=>row.forEach((v,c)=>{if(v&&p.y+r>=0)s.grid[p.y+r][p.x+c]=p.v;}));const remain=s.grid.filter(row=>row.some(v=>!v)),cleared=20-remain.length;s.grid=[...Array.from({length:cleared},()=>Array(10).fill(0)),...remain];s.lines+=cleared;s.score+=cleared*[0,100,300,500,800][cleared];s.piece=null;}
  function slide2048(dx,dy){const g=s.grid.map(r=>r.slice());let changed=false;for(let k=0;k<4;k++){const line=Array.from({length:4},(_,i)=>dy?g[dy>0?3-i:i][k]:g[k][dx>0?3-i:i]),vals=line.filter(Boolean),out=[];for(let i=0;i<vals.length;i++){if(vals[i]===vals[i+1]){out.push(vals[i]*2);s.score+=vals[i]*2;i++;}else out.push(vals[i]);}while(out.length<4)out.push(0);for(let i=0;i<4;i++){const x=dy?k:(dx>0?3-i:i),y=dy?(dy>0?3-i:i):k;if(g[y][x]!==out[i])changed=true;g[y][x]=out[i];}}s.grid=g;if(changed){addTile();if(!g.some(r=>r.includes(0))&&!g.some((r,y)=>r.some((v,x)=>x<3&&v===r[x+1]||y<3&&v===g[y+1][x])))s.over=true;}}
  function reveal(i){if(!s.ready){const safe=[i];for(const n of neighbors(i,10,10))safe.push(n);s.cells.forEach((c,j)=>{c.mine=!safe.includes(j)&&Math.random()<.16;});s.ready=true;}const cell=s.cells[i];if(cell.open||cell.flag)return;cell.open=true;if(cell.mine){s.over=true;s.score=-1;return;}cell.n=neighbors(i,10,10).filter(n=>s.cells[n].mine).length;if(!cell.n)neighbors(i,10,10).forEach(reveal);if(s.cells.filter(c=>!c.mine&&c.open).length===s.cells.filter(c=>!c.mine).length){s.over=true;s.score=1;}}
  function neighbors(i,w,h){const r=i/w|0,c=i%w,out=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const y=r+dr,x=c+dc;if((dr||dc)&&y>=0&&x>=0&&y<h&&x<w)out.push(y*w+x);}return out;}
  function update(){
    frame++;
    if(id==="snake"&&!s.over&&frame%7===0){s.dir=s.next;const head=[s.body[0][0]+s.dir[0],s.body[0][1]+s.dir[1]];if(head[0]<0||head[1]<0||head[0]>=24||head[1]>=17||s.body.some(([x,y])=>x===head[0]&&y===head[1]))s.over=true;else{s.body.unshift(head);if(head[0]===s.food[0]&&head[1]===s.food[1]){s.score++;s.food=[rand(24),rand(17)];}else s.body.pop();}}
    if(id==="pacman"&&!s.over){if(frame%8===0&&s.dir.some(Boolean)){const nx=s.x+s.dir[0],ny=s.y+s.dir[1];if(mazeOpen(nx,ny)){s.x=nx;s.y=ny;if(s.dots[ny][nx]){s.dots[ny][nx]=false;s.score++;if(!s.dots.some(row=>row.some(Boolean)))s.over=true;}}}if(frame%30===0){for(const ghost of s.ghosts){const dirs=Object.values(keyMap).filter(([dx,dy])=>mazeOpen(ghost[0]+dx,ghost[1]+dy));if(dirs.length){const [dx,dy]=choose(dirs);ghost[0]+=dx;ghost[1]+=dy;}}}if(s.ghosts.some(g=>g[0]===s.x&&g[1]===s.y))s.over=true;}
    if(id==="tetris"&&!s.over){if(!s.piece)spawnPiece();if(frame%25===0&&s.piece){s.piece.y++;if(collide(s.piece)){s.piece.y--;lockPiece();}}}
    if(["breakout","brick"].includes(id)&&!s.over){s.x+=s.vx;s.y+=s.vy;if(s.x<42||s.x>598)s.vx*=-1;if(s.y<24)s.vy=Math.abs(s.vy);if(s.y>420&&s.y<440&&Math.abs(s.x-s.paddle)<55){s.vy=-Math.abs(s.vy);s.vx+=(s.x-s.paddle)/30;}if(s.y>470){if(--s.lives<=0)s.over=true;else{s.x=320;s.y=390;s.vy=-3;}}const c=(s.x-35)/57|0,r=(s.y-40)/23|0;if(r>=0&&r<5&&c>=0&&c<10&&s.bricks[r][c]){s.bricks[r][c]=0;s.vy*=-1;s.score++;if(s.score===50)s.over=true;}}
    if(["flappy","color"].includes(id)&&s.started&&!s.over){s.vy+=.22;s.y+=s.vy;if(frame%95===0)s.obstacles.push({x:660,gap:60+rand(210),passed:false});s.obstacles.forEach(o=>o.x-=3);s.obstacles=s.obstacles.filter(o=>o.x>-70);for(const o of s.obstacles){if(o.x<177&&o.x+58>143&&(s.y<o.gap||s.y>o.gap+135))s.over=true;if(o.x+58<143&&!o.passed){o.passed=true;s.score++;}}if(s.y<0||s.y>405)s.over=true;}
    if(["dino","runner"].includes(id)&&s.started&&!s.over){s.vy+=.6;s.y=Math.min(405,s.y+s.vy);if(s.y===405)s.vy=0;if(frame%85===0)s.obstacles.push({x:660,h:25+rand(40),passed:false});s.obstacles.forEach(o=>o.x-=4);s.obstacles=s.obstacles.filter(o=>o.x>-50);for(const o of s.obstacles){if(o.x<145&&o.x+25>115&&s.y>405-o.h)s.over=true;if(o.x<115&&!o.passed){o.passed=true;s.score++;}}}
    if(id==="breakout"||id==="brick"||id==="pong"){if(id==="pong"&&!s.over){s.x+=s.vx;s.y+=s.vy;if(s.x<45||s.x>595)s.vx*=-1;if(s.y<45)s.vy=Math.abs(s.vy);if(s.y>400&&Math.abs(s.x-s.paddle)<58){s.vy=-Math.abs(s.vy);s.score++;}if(s.y>465)s.over=true;}}
    if(id==="invaders"&&!s.over){if(frame%3===0){s.enemies.forEach(e=>e.x+=s.dir);if(s.enemies.some(e=>e.alive&&(e.x<40||e.x>600))){s.dir*=-1;s.enemies.forEach(e=>e.y+=12);}}s.shots.forEach(b=>b.y-=7);s.shots=s.shots.filter(b=>b.y>0);for(const b of s.shots)for(const e of s.enemies)if(e.alive&&Math.abs(b.x-e.x)<18&&Math.abs(b.y-e.y)<18){e.alive=false;s.score+=10;b.y=-10;}if(!s.enemies.some(e=>e.alive)||s.enemies.some(e=>e.alive&&e.y>410))s.over=true;}
    if(id==="whack"&&!s.over){if(frame%35===0)s.mole=rand(9);if(frame>=1800)s.over=true;}
    if(id==="simon"&&s.showing&&frame>s.until){s.showIndex++;if(s.showIndex>=s.seq.length){s.showing=false;s.lit=-1;}else{s.lit=s.seq[s.showIndex];s.until=frame+20;}}
    if(id==="reaction"&&s.phase==="wait"&&Date.now()>s.startAt){s.phase="go";s.startAt=Date.now();}
    draw();
  }
  function key(key){
    if(s.over&&(key==="Enter"||key===" ")){fresh();return;}
    if(key===" "&&id!=="invaders"){paused=!paused;return;}
    const d=keyMap[key]||keyMap[key.toLowerCase()];
    if(id==="snake"&&d){if(d[0]!==-s.dir[0]||d[1]!==-s.dir[1])s.next=d;}
    if(id==="tetris"&&s.piece){if(key==="ArrowLeft"&&!collide({...s.piece,x:s.piece.x-1}))s.piece.x--;if(key==="ArrowRight"&&!collide({...s.piece,x:s.piece.x+1}))s.piece.x++;if(key==="ArrowDown")s.piece.y++;if(key==="ArrowUp"){const shape=s.piece.shape[0].map((_,i)=>s.piece.shape.map(row=>row[i]).reverse());if(!collide({...s.piece,shape}))s.piece.shape=shape;}}
    if(id==="dino"||id==="runner"||id==="flappy"||id==="color"){if(key===" "||key==="ArrowUp"){if(id==="dino"||id==="runner"){if(s.y>=405)s.vy=-12;}else{s.started=true;s.vy=-5;}}}
    if(id==="2048"&&d)slide2048(...d);
    const persianDigit="۰۱۲۳۴۵۶۷۸۹".indexOf(key);
    if(id==="sudoku"&&(/^[1-9]$/.test(key)||persianDigit>0)){const r=s.selected/9|0,c=s.selected%9;if(!s.original[r][c]){s.grid[r][c]=persianDigit>0?persianDigit:Number(key);s.score++;if(solvedSudoku(s.grid))s.over=true;}}
    if(id==="wordle"){const guess=Array.from(s.guess);if(key==="Backspace")guess.pop();else if((/^[a-z]$/i.test(key)||/^[\u0600-\u06ff]$/i.test(key))&&guess.length<5)guess.push(key);else if(key==="Enter"&&guess.length===5){s.rows.push(guess.join(""));if(guess.join("")===s.answer||s.rows.length>=6){s.over=true;s.score=guess.join("")===s.answer?1:0;}s.guess="";return;}s.guess=guess.join("");}
    if(id==="maze"&&d){const nx=s.x+d[0],ny=s.y+d[1];if(mazeMap[ny]?.[nx]&&mazeMap[ny][nx]!=="#"){s.x=nx;s.y=ny;if(nx===18&&ny===15){s.over=true;s.score=1;}}}
    if(id==="pacman"&&d)s.dir=d;
    if(id==="invaders"&&(key==="ArrowLeft"||key==="a"))s.player=Math.max(35,s.player-24);
    if(id==="invaders"&&(key==="ArrowRight"||key==="d"))s.player=Math.min(605,s.player+24);
    if(id==="invaders"&&key===" ")s.shots.push({x:s.player,y:425});
  }
  function pointer(x,y,button=0){
    if(s.over){fresh();return;}
    if(id==="breakout"||id==="brick"||id==="pong"){s.paddle=clamp(x,50,590);return;}
    if(id==="minesweeper"){const c=(x-130)/38|0,r=(y-42)/38|0;if(c>=0&&c<10&&r>=0&&r<10){const cell=s.cells[r*10+c];if(button===2)cell.flag=!cell.flag;else reveal(r*10+c);}return;}
    if(id==="flappy"||id==="color"){s.started=true;s.vy=-5;return;}
    if(id==="dino"||id==="runner"){if(s.y>=405)s.vy=-12;s.started=true;return;}
    if(id==="whack"){const c=Math.round((x-170)/150),r=Math.round((y-105)/105),i=r*3+c;if(i===s.mole){s.score++;s.mole=-1;}return;}
    if(id==="simon"){const c=x>320?1:0,r=y>235?1:0,i=r*2+c;if(s.showing)return;if(s.seq[s.input.length]===i){s.input.push(i);if(s.input.length===s.seq.length){s.score++;s.seq.push(rand(4));s.input=[];s.showing=true;s.showIndex=0;s.lit=s.seq[0];s.until=frame+20;}}else{s.over=true;}return;}
    if(id==="lights"){const c=(x-190)/53|0,r=(y-95)/53|0;if(c>=0&&c<5&&r>=0&&r<5){[[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{if(s.grid[r+dy]?.[c+dx]!==undefined)s.grid[r+dy][c+dx]=!s.grid[r+dy][c+dx];});s.score++;if(s.grid.every(row=>row.every(v=>!v)))s.over=true;}return;}
    if(id==="reaction"){if(s.phase==="ready"){s.phase="wait";s.startAt=Date.now()+1000+rand(2500);}else if(s.phase==="wait"){s.phase="early";s.over=true;}else if(s.phase==="go"){s.elapsed=Date.now()-s.startAt;s.score=Math.max(1,1000-s.elapsed);s.over=true;}return;}
    if(id==="memory"){if(s.lock>frame)return;const i=(y-35)/105|0,c=(x-117)/103|0,index=i*4+c;if(index>=0&&index<16&&!s.matched.includes(index)&&!s.open.includes(index)){s.open.push(index);if(s.open.length===2){if(s.deck[s.open[0]]===s.deck[s.open[1]]){s.matched.push(...s.open);s.open=[];s.score++;if(s.matched.length===16)s.over=true;}else{s.lock=frame+38;setTimeout(()=>{s.open=[];},600);}}}return;}
    if(id==="sudoku"){const c=(x-140)/40|0,r=(y-55)/40|0;if(c>=0&&c<9&&r>=0&&r<9)s.selected=r*9+c;return;}
    if(id==="wordle"){if(s.guess.length===5)key("Enter");return;}
    if(id==="solitaire"){solitairePointer(x,y);return;}
    if(id==="maze"){const d=keyMap[x<220?"ArrowLeft":x>420?"ArrowRight":y<180?"ArrowUp":"ArrowDown"];if(d)key(d[0]?"Arrow"+(d[0]<0?"Left":"Right"):"Arrow"+(d[1]<0?"Up":"Down"));return;}
    if(id==="invaders"&&y>350){s.shots.push({x:s.player,y:425});}
  }
  function solitairePointer(x,y){
    if(y<115&&x<110){if(s.stock.length){const card=s.stock.pop();card.face=true;s.waste.push(card);}else if(s.waste.length){s.stock=s.waste.reverse().map(c=>({...c,face:false}));s.waste=[];}return;}
    if(y<115&&x<200&&s.waste.length){s.selected={source:"waste"};return;}
    if(y<100&&x>380){if(s.selected){const i=(x-390)/54|0,card=selectedCard();if(card&&(!s.foundations[i].length?card.rank===1:card.suit===i&&card.rank===s.foundations[i].at(-1).rank+1)){s.foundations[i].push(card);removeSelected();} }return;}
    if(y>=120){const col=(x-35)/82|0;if(col>=0&&col<7){if(!s.selected){if(s.piles[col].length&&s.piles[col].at(-1).face)s.selected={source:"pile",col};}else{const card=selectedCard(),top=s.piles[col].at(-1);if(card&&(!top?card.rank===13:top.face&&card.rank===top.rank-1&&card.suit%2!==top.suit%2)){const from=removeSelected();if(from)s.piles[col].push(...from);}}}}
  }
  function selectedCard(){if(!s.selected)return null;return s.selected.source==="waste"?s.waste.at(-1):s.piles[s.selected.col].at(-1);}
  function removeSelected(){if(!s.selected)return null;const out=s.selected.source==="waste"?[s.waste.pop()]:s.piles[s.selected.col].splice(s.piles[s.selected.col].length-1);if(s.selected.source==="pile"&&s.piles[s.selected.col].length)s.piles[s.selected.col].at(-1).face=true;s.selected=null;return out;}
  function tick(ts){if(!paused){update();if(frame%8===0)onchange();}raf=requestAnimationFrame(tick);}
  function restart(){fresh();draw();}
  function getInfo(){let score=s.score||0,stored=typeof localStorage==="undefined"?0:Number(localStorage.getItem(`best-${id}`)||0);return {score,best:Math.max(stored,score),over:s.over};}
  function saveBest(){if(typeof localStorage==="undefined")return;const score=s.score||0, stored=Number(localStorage.getItem(`best-${id}`)||0);if(score>stored)localStorage.setItem(`best-${id}`,String(score));}
  function start(){fresh();draw();raf=requestAnimationFrame(tick);}
  fresh();
  return {start,restart,stop(){cancelAnimationFrame(raf);},setCanvas(node){canvas=node;canvas.width=W;canvas.height=H;ctx=canvas.getContext("2d");},key,pointer,draw,get state(){return s;},getInfo,saveBest,width:W,height:H};
}
