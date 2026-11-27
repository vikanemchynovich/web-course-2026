'use strict';

export class TaskController {
  /**
   * @param {import('./model.js').TaskModel} model
   * @param {import('./view.js').TaskView} view
   */
  constructor(model, view) {
    this.model = model;
    this.view = view;
  }

  init() {
    this.bindEvents();
    this.updateView();
  }

  updateView() {
    const visibleTasks = this.model.getVisibleTasks();
    const stats = this.model.getStats();
    const justAddedId = this.model.consumeJustAddedId();

    this.view.render({
      visibleTasks,
      currentFilter: this.model.currentFilter,
      justAddedId,
      stats,
    });
  }

  bindEvents() {
    this.view.form.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = this.view.input.value.trim();

      if (text === '') {
        this.view.showError('Введите текст задачи: пустую задачу добавить нельзя.');
        this.view.clearInput();
        this.view.focusInput();
        return;
      }

      this.view.hideError();
      this.model.addTask(text);
      this.updateView();
      this.view.clearInput();
      this.view.focusInput();
    });

    this.view.input.addEventListener('input', () => {
      if (this.view.input.value.trim() !== '') {
        this.view.hideError();
      }
    });

    this.view.list.addEventListener('change', (event) => {
      if (!event.target.matches('.task__checkbox')) return;
      const item = event.target.closest('.task');
      if (!item) return;

      const id = Number(item.dataset.id);
      this.model.toggleTask(id);
      this.updateView();
      this.view.focusCheckbox(id);
    });

    this.view.list.addEventListener('click', (event) => {
      const button = event.target.closest('.task__delete');
      if (!button) return;

      const item = button.closest('.task');
      if (!item) return;

      const neighbour = item.nextElementSibling || item.previousElementSibling;
      const neighbourId = neighbour ? neighbour.dataset.id : null;

      this.model.deleteTask(Number(item.dataset.id));
      this.updateView();
      this.view.focusDeleteButton(neighbourId);
    });

    this.view.filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        if (this.model.setFilter(button.dataset.filter)) {
          this.updateView();
        }
      });
    });
  }
}