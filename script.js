const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const leftScoreEl = document.getElementById("leftScore");
const rightScoreEl = document.getElementById("rightScore");
const restartBtn = document.getElementById("restartBtn");

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(frequency, duration, type = "square", volume = 0.15, fadeOut = true) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  if (fadeOut) gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + duration);
}

const sounds = {
  paddleHit() {
    playTone(480, 0.07, "square", 0.18);
  },
  wallBounce() {
    playTone(300, 0.06, "sine", 0.12);
  },
  score() {
    playTone(660, 0.1, "square", 0.2);
    setTimeout(() => playTone(880, 0.15, "square", 0.2), 100);
  },
  playerWins() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => playTone(f, 0.18, "square", 0.2), i * 130));
  },
  cpuWins() {
    [523, 415, 330, 262].forEach((f, i) => setTimeout(() => playTone(f, 0.18, "sine", 0.15), i * 130));
  },
};

const gameWidth = canvas.width;
const gameHeight = canvas.height;
const paddleWidth = 16;
const paddleHeight = 110;
const ballRadius = 10;
const winningScore = 10;

const player = {
  x: 20,
  y: gameHeight / 2 - paddleHeight / 2,
  speed: 6,
  dy: 0,
};

const cpu = {
  x: gameWidth - paddleWidth - 20,
  y: gameHeight / 2 - paddleHeight / 2,
  speed: 5,
};

const ball = {
  x: gameWidth / 2,
  y: gameHeight / 2,
  vx: 5,
  vy: 3.5,
};

let leftScore = 0;
let rightScore = 0;
let isGameOver = false;

function resetBall(winner) {
  ball.x = gameWidth / 2;
  ball.y = gameHeight / 2;
  ball.vx = winner === "left" ? 5 : -5;
  ball.vy = Math.random() > 0.5 ? 3.5 : -3.5;
}

function resetGame() {
  leftScore = 0;
  rightScore = 0;
  isGameOver = false;
  leftScoreEl.textContent = leftScore;
  rightScoreEl.textContent = rightScore;
  player.y = gameHeight / 2 - paddleHeight / 2;
  cpu.y = gameHeight / 2 - paddleHeight / 2;
  resetBall("left");
}

function drawRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawCircle(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawNet() {
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  const segmentHeight = 18;
  const gap = 12;
  for (let y = 0; y < gameHeight; y += segmentHeight + gap) {
    ctx.fillRect(gameWidth / 2 - 2, y, 4, segmentHeight);
  }
}

function draw() {
  ctx.clearRect(0, 0, gameWidth, gameHeight);
  drawRect(0, 0, gameWidth, gameHeight, "#101828");
  drawNet();
  drawRect(player.x, player.y, paddleWidth, paddleHeight, "#75b1ff");
  drawRect(cpu.x, cpu.y, paddleWidth, paddleHeight, "#ff9273");
  drawCircle(ball.x, ball.y, ballRadius, "#fff");
}

function clampPaddle(paddle) {
  if (paddle.y < 0) paddle.y = 0;
  if (paddle.y + paddleHeight > gameHeight) paddle.y = gameHeight - paddleHeight;
}

function update() {
  if (isGameOver) return;

  player.y += player.dy;
  clampPaddle(player);

  const cpuCenter = cpu.y + paddleHeight / 2;
  const target = ball.y;
  if (cpuCenter < target - 10) {
    cpu.y += cpu.speed;
  } else if (cpuCenter > target + 10) {
    cpu.y -= cpu.speed;
  }
  clampPaddle(cpu);

  ball.x += ball.vx;
  ball.y += ball.vy;

  if (ball.y - ballRadius < 0 || ball.y + ballRadius > gameHeight) {
    ball.vy *= -1;
    sounds.wallBounce();
  }

  const hitLeft = ball.x - ballRadius < player.x + paddleWidth && ball.y > player.y && ball.y < player.y + paddleHeight;
  const hitRight = ball.x + ballRadius > cpu.x && ball.y > cpu.y && ball.y < cpu.y + paddleHeight;

  if (hitLeft) {
    ball.vx = Math.abs(ball.vx);
    ball.vx += 0.3;
    ball.vy += (ball.y - (player.y + paddleHeight / 2)) * 0.04;
    sounds.paddleHit();
  }
  if (hitRight) {
    ball.vx = -Math.abs(ball.vx);
    ball.vx -= 0.3;
    ball.vy += (ball.y - (cpu.y + paddleHeight / 2)) * 0.04;
    sounds.paddleHit();
  }

  if (ball.x + ballRadius < 0) {
    rightScore += 1;
    rightScoreEl.textContent = rightScore;
    sounds.score();
    resetBall("right");
  }

  if (ball.x - ballRadius > gameWidth) {
    leftScore += 1;
    leftScoreEl.textContent = leftScore;
    sounds.score();
    resetBall("left");
  }

  if (leftScore >= winningScore || rightScore >= winningScore) {
    isGameOver = true;
    if (leftScore > rightScore) {
      sounds.playerWins();
    } else {
      sounds.cpuWins();
    }
    setTimeout(() => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(0, 0, gameWidth, gameHeight);
      ctx.fillStyle = "#fff";
      ctx.font = "32px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        leftScore > rightScore ? "PLAYER の勝ち！" : "CPU の勝ち！",
        gameWidth / 2,
        gameHeight / 2 - 20
      );
      ctx.font = "20px sans-serif";
      ctx.fillText("リスタートボタンで再挑戦してください", gameWidth / 2, gameHeight / 2 + 20);
    }, 100);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  if (event.key === "w" || event.key === "W") {
    player.dy = -player.speed;
  } else if (event.key === "s" || event.key === "S") {
    player.dy = player.speed;
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === "w" || event.key === "W" || event.key === "s" || event.key === "S") {
    player.dy = 0;
  }
});

document.addEventListener("keydown", () => {
  if (audioCtx.state === "suspended") audioCtx.resume();
}, { once: true });

restartBtn.addEventListener("click", () => {
  if (audioCtx.state === "suspended") audioCtx.resume();
  resetGame();
});
resetGame();
requestAnimationFrame(loop);
