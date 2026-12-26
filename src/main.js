import { translations } from "./translations.js";
import { intellectualGames, minimalGames, gameName } from "./catalog.js";
import { createChess, drawChess } from "./games/chess.js";
import { createBackgammon, drawBackgammon, clickBackgammon } from "./games/backgammon.js";
import { createBoardGame, drawBoardGame, clickBoardGame } from "./games/boardgames.js";
import { createArcade } from "./games/arcade.js";

const app=document.querySelector("#app"),dialogRoot=document.querySelector("#dialog-root"),breadcrumb=document.querySelector("#breadcrumb");
let lang=localStorage.getItem("playroom-language")||"fa",theme=localStorage.getItem("playroom-theme")||"light";
let page="home",category="",activeGame=null,gameController=null,gameLoop=0,canvas=null,opponent="local",difficulty="medium", searchTerm="";
const t=()=>translations[lang];
const tr=(fa,en)=>lang==="fa"?fa:en;
const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const normalize=value=>value.toLocaleLowerCase().normalize("NFKC").replace(/[\s-]+/g,"").trim();

function applyPreferences(){
  document.body.dataset.theme=theme;
  document.documentElement.lang=lang;document.documentElement.dir=lang==="fa"?"rtl":"ltr";
  document.querySelector("#language-toggle").textContent=lang==="fa"?"EN":"فا";
  document.querySelector("#theme-toggle").textContent=theme==="light"?"☾":"☼";
  document.querySelector("#theme-toggle").title=lang==="fa"?"تغییر پوسته":"Toggle theme";
  document.querySelector("#brand-home").setAttribute("aria-label",t().home);
  document.querySelector("#copyright-year").textContent=new Date().getFullYear();
  document.querySelector('meta[name="description"]').content=lang==="fa"?"مجموعه‌ای از بازی‌های فکری و آرکید برای همه":"A collection of strategy and arcade games for everyone";
  document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(t()[key])el.textContent=t()[key];});
  document.title=lang==="fa"?"بازی‌خانه | بازی‌های فکری و آرکید":"Playroom | Strategy & Arcade Games";
}
function setPage(next){page=next;searchTerm="";render();}
function updateBreadcrumb(){
  breadcrumb.innerHTML="";
  if(page==="home")return;
  const home=document.createElement("button");home.textContent=t().home;home.onclick=()=>setPage("home");breadcrumb.append(home);
  if(page==="category"||page==="game"){
    const sep=document.createElement("span");sep.textContent="›";breadcrumb.append(sep);
    const cat=document.createElement("button");cat.textContent=category==="intellectual"?t().intellectual:t().minimal;cat.onclick=()=>setPage("category");breadcrumb.append(cat);
  }
  if(page==="game"&&activeGame){
    const sep=document.createElement("span");sep.textContent="›";breadcrumb.append(sep);
    const name=document.createElement("span");name.textContent=gameName(activeGame,lang);breadcrumb.append(name);
  }
}
function render(){
  applyPreferences();updateBreadcrumb();
  if(page==="home")renderHome();else if(page==="category")renderCategory();else renderGame(false);
}
function renderHome(){
  app.innerHTML=`<section class="hero"><span class="eyebrow"><span></span>${escapeHtml(t().eyebrow)}</span><h1>${escapeHtml(t().title).replace(/\n/g,"<br>")}</h1><p>${escapeHtml(t().subtitle)}</p></section>
    <section class="category-grid" aria-label="${escapeHtml(t().browse)}">
      <button class="category-card" data-category="intellectual"><span class="card-symbol">♟️</span><h2>${escapeHtml(t().intellectual)}</h2><p>${escapeHtml(t().intellectualDesc)}</p><span class="card-arrow" aria-hidden="true">←</span></button>
      <button class="category-card" data-category="minimal"><span class="card-symbol">🎮</span><h2>${escapeHtml(t().minimal)}</h2><p>${escapeHtml(t().minimalDesc)}</p><span class="card-arrow" aria-hidden="true">←</span></button>
    </section><div class="settings-note"><span>⚙️</span><span>${escapeHtml(t().settingText)}</span></div>`;
  app.querySelectorAll("[data-category]").forEach(button=>button.addEventListener("click",()=>{category=button.dataset.category;setPage("category");}));
}
function renderCategory(){
  const intellectual=category==="intellectual", list=intellectual?intellectualGames:minimalGames;
  const title=intellectual?t().intellectual:t().minimal;
  const description=intellectual?t().intellectualDesc:t().minimalDesc;
  const filtered=list.filter(game=>!searchTerm||normalize(`${game.fa} ${game.en} ${game.descFa} ${game.descEn}`).includes(normalize(searchTerm)));
  app.innerHTML=`<section class="section-heading"><div><span class="eyebrow"><span></span>${escapeHtml(intellectual?t().intellectualTag:t().minimalTag)}</span><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></div><label class="search-wrap"><input id="game-search" type="search" autocomplete="off" placeholder="${escapeHtml(t().search)}" value="${escapeHtml(searchTerm)}" aria-label="${escapeHtml(t().search)}"><span class="search-icon" aria-hidden="true">⌕</span></label></section>
    <div class="game-count">${filtered.length} ${escapeHtml(intellectual?t().games:t().found)}</div>
    <section class="game-grid" aria-label="${escapeHtml(title)}">${filtered.length?filtered.map(game=>`<button class="game-card" data-game="${escapeHtml(game.id)}"><span class="game-emoji">${game.emoji}</span><strong>${escapeHtml(gameName(game,lang))}</strong><small>${escapeHtml(lang==="fa"?game.descFa:game.descEn)}</small></button>`).join(""):`<div class="empty-state">${escapeHtml(t().noResults)}</div>`}</section>`;
  const input=app.querySelector("#game-search");
  input.addEventListener("input",event=>{searchTerm=event.target.value;const pos=event.target.selectionStart;renderCategory();const next=app.querySelector("#game-search");next.focus();next.setSelectionRange(pos,pos);});
  app.querySelectorAll("[data-game]").forEach(button=>button.addEventListener("click",()=>selectGame(list.find(game=>game.id===button.dataset.game))));
}
function selectGame(game){
  activeGame=game;
  if(category==="intellectual")showModeDialog(game);
  else startGame("solo","medium");
}
function showModeDialog(game){
  const name=gameName(game,lang);
  dialogRoot.innerHTML=`<div class="modal-backdrop" role="presentation"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><h2 id="modal-title">${escapeHtml(name)} · ${escapeHtml(t().chooseMode)}</h2><p>${escapeHtml(t().modeDescription)}</p></div><button class="close-button" aria-label="${escapeHtml(t().back)}">×</button></div><div class="choice-list"><button class="choice-button" data-mode="robot"><span class="choice-emoji">🤖</span><span><strong>${escapeHtml(t().robot)}</strong><small>${escapeHtml(t().robotDesc)}</small></span></button><button class="choice-button" data-mode="local"><span class="choice-emoji">👥</span><span><strong>${escapeHtml(t().local)}</strong><small>${escapeHtml(t().localDesc)}</small></span></button></div></section></div>`;
  dialogRoot.querySelector(".close-button").onclick=()=>dialogRoot.innerHTML="";
  dialogRoot.querySelectorAll("[data-mode]").forEach(button=>button.onclick=()=>button.dataset.mode==="robot"?showDifficultyDialog(game):startGame("local","medium"));
  dialogRoot.querySelector(".modal-backdrop").addEventListener("click",event=>{if(event.target===event.currentTarget)dialogRoot.innerHTML="";});
}
function showDifficultyDialog(game){
  const choices=[["easy","🟢"],["medium","🟡"],["hard","🔴"]];
  dialogRoot.innerHTML=`<div class="modal-backdrop" role="presentation"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><h2 id="modal-title">${escapeHtml(t().level)} · ${escapeHtml(gameName(game,lang))}</h2><p>${escapeHtml(t().robotDesc)}</p></div><button class="close-button" aria-label="${escapeHtml(t().back)}">×</button></div><div class="choice-list">${choices.map(([level,emoji])=>`<button class="choice-button" data-level="${level}"><span class="choice-emoji">${emoji}</span><span><strong>${escapeHtml(t()[level])}</strong><small>${escapeHtml(t()[`${level}Desc`])}</small></span></button>`).join("")}</div></section></div>`;
  dialogRoot.querySelector(".close-button").onclick=()=>showModeDialog(game);
  dialogRoot.querySelectorAll("[data-level]").forEach(button=>button.onclick=()=>startGame("robot",button.dataset.level));
}
function startGame(mode,level){
  opponent=mode;difficulty=level;dialogRoot.innerHTML="";page="game";
  if(gameLoop){cancelAnimationFrame(gameLoop);gameLoop=0;}
  if(gameController?.stop)gameController.stop();
  renderGame(true);
}
function renderGame(create=true){
  if(gameLoop){cancelAnimationFrame(gameLoop);gameLoop=0;}
  const isBoard=activeGame.kind==="board";
  const controls=activeGame.id==="backgammon"?`<button class="primary-button" id="roll-dice">${escapeHtml(t().roll)}</button>`:"";
  const difficultyName=opponent==="robot"?t()[difficulty]:opponent==="local"?t().local:t().minimal;
  app.innerHTML=`<section class="game-view"><div class="game-toolbar"><div class="game-title"><span class="game-emoji">${activeGame.emoji}</span><div><h1>${escapeHtml(gameName(activeGame,lang))}</h1><p>${escapeHtml(opponent==="robot"?`${t().robot} · ${difficultyName}`:opponent==="local"?t().local:t().minimal)}</p></div></div><div class="toolbar-actions">${controls}<button class="secondary-button" id="restart">${escapeHtml(t().restart)}</button><button class="secondary-button" id="game-list">${escapeHtml(t().quit)}</button></div></div>
      <div class="game-layout"><section class="board-card"><div class="canvas-wrap"><canvas id="game-canvas" aria-label="${escapeHtml(gameName(activeGame,lang))}"></canvas></div><div class="game-info"><strong id="game-status"></strong><span id="game-score"></span></div><div class="mobile-controls" id="mobile-controls"><span></span><button data-key="ArrowUp">▲</button><span></span><button data-key="ArrowLeft">◀</button><button data-key="ArrowDown">▼</button><button data-key="ArrowRight">▶</button></div></section>
      <aside class="side-column"><section class="side-card"><h3>${escapeHtml(t().status)}</h3><div class="stat-row"><span>${escapeHtml(t().level)}</span><strong>${escapeHtml(difficultyName)}</strong></div><div class="stat-row"><span>${escapeHtml(t().turn)}</span><strong id="side-turn">—</strong></div><div class="stat-row"><span>${escapeHtml(t().score)}</span><strong id="side-score">0</strong></div></section><section class="side-card"><h3>${escapeHtml(t().controls)}</h3><p class="control-copy">${escapeHtml(isBoard?t().moveHelp:t().controlsKeys)}</p></section></aside></div></section>`;
  canvas=app.querySelector("#game-canvas");
  if(create){
    if(activeGame.id==="chess")gameController=createChess();
    else if(activeGame.id==="backgammon"){gameController=createBackgammon();gameController.level=difficulty;gameController.autoRobot=opponent==="robot";}
    else if(["checkers","connect4","reversi","gomoku"].includes(activeGame.id))gameController=createBoardGame(activeGame.id);
    else {gameController=createArcade(activeGame.id,canvas,()=>refreshGame());gameController.start();}
  }
  canvas.width=isBoard?(activeGame.id==="backgammon"?720:640):640;
  canvas.height=isBoard?(activeGame.id==="backgammon"?460:640):480;
  if(!create)gameController?.setCanvas?.(canvas);
  if(activeGame.id==="backgammon")gameController.level=difficulty;
  app.querySelector("#restart").onclick=()=>restartGame();
  app.querySelector("#game-list").onclick=()=>{gameController?.stop?.();setPage("category");};
  app.querySelector("#roll-dice")?.addEventListener("click",()=>{if(opponent==="robot"&&gameController.state.turn!==1)return;gameController.roll();refreshGame();});
  app.querySelectorAll("#mobile-controls [data-key]").forEach(button=>button.addEventListener("click",()=>handleKey({key:button.dataset.key,preventDefault(){}})));
  canvas.addEventListener("click",event=>handleCanvasClick(event));
  canvas.addEventListener("contextmenu",event=>{event.preventDefault();if(!isBoard)handleCanvasClick(event,2);});
  if(!isBoard)canvas.addEventListener("pointermove",event=>{if(["breakout","brick","pong"].includes(activeGame.id)){const r=canvas.getBoundingClientRect();gameController.pointer((event.clientX-r.left)*canvas.width/r.width,(event.clientY-r.top)*canvas.height/r.height);}});
  if(isBoard){gameLoop=requestAnimationFrame(boardDrawLoop);}else refreshGame();
}
function restartGame(){gameController?.stop?.();if(gameController?.restart)gameController.restart();if(gameController?.start)gameController.start();else renderGame(false);}
function handleCanvasClick(event,button=0){
  if(!gameController)return;
  const isBoard=activeGame.kind==="board";
  if(!isBoard){const r=canvas.getBoundingClientRect();gameController.pointer((event.clientX-r.left)*canvas.width/r.width,(event.clientY-r.top)*canvas.height/r.height,button);refreshGame();return;}
  if(opponent==="robot"&&gameController.state.turn!==1)return;
  if(activeGame.id==="chess"){
    const r=canvas.getBoundingClientRect(),size=Math.min(canvas.width,canvas.height),offx=(canvas.width-size)/2,offy=(canvas.height-size)/2,x=(event.clientX-r.left)*canvas.width/r.width,y=(event.clientY-r.top)*canvas.height/r.height;
    const col=Math.floor((x-offx)/(size/8)),row=Math.floor((y-offy)/(size/8));
    if(row>=0&&row<8&&col>=0&&col<8){const moved=gameController.select(row*8+col);if(moved&&opponent==="robot"&&!gameController.state.over)setTimeout(()=>{gameController.robot(difficulty);refreshGame();},220);}
  } else if(activeGame.id==="backgammon"){
    if(!gameController.state.dice.length)return;
    clickBackgammon(gameController,canvas,event);
    if(opponent==="robot"&&gameController.state.turn===-1&&gameController.state.dice.length)setTimeout(()=>{gameController.robot(difficulty);refreshGame();},220);
  } else {
    clickBoardGame(gameController,canvas,event);
    if(opponent==="robot"&&gameController.state.turn===-1&&!gameController.state.over)setTimeout(()=>{gameController.robot(difficulty);refreshGame();},220);
  }
  refreshGame();
}
function handleKey(event){
  if(page!=="game")return;
  const isBoard=activeGame.kind==="board";
  if(event.key==="Escape"){setPage("category");return;}
  if(!isBoard&&gameController?.key){if(event.key.startsWith("Arrow")||event.key===" "||event.key==="Enter"||event.key==="Backspace"||/^[a-z0-9]$/i.test(event.key)||/^[\u0600-\u06ff]$/i.test(event.key)){event.preventDefault();gameController.key(event.key);refreshGame();}return;}
}
function boardDrawLoop(){
  if(page!=="game"||!canvas)return;
  drawBoardFrame();
  gameLoop=requestAnimationFrame(boardDrawLoop);
}
function drawBoardFrame(){
  const ctx=canvas.getContext("2d");let info;
  if(activeGame.id==="chess")info=drawChess(ctx,canvas,gameController,lang,t());
  else if(activeGame.id==="backgammon")info=drawBackgammon(ctx,canvas,gameController,t());
  else info=drawBoardGame(ctx,canvas,gameController,t(),lang);
  setInfo(info);
}
function refreshGame(){
  if(page!=="game"||!canvas||!gameController)return;
  if(activeGame.kind!=="board"){
    gameController.draw();const details=gameController.getInfo();if(details.over)gameController.saveBest();
    setInfo({status:details.over?t().gameOver:opponent==="robot"?`${t().level}: ${t()[difficulty]}`:t().minimal,score:`${t().score}: ${details.score} · ${t().best}: ${details.best}`});return;
  }
  drawBoardFrame();
}
function setInfo(info){
  const status=app.querySelector("#game-status"),score=app.querySelector("#game-score"),turn=app.querySelector("#side-turn"),sideScore=app.querySelector("#side-score");
  if(status)status.textContent=info.status||"";
  if(score)score.textContent=info.score||"";
  if(turn)turn.textContent=info.turn||"";
  if(sideScore)sideScore.textContent=(info.score||"").replace(/[^\d· /]/g,"")||"0";
}
document.querySelector("#brand-home").onclick=event=>{event.preventDefault();gameController?.stop?.();setPage("home");};
document.querySelector("#language-toggle").onclick=()=>{lang=lang==="fa"?"en":"fa";localStorage.setItem("playroom-language",lang);render();};
document.querySelector("#theme-toggle").onclick=()=>{theme=theme==="light"?"dark":"light";localStorage.setItem("playroom-theme",theme);applyPreferences();};
document.addEventListener("keydown",handleKey);
applyPreferences();render();
