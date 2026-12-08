export const PADS_COUNT = 4;

export const PHASE = {
  IDLE: 'idle',         
  SHOWING: 'showing',   
  INPUT: 'input',      
  PAUSE: 'pause',       
  OVER: 'over',         
};

export const state = {
  phase: PHASE.IDLE,
  sequence: [],         
  playerIndex: 0,       
  showIndex: -1,        
  litPad: null,         
  best: 0,
  gameNumber: 0,
  runId: 0,             
  soundOn: true,
  message: 'Нажмите «Старт», чтобы начать.',
};

export function getRandomPad() {
  return Math.floor(Math.random() * PADS_COUNT);
}

export function plural(n, [one, few, many]) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function resetForNewGame() {
  state.runId++;
  state.gameNumber++;
  state.sequence = [];
  state.playerIndex = 0;
  state.litPad = null;
}

export function addStepToSequence() {
  state.sequence.push(getRandomPad());
  state.playerIndex = 0;
}

export function setPhase(phase, message = state.message) {
  state.phase = phase;
  state.message = message;
}

export function setLitPad(pad) {
  state.litPad = pad;
}

export function setShowIndex(index) {
  state.showIndex = index;
}

export function incrementPlayerIndex() {
  state.playerIndex++;
}

export function updateBest() {
  state.best = Math.max(state.best, state.sequence.length);
}

export function toggleSound() {
  state.soundOn = !state.soundOn;
}