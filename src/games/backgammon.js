function initial() {
  const p=Array(24).fill(0);
  p[0]=2;p[11]=5;p[16]=3;p[18]=5;
  p[23]=-2;p[12]=-5;p[7]=-3;p[5]=-5;
  return {points:p,bar:[0,0],off:[0,0],turn:1,dice:[],used:[],moves:[],selected:null,over:0};
}
const sideIndex=s=>s===1?0:1;
function pipHome(s,side){let n=0;for(let i=0;i<24;i++)if(Math.sign(s.points[i])===side)n+=Math.abs(s.points[i])*(side===1?24-i:i+1);n+=s.bar[sideIndex(side)]*25;return n;}
function allHome(s,side){if(s.bar[sideIndex(side)])return false;for(let i=0;i<24;i++)if(Math.sign(s.points[i])===side&&(side===1?i<18:i>5))return false;return true;}
function possible(s,side,die){
  const out=[],bar=s.bar[sideIndex(side)];
  if(bar){const to=side===1?die-1:24-die;if(s.points[to]*side>=-1)out.push({from:"bar",to,die});return out;}
  for(let from=0;from<24;from++)if(s.points[from]*side>0){
    const to=from+side*die;
    if(to>=0&&to<24&&s.points[to]*side>=-1)out.push({from,to,die});
    else if((to<0||to>23)&&allHome(s,side)){
      const exact=to===-1||to===24;
      const overshoot=side===1?to<0:to>23;
      let farther=false;
      if(overshoot)for(let i=side===1?18:5;i<=23&&i>=0;i+=side===1?1:-1)if(Math.sign(s.points[i])===side&&(side===1?i<from:i>from))farther=true;
      if(exact||overshoot&&!farther)out.push({from,to:"off",die});
    }
  }
  return out;
}
function applyMove(s,m,side) {
  const n={...s,points:s.points.slice(),bar:s.bar.slice(),off:s.off.slice(),moves:s.moves.slice(),used:s.used.slice(),selected:null};
  if(m.from==="bar")n.bar[sideIndex(side)]--;
  else n.points[m.from]-=side;
  if(m.to==="off")n.off[sideIndex(side)]++;
  else {
    if(n.points[m.to]===-side){n.points[m.to]=0;n.bar[sideIndex(-side)]++;}
    n.points[m.to]+=side;
  }
  n.used.push(m.die);n.moves.push(m);return n;
}
function sequences(s,side,dice,limit=50){
  let all=[];
  function walk(cur,remaining,path){
    if(!remaining.length){all.push({state:cur,path});return;}
    let moved=false;
    for(let j=0;j<remaining.length;j++){
      const die=remaining[j],opts=possible(cur,side,die);
      for(const m of opts){moved=true;const next=applyMove(cur,m,side);walk(next,remaining.filter((_,i)=>i!==j),path.concat(m));}
    }
    if(!moved)all.push({state:cur,path});
  }
  walk(s,dice,[]);
  const max=Math.max(0,...all.map(x=>x.path.length));
  all=all.filter(x=>x.path.length===max);
  if(dice.length===2&&dice[0]!==dice[1]&&max===1){
    const high=dice[0]>dice[1]?dice[0]:dice[1], highOptions=all.filter(x=>x.path[0]?.die===high);
    if(highOptions.length)all=highOptions;
  }
  return all.slice(0,limit);
}
export function createBackgammon(){
  let s=initial(), turnOptions=[];
  return {
    get state(){return s;},
    get targets(){
      return [...new Set(turnOptions.flatMap(x=>x.path.map((m,i)=>({m,prior:x.path.slice(0,i)}))).filter(x=>x.prior.length===s.moves.length&&(s.selected===null||x.m.from===s.selected)).map(x=>x.m.to))];
    },
    roll(){if(s.dice.length||s.over)return;
      let a=1+Math.floor(Math.random()*6),b=1+Math.floor(Math.random()*6);
      s={...s,dice:a===b?[a,a,a,a]:[a,b],used:[],moves:[],selected:null};
      turnOptions=sequences(s,s.turn,s.dice);
      if(!turnOptions.some(x=>x.path.length))this.finishTurn();
    },
    select(point){
      if(!s.dice.length||s.over)return false;
      const side=s.turn;
      const candidate=turnOptions.flatMap(x=>x.path.map((m,i)=>({m,prior:x.path.slice(0,i)}))).filter(x=>x.prior.length===s.moves.length);
      if(s.selected===null){
        const valid=candidate.some(x=>x.m.from===point);
        if(valid)s={...s,selected:point};
        return false;
      }
      const chosen=candidate.find(x=>x.m.from===s.selected&&x.m.to===point);
      if(chosen){s=applyMove(s,chosen.m,side);this.afterMove();return true;}
      if(candidate.some(x=>x.m.from===point))s={...s,selected:point};else s={...s,selected:null};
      return false;
    },
    robot(level){
      if(!s.dice.length||s.turn!==-1||s.over)return;
      let options=turnOptions;
      const value=x=>{
        const q=x.state;let score=(pipHome(s,-1)-pipHome(q,-1))+(pipHome(q,1)-pipHome(s,1))*.85;
        score+=x.path.reduce((sum,m)=>sum+(m.to!=="off"&&s.points[m.to]===1?2.5:0),0);
        score+= (q.bar[0]-s.bar[0])*5-(q.bar[1]-s.bar[1])*6;
        for(let i=0;i<24;i++)if(q.points[i]*-1>1)score+=.22;
        return score;
      };
      options=options.sort((a,b)=>value(b)-value(a));
      let choice;
      if(level==="easy")choice=options[Math.floor(Math.random()*options.length)];
      else if(level==="medium")choice=options[Math.floor(Math.random()*Math.min(3,options.length))];
      else choice=options[0];
      s=choice.state;
      this.afterMove();
    },
    afterMove(){
      if(s.off[0]>=15){s={...s,over:1};return;}
      if(s.off[1]>=15){s={...s,over:-1};return;}
      const options=turnOptions.filter(x=>x.path.length>s.moves.length&&x.path.slice(0,s.moves.length).every((m,i)=>m.from===s.moves[i].from&&m.to===s.moves[i].to));
      if(!options.length||!options.some(x=>x.path.length>s.moves.length))this.finishTurn();
    },
    finishTurn(){
      if(s.off[0]>=15||s.off[1]>=15){s={...s,over:s.off[0]>=15?1:-1};return;}
      const old=s.turn;s={...s,turn:-old,dice:[],used:[],moves:[],selected:null};
      if(s.turn===-1&&this.autoRobot)setTimeout(()=>{if(s.turn===-1&&!s.dice.length){this.roll();this.robot(this.level||"medium");}},450);
    },
    autoRobot:false,
    level:"medium",
    restart(){s=initial();turnOptions=[];}
  };
}
export function drawBackgammon(ctx,canvas,game,t){
  const s=game.state,w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
  const bg="#72513a",light="#ead9b7",dark="#b77b4d";ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const margin=w*.06, gap=w*.025, col=(w-2*margin-15*gap)/12, right=margin+6*col+10*gap, mid=h*.51;
  for(let i=0;i<24;i++){
    const top=i<12, x=i<6?margin+(5-i)*(col+gap):i<12?right+(11-i)*(col+gap):i<18?right+(i-12)*(col+gap):margin+(i-18)*(col+gap);
    const width=col, point=i;
    ctx.fillStyle=i%2?dark:light;ctx.beginPath();
    if(top){ctx.moveTo(x,mid-7);ctx.lineTo(x+width,mid-7);ctx.lineTo(x+width/2,h*.08); }
    else {ctx.moveTo(x,mid+7);ctx.lineTo(x+width,mid+7);ctx.lineTo(x+width/2,h*.92);}
    ctx.closePath();ctx.fill();
    const count=Math.abs(s.points[point]);const color=s.points[point]>0?"#f5eee1":"#292b2b";
    for(let j=0;j<Math.min(5,count);j++){
      const cy=top?h*.13+j*Math.min(24,h*.065):h*.87-j*Math.min(24,h*.065);
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+width/2,cy,Math.min(col*.43,19),0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#d9bf93";ctx.lineWidth=2;ctx.stroke();
    }
    if(count>5){ctx.fillStyle="#fff";ctx.font="12px sans-serif";ctx.fillText(String(count),x+width/2,top?h*.13+5*Math.min(24,h*.065):h*.87-5*Math.min(24,h*.065));}
    if(s.selected===point){ctx.strokeStyle="#b7f27c";ctx.lineWidth=4;ctx.strokeRect(x-2,top?0:mid+6,width+4,mid-10);}
  }
  ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="bold 14px sans-serif";ctx.fillText(`${t.white} ${s.off[0]}/15`,w*.18,h*.49);ctx.fillText(`${t.black} ${s.off[1]}/15`,w*.82,h*.49);
  ctx.font="bold 17px sans-serif";ctx.fillText(s.dice.length?s.dice.join(" · "):"🎲",w/2,h*.49);
  if(s.bar[0]||s.bar[1]){ctx.font="bold 12px sans-serif";ctx.fillText(`BAR ${s.bar[0]} · ${s.bar[1]}`,w/2,h*.57);}
  for(const target of game.targets)if(typeof target==="number"){const top=target<12,x=target<6?margin+(5-target)*(col+gap):target<12?right+(11-target)*(col+gap):target<18?right+(target-12)*(col+gap):margin+(target-18)*(col+gap);ctx.fillStyle="#b9ef70";ctx.beginPath();ctx.arc(x+col/2,top?h*.13:h*.87,7,0,Math.PI*2);ctx.fill();}
  const turn=s.turn===1?t.white:t.black;
  return {turn,status:s.over?`${s.over===1?t.white:t.black} · ${t.win}`:s.dice.length?`${t.turn}: ${turn} · ${t.moves} ${s.moves.length}`:s.turn===1?t.rollFirst:`${t.turn}: ${turn}`,score:`${t.pieces}: ${s.bar[0]+s.bar[1]} · ${s.off[0]+s.off[1]}`};
}
export function clickBackgammon(game,canvas,event){
  const rect=canvas.getBoundingClientRect(),x=(event.clientX-rect.left)*canvas.width/rect.width,y=(event.clientY-rect.top)*canvas.height/rect.height;
  if(y<canvas.height*.06||y>canvas.height*.94){game.select("off");return;}
  if(x>canvas.width*.44&&x<canvas.width*.56&&y>canvas.height*.45&&y<canvas.height*.63){game.select("bar");return;}
  const margin=canvas.width*.06,gap=canvas.width*.025,col=(canvas.width-2*margin-15*gap)/12,right=margin+6*col+10*gap,top=y<canvas.height*.5;
  const c=x<right?Math.floor((x-margin)/(col+gap)):Math.floor((x-right)/(col+gap));
  let i=top?(x<right?5-c:11-c):(x<right?18+c:12+c);
  if(i>=0&&i<24)game.select(i);
}
