import { normalizeQuery, setQuery, state } from './model.js';
import { elements, render } from './view.js';
import { bindEvents, loadNextPage, startObservingSentinel } from './controller.js';

function init() {
  if (elements.searchInput.value !== '') {
    elements.searchClear.hidden = false;
    setQuery(normalizeQuery(elements.searchInput.value));
  }
  bindEvents();
  render();
  startObservingSentinel();
  loadNextPage();
}

void state;
init();