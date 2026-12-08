import {
    BOARD_SIZE,
    CELL_SIZE,
    COLORS,
    DIRECTIONS,
    GRID_SIZE,
    state,
  } from './model.js';
  
  const BODY_INSET = 3;   // отступ сегмента тела от края клетки
  const SHADOW_OFFSET = 3;
  
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  
  export const ui = {
    score: document.getElementById('score'),
    best: document.getElementById('best'),
    pause: document.getElementById('pause'),
    overlay: document.getElementById('overlay'),
    overlayTitle: document.getElementById('overlay-title'),
    overlayText: document.getElementById('overlay-text'),
    overlayButton: document.getElementById('overlay-button'),
    dpad: document.querySelector('.dpad'),
  };
  
  let lastShownScore = 0;
  
  /** Чёткая картинка на экранах высокой плотности: логический размер 480×480, буфер — ×devicePixelRatio */
  export function setupCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = BOARD_SIZE * ratio;
    canvas.height = BOARD_SIZE * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  
  function drawBoard() {
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? COLORS.cellA : COLORS.cellB;
        ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
      }
    }
    ctx.fillStyle = COLORS.dot;
    for (let y = 1; y < GRID_SIZE; y++) {
      for (let x = 1; x < GRID_SIZE; x++) {
        ctx.beginPath();
        ctx.arc(x * CELL_SIZE, y * CELL_SIZE, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  
  function roundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }
  
  /** Цвет сегмента: от лаймового у головы к бирюзовому у хвоста */
  function getSegmentColor(index, length) {
    if (state.isGameOver && state.status === 'over') return COLORS.dead;
    const t = length > 1 ? index / (length - 1) : 0;
    const [r, g, b] = COLORS.bodyFrom.map((from, i) => Math.round(from + (COLORS.bodyTo[i] - from) * t));
    return `rgb(${r}, ${g}, ${b})`;
  }
  
  /**
   * Часть тела: скруглённый квадрат в своей клетке и «перемычка» к соседнему сегменту,
   * чтобы змейка выглядела сплошной, а не пунктиром. offset — сдвиг для жёсткой тени.
   */
  function drawBodyPart(cell, towardCell, offset) {
    const size = CELL_SIZE - BODY_INSET * 2;
    roundedRect(cell.x * CELL_SIZE + BODY_INSET + offset, cell.y * CELL_SIZE + BODY_INSET + offset, size, size, 7);
    ctx.fill();
  
    if (!towardCell) return;
    const dx = towardCell.x - cell.x;
    const dy = towardCell.y - cell.y;
    const bridgeX = Math.min(cell.x, towardCell.x) * CELL_SIZE + CELL_SIZE / 2 + offset - (dx === 0 ? size / 2 : 0);
    const bridgeY = Math.min(cell.y, towardCell.y) * CELL_SIZE + CELL_SIZE / 2 + offset - (dy === 0 ? size / 2 : 0);
    ctx.fillRect(bridgeX, bridgeY, dx !== 0 ? CELL_SIZE : size, dy !== 0 ? CELL_SIZE : size);
  }
  
  /** Голова — «наклейка» с обводкой и жёсткой тенью */
  function drawHead(head, fill) {
    const inset = 1.5;
    const size = CELL_SIZE - inset * 2;
    const x = head.x * CELL_SIZE + inset;
    const y = head.y * CELL_SIZE + inset;
  
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    roundedRect(x + SHADOW_OFFSET, y + SHADOW_OFFSET, size, size, 8);
    ctx.fill();
  
    roundedRect(x, y, size, size, 8);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();
  }
  
  function drawEyes(head) {
    const step = DIRECTIONS[state.direction];
    const centerX = head.x * CELL_SIZE + CELL_SIZE / 2;
    const centerY = head.y * CELL_SIZE + CELL_SIZE / 2;
    // Глаза сдвинуты вперёд по направлению движения и разнесены поперёк него
    const forward = 3.5;
    const side = 4.5;
    const eyes = [
      { x: centerX + step.x * forward - step.y * side, y: centerY + step.y * forward + step.x * side },
      { x: centerX + step.x * forward + step.y * side, y: centerY + step.y * forward - step.x * side },
    ];
  
    eyes.forEach((eye) => {
      if (state.status === 'over') {
        // Крестики вместо глаз после столкновения
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(eye.x - 2.5, eye.y - 2.5);
        ctx.lineTo(eye.x + 2.5, eye.y + 2.5);
        ctx.moveTo(eye.x + 2.5, eye.y - 2.5);
        ctx.lineTo(eye.x - 2.5, eye.y + 2.5);
        ctx.stroke();
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(eye.x, eye.y, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = COLORS.ink;
      ctx.stroke();
      ctx.fillStyle = COLORS.ink;
      ctx.beginPath();
      ctx.arc(eye.x + step.x * 1.2, eye.y + step.y * 1.2, 1.7, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  
  function drawSnake() {
    const { snake } = state;
  
    // 1) Общая жёсткая тень всего тела
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    for (let i = snake.length - 1; i >= 1; i--) {
      drawBodyPart(snake[i], snake[i - 1], SHADOW_OFFSET);
    }
  
    // 2) Тело с хвоста к голове: цвет плавно меняется от бирюзового к лаймовому
    for (let i = snake.length - 1; i >= 1; i--) {
      ctx.fillStyle = getSegmentColor(i, snake.length);
      drawBodyPart(snake[i], snake[i - 1], 0);
    }
  
    // 3) Голова поверх тела
    const head = snake[0];
    drawHead(head, state.status === 'over' ? '#FF6B6B' : COLORS.head);
    drawEyes(head);
  }
  
  /** Яблоко слегка «дышит» — масштаб зависит только от времени кадра, состояние не меняется */
  function drawApple(time) {
    if (!state.apple) return;
    const pulse = state.status === 'running' ? 1 + Math.sin(time / 180) * 0.06 : 1;
    const centerX = state.apple.x * CELL_SIZE + CELL_SIZE / 2;
    const centerY = state.apple.y * CELL_SIZE + CELL_SIZE / 2 + 1;
    const radius = (CELL_SIZE / 2 - 1.5) * pulse;
  
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.arc(centerX + 2, centerY + 2, radius, 0, Math.PI * 2);
    ctx.fill();
  
    ctx.fillStyle = COLORS.apple;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();
  
    // Блик
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(centerX - radius * 0.35, centerY - radius * 0.35, radius * 0.22, radius * 0.14, -0.7, 0, Math.PI * 2);
    ctx.fill();
  
    // Листик
    ctx.fillStyle = COLORS.leaf;
    ctx.beginPath();
    ctx.ellipse(centerX + 3, centerY - radius - 1, 4.5, 2.4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  
  export function draw(time = 0) {
    ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);
    drawBoard();
    drawApple(time);
    drawSnake();
  }
  
  function getOverlayContent() {
    switch (state.status) {
      case 'ready':
        return { title: 'Готовы?', text: 'Управление — стрелками или кнопками под полем.', button: 'Начать игру' };
      case 'paused':
        return { title: 'Пауза', text: `Счёт: ${state.score}`, button: 'Продолжить' };
      case 'over':
        return { title: 'Игра окончена', text: `Ваш счёт: ${state.score}`, button: 'Начать заново' };
      case 'won':
        return { title: 'Победа!', text: `Змейка заняла всё поле. Счёт: ${state.score}`, button: 'Начать заново' };
      default:
        return null;
    }
  }
  
  export function renderInterface() {
    lastShownScore = state.score;
    ui.score.textContent = String(state.score);
    ui.best.textContent = String(state.best);
  
    ui.pause.textContent = state.status === 'paused' ? 'Продолжить' : 'Пауза';
    ui.pause.disabled = state.status !== 'running' && state.status !== 'paused';
  
    const content = getOverlayContent();
    const wasHidden = ui.overlay.hidden;
    ui.overlay.hidden = content === null;
    ui.overlay.classList.toggle('overlay--over', state.status === 'over');
    ui.overlay.classList.toggle('overlay--won', state.status === 'won');
  
    if (content) {
      ui.overlayTitle.textContent = content.title;
      ui.overlayText.textContent = content.text;
      ui.overlayButton.textContent = content.button;
      if (wasHidden && state.isGameOver) {
        ui.overlayButton.focus();
      }
    }
  }
  
  export function renderScoreIfChanged() {
    if (state.score === lastShownScore) return;
    lastShownScore = state.score;
    ui.score.textContent = String(state.score);
    ui.best.textContent = String(state.best);
    ui.score.parentElement.classList.remove('is-bumped');
    void ui.score.parentElement.offsetWidth;
    ui.score.parentElement.classList.add('is-bumped');
  }