import {
    KEY_TO_DIRECTION,
    MOVE_INTERVAL,
    queueDirection,
    resetGameState,
    setStatus,
    state,
    stepSimulation,
  } from './model.js';
  import {
    draw,
    renderInterface,
    renderScoreIfChanged,
    ui,
  } from './view.js';
  
  let lastMoveTime = null;   // время последнего шага змейки (из requestAnimationFrame)
  let animationFrameId = null;
  
  function resetGame() {
    resetGameState();
    lastMoveTime = null;
  }
  
  export function startGame() {
    if (state.isGameOver) resetGame();
    setStatus('running');
    lastMoveTime = null;
    startLoop();
    renderInterface();
  }
  
  export function restartGame() {
    resetGame();
    startGame();
  }
  
  export function togglePause() {
    if (state.status === 'running') {
      setStatus('paused');
      stopLoop();
      draw(performance.now());
    } else if (state.status === 'paused') {
      startGame();
      return;
    }
    renderInterface();
  }
  
  export function handleDirectionInput(direction) {
    if (state.status === 'ready' || state.status === 'paused') {
      queueDirection(direction);
      startGame();
    } else if (state.status === 'running') {
      queueDirection(direction);
    }
  }
  
  /**
   * Игровой цикл: requestAnimationFrame + расчёт прошедшего времени.
   * Кадры могут идти 30, 60 или 144 раза в секунду, а змейка всё равно
   * шагает строго раз в MOVE_INTERVAL мс.
   */
  function gameLoop(currentTime) {
    if (lastMoveTime === null) {
      lastMoveTime = currentTime;
    }
  
    // После долгой паузы кадров (вкладка была в фоне) не «догоняем» сотни шагов разом
    if (currentTime - lastMoveTime > MOVE_INTERVAL * 5) {
      lastMoveTime = currentTime - MOVE_INTERVAL;
    }
  
    // Столько шагов, сколько интервалов прошло: на медленном устройстве может быть 2 шага за кадр, на быстром — 0
    while (state.status === 'running' && currentTime - lastMoveTime >= MOVE_INTERVAL) {
      stepSimulation();
      lastMoveTime += MOVE_INTERVAL;
    }
  
    draw(currentTime);
    renderScoreIfChanged();
  
    if (state.status === 'running') {
      animationFrameId = requestAnimationFrame(gameLoop);
    } else {
      animationFrameId = null;
      renderInterface();   // игра закончилась внутри stepSimulation() — показываем окно «Игра окончена»
    }
  }
  
  function startLoop() {
    if (animationFrameId !== null) return;   // цикл уже идёт — второй не запускаем
    animationFrameId = requestAnimationFrame(gameLoop);
  }
  
  function stopLoop() {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  }
  
  function handleKeyDown(event) {
    const direction = KEY_TO_DIRECTION[event.code];
  
    if (direction) {
      event.preventDefault();   // стрелки не прокручивают страницу
      if (!state.isGameOver) handleDirectionInput(direction);
      return;
    }
  
    if (event.code === 'Space' || event.code === 'KeyP') {
      event.preventDefault();
      if (state.isGameOver) restartGame();
      else if (state.status === 'ready') startGame();
      else togglePause();
      return;
    }
  
    if (event.code === 'Enter' && state.isGameOver) {
      event.preventDefault();
      restartGame();
    }
  }
  
  function handleOverlayButton() {
    if (state.isGameOver) restartGame();
    else startGame();
  }
  
  function handleDpadClick(event) {
    const button = event.target.closest('[data-direction]');
    if (!button || state.isGameOver) return;
    handleDirectionInput(button.dataset.direction);
  }
  
  export function bindEvents() {
    document.addEventListener('keydown', handleKeyDown);
    ui.overlayButton.addEventListener('click', handleOverlayButton);
    ui.pause.addEventListener('click', togglePause);
    ui.dpad.addEventListener('click', handleDpadClick);
  }