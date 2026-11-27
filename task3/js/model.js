'use strict';

/**
 * @typedef {{ id: number, text: string, completed: boolean }} Task
 * @typedef {'all' | 'active' | 'completed'} FilterType
 */

export const FILTERS = Object.freeze({
  all: () => true,
  active: (task) => !task.completed,
  completed: (task) => task.completed,
});

export const EMPTY_TEXT = Object.freeze({
  all: 'Задач пока нет. Добавьте первую в поле выше.',
  active: 'Активных задач нет: всё сделано.',
  completed: 'Выполненных задач пока нет.',
});

export class TaskModel {
  constructor() {
    /** @type {Task[]} */
    this.tasks = [];
    this.nextId = 1;
    /** @type {FilterType} */
    this.currentFilter = 'all';
    /** @type {number | null} */
    this.justAddedId = null;
  }

  /**
   * @param {string} text
   * @returns {Task}
   */
  addTask(text) {
    const task = { id: this.nextId++, text, completed: false };
    this.tasks.push(task);
    this.justAddedId = task.id;
    return task;
  }

  /**
   * @param {number} id
   */
  toggleTask(id) {
    this.tasks = this.tasks.map((task) =>
      task.id === id ? { ...task, completed: !task.completed } : task
    );
  }

  /**
   * @param {number} id
   */
  deleteTask(id) {
    this.tasks = this.tasks.filter((task) => task.id !== id);
  }

  /**
   * @param {string} filter
   * @returns {boolean}
   */
  setFilter(filter) {
    if (!(filter in FILTERS)) return false;
    this.currentFilter = /** @type {FilterType} */ (filter);
    return true;
  }

  consumeJustAddedId() {
    const id = this.justAddedId;
    this.justAddedId = null;
    return id;
  }

  getVisibleTasks() {
    return this.tasks.filter(FILTERS[this.currentFilter]);
  }

  getStats() {
    const completedCount = this.tasks.filter((task) => task.completed).length;
    const activeCount = this.tasks.length - completedCount;
    return { activeCount, completedCount };
  }
}