import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { DIGITS_COUNT, GameModel, countBullsAndCows, generateSecret, plural, validateGuess } from './model.js'

afterEach(() => {
  jest.restoreAllMocks()
})

describe('countBullsAndCows — подсчёт быков и коров', () => {
  it('обычный случай: пример из правил — загадано 4271, введено 1234 → 1 бык, 2 коровы', () => {
    // 2 стоит на своём месте (бык); 1 и 4 есть в числе, но не на своих местах (коровы)
    expect(countBullsAndCows('4271', '1234')).toEqual({ bulls: 1, cows: 2 })
  })

  it('краевой случай: полное совпадение → 4 быка, 0 коров', () => {
    expect(countBullsAndCows('4271', '4271')).toEqual({ bulls: 4, cows: 0 })
  })

  it('краевой случай: все цифры угаданы, но ни одна не на своём месте → 0 быков, 4 коровы', () => {
    expect(countBullsAndCows('1234', '4321')).toEqual({ bulls: 0, cows: 4 })
  })

  it('нет совпадений: ни одной общей цифры → 0 быков, 0 коров', () => {
    expect(countBullsAndCows('1234', '5678')).toEqual({ bulls: 0, cows: 0 })
  })

  it('ноль считается обычной цифрой, в том числе на первом месте', () => {
    expect(countBullsAndCows('0123', '0321')).toEqual({ bulls: 2, cows: 2 })
    expect(countBullsAndCows('0123', '5670')).toEqual({ bulls: 0, cows: 1 })
  })

  it.each([
    ['1234', '1243', 2, 2],
    ['1234', '1567', 1, 0],
    ['1234', '5671', 0, 1],
    ['9876', '9875', 3, 0],
    ['5813', '3518', 1, 3],
  ])('загадано %s, введено %s → быков: %i, коров: %i', (secret, guess, bulls, cows) => {
    expect(countBullsAndCows(secret, guess)).toEqual({ bulls, cows })
  })

  it('быков + коров никогда не больше 4, и порядок аргументов не важен для суммы', () => {
    const { bulls, cows } = countBullsAndCows('5813', '3518')
    const reversed = countBullsAndCows('3518', '5813')
    expect(bulls + cows).toBeLessThanOrEqual(DIGITS_COUNT)
    expect(reversed.bulls + reversed.cows).toBe(bulls + cows)
  })
})

describe('validateGuess — проверка ввода игрока (некорректные данные)', () => {
  it('правильная попытка проходит; пробелы по краям обрезаются', () => {
    expect(validateGuess('1234')).toEqual({ ok: true, value: '1234' })
    expect(validateGuess('  0987 ')).toEqual({ ok: true, value: '0987' })
  })

  it('пустой ввод (или одни пробелы) → «Введите 4 цифры.»', () => {
    expect(validateGuess('')).toEqual({ ok: false, error: 'Введите 4 цифры.' })
    expect(validateGuess('    ')).toEqual({ ok: false, error: 'Введите 4 цифры.' })
  })

  it.each([
    ['буквы', '12a4'],
    ['пробел внутри', '12 34'],
    ['минус', '-123'],
    ['дробь', '12.3'],
    ['арабские цифры другого алфавита', '١٢٣٤'],
  ])('не только цифры (%s) → ошибка про цифры', (_name, value) => {
    const result = validateGuess(value)
    expect(result.ok).toBe(false)
    expect(result.error).toBe('Можно вводить только цифры: без букв, пробелов и других знаков.')
  })

  it('неправильная длина → ошибка с числом введённых цифр и верным склонением', () => {
    expect(validateGuess('123').error).toBe('Нужно ровно 4 цифры, а введено 3 цифры.')
    expect(validateGuess('1').error).toBe('Нужно ровно 4 цифры, а введено 1 цифра.')
    expect(validateGuess('12345').error).toBe('Нужно ровно 4 цифры, а введено 5 цифр.')
  })

  it('повторяющиеся цифры → ошибка с указанием повторившейся цифры', () => {
    expect(validateGuess('1123')).toEqual({
      ok: false,
      error: 'Цифры не должны повторяться, а «1» встречается больше одного раза.',
    })
    expect(validateGuess('1233').error).toContain('«3»')
  })
})

