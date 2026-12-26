export const intellectualGames = [
  { id:"chess", emoji:"♟️", fa:"شطرنج", en:"Chess", descFa:"استراتژی کلاسیک دونفره", descEn:"The classic strategy duel", kind:"board" },
  { id:"backgammon", emoji:"🎲", fa:"تخته‌نرد", en:"Backgammon", descFa:"تاس، تاکتیک و کمی شانس", descEn:"Dice, tactics, and a little luck", kind:"board" },
  { id:"checkers", emoji:"🔴", fa:"چکرز", en:"Checkers", descFa:"مهره‌ها را بپر و شاه شو", descEn:"Jump pieces and become a king", kind:"board" },
  { id:"connect4", emoji:"🟡", fa:"چهار در یک ردیف", en:"Connect Four", descFa:"چهار مهره را کنار هم بچین", descEn:"Connect four pieces in a row", kind:"board" },
  { id:"reversi", emoji:"⚫", fa:"ریورسی", en:"Reversi", descFa:"صفحه را با رنگ خودت پر کن", descEn:"Flip the board to your color", kind:"board" },
  { id:"gomoku", emoji:"⚪", fa:"گوموکو", en:"Gomoku", descFa:"پنج مهره در یک ردیف", descEn:"Make five in a row", kind:"board" }
];

export const minimalGames = [
  ["pacman","👻","پک‌من","Pac-Man","نقطه‌ها را بخور و از ارواح فرار کن","Eat dots and dodge the ghosts","maze"],
  ["snake","🐍","مار","Snake","مار را رشد بده؛ به خودت نپیچ","Grow your snake; don't bite yourself","snake"],
  ["tetris","🧱","تتریس","Tetris","ردیف‌ها را با بلوک‌ها کامل کن","Complete rows with falling blocks","tetris"],
  ["breakout","🏓","آجرشکن","Breakout","توپ را برگردان و آجرها را بشکن","Bounce the ball and break the bricks","breakout"],
  ["minesweeper","💣","مین‌یاب","Minesweeper","خانه‌های امن را پیدا کن","Reveal safe tiles","mines"],
  ["2048","🔢","۲۰۴۸","2048","عددهای مشابه را ادغام کن","Merge matching numbers","2048"],
  ["flappy","🐤","پرنده پران","Flappy Bird","از میان لوله‌ها پرواز کن","Fly through the pipes","flappy"],
  ["dino","🦖","دایناسور","Dino Run","از روی موانع بپر","Jump over obstacles","dino"],
  ["sudoku","🔠","سودوکو","Sudoku","جدول را با اعداد کامل کن","Complete the number grid","sudoku"],
  ["memory","🧠","حافظه","Memory Match","جفت کارت‌های یکسان را پیدا کن","Find matching card pairs","memory"],
  ["lights","💡","چراغ‌ها","Lights Out","همه چراغ‌ها را خاموش کن","Turn all lights off","lights"],
  ["reaction","⚡","واکنش سریع","Reaction","در لحظه درست واکنش نشان بده","React at just the right moment","reaction"],
  ["pong","🎾","پینگ‌پنگ","Pong Solo","توپ را از دست نده","Don't let the ball get past","pong"],
  ["invaders","👾","مهاجمان فضایی","Space Invaders","از زمین در برابر مهاجمان دفاع کن","Defend Earth from the invaders","shooter"],
  ["whack","🔨","موش‌گیر","Whack-a-Mole","موش‌ها را سریع بزن","Tap the moles quickly","whack"],
  ["simon","🎨","سایمون","Simon Says","الگوی رنگ‌ها را به خاطر بسپار","Repeat the color sequence","simon"],
  ["wordle","🔤","واژه‌یاب","Word Guess","واژه پنج‌حرفی را حدس بزن","Guess the hidden five-letter word","word"],
  ["solitaire","🃏","سولیتر","Solitaire","کارت‌ها را مرتب کن","Sort the cards into suits","solitaire"],
  ["maze","🌀","هزارتو","Maze Escape","راه خروج را پیدا کن","Find your way out","maze"],
  ["color","🎨","تطبیق رنگ","Color Switch","از دروازه هم‌رنگ عبور کن","Pass through matching gates","flappy"],
  ["runner","🏃","دونده","Endless Runner","بدَو و از موانع جاخالی بده","Run and dodge obstacles","dino"],
  ["brick","💥","شکستن آجر","Brick Breaker","توپ و تخته؛ پاکسازی صفحه","Paddle and clear the screen","breakout"]
].map(([id,emoji,fa,en,descFa,descEn,kind])=>({id,emoji,fa,en,descFa,descEn,kind}));

export function gameName(game, language) { return game[language] || game.en; }
