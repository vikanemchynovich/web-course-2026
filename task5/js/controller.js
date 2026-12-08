import {
    PHASE,
    state,
    plural,
    resetForNewGame,
    addStepToSequence,
    setPhase,
    setLitPad,
    setShowIndex,
    incrementPlayerIndex,
    updateBest,
    toggleSound,
  } from './model.js';
  import {
    elements,
    getAudioContext,
    playPadTone,
    playErrorTone,
    render,
  } from './view.js';
  
  const PLAYER_FLASH_MS = 220;
  const BEFORE_SHOW_MS = 600;
  const AFTER_ROUND_MS = 750;
  
  const pendingTimers = new Map();   // id таймера → resolve его промиса
  
  /** Ждёт ms миллисекунд. Резолвится true, если дождались, и false, если таймер отменили. */
  function wait(ms) {
    return new Promise((resolve) => {
      const id = setTimeout(() => {
        pendingTimers.delete(id);
        resolve(true);
      }, ms);
      pendingTimers.set(id, resolve);
    });
  }
  
  /** Снимает все запланированные таймеры. Ожидающие их функции получают false и завершаются. */
  function cancelAllTimers() {
    pendingTimers.forEach((resolve, id) => {
      clearTimeout(id);
      resolve(false);
    });
    pendingTimers.clear();
  }
  
  function getLightDuration(level) {
    return Math.max(260, 520 - level * 18);   // сколько горит кнопка при показе, мс
  }
  
  function getGapDuration(level) {
    return Math.round(getLightDuration(level) * 0.5);   // пауза между вспышками, мс
  }
  
  /** «Старт»: если игра уже шла — останавливаем её полностью и начинаем заново */
  export function startGame() {
    cancelAllTimers();
    resetForNewGame();
    console.log(`%c▶ Игра ${state.gameNumber} началась`, 'font-weight: bold');
    nextRound();
  }
  
  /** Добавляет к последовательности один случайный шаг и показывает её целиком с начала */
  function nextRound() {
    addStepToSequence();
    console.log(`  Раунд ${state.sequence.length}: ${state.sequence.join(' ')}`);
    playSequence();
  }
  
  /** Очередь показа: шаги по одному, между ними — паузы на setTimeout. Во время показа ввод заблокирован. */
  async function playSequence() {
    const runId = state.runId;
    const level = state.sequence.length;
    const lightMs = getLightDuration(level);
    const gapMs = getGapDuration(level);
  
    setPhase(PHASE.SHOWING, 'Смотрите и запоминайте…');
    setShowIndex(-1);
    render();
  
    if (!(await wait(BEFORE_SHOW_MS)) || runId !== state.runId) return;
  
    for (let i = 0; i < state.sequence.length; i++) {
      const pad = state.sequence[i];
      setShowIndex(i);
      setLitPad(pad);
      playPadTone(pad, lightMs);
      render();
  
      if (!(await wait(lightMs)) || runId !== state.runId) return;
  
      setLitPad(null);
      render();
  
      if (!(await wait(gapMs)) || runId !== state.runId) return;
    }
  
    setShowIndex(-1);
    setPhase(PHASE.INPUT, `Ваш ход: повторите ${level} ${plural(level, ['шаг', 'шага', 'шагов'])}.`);
    render();
  }
  
  /** Нажатие игрока на сектор */
  export function handlePadPress(pad) {
    // Во время показа, паузы и после ошибки клики просто игнорируются
    if (state.phase !== PHASE.INPUT) return;
  
    const expected = state.sequence[state.playerIndex];
    flashPad(pad);
  
    if (pad !== expected) {
      gameOver(expected);
      return;
    }
  
    playPadTone(pad, PLAYER_FLASH_MS + 80);
    incrementPlayerIndex();
  
    if (state.playerIndex === state.sequence.length) {
      finishRound();
    } else {
      const left = state.sequence.length - state.playerIndex;
      setPhase(PHASE.INPUT, `Верно! Осталось ${left} ${plural(left, ['шаг', 'шага', 'шагов'])}.`);
      render();
    }
  }
  
  /** Раунд пройден: короткая пауза — и следующий, на шаг длиннее */
  async function finishRound() {
    const runId = state.runId;
    setPhase(PHASE.PAUSE, 'Отлично! Следующий раунд…');
    render();
  
    if (!(await wait(AFTER_ROUND_MS)) || runId !== state.runId) return;
    nextRound();
  }
  
  /** Ошибка: останавливаем все таймеры, показываем счёт и правильную кнопку */
  async function gameOver(expectedPad) {
    cancelAllTimers();
    state.runId++;
    const runId = state.runId;
  
    const level = state.sequence.length;
    updateBest();
    setLitPad(null);
    setPhase(PHASE.OVER, `Вы дошли до уровня ${level}`);
    playErrorTone();
    render();
  
    console.log(`■ Игра ${state.gameNumber} окончена на уровне ${level}. Активных таймеров после остановки: ${pendingTimers.size}`);
  
    // Дважды мигаем правильной кнопкой — эти таймеры тоже учтены и снимутся при новом «Старт»
    for (let i = 0; i < 2; i++) {
      if (!(await wait(260)) || runId !== state.runId) return;
      setLitPad(expectedPad);
      render();
      if (!(await wait(260)) || runId !== state.runId) return;
      setLitPad(null);
      render();
    }
  }
  
  /** Короткая вспышка сектора при нажатии игрока */
  async function flashPad(pad) {
    setLitPad(pad);
    render();
    await wait(PLAYER_FLASH_MS);
    // Гасим, только если за это время не загорелся другой сектор
    if (state.litPad === pad && state.phase !== PHASE.SHOWING) {
      setLitPad(null);
      render();
    }
  }
  
  export function bindEvents() {
    elements.start.addEventListener('click', () => {
      getAudioContext();   // браузеры разрешают звук только после действия пользователя
      startGame();
    });
  
    // Делегирование: один обработчик на всё поле
    elements.board.addEventListener('click', (event) => {
      const pad = event.target.closest('.pad');
      if (!pad) return;
      handlePadPress(Number(pad.dataset.pad));
    });
  
    elements.soundToggle.addEventListener('click', () => {
      toggleSound();
      render();
    });
  }