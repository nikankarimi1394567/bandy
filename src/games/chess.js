const START = "rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR";
const FILES = "abcdefgh";
const VALUES = { p:100, n:320, b:330, r:500, q:900, k:20000 };
const inside = (r,c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const colorOf = p => !p ? 0 : p === p.toUpperCase() ? 1 : -1;
const idx = (r,c) => r*8+c;

function initialState() { return { board:START.split("").map(piece=>piece==="."?"":piece), turn:1, castle:"KQkq", ep:-1, half:0, full:1, selected:-1, legal:[], over:"" }; }
function colorName(color, t) { return color === 1 ? t.white : t.black; }
function pseudo(s, from, attacksOnly=false) {
  const b=s.board, p=b[from], color=colorOf(p), type=p.toLowerCase(), r=from>>3,c=from&7, out=[];
  const add=(rr,cc,extra={})=>{ if(!inside(rr,cc))return false; const to=idx(rr,cc), target=b[to]; if(colorOf(target)===color)return false; out.push({from,to,...extra}); return !target; };
  if(type==="p") {
    const d=color===1?-1:1, start=color===1?6:1, promo=color===1?0:7;
    if(!attacksOnly&&inside(r+d,c)&&!b[idx(r+d,c)]) {
      const to=idx(r+d,c); out.push({from,to,promotion:(r+d===promo)?"q":""});
      if(r===start&&!b[idx(r+2*d,c)])out.push({from,to:idx(r+2*d,c)});
    }
    for(const dc of [-1,1]) if(inside(r+d,c+dc)) {
      const to=idx(r+d,c+dc);
      if(colorOf(b[to])===-color || to===s.ep) out.push({from,to,promotion:(r+d===promo)?"q":""});
      if(attacksOnly)out.push({from,to});
    }
    return out;
  }
  if(type==="n") {
    for(const [dr,dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]])add(r+dr,c+dc);
    return out;
  }
  const dirs= type==="b"?[[-1,-1],[-1,1],[1,-1],[1,1]]:type==="r"?[[-1,0],[1,0],[0,-1],[0,1]]:[[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
  for(const [dr,dc] of dirs) {
    let rr=r+dr,cc=c+dc;
    while(inside(rr,cc)) {
      const empty=add(rr,cc);
      if(type==="k"||!empty)break;
      rr+=dr;cc+=dc;
    }
  }
  if(type==="k"&&!attacksOnly&&r===(color===1?7:0)) {
    const rights=color===1?s.castle:s.castle.toLowerCase(), enemy=-color;
    if(rights.includes("k")&&!b[idx(r,5)]&&!b[idx(r,6)]&&colorOf(b[idx(r,7)])===color&&!isAttacked(s,idx(r,4),enemy)&&!isAttacked(s,idx(r,5),enemy)&&!isAttacked(s,idx(r,6),enemy))out.push({from,to:idx(r,6),castle:"k"});
    if(rights.includes("q")&&!b[idx(r,1)]&&!b[idx(r,2)]&&!b[idx(r,3)]&&colorOf(b[idx(r,0)])===color&&!isAttacked(s,idx(r,4),enemy)&&!isAttacked(s,idx(r,3),enemy)&&!isAttacked(s,idx(r,2),enemy))out.push({from,to:idx(r,2),castle:"q"});
  }
  return out;
}
function isAttacked(s, square, by) {
  for(let i=0;i<64;i++) if(colorOf(s.board[i])===by && pseudo(s,i,true).some(m=>m.to===square))return true;
  return false;
}
function kingPos(s,color) { return s.board.findIndex(p=>p===(color===1?"K":"k")); }
function apply(s,m) {
  const n={...s,board:s.board.slice(),selected:-1,legal:[],ep:-1};
  let p=n.board[m.from], captured=n.board[m.to];
  n.board[m.from]="";
  if(p.toLowerCase()==="p"&&m.to===s.ep&&(m.to&7)!==(m.from&7)){n.board[m.to+(s.turn===1?8:-8)]="";captured="p";}
  if(m.castle==="k"){n.board[idx(m.from>>3,5)]=n.board[idx(m.from>>3,7)];n.board[idx(m.from>>3,7)]="";}
  if(m.castle==="q"){n.board[idx(m.from>>3,3)]=n.board[idx(m.from>>3,0)];n.board[idx(m.from>>3,0)]="";}
  if(m.promotion)p=n.turn===1?"Q":"q";
  n.board[m.to]=p;
  if(p.toLowerCase()==="k")n.castle=n.turn===1?n.castle.replace(/[KQ]/g,""):n.castle.replace(/[kq]/g,"");
  if(m.from===60||m.to===60)n.castle=n.castle.replace("K","");
  if(m.from===60||m.to===60)n.castle=n.castle.replace("Q","");
  if(m.from===4||m.to===4)n.castle=n.castle.replace("k","");
  if(m.from===4||m.to===4)n.castle=n.castle.replace("q","");
  if(p.toLowerCase()==="r"){if(m.from===63||m.to===63)n.castle=n.castle.replace("K","");if(m.from===56||m.to===56)n.castle=n.castle.replace("Q","");if(m.from===7||m.to===7)n.castle=n.castle.replace("k","");if(m.from===0||m.to===0)n.castle=n.castle.replace("q","");}
  if(p.toLowerCase()==="p"&&Math.abs(m.to-m.from)===16)n.ep=(m.to+m.from)>>1;
  n.half=p.toLowerCase()==="p"||captured?0:s.half+1;
  n.full=s.full+(s.turn===-1?1:0);n.turn=-s.turn;
  const moves=allLegal(n);
  if(!moves.length)n.over=isAttacked(n,kingPos(n,n.turn),-n.turn)?"mate":"draw";
  else if(n.half>=100)n.over="draw";
  return n;
}
function allLegal(s) {
  const out=[];
  for(let i=0;i<64;i++) if(colorOf(s.board[i])===s.turn)
    for(const m of pseudo(s,i)) { const n=applyBare(s,m); if(!isAttacked(n,kingPos(n,s.turn),-s.turn))out.push(m); }
  return out;
}
function applyBare(s,m) {
  const n={...s,board:s.board.slice(),ep:-1}; let p=n.board[m.from];n.board[m.from]="";
  if(p.toLowerCase()==="p"&&m.to===s.ep&&(m.to&7)!==(m.from&7))n.board[m.to+(s.turn===1?8:-8)]="";
  if(m.castle==="k"){n.board[idx(m.from>>3,5)]=n.board[idx(m.from>>3,7)];n.board[idx(m.from>>3,7)]="";}
  if(m.castle==="q"){n.board[idx(m.from>>3,3)]=n.board[idx(m.from>>3,0)];n.board[idx(m.from>>3,0)]="";}
  n.board[m.to]=m.promotion?(s.turn===1?"Q":"q"):p;
  if(p.toLowerCase()==="p"&&Math.abs(m.to-m.from)===16)n.ep=(m.to+m.from)>>1;
  if(p.toLowerCase()==="k")n.castle=s.turn===1?s.castle.replace(/[KQ]/g,""):s.castle.replace(/[kq]/g,"");
  if(m.from===60||m.to===60)n.castle=n.castle.replace(/[KQ]/g,"");
  if(m.from===4||m.to===4)n.castle=n.castle.replace(/[kq]/g,"");
  if(p.toLowerCase()==="r"){if(m.from===63||m.to===63)n.castle=n.castle.replace("K","");if(m.from===56||m.to===56)n.castle=n.castle.replace("Q","");if(m.from===7||m.to===7)n.castle=n.castle.replace("k","");if(m.from===0||m.to===0)n.castle=n.castle.replace("q","");}
  n.turn=-s.turn;
  return n;
}
function evaluate(s) {
  let score=0;
  for(let i=0;i<64;i++)if(s.board[i]) {
    const p=s.board[i], color=colorOf(p), type=p.toLowerCase(), r=i>>3,c=i&7;
    const advance=color===1?6-r:r-1, center=7-(Math.abs(3.5-r)+Math.abs(3.5-c));
    let val=VALUES[type]+(type==="p"?advance*7:type==="n"||type==="b"?center*5:type==="q"?center:0);
    score+=color*val;
  }
  return score;
}
function search(s, depth, alpha, beta, rootColor) {
  if(depth===0||s.over)return evaluate(s)*rootColor;
  const moves=allLegal(s);if(!moves.length)return isAttacked(s,kingPos(s,s.turn),-s.turn)?(s.turn===rootColor?-100000-depth:100000+depth):0;
  moves.sort((a,b)=>(VALUES[(s.board[b.to]||"").toLowerCase()]||0)-(VALUES[(s.board[a.to]||"").toLowerCase()]||0));
  const maximizing=s.turn===rootColor;
  let best=maximizing?-Infinity:Infinity;
  for(const m of moves){const v=search(applyBare(s,m),depth-1,alpha,beta,rootColor);if(maximizing){best=Math.max(best,v);alpha=Math.max(alpha,best);}else{best=Math.min(best,v);beta=Math.min(beta,best);}if(beta<=alpha)break;}
  return best;
}
export function createChess() {
  let s=initialState();
  return {
    get state(){return s;},
    select(square){if(s.over)return false;
      if(s.selected>=0){const m=s.legal.find(x=>x.from===s.selected&&x.to===square);if(m){s=apply(s,m);return true;}}
      if(colorOf(s.board[square])===s.turn){s.selected=square;s.legal=allLegal(s).filter(m=>m.from===square);return false;}
      s.selected=-1;s.legal=[];return false;
    },
    robot(level) {
      if(s.over)return;
      const ms=allLegal(s);if(!ms.length)return;
      let chosen;
      if(level==="easy") chosen=ms[Math.floor(Math.random()*ms.length)];
      else if(level==="medium") {
        const ranked=ms.map(m=>({m,score:evaluate(applyBare(s,m))*(s.turn)})).sort((a,b)=>b.score-a.score);
        chosen=ranked[Math.floor(Math.random()*Math.min(4,ranked.length))].m;
      } else {
        const depth=3;
        chosen=ms.map(m=>({m,score:search(applyBare(s,m),depth-1,-Infinity,Infinity,s.turn)})).sort((a,b)=>b.score-a.score)[0].m;
      }
      s=apply(s,chosen);
    },
    restart(){s=initialState();}
  };
}
export function drawChess(ctx, canvas, game, lang, t) {
  const s=game.state, size=Math.min(canvas.width,canvas.height), cell=size/8, offx=(canvas.width-size)/2, offy=(canvas.height-size)/2;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const glyph={K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.font=`${cell*.72}px serif`;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const i=idx(r,c), x=offx+c*cell,y=offy+r*cell, light=(r+c)%2===0;
    ctx.fillStyle=light?"#e9e4d4":"#628263";ctx.fillRect(x,y,cell,cell);
    if(s.selected===i){ctx.fillStyle="rgba(235,205,65,.55)";ctx.fillRect(x,y,cell,cell);}
    if(s.legal.some(m=>m.to===i)){ctx.fillStyle=s.board[i]?"rgba(190,55,55,.45)":"rgba(35,70,40,.35)";ctx.beginPath();ctx.arc(x+cell/2,y+cell/2,s.board[i]?cell*.4:cell*.12,0,Math.PI*2);ctx.fill();}
    const p=s.board[i];if(p){ctx.fillStyle=p===p.toUpperCase()?"#fffdf5":"#243126";ctx.shadowColor=p===p.toUpperCase()?"#26382a":"#f4f3df";ctx.shadowBlur=2;ctx.fillText(glyph[p],x+cell/2,y+cell/2+1);ctx.shadowBlur=0;}
  }
  return {turn:colorName(s.turn,t),status:s.over?(s.over==="mate"?`${colorName(-s.turn,t)} · ${t.win}`:t.draw):`${t.turn}: ${colorName(s.turn,t)}`,score:`${t.moves}: ${s.full-1}`};
}
