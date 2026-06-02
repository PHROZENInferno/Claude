/**
 * SNAKE GAME
 * Canvas-based snake for the upgrade screen
 */

const canvas = document.getElementById('snakeCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const overlay = document.getElementById('gameOverlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlaySubtitle = document.getElementById('overlaySubtitle');
const restartBtn = document.getElementById('restartBtn');
const statusText = document.getElementById('status-text');

// Game Constants
const TILE_COUNT = 20;
const TILE_SIZE = canvas.width / TILE_COUNT; // 20px each
const GAME_SPEED = 120; // ms per frame

// Game State
let snake = [{ x: 10, y: 10 }];
let food = { x: 15, y: 5 };
let dx = 1; // Start moving right
let dy = 0;
let score = 0;
let changingDirection = false;
let gameRunning = true;
let gameStarted = false;
let animationId = null;
let lastTime = 0;

// Status messages rotation
const statusMessages = [
  "Installing updates...",
  "Unpacking assets...",
  "Optimizing database...",
  "Downloading textures...",
  "Verifying checksums...",
  "Compiling shaders...",
  "Feeding the plant...",
  "Almost there..."
];
let statusIndex = 0;
setInterval(() => {
  statusIndex = (statusIndex + 1) % statusMessages.length;
  statusText.textContent = statusMessages[statusIndex];
}, 3000);

// --- Core Game Logic ---

function resetGame() {
  snake = [{ x: 10, y: 10 }];
  food = randomFood();
  dx = 1;
  dy = 0;
  score = 0;
  scoreEl.textContent = score;
  gameRunning = true;
  gameStarted = true;
  changingDirection = false;
  hideOverlay();
}

function randomFood() {
  let newFood;
  do {
    newFood = {
      x: Math.floor(Math.random() * TILE_COUNT),
      y: Math.floor(Math.random() * TILE_COUNT)
    };
  } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
  return newFood;
}

function advanceSnake() {
  const head = { x: snake[0].x + dx, y: snake[0].y + dy };
  snake.unshift(head);

  const ateFood = head.x === food.x && head.y === food.y;
  if (ateFood) {
    score += 10;
    scoreEl.textContent = score;
    food = randomFood();
    // Flash effect on score
    scoreEl.classList.add('text-white');
    setTimeout(() => scoreEl.classList.remove('text-white'), 100);
  } else {
    snake.pop();
  }
}

function didGameEnd() {
  // Hit walls
  for (let i = 0; i < snake.length; i++) {
    if (snake[i].x < 0 || snake[i].x >= TILE_COUNT || snake[i].y < 0 || snake[i].y >= TILE_COUNT) {
      return true;
    }
  }
  // Hit self
  for (let i = 4; i < snake.length; i++) {
    if (snake[i].x === snake[0].x && snake[i].y === snake[0].y) return true;
  }
  return false;
}

// --- Rendering ---

function clearCanvas() {
  // Dark background with subtle grid
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw subtle grid
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  for (let i = 0; i <= TILE_COUNT; i++) {
    ctx.beginPath();
    ctx.moveTo(i * TILE_SIZE, 0);
    ctx.lineTo(i * TILE_SIZE, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * TILE_SIZE);
    ctx.lineTo(canvas.width, i * TILE_SIZE);
    ctx.stroke();
  }
}

function drawSnake() {
  snake.forEach((segment, index) => {
    // Head is brighter
    if (index === 0) {
      ctx.fillStyle = '#4ade80'; // bright green
      ctx.shadowColor = '#4ade80';
      ctx.shadowBlur = 10;
    } else {
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#22c55e'; // green
    }
    
    // Draw rounded rect manually for style
    const x = segment.x * TILE_SIZE + 1;
    const y = segment.y * TILE_SIZE + 1;
    const w = TILE_SIZE - 2;
    const h = TILE_SIZE - 2;
    
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    
    // Eyes for head
    if (index === 0) {
      ctx.fillStyle = '#0f172a';
      let eyeOffsetX = 0, eyeOffsetY = 0;
      if (dx === 1) eyeOffsetX = 4;
      if (dx === -1) eyeOffsetX = -4;
      if (dy === 1) eyeOffsetY = 4;
      if (dy === -1) eyeOffsetY = -4;
      
      // Simple eyes
      ctx.beginPath();
      ctx.arc(x + w/2 + eyeOffsetX, y + h/2 + eyeOffsetY, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.shadowBlur = 0;
}

function drawFood() {
  const x = food.x * TILE_SIZE + TILE_SIZE / 2;
  const y = food.y * TILE_SIZE + TILE_SIZE / 2;
  
  // Glow
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 15;
  
  // Apple body
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(x, y, TILE_SIZE / 2 - 3, 0, Math.PI * 2);
  ctx.fill();
  
  // Leaf
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.ellipse(x, y - 6, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.shadowBlur = 0;
}

function drawGameOver() {
  gameRunning = false;
  overlayTitle.textContent = "Game Over";
  overlaySubtitle.textContent = `Final Score: ${score}`;
  restartBtn.textContent = "Feed Again";
  showOverlay();
}

function showOverlay() {
  overlay.classList.remove('opacity-0', 'pointer-events-none');
}

function hideOverlay() {
  overlay.classList.add('opacity-0', 'pointer-events-none');
}

// --- Game Loop ---

function gameLoop(currentTime) {
  if (!gameRunning) return;
  
  animationId = requestAnimationFrame(gameLoop);
  
  const deltaTime = currentTime - lastTime;
  if (deltaTime < GAME_SPEED) return;
  lastTime = currentTime;
  
  changingDirection = false;
  clearCanvas();
  advanceSnake();
  
  if (didGameEnd()) {
    drawFood(); // Keep food visible
    drawSnake(); // Keep snake visible
    drawGameOver();
    return;
  }
  
  drawFood();
  drawSnake();
}

// --- Input Handling ---

function changeDirection(newDx, newDy) {
  if (changingDirection) return;
  
  const goingUp = dy === -1;
  const goingDown = dy === 1;
  const goingRight = dx === 1;
  const goingLeft = dx === -1;
  
  if (newDx === -1 && !goingRight) { dx = -1; dy = 0; }
  if (newDx === 1 && !goingLeft) { dx = 1; dy = 0; }
  if (newDy === -1 && !goingDown) { dx = 0; dy = -1; }
  if (newDy === 1 && !goingUp) { dx = 0; dy = 1; }
  
  changingDirection = true;
  
  if (!gameStarted) {
    gameStarted = true;
    hideOverlay();
    lastTime = performance.now();
    gameLoop(lastTime);
  }
}

document.addEventListener('keydown', (e) => {
  const key = e.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) {
    e.preventDefault();
  }
  
  if (!gameRunning && (key.startsWith('Arrow') || ['w','a','s','d','W','A','S','D'].includes(key))) {
    resetGame();
    lastTime = performance.now();
    gameLoop(lastTime);
    return;
  }
  
  if (key === 'ArrowUp' || key === 'w' || key === 'W') changeDirection(0, -1);
  if (key === 'ArrowDown' || key === 's' || key === 'S') changeDirection(0, 1);
  if (key === 'ArrowLeft' || key === 'a' || key === 'A') changeDirection(-1, 0);
  if (key === 'ArrowRight' || key === 'd' || key === 'D') changeDirection(1, 0);
});

// Touch / Swipe Handling
let touchStartX = 0;
let touchStartY = 0;

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  touchStartX = e.changedTouches[0].screenX;
  touchStartY = e.changedTouches[0].screenY;
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  const touchEndX = e.changedTouches[0].screenX;
  const touchEndY = e.changedTouches[0].screenY;
  
  const diffX = touchEndX - touchStartX;
  const diffY = touchEndY - touchStartY;
  
  const absX = Math.abs(diffX);
  const absY = Math.abs(diffY);
  
  if (Math.max(absX, absY) < 10) return; // Tap, ignore
  
  if (!gameRunning) {
    resetGame();
    lastTime = performance.now();
    gameLoop(lastTime);
    return;
  }
  
  if (absX > absY) {
    changeDirection(diffX > 0 ? 1 : -1, 0);
  } else {
    changeDirection(0, diffY > 0 ? 1 : -1);
  }
}, { passive: false });

// Mobile D-Pad Buttons
const btnUp = document.getElementById('btnUp');
const btnDown = document.getElementById('btnDown');
const btnLeft = document.getElementById('btnLeft');
const btnRight = document.getElementById('btnRight');

function handleBtnClick(e, newDx, newDy) {
  e.preventDefault();
  if (!gameRunning) {
    resetGame();
    lastTime = performance.now();
    gameLoop(lastTime);
    return;
  }
  changeDirection(newDx, newDy);
}

btnUp.addEventListener('touchstart', (e) => handleBtnClick(e, 0, -1));
btnDown.addEventListener('touchstart', (e) => handleBtnClick(e, 0, 1));
btnLeft.addEventListener('touchstart', (e) => handleBtnClick(e, -1, 0));
btnRight.addEventListener('touchstart', (e) => handleBtnClick(e, 1, 0));

// Also support mouse clicks for desktop testing of mobile buttons
btnUp.addEventListener('mousedown', (e) => handleBtnClick(e, 0, -1));
btnDown.addEventListener('mousedown', (e) => handleBtnClick(e, 0, 1));
btnLeft.addEventListener('mousedown', (e) => handleBtnClick(e, -1, 0));
btnRight.addEventListener('mousedown', (e) => handleBtnClick(e, 1, 0));

// Restart Button
restartBtn.addEventListener('click', () => {
  resetGame();
  lastTime = performance.now();
  gameLoop(lastTime);
});

// --- Initialization ---

function init() {
  clearCanvas();
  drawFood();
  drawSnake();
  
  overlayTitle.textContent = "Ready?";
  overlaySubtitle.textContent = "Press any key or tap to start";
  restartBtn.textContent = "Start Game";
  showOverlay();
}

init();