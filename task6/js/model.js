export const GRID_SIZE = 20;          
export const CELL_SIZE = 24;          
export const BOARD_SIZE = GRID_SIZE * CELL_SIZE;
export const MOVE_INTERVAL = 140;     
export const MAX_QUEUED_TURNS = 2;    

export const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

export const KEY_TO_DIRECTION = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};

export const COLORS = {
  ink: '#1A0B2E',
  cellA: '#211037',
  cellB: '#1D0D32',
  dot: 'rgba(255, 255, 255, 0.07)',
  head: '#FFE600',
  bodyFrom: [183, 255, 92],   
  bodyTo: [61, 245, 224],    
  apple: '#FF2E93',
  leaf: '#B7FF5C',
  dead: '#8A8197',
};

export const state = {
  snake: [],
  direction: 'right',
  directionQueue: [],
  apple: null,
  score: 0,
  best: 0,
  status: 'ready',
  isGameOver: false,
};

export function createInitialSnake() {         
  const y = Math.floor(GRID_SIZE / 2);
  const headX = Math.floor(GRID_SIZE / 2);
  return [
    { x: headX, y },
    { x: headX - 1, y },
    { x: headX - 2, y },
  ];
}

export function resetGameState() {
  state.snake = createInitialSnake();
  state.direction = 'right';
  state.directionQueue = [];
  state.score = 0;
  state.status = 'ready';
  state.isGameOver = false;
  state.apple = spawnApple(state.snake);
}

export function isSameCell(a, b) {
  return a.x === b.x && a.y === b.y;
}

export function spawnApple(snake) {
  const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
  const freeCells = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!occupied.has(`${x},${y}`)) freeCells.push({ x, y });
    }
  }
  if (freeCells.length === 0) return null;
  return freeCells[Math.floor(Math.random() * freeCells.length)];
}

export function isOppositeDirection(a, b) {
  return OPPOSITE[a] === b;
}


export function queueDirection(newDirection) {
  const lastPlanned = state.directionQueue.length > 0
    ? state.directionQueue[state.directionQueue.length - 1]
    : state.direction;

  if (newDirection === lastPlanned || isOppositeDirection(newDirection, lastPlanned)) return;
  if (state.directionQueue.length >= MAX_QUEUED_TURNS) return;
  state.directionQueue.push(newDirection);
}

export function applyQueuedDirection() {
  if (state.directionQueue.length > 0) {
    state.direction = state.directionQueue.shift();
  }
}

export function getNextHead() {
  const head = state.snake[0];
  const step = DIRECTIONS[state.direction];
  return { x: head.x + step.x, y: head.y + step.y };
}

export function isOutsideBoard(cell) {
  return cell.x < 0 || cell.y < 0 || cell.x >= GRID_SIZE || cell.y >= GRID_SIZE;
}


export function checkCollision(nextHead, willGrow) {
  if (isOutsideBoard(nextHead)) return true;
  const body = willGrow ? state.snake : state.snake.slice(0, -1);
  return body.some((segment) => isSameCell(segment, nextHead));
}

export function moveSnake(nextHead, willGrow) {
  state.snake.unshift(nextHead);
  if (!willGrow) {
    state.snake.pop();
  }
}

export function eatApple() {
  state.score++;
  state.best = Math.max(state.best, state.score);
  state.apple = spawnApple(state.snake);
  if (state.apple === null) {
    endGame('won');   
  }
}

export function endGame(status = 'over') {
  state.status = status;
  state.isGameOver = true;
  state.best = Math.max(state.best, state.score);
}

export function setStatus(status) {
  state.status = status;
}

export function stepSimulation() {
  if (state.status !== 'running') return;

  applyQueuedDirection();
  const nextHead = getNextHead();
  const willGrow = state.apple !== null && isSameCell(nextHead, state.apple);

  if (checkCollision(nextHead, willGrow)) {
    endGame('over');
    return;
  }

  moveSnake(nextHead, willGrow);
  if (willGrow) {
    eatApple();
  }
}