describe('generateSecret — загаданное число', () => {
  it('4 разные цифры, только 0–9', () => {
    // проверяем много раз: число случайное
    for (let i = 0; i < 200; i++) {
      const secret = generateSecret()
      expect(secret).toMatch(/^\d{4}$/)
      expect(new Set(secret).size).toBe(DIGITS_COUNT)
    }
  })

  it('первой может оказаться любая цифра, в том числе ноль', () => {
    // За 1000 игр каждая из 10 цифр хоть раз окажется первой: шанс, что какая-то не выпадет ни разу, ≈ 10⁻⁴⁵
    const firstDigits = new Set(Array.from({ length: 1000 }, () => generateSecret()[0]))
    expect([...firstDigits].sort().join('')).toBe('0123456789')
  })

  it('число берётся из Math.random(): одинаковые «случайные» значения дают одинаковое число', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.5)
    expect(generateSecret()).toBe(generateSecret())
  })

  it('длину можно задать параметром', () => {
    expect(generateSecret(6)).toMatch(/^\d{6}$/)
    expect(new Set(generateSecret(10)).size).toBe(10)
  })
})

describe('plural — склонение после числа', () => {
  const bulls = ['бык', 'быка', 'быков']

  it.each([
    [0, 'быков'],
    [1, 'бык'],
    [2, 'быка'],
    [4, 'быка'],
    [5, 'быков'],
    [11, 'быков'],
    [12, 'быков'],
    [14, 'быков'],
    [21, 'бык'],
    [22, 'быка'],
    [111, 'быков'],
  ])('%i → %s', (n, word) => {
    expect(plural(n, bulls)).toBe(word)
  })
})

describe('GameModel — ход игры', () => {
  /** Новая игра с известным загаданным числом */
  function gameWithSecret(secret) {
    const game = new GameModel()
    game.startNewGame()
    game.secret = secret
    return game
  }

  it('правильная попытка попадает в историю с подсчётом быков и коров', () => {
    const game = gameWithSecret('4271')
    expect(game.makeGuess('1234')).toBe(true)
    expect(game.attempts).toEqual([{ id: 1, guess: '1234', bulls: 1, cows: 2 }])
    expect(game.isWon).toBe(false)
    expect(game.message).toBeNull()
  })

  it('неправильная попытка не попадает в историю, а даёт сообщение об ошибке', () => {
    const game = gameWithSecret('4271')
    expect(game.makeGuess('12a4')).toBe(false)
    expect(game.attempts).toEqual([])
    expect(game.message).toEqual({ type: 'error', text: expect.stringContaining('только цифры') })

    // ошибка убирается, когда игрок начинает исправлять ввод
    expect(game.clearErrorMessage()).toBe(true)
    expect(game.message).toBeNull()
    expect(game.clearErrorMessage()).toBe(false)
  })

  it('3 быка — ещё не победа: игра продолжается', () => {
    const game = gameWithSecret('4271')
    game.makeGuess('4273')
    expect(game.attempts[0]).toMatchObject({ bulls: 3, cows: 0 })
    expect(game.isWon).toBe(false)
    expect(game.message).toBeNull()
    expect(game.makeGuess('5678')).toBe(true) // следующие попытки принимаются
  })

  it('4 быка — победа: сообщение с числом попыток, дальше попытки не принимаются', () => {
    const game = gameWithSecret('4271')
    game.makeGuess('1234')
    game.makeGuess('4271')

    expect(game.isWon).toBe(true)
    expect(game.message).toEqual({ type: 'win', text: 'Победа! Угадано за 2 попытки' })
    expect(game.makeGuess('5678')).toBe(false)
    expect(game.attempts).toHaveLength(2)
  })

  it('победа с первой попытки — «за 1 попытку»', () => {
    const game = gameWithSecret('0123')
    game.makeGuess('0123')
    expect(game.message.text).toBe('Победа! Угадано за 1 попытку')
  })

  it('«Подсмотреть» переключается, но после победы — нет', () => {
    const game = gameWithSecret('4271')
    game.togglePeek()
    expect(game.isPeeking).toBe(true)
    game.makeGuess('4271') // победа закрывает подсматривание
    expect(game.isPeeking).toBe(false)
    game.togglePeek()
    expect(game.isPeeking).toBe(false)
  })

  it('новая игра сбрасывает историю, победу и сообщение и загадывает новое число', () => {
    const game = gameWithSecret('4271')
    game.makeGuess('4271')
    game.startNewGame()
    expect(game.attempts).toEqual([])
    expect(game.isWon).toBe(false)
    expect(game.message).toBeNull()
    expect(game.secret).toMatch(/^\d{4}$/)
  })

  it('getSnapshot отдаёт id последней попытки только один раз (для анимации новой строки)', () => {
    const game = gameWithSecret('4271')
    game.makeGuess('1234')
    expect(game.getSnapshot().lastAttemptId).toBe(1)
    expect(game.getSnapshot().lastAttemptId).toBeNull()
  })
})
