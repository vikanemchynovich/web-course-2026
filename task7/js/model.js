export const API_URL = 'https://jsonplaceholder.typicode.com/posts';
export const N_PER_FETCH = 10;          
export const SCROLL_THRESHOLD = 200;    
export const SEARCH_DELAY = 300;       
export const REQUEST_TIMEOUT = 10000;   

export const state = {
  posts: [],          
  total: null,        
  query: '',          
  isLoading: false,
  hasMore: true,
  error: null,        
};

export let newPostIds = new Set();   

export function setNewPostIds(ids) {
  newPostIds = ids;
}

export function clearNewPostIds() {
  newPostIds = new Set();
}

export function isValidPost(post) {
  return post !== null && typeof post === 'object'
    && Number.isInteger(post.id) && typeof post.title === 'string' && typeof post.body === 'string';
}

export function setLoading(isLoading) {
  state.isLoading = isLoading;
}

export function setError(error) {
  state.error = error;
}

export function setTotal(total) {
  state.total = total;
}

export function setHasMore(hasMore) {
  state.hasMore = hasMore;
}

export function setQuery(query) {
  state.query = query;
}

export function appendPosts(newPosts) {
  const knownIds = new Set(state.posts.map((post) => post.id));
  const fresh = newPosts.filter((post) => !knownIds.has(post.id));
  state.posts.push(...fresh);
  newPostIds = new Set(fresh.map((post) => post.id));
}

export function normalizeQuery(value) {
  return value.trim().toLowerCase();
}

export function getVisiblePosts() {
  if (state.query === '') return state.posts;
  return state.posts.filter((post) => post.title.toLowerCase().includes(state.query));
}