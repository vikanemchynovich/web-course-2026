'use strict';

import { EMPTY_TEXT } from './model.js';

export class TaskView {
  constructor() {
    this.form = document.getElementById('add-form');
    this.input = document.getElementById('task-input');
    this.errorText = document.getElementById('add-error');
    this.counter = document.getElementById('counter');
    this.filterButtons = Array.from(document.querySelectorAll('.filters__button'));
    this.list = document.getElementById('task-list');
    this.emptyState = document.getElementById('empty-state');
  }

  /**
   * @param {{ id: number, text: string, completed: boolean }} task
   * @param {boolean} isNew
   */
  createTaskElement(task, isNew) {
    const item = document.createElement('li');
    item.className = 'task';
    item.dataset.id = String(task.id);
    if (task.completed) {
      item.classList.add('completed');
    }
    if (isNew) {
      item.classList.add('is-new');
    }

    const label = document.createElement('label');
    label.className = 'task__label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task__checkbox';
    checkbox.checked = task.completed;

    const text = document.createElement('span');
    text.className = 'task__text';
    text.textContent = task.text;

    label.append(checkbox, text);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'task__delete';
    deleteButton.textContent = 'Удалить';
    deleteButton.setAttribute('aria-label', `Удалить задачу «${task.text}»`);

    item.append(label, deleteButton);
    return item;
  }

  /**
   * @param {{
   *   visibleTasks: Array<{ id: number, text: string, completed: boolean }>,
   *   currentFilter: 'all' | 'active' | 'completed',
   *   justAddedId: number | null,
   *   stats: { activeCount: number, completedCount: number }
   * }} state
   */
  render({ visibleTasks, currentFilter, justAddedId, stats }) {
    this.list.replaceChildren(
      ...visibleTasks.map((task) => this.createTaskElement(task, task.id === justAddedId))
    );

    const hasVisible = visibleTasks.length > 0;
    this.emptyState.hidden = hasVisible;
    this.emptyState.textContent = hasVisible ? '' : EMPTY_TEXT[currentFilter];

    this.counter.textContent = `Осталось: ${stats.activeCount}, Выполнено: ${stats.completedCount}`;

    this.filterButtons.forEach((button) => {
      const isActive = button.dataset.filter === currentFilter;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
  }

  /**
   * @param {string} message
   */
  showError(message) {
    this.errorText.textContent = message;
    this.input.classList.add('is-invalid');
    this.input.setAttribute('aria-invalid', 'true');

    this.input.classList.remove('shake');
    void this.input.offsetWidth;
    this.input.classList.add('shake');
  }

  hideError() {
    this.errorText.textContent = '';
    this.input.classList.remove('is-invalid', 'shake');
    this.input.removeAttribute('aria-invalid');
  }

  clearInput() {
    this.input.value = '';
  }

  focusInput() {
    this.input.focus();
  }

  focusCheckbox(taskId) {
    const checkbox = this.list.querySelector(`.task[data-id="${taskId}"] .task__checkbox`);
    (checkbox || this.input).focus();
  }

  focusDeleteButton(taskId) {
    const button = taskId
      ? this.list.querySelector(`.task[data-id="${taskId}"] .task__delete`)
      : null;
    (button || this.input).focus();
  }
}