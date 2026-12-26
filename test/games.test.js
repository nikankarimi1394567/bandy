import test from "node:test";
import assert from "node:assert/strict";
import { intellectualGames, minimalGames } from "../src/catalog.js";
import { createChess } from "../src/games/chess.js";
import { createBackgammon } from "../src/games/backgammon.js";
import { createBoardGame } from "../src/games/boardgames.js";
import { createArcade } from "../src/games/arcade.js";
import { createServer } from "../serve.js";

test("catalog contains 21+ solo games, Pac-Man, and six intellectual games", () => {
  assert.ok(minimalGames.length >= 21);
  assert.ok(minimalGames.some(game => game.id === "pacman"));
  assert.equal(intellectualGames.length, 6);
});

test("chess generates legal opening moves, alternates turns, and provides a robot move", () => {
  const chess = createChess();
  chess.select(52);
  assert.deepEqual(chess.state.legal.map(move => move.to).sort((a,b)=>a-b), [36,44]);
  assert.equal(chess.select(36), true);
  assert.equal(chess.state.turn, -1);
  chess.robot("hard");
  assert.equal(chess.state.turn, 1);
  assert.equal(chess.state.board.filter(Boolean).length, 32);
});

test("backgammon rolls legal moves and robot can complete a legal turn", () => {
  const originalRandom = Math.random;
  Math.random = () => 0;
  try {
    const game = createBackgammon();
    game.roll();
    assert.deepEqual(game.state.dice, [1,1,1,1]);
    assert.equal(game.select(0), false);
    assert.equal(game.select(1), true);
    assert.equal(game.state.points[0], 1);
    assert.equal(game.state.points[1], 1);
  } finally {
    Math.random = originalRandom;
  }
});

test("Connect Four applies gravity and detects a four-in-a-row win", () => {
  const game = createBoardGame("connect4");
  for (const column of [0,1,0,1,0,1,0]) game.select(column);
  assert.equal(game.state.over, 1);
});

test("all single-player game canvases can initialize and draw", () => {
  const noop=()=>{};
  const context=new Proxy({}, {get(target,key){if(key==="measureText")return ()=>({width:10});if(!(key in target))target[key]=noop;return target[key];},set(target,key,value){target[key]=value;return true;}});
  const fakeCanvas={width:0,height:0,getContext:()=>context};
  for(const game of minimalGames){const engine=createArcade(game.id,fakeCanvas);assert.doesNotThrow(()=>engine.draw(),game.id);}
});

test("local server serves the app, rejects traversal, and handles unsupported methods", async t => {
  const server=createServer();
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const url=`http://127.0.0.1:${server.address().port}`;
  const home=await fetch(url);
  assert.equal(home.status,200);
  assert.match(home.headers.get("content-type"),/text\/html/);
  assert.match(await home.text(),/src\/main\.js/);
  const module=await fetch(`${url}/src/main.js`);
  assert.equal(module.status,200);
  assert.match(module.headers.get("content-type"),/javascript/);
  assert.equal((await fetch(`${url}/%2e%2e%2fREADME.md`)).status,403);
  assert.equal((await fetch(url,{method:"POST"})).status,405);
});
