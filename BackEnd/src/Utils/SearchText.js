// SearchText.js — cleans text typed in a search box before it is used in a query
export const cleanSearch = (text) =>
  typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, 100) : '';

// makes text safe to put inside a RegExp (so "a.b" or "(" cannot break the search)
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
