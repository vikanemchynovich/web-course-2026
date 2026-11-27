'use strict';

export const DIGITS_COUNT = 4;

/**
 * @typedef {{ id: number, guess: string, bulls: number, cows: number }} Attempt
 * @typedef {{ type: 'error' | 'win', text: string }} GameMessage
 */

export function generateSecret(length = DIGITS_COUNT) {
  const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  return digits.slice(0, length).join('');
}

export function plural(n, [one, few, many]) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function validateGuess(rawValue) {
  const value = rawValue.trim();

  if (value === '') {
    return { ok: false, error: `Введите ${DIGITS_COUNT} цифры.` };
  }
  if (!/^[0-9]+$/.test(value)) {
    return {
      ok: false,
      error: 'Можно вводить только цифры: без букв, пробелов и других знаков.',
    };
  }
  if (value.length !== DIGITS_COUNT) {
    return {
      ok: false,
      error: `Нужно ровно ${DIGITS_COUNT} цифры, а введено ${value.length} ${plural(value.length, ['цифра', 'цифры', 'цифр'])}.`,
    };
  }

  const repeated = [...value].find((digit, index) => value.indexOf(digit) !== index);
  if (repeated !== undefined) {
    return {
      ok: false,
      error: `Цифры не должны повторяться, а «${repeated}» встречается больше одного раза.`,
    };
  }

  return { ok: true, value };
}

export function countBullsAndCows(secret, guess) {
  let bulls = 0;
  let cows = 0;

  [...guess].forEach((digit, index) => {
    if (digit === secret[index]) {
      bulls++;
    } else if (secret.includes(digit)) {
      cows++;
    }
  });

  return { bulls, cows };
}

export class GameModel {
  constructor() {
    this.secret = '';
    /** @type {Attempt[]} */
    this.attempts = [];
    this.isWon = false;
    this.isPeeking = false;
    /** @type {GameMessage | null} */
    this.message = null;
    this.nextAttemptId = 1;
    /** @type {number | null} */
    this.lastAttemptId = null;
  }

  startNewGame() {
    this.secret = generateSecret();
    this.attempts = [];
    this.isWon = false;
    this.isPeeking = false;
    this.message = null;
    this.nextAttemptId = 1;
    this.lastAttemptId = null;
  }

  /**
   * @param {string} rawValue
   * @returns {boolean}
   */
  makeGuess(rawValue) {
    if (this.isWon) return false;

    const validation = validateGuess(rawValue);
    if (!validation.ok) {
      this.message = { type: 'error', text: validation.error };
      return false;
    }

    const guess = validation.value;
    const { bulls, cows } = countBullsAndCows(this.secret, guess);
    const attempt = { id: this.nextAttemptId++, guess, bulls, cows };

    this.attempts.push(attempt);
    this.lastAttemptId = attempt.id;
    this.message = null;

    if (bulls === DIGITS_COUNT) {
      this.isWon = true;
      this.isPeeking = false;
      const n = this.attempts.length;
      this.message = {
        type: 'win',
        text: `Победа! Угадано за ${n} ${plural(n, ['попытку', 'попытки', 'попыток'])}`,
      };
    }

    return true;
  }

  togglePeek() {
    if (this.isWon) return;
    this.isPeeking = !this.isPeeking;
  }

  clearErrorMessage() {
    if (this.message && this.message.type === 'error') {
      this.message = null;
      return true;
    }
    return false;
  }

  consumeLastAttemptId() {
    const id = this.lastAttemptId;
    this.lastAttemptId = null;
    return id;
  }

  getSnapshot() {
    return {
      secret: this.secret,
      attempts: this.attempts,
      isWon: this.isWon,
      isPeeking: this.isPeeking,
      message: this.message,
      lastAttemptId: this.consumeLastAttemptId(),
    };
  }
}