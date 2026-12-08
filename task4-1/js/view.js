'use strict';

import { DIGITS_COUNT, plural } from './model.js';

const CONFETTI_COLORS = ['#FFE600', '#3DF5E0', '#FF9AD5', '#B7FF5C', '#FF2E93', '#FF8A00'];

function formatResult(bulls, cows) {
  return `${bulls} ${plural(bulls, ['бык', 'быка', 'быков'])}, ${cows} ${plural(cows, ['корова', 'коровы', 'коров'])}`;
}

export class GameView {
  constructor() {
    this.elements = {
      secret: document.getElementById('secret'),
      counter: document.getElementById('counter'),
      newGame: document.getElementById('new-game'),
      peek: document.getElementById('peek'),
      form: document.getElementById('guess-form'),
      input: document.getElementById('guess-input'),
      check: document.getElementById('check'),
      message: document.getElementById('message'),
      history: document.getElementById('history'),
      historyEmpty: document.getElementById('history-empty'),
      confetti: document.getElementById('confetti'),
    };
    this.confettiTimer = null;
  }

  createDigitTile(digit, extraClass) {
    const tile = document.createElement('span');
    tile.className = `tile ${extraClass}`;
    tile.textContent = digit;
    return tile;
  }

  createPegs(bulls, cows) {
    const pegs = document.createElement('span');
    pegs.className = 'pegs';
    pegs.setAttribute('aria-hidden', 'true');

    const kinds = Array.from({ length: DIGITS_COUNT }, (_, i) =>
      i < bulls ? 'bull' : i < bulls + cows ? 'cow' : 'miss'
    );
    kinds.forEach((kind) => {
      const peg = document.createElement('span');
      peg.className = `peg peg--${kind}`;
      pegs.append(peg);
    });
    return pegs;
  }

  createAttemptElement(attempt, isNew) {
    const item = document.createElement('li');
    item.className = 'attempt';
    if (attempt.bulls === DIGITS_COUNT) item.classList.add('attempt--win');
    if (isNew) item.classList.add('is-new');

    const number = document.createElement('span');
    number.className = 'attempt__number';
    number.textContent = `#${attempt.id}`;

    const digits = document.createElement('span');
    digits.className = 'attempt__digits';
    digits.append(...[...attempt.guess].map((digit) => this.createDigitTile(digit, 'tile--small')));

    const arrow = document.createElement('span');
    arrow.className = 'attempt__arrow';
    arrow.textContent = ' → ';

    const result = document.createElement('span');
    result.className = 'attempt__result';
    result.textContent = formatResult(attempt.bulls, attempt.cows);

    const outcome = document.createElement('span');
    outcome.className = 'attempt__outcome';
    outcome.append(arrow, result);

    item.append(number, ' ', digits, outcome, this.createPegs(attempt.bulls, attempt.cows));
    return item;
  }

  render(snapshot) {
    const { secret, attempts, isWon, isPeeking, message, lastAttemptId } = snapshot;
    const isRevealed = isWon || isPeeking;

    this.elements.secret.replaceChildren(
      ...[...secret].map((digit) =>
        this.createDigitTile(isRevealed ? digit : '?', isRevealed ? 'tile--open' : 'tile--hidden')
      )
    );
    this.elements.secret.classList.toggle('is-won', isWon);
    this.elements.secret.classList.toggle('is-peeking', isPeeking);
    this.elements.secret.setAttribute(
      'aria-label',
      isRevealed ? `Загаданное число: ${secret}` : 'Загаданное число скрыто'
    );

    this.elements.counter.textContent = `Попыток: ${attempts.length}`;

    const rows = attempts
      .slice()
      .reverse()
      .map((attempt) => this.createAttemptElement(attempt, attempt.id === lastAttemptId));
    this.elements.history.replaceChildren(...rows);
    this.elements.historyEmpty.hidden = attempts.length > 0;

    this.elements.message.textContent = message ? message.text : '';
    this.elements.message.className = message ? `message message--${message.type}` : 'message';

    this.elements.input.disabled = isWon;
    this.elements.input.placeholder = isWon ? '' : '1234';
    this.elements.check.disabled = isWon;
    this.elements.input.classList.toggle('is-invalid', message !== null && message.type === 'error');
    this.elements.form.classList.toggle('is-locked', isWon);

    this.elements.peek.textContent = isPeeking ? 'Спрятать число' : 'Подсмотреть';
    this.elements.peek.setAttribute('aria-pressed', String(isPeeking));
    this.elements.peek.disabled = isWon;
  }

  getGuessInputValue() {
    return this.elements.input.value;
  }

  clearGuessInput() {
    this.elements.input.value = '';
  }

  focusInput() {
    this.elements.input.focus();
  }

  focusNewGameButton() {
    this.elements.newGame.focus();
  }

  shakeInput() {
    this.elements.input.classList.remove('shake');
    void this.elements.input.offsetWidth;
    this.elements.input.classList.add('shake');
  }

  launchConfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.clearConfetti();

    const pieces = Array.from({ length: 70 }, () => {
      const piece = document.createElement('span');
      piece.className = 'confetti__piece';
      piece.style.setProperty('--x', `${Math.random() * 100}vw`);
      piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 30}vw`);
      piece.style.setProperty('--delay', `${Math.random() * 0.6}s`);
      piece.style.setProperty('--duration', `${2.2 + Math.random() * 1.6}s`);
      piece.style.setProperty('--spin', `${(Math.random() - 0.5) * 1440}deg`);
      piece.style.setProperty(
        '--color',
        CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)]
      );
      if (Math.random() < 0.35) piece.classList.add('confetti__piece--round');
      return piece;
    });

    this.elements.confetti.append(...pieces);
    this.confettiTimer = setTimeout(() => this.clearConfetti(), 4500);
  }

  clearConfetti() {
    clearTimeout(this.confettiTimer);
    this.elements.confetti.replaceChildren();
  }
}