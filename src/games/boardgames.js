const specs={
  checkers:{w:8,h:8,win:12},connect4:{w:7,h:6,win:4},reversi:{w:8,h:8,win:0},gomoku:{w:11,h:11,win:5}
};
function start(id){
  const {w,h}=specs[id], board=Array(w*h).fill(0);
  if(id==="checkers"){for(let r=0;r<3;r++)for(let c=0;c<8;c++)if((r+c)%2)board[r*w+c]=-1;for(let r=5;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2)board[r*w+c]=1;}
  if(id==="reversi"){board[3*w+3]=-1;board[4*w+4]=-1;board[3*w+4]=1;board[4*w+3]=1;}
  return {board,turn:1,selected:-1,over:0,last:-1};
}
const dirs8=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
function checkersMoves(s){
  let all=[],jumpExists=false;
  for(let i=0;i<64;i++)if(Math.sign(s.board[i])===s.turn){
    const r=i>>3,c=i&7,p=s.board[i],steps=Math.abs(p)===2?[-1,1]:[-s.turn];
    for(const dr of steps)for(const dc of [-1,1]){
      const rr=r+dr,cc=c+dc;if(rr<0||rr>7||cc<0||cc>7)continue;
      const to=rr*8+cc;
      if(!s.board[to])all.push({from:i,to});
      else if(Math.sign(s.board[to])===-s.turn&&rr+dr>=0&&rr+dr<8&&cc+dc>=0&&cc+dc<8&&!s.board[(rr+dr)*8+cc+dc]){
        all.push({from:i,to:(rr+dr)*8+cc+dc,capture:to});jumpExists=true;
      }
    }
  }
  return jumpExists?all.filter(m=>m.capture!==undefined):all;
}
function flipsFor(s,i){
  if(s.board[i])return [];
  const {w}=specs.reversi, flips=[];
  for(const [dr,dc] of dirs8){let r=(i/w|0)+dr,c=i%w+dc,line=[];while(r>=0&&c>=0&&r<w&&c<w&&s.board[r*w+c]===-s.turn){line.push(r*w+c);r+=dr;c+=dc;}if(line.length&&r>=0&&c>=0&&r<w&&c<w&&s.board[r*w+c]===s.turn)flips.push(...line);}
  return flips;
}
function legal(s,id){
  const {w,h,win}=specs[id];
  if(id==="checkers")return checkersMoves(s);
  if(id==="reversi")return s.board.map((_,i)=>i).filter(i=>flipsFor(s,i).length).map(to=>({to}));
  if(id==="connect4")return Array.from({length:w},(_,c)=>c).filter(c=>s.board[c]===0).map(to=>({to}));
  if(id==="gomoku"){
    const occupied=s.board.map((v,i)=>v?i:-1).filter(i=>i>=0);
    if(!occupied.length)return [{to:(h>>1)*w+(w>>1)}];
    const near=new Set();
    for(const i of occupied){const r=i/w|0,c=i%w;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const y=r+dr,x=c+dc;if(y>=0&&x>=0&&y<h&&x<w&&!s.board[y*w+x])near.add(y*w+x);}}
    return [...near].map(to=>({to}));
  }
  const moves=[];
  for(let i=0;i<w*h;i++)if(!s.board[i])moves.push({to:i});
  return moves;
}
function apply(s,id,m){
  const n={...s,board:s.board.slice(),selected:-1,last:m.to};
  let target=m.to;
  if(id==="connect4"){const column=m.to%specs[id].w;const row=Array.from({length:specs[id].h},(_,r)=>r).reverse().find(r=>!s.board[r*specs[id].w+column]);if(row===undefined)return s;target=row*specs[id].w+column;n.last=target;}
  n.board[target]=s.turn;
  if(id==="checkers"){if(m.capture)n.board[m.capture]=0;n.board[m.from]=0;if(s.turn===1&&target<8)n.board[target]=2;if(s.turn===-1&&target>=56)n.board[target]=-2;}
  if(id==="reversi")for(const i of flipsFor(s,target))n.board[i]=s.turn;
  n.turn=-s.turn;
  const {w,h,win}=specs[id];
  if(id==="connect4"||id==="gomoku"){
    const r=target/w|0,c=target%w;
    for(const [dr,dc] of dirs8){let count=1;for(const sign of [-1,1]){let rr=r+dr*sign,cc=c+dc*sign;while(rr>=0&&cc>=0&&rr<h&&cc<w&&n.board[rr*w+cc]===s.turn){count++;rr+=dr*sign;cc+=dc*sign;}}if(count>=win){n.over=s.turn;break;}}
  }
  if(id==="checkers"){
    const left=n.board.filter(x=>x===1||x===2).length,right=n.board.filter(x=>x===-1||x===-2).length;if(!left||!right)n.over=left?s.turn:-s.turn;
  }
  if(id==="reversi"){
    let left=n.board.filter(x=>x===1).length,right=n.board.filter(x=>x===-1).length;
    if(!legal(n,id).length){n.turn=-n.turn;if(!legal(n,id).length)n.over=left===right?2:left>right?1:-1;}
  }
  if(!n.over&&!legal(n,id).length)n.over=id==="checkers"?-n.turn:2;
  return n;
}
function boardScore(s,id,side){
  const {w,h}=specs[id];
  if(s.over)return s.over===2?0:s.over===side?100000:-100000;
  if(id==="reversi")return s.board.reduce((n,p,i)=>n+p*side*(i%w===0||i%w===w-1||i<w||i>=w*(h-1)?4:1),0);
  if(id==="checkers")return s.board.reduce((n,p,i)=>n+(Math.sign(p)===side?Math.abs(p)*100+(Math.abs(p)===2?40:(side===1?7-(i>>3):i>>3)*3):0),0)-s.board.reduce((n,p)=>n+(Math.sign(p)===-side?Math.abs(p)*100:0),0);
  return s.board.reduce((n,p)=>n+p*side,0);
}
function minimax(s,id,depth,alpha,beta,side){
  if(depth===0||s.over)return boardScore(s,id,side);
  const moves=legal(s,id);if(!moves.length)return boardScore(s,id,side);
  const max=s.turn===side;let best=max?-Infinity:Infinity;
  for(const m of moves){const v=minimax(apply(s,id,m),id,depth-1,alpha,beta,side);if(max){best=Math.max(best,v);alpha=Math.max(alpha,best);}else{best=Math.min(best,v);beta=Math.min(beta,best);}if(beta<=alpha)break;}
  return best;
}
export function createBoardGame(id){
  let s=start(id);
  return {
    id,get state(){return s;},get size(){return specs[id];},
    select(i){
      if(s.over)return false;
      const moves=legal(s,id);
      if(id==="connect4"){const to=i%specs[id].w;if(!moves.some(move=>move.to===to))return false;const row=Array.from({length:specs[id].h},(_,r)=>r).reverse().find(r=>!s.board[r*specs[id].w+to]);if(row===undefined)return false;s=apply(s,id,{to:row*specs[id].w+to});return true;}
      if(id==="checkers"&&s.selected>=0){const m=moves.find(x=>x.from===s.selected&&x.to===i);if(m)return this.play(m);}
      if(id==="checkers"&&Math.sign(s.board[i])===s.turn){s={...s,selected:i};return false;}
      if(id!=="checkers"&&moves.some(m=>m.to===i))return this.play(i);
      return false;
    },
    play(input){const moves=legal(s,id),m=typeof input==="number"?moves.find(x=>x.to===input):input;if(!m)return false;s=apply(s,id,m);return true;},
    robot(level){
      const ms=legal(s,id);if(!ms.length)return;
      const ranked=ms.map(m=>{const next=apply(s,id,m);return {m,score:minimax(next,id,level==="hard"?3:1,-Infinity,Infinity,s.turn)};}).sort((a,b)=>b.score-a.score);
      let pick=ranked[0];
      if(level==="easy")pick=ranked[Math.floor(Math.random()*ranked.length)];
      if(level==="medium")pick=ranked[Math.floor(Math.random()*Math.min(3,ranked.length))];
      s=apply(s,id,pick.m);
    },
    restart(){s=start(id);}
  };
}
export function drawBoardGame(ctx,canvas,game,t,lang){
  const s=game.state,{w,h,win}=game.size, size=Math.min(canvas.width,canvas.height),cell=size/Math.max(w,h),ox=(canvas.width-w*cell)/2,oy=(canvas.height-h*cell)/2;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(game.id==="connect4"){ctx.fillStyle="#1767a4";ctx.fillRect(ox,oy,w*cell,h*cell);}
  else ctx.fillStyle=game.id==="reversi"?"#358451":game.id==="checkers"?"#e2d7bc":"#e2d7bc";
  if(game.id!=="connect4")ctx.fillRect(ox,oy,w*cell,h*cell);
  for(let r=0;r<h;r++)for(let c=0;c<w;c++){
    const i=r*w+c,x=ox+c*cell,y=oy+r*cell;
    if(game.id==="checkers"){ctx.fillStyle=(r+c)%2?"#79583e":"#eadcc0";ctx.fillRect(x,y,cell,cell);}
    else if(game.id==="gomoku"){ctx.strokeStyle="#886942";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+cell/2,y+cell/2);ctx.lineTo(x+cell/2,y+cell/2+cell);ctx.moveTo(x+cell/2,y+cell/2);ctx.lineTo(x+cell/2+cell,y+cell/2);ctx.stroke();}
    else if(game.id==="reversi"){ctx.strokeStyle="#d9edda";ctx.strokeRect(x,y,cell,cell);}
    const p=s.board[i];if(p){ctx.fillStyle=p>0?"#f5f1e6":"#23282a";ctx.beginPath();ctx.arc(x+cell/2,y+cell/2,cell*.36,0,Math.PI*2);ctx.fill();if(Math.abs(p)===2){ctx.strokeStyle="#d9b53a";ctx.lineWidth=3;ctx.stroke();}}
    else if(s.selected===i){ctx.fillStyle="#d6e887";ctx.beginPath();ctx.arc(x+cell/2,y+cell/2,cell*.12,0,Math.PI*2);ctx.fill();}
    else if(game.id==="gomoku"){ctx.fillStyle="#875f2f";ctx.beginPath();ctx.arc(x+cell/2,y+cell/2,2.5,0,Math.PI*2);ctx.fill();}
  }
  let status=s.over===2?t.draw:s.over?`${s.over===1?t.white:t.black} · ${t.win}`:`${t.turn}: ${s.turn===1?t.white:t.black}`;
  return {turn:s.turn===1?t.white:t.black,status,score:`${t.moves}: ${s.board.filter(Boolean).length}`};
}
export function clickBoardGame(game,canvas,event){
  const r=canvas.getBoundingClientRect(),x=(event.clientX-r.left)*canvas.width/r.width,y=(event.clientY-r.top)*canvas.height/r.height;
  const {w,h}=game.size,size=Math.min(canvas.width,canvas.height),cell=size/Math.max(w,h),ox=(canvas.width-w*cell)/2,oy=(canvas.height-h*cell)/2;
  const c=Math.floor((x-ox)/cell),row=Math.floor((y-oy)/cell);
  if(c>=0&&c<w&&row>=0&&row<h)game.select(row*w+c);
}
