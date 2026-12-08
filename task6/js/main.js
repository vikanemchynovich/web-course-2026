import { resetGameState } from './model.js';
import { draw, renderInterface, setupCanvas } from './view.js';
import { bindEvents } from './controller.js';

function init() {
  setupCanvas();
  resetGameState();
  bindEvents();
  draw(0);
  renderInterface();
}

init();