import {
    clearNewPostIds,
    getVisiblePosts,
    newPostIds,
    state,
  } from './model.js';
  
  const AUTHOR_COLORS = ['yellow', 'cyan', 'pink', 'lime', 'orange'];
  
  export const elements = {
    posts: document.getElementById('posts'),
    sentinel: document.getElementById('sentinel'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    searchSummary: document.getElementById('search-summary'),
    empty: document.getElementById('empty'),
    loader: document.getElementById('loader'),
    error: document.getElementById('error'),
    errorText: document.getElementById('error-text'),
    retry: document.getElementById('retry'),
    paused: document.getElementById('paused'),
    end: document.getElementById('end'),
    toTop: document.getElementById('to-top'),
  };
  
  function createHighlightedText(text, query) {
    const fragment = document.createDocumentFragment();
    if (query === '') {
      fragment.append(text);
      return fragment;
    }
    const lower = text.toLowerCase();
    let position = 0;
    let index = lower.indexOf(query);
    while (index !== -1) {
      fragment.append(text.slice(position, index));
      const mark = document.createElement('mark');
      mark.textContent = text.slice(index, index + query.length);
      fragment.append(mark);
      position = index + query.length;
      index = lower.indexOf(query, position);
    }
    fragment.append(text.slice(position));
    return fragment;
  }
  
  function createPostCard(post) {
    const item = document.createElement('li');
    item.className = `post post--${AUTHOR_COLORS[(post.userId - 1 + AUTHOR_COLORS.length) % AUTHOR_COLORS.length]}`;
    if (newPostIds.has(post.id)) item.classList.add('is-new');
  
    const article = document.createElement('article');
    article.className = 'post__inner';
  
    const meta = document.createElement('div');
    meta.className = 'post__meta';
  
    const author = document.createElement('span');
    author.className = 'post__author';
    author.textContent = `Автор #${post.userId}`;
  
    const number = document.createElement('span');
    number.className = 'post__id';
    number.textContent = `Пост ${post.id}`;
  
    meta.append(author, number);
  
    const title = document.createElement('h2');
    title.className = 'post__title';
    title.append(createHighlightedText(post.title, state.query));
  
    const body = document.createElement('p');
    body.className = 'post__body';
    body.textContent = post.body;
  
    article.append(meta, title, body);
    item.append(article);
    return item;
  }
  
  export function renderPosts() {
    const visible = getVisiblePosts();
    elements.posts.replaceChildren(...visible.map(createPostCard));
    clearNewPostIds();
    return visible.length;
  }
  
  export function renderSearchSummary(visibleCount) {
    const loaded = state.posts.length;
    const totalPart = state.total ? ` из ${state.total}` : '';
  
    if (state.query === '') {
      elements.searchSummary.textContent = loaded > 0 ? `Загружено ${loaded}${totalPart} постов` : '';
    } else {
      elements.searchSummary.textContent = `Найдено ${visibleCount} среди ${loaded} загруженных`;
    }
  }
  
  export function renderFooter(visibleCount = getVisiblePosts().length) {
    const { isLoading, error, hasMore, query, posts } = state;
  
    elements.loader.hidden = !isLoading;
  
    elements.error.hidden = error === null;
    elements.errorText.textContent = error ?? '';
  
    const nothingFound = !isLoading && query !== '' && visibleCount === 0 && posts.length > 0;
    elements.empty.hidden = !nothingFound;
    if (nothingFound) {
      elements.empty.textContent = `По запросу «${elements.searchInput.value.trim()}» среди загруженных постов ничего нет.`;
    }
  
    elements.paused.hidden = !(query !== '' && hasMore && !isLoading && error === null);
    elements.end.hidden = !(!hasMore && !isLoading && error === null);
  }
  
  export function render() {
    const visibleCount = renderPosts();
    renderSearchSummary(visibleCount);
    renderFooter(visibleCount);
  }
  
  export function setSearchInputValue(value) {
    elements.searchInput.value = value;
    elements.searchClear.hidden = value === '';
  }
  
  export function focusSearchInput() {
    elements.searchInput.focus();
  }
  
  export function toggleToTop(visible) {
    elements.toTop.hidden = !visible;
  }