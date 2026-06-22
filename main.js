const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const levelEl = document.getElementById('level');
const messageEl = document.getElementById('message');
const startBtn = document.getElementById('startBtn');

const W = canvas.width;
const H = canvas.height;

const PADDLE_W = 80;
const PADDLE_H = 12;
const BALL_R = 7;
const BRICK_COLS = 10;
const BRICK_ROWS = 5;
const BRICK_W = W / BRICK_COLS;
const BRICK_H = 22;
const BRICK_PADDING = 2;
const BRICK_TOP = 40;

const BRICK_COLORS = ['#e94560', '#e9a245', '#c9e045', '#45e9c9', '#4580e9'];

let paddle, ball, bricks, score, lives, level, running, animId;

function initLevel() {
  const speed = 4 + (level - 1) * 0.5;
  ball = {
    x: W / 2,
    y: H - 60,
    dx: speed * (Math.random() > 0.5 ? 1 : -1),
    dy: -speed,
    launched: false,
  };
  paddle = { x: (W - PADDLE_W) / 2, y: H - 30 };
  bricks = [];
  for (let r = 0; r < BRICK_ROWS; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      bricks.push({
        x: c * BRICK_W + BRICK_PADDING,
        y: BRICK_TOP + r * BRICK_H + BRICK_PADDING,
        w: BRICK_W - BRICK_PADDING * 2,
        h: BRICK_H - BRICK_PADDING * 2,
        color: BRICK_COLORS[r % BRICK_COLORS.length],
        alive: true,
      });
    }
  }
}

function reset() {
  score = 0;
  lives = 3;
  level = 1;
  update_ui();
  initLevel();
}

function update_ui() {
  scoreEl.textContent = score;
  livesEl.textContent = lives;
  levelEl.textContent = level;
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  // Paddle
  ctx.fillStyle = '#a0c4ff';
  ctx.beginPath();
  ctx.roundRect(paddle.x, paddle.y, PADDLE_W, PADDLE_H, 6);
  ctx.fill();

  // Ball
  if (!ball.launched) {
    ball.x = paddle.x + PADDLE_W / 2;
  }
  ctx.fillStyle = '#ff3333';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();

  // Bricks
  bricks.forEach(b => {
    if (!b.alive) return;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 3);
    ctx.fill();
  });
}

function moveBall() {
  if (!ball.launched) return;

  ball.x += ball.dx;
  ball.y += ball.dy;

  // Wall bounce
  if (ball.x - BALL_R < 0) { ball.x = BALL_R; ball.dx = Math.abs(ball.dx); }
  if (ball.x + BALL_R > W) { ball.x = W - BALL_R; ball.dx = -Math.abs(ball.dx); }
  if (ball.y - BALL_R < 0) { ball.y = BALL_R; ball.dy = Math.abs(ball.dy); }

  // Paddle collision
  if (
    ball.dy > 0 &&
    ball.y + BALL_R >= paddle.y &&
    ball.y - BALL_R <= paddle.y + PADDLE_H &&
    ball.x >= paddle.x &&
    ball.x <= paddle.x + PADDLE_W
  ) {
    ball.dy = -Math.abs(ball.dy);
    // Angle based on hit position
    const rel = (ball.x - (paddle.x + PADDLE_W / 2)) / (PADDLE_W / 2);
    ball.dx = rel * Math.abs(ball.dy) * 1.2;
  }

  // Brick collision
  let broken = false;
  for (const b of bricks) {
    if (!b.alive) continue;
    if (
      ball.x + BALL_R > b.x &&
      ball.x - BALL_R < b.x + b.w &&
      ball.y + BALL_R > b.y &&
      ball.y - BALL_R < b.y + b.h
    ) {
      b.alive = false;
      score += 10;
      broken = true;

      // Determine bounce direction
      const overlapLeft = ball.x + BALL_R - b.x;
      const overlapRight = b.x + b.w - (ball.x - BALL_R);
      const overlapTop = ball.y + BALL_R - b.y;
      const overlapBottom = b.y + b.h - (ball.y - BALL_R);
      const minH = Math.min(overlapLeft, overlapRight);
      const minV = Math.min(overlapTop, overlapBottom);
      if (minH < minV) ball.dx = -ball.dx;
      else ball.dy = -ball.dy;
      break;
    }
  }
  if (broken) update_ui();

  // Fall off bottom
  if (ball.y - BALL_R > H) {
    lives--;
    update_ui();
    if (lives <= 0) {
      endGame(false);
    } else {
      ball.launched = false;
      ball.x = paddle.x + PADDLE_W / 2;
      ball.y = paddle.y - BALL_R;
      messageEl.textContent = 'スペースキーまたはクリックでボール発射';
    }
  }

  // All bricks cleared
  if (bricks.every(b => !b.alive)) {
    level++;
    update_ui();
    messageEl.textContent = `レベル ${level}！スペースキーまたはクリックで開始`;
    ball.launched = false;
    initLevel();
  }
}

function endGame(win) {
  running = false;
  cancelAnimationFrame(animId);
  messageEl.textContent = win ? 'クリア！おめでとう！' : `ゲームオーバー　スコア: ${score}`;
  startBtn.textContent = 'もう一度';
  startBtn.style.display = 'inline-block';
}

function loop() {
  moveBall();
  draw();
  if (running) animId = requestAnimationFrame(loop);
}

// Controls
let mouseX = null;
canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  mouseX = e.clientX - rect.left - PADDLE_W / 2;
});
canvas.addEventListener('mouseleave', () => { mouseX = null; });

const keys = {};
document.addEventListener('keydown', e => {
  keys[e.key] = true;
  if ((e.key === ' ' || e.key === 'Enter') && running && !ball.launched) {
    ball.launched = true;
    messageEl.textContent = '';
  }
});
document.addEventListener('keyup', e => { keys[e.key] = false; });

canvas.addEventListener('click', () => {
  if (running && !ball.launched) {
    ball.launched = true;
    messageEl.textContent = '';
  }
});

function updatePaddle() {
  if (mouseX !== null) {
    paddle.x = Math.max(0, Math.min(W - PADDLE_W, mouseX));
  } else {
    const speed = 7;
    if (keys['ArrowLeft'] || keys['a']) paddle.x = Math.max(0, paddle.x - speed);
    if (keys['ArrowRight'] || keys['d']) paddle.x = Math.min(W - PADDLE_W, paddle.x + speed);
  }
  if (!ball.launched) {
    ball.x = paddle.x + PADDLE_W / 2;
    ball.y = paddle.y - BALL_R;
  }
}

// Wrap loop to also update paddle
function gameLoop() {
  updatePaddle();
  moveBall();
  draw();
  if (running) animId = requestAnimationFrame(gameLoop);
}

startBtn.addEventListener('click', () => {
  reset();
  running = true;
  startBtn.style.display = 'none';
  messageEl.textContent = 'スペースキーまたはクリックでボール発射';
  cancelAnimationFrame(animId);
  gameLoop();
});

// Initial draw
reset();
draw();
