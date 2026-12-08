import {
    API_URL,
    N_PER_FETCH,
    REQUEST_TIMEOUT,
    SCROLL_THRESHOLD,
    SEARCH_DELAY,
    appendPosts,
    clearNewPostIds,
    isValidPost,
    normalizeQuery,
    setError,
    setHasMore,
    setLoading,
    setQuery,
    setTotal,
    state,
  } from './model.js';
  import {
    elements,
    focusSearchInput,
    render,
    renderFooter,
    setSearchInputValue,
    toggleToTop,
  } from './view.js';
  
  class HttpError extends Error {
    constructor(status) {
      super(`HTTP ${status}`);
      this.name = 'HttpError';
      this.status = status;
    }
  }
  
  function buildPageUrl(start, limit) {
    const url = new URL(API_URL);
    url.searchParams.set('_start', String(start));
    url.searchParams.set('_limit', String(limit));
    return url.toString();
  }
  
  function describeError(error) {
    if (error.name === 'AbortError') {
      return 'Сервер слишком долго не отвечает. Попробуйте ещё раз чуть позже.';
    }
    if (error instanceof HttpError) {
      if (error.status === 404) return 'Адрес с постами не найден (ошибка 404).';
      if (error.status >= 500) return `Сервер временно не работает (ошибка ${error.status}). Попробуйте ещё раз.`;
      return `Сервер отклонил запрос (ошибка ${error.status}).`;
    }
    if (error instanceof SyntaxError || error.name === 'DataError') {
      return 'Сервер прислал данные в неожиданном формате.';
    }
    if (!navigator.onLine) {
      return 'Нет подключения к интернету. Проверьте сеть и нажмите «Попробовать снова».';
    }
    return 'Не удалось связаться с сервером. Проверьте подключение к интернету и попробуйте ещё раз.';
  }
  
  export async function loadNextPage() {
    if (state.isLoading || !state.hasMore) return;
  
    setLoading(true);
    setError(null);
    renderFooter();
  
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  
    try {
      const response = await fetch(buildPageUrl(state.posts.length, N_PER_FETCH), { signal: controller.signal });
  
      if (!response.ok) {
        throw new HttpError(response.status);
      }
  
      const data = await response.json();
      if (!Array.isArray(data) || !data.every(isValidPost)) {
        const formatError = new Error('Unexpected response format');
        formatError.name = 'DataError';
        throw formatError;
      }
  
      const totalHeader = Number(response.headers.get('X-Total-Count'));
      if (Number.isInteger(totalHeader) && totalHeader > 0) {
        setTotal(totalHeader);
      }
  
      appendPosts(data);
  
      setHasMore(data.length === N_PER_FETCH && (state.total === null || state.posts.length < state.total));
    } catch (error) {
      setError(describeError(error));
      console.error('Ошибка загрузки постов:', error);
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
      render();
      requestAnimationFrame(loadMoreIfSentinelVisible);
    }
  }
  
  function canAutoLoad() {
    return !state.isLoading && state.hasMore && state.error === null && state.query === '';
  }
  
  export function loadMoreIfSentinelVisible() {
    if (!canAutoLoad()) return;
    const sentinelTop = elements.sentinel.getBoundingClientRect().top;
    if (sentinelTop - window.innerHeight <= SCROLL_THRESHOLD) {
      loadNextPage();
    }
  }
  
  function handleSentinelIntersection(entries) {
    if (entries.some((entry) => entry.isIntersecting)) {
      loadMoreIfSentinelVisible();
    }
  }
  
  const observer = new IntersectionObserver(handleSentinelIntersection, {
    rootMargin: `0px 0px ${SCROLL_THRESHOLD}px 0px`,
  });
  
  export function startObservingSentinel() {
    observer.observe(elements.sentinel);
  }
  
  function debounce(callback, delay) {
    let timerId = null;
    const debounced = (...args) => {
      clearTimeout(timerId);
      timerId = setTimeout(() => {
        timerId = null;
        callback(...args);
      }, delay);
    };
    debounced.cancel = () => {
      clearTimeout(timerId);
      timerId = null;
    };
    return debounced;
  }
  
  function applySearch(value) {
    const query = normalizeQuery(value);
    if (query === state.query) return;
    setQuery(query);
    clearNewPostIds();
    render();
    if (query === '') requestAnimationFrame(loadMoreIfSentinelVisible);
  }
  
  const applySearchDebounced = debounce(applySearch, SEARCH_DELAY);
  
  function handleSearchInput() {
    elements.searchClear.hidden = elements.searchInput.value === '';
    applySearchDebounced(elements.searchInput.value);
  }
  
  function clearSearch() {
    setSearchInputValue('');
    applySearchDebounced.cancel();
    applySearch('');
    focusSearchInput();
  }
  
  function handleSearchKeyDown(event) {
    if (event.key === 'Escape' && elements.searchInput.value !== '') {
      event.preventDefault();
      clearSearch();
    }
  }
  
  function handleScroll() {
    toggleToTop(window.scrollY >= 800);
  }
  
  function handleRetryClick() {
    loadNextPage();
  }
  
  function handleToTopClick() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  
  export function bindEvents() {
    elements.searchInput.addEventListener('input', handleSearchInput);
    elements.searchInput.addEventListener('keydown', handleSearchKeyDown);
    elements.searchClear.addEventListener('click', clearSearch);
    elements.retry.addEventListener('click', handleRetryClick);
    elements.toTop.addEventListener('click', handleToTopClick);
    window.addEventListener('scroll', handleScroll, { passive: true });
  }