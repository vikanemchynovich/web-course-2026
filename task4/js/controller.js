'use strict';

export class GameController {
  /**
   * @param {import('./model.js').GameModel} model
   * @param {import('./view.js').GameView} view
   */
  constructor(model, view) {
    this.model = model;
    this.view = view;
  }

  init() {
    this.bindEvents();
    this.startNewGame();
  }

  updateView() {
    this.view.render(this.model.getSnapshot());
  }

  startNewGame() {
    this.model.startNewGame();
    this.view.clearConfetti();
    this.updateView();
  }

  handleSubmit(event) {
    event.preventDefault();
    if (this.model.isWon) return;

    const accepted = this.model.makeGuess(this.view.getGuessInputValue());
    this.updateView();

    if (accepted) {
      this.view.clearGuessInput();
    }

    if (this.model.isWon) {
      this.view.launchConfetti();
      this.view.focusNewGameButton();
    } else {
      this.view.focusInput();
      if (!accepted) {
        this.view.shakeInput();
      }
    }
  }

  handleNewGame() {
    this.startNewGame();
    this.view.clearGuessInput();
    this.view.focusInput();
  }

  handleInput() {
    if (this.model.clearErrorMessage()) {
      this.updateView();
    }
  }

  handlePeek() {
    this.model.togglePeek();
    this.updateView();
  }

  bindEvents() {
    this.view.elements.form.addEventListener('submit', (e) => this.handleSubmit(e));
    this.view.elements.input.addEventListener('input', () => this.handleInput());
    this.view.elements.newGame.addEventListener('click', () => this.handleNewGame());
    this.view.elements.peek.addEventListener('click', () => this.handlePeek());
  }
}