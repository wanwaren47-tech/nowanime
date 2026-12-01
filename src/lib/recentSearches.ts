const SEARCH_HISTORY_KEY = "nowanime-recent-searches";
const HISTORY_CHANGE_EVENT = "nowanime:history-change";
const MAX_SEARCHES = 8;

export function getRecentSearches(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) || "[]");
    return Array.isArray(stored)
      ? stored.filter((query): query is string => typeof query === "string").slice(0, MAX_SEARCHES)
      : [];
  } catch {
    return [];
  }
}

export function recordRecentSearch(query: string) {
  const normalized = query.trim().replace(/\s+/g, " ");
  if (!normalized) return;

  const searches = getRecentSearches().filter(
    (recent) => recent.toLocaleLowerCase() !== normalized.toLocaleLowerCase(),
  );

  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify([normalized, ...searches].slice(0, MAX_SEARCHES)));
    window.dispatchEvent(new Event(HISTORY_CHANGE_EVENT));
  } catch {
    // Ignore storage restrictions; search itself should remain usable.
  }
}

export function clearLocalHistory() {
  try {
    localStorage.removeItem(SEARCH_HISTORY_KEY);
    localStorage.removeItem("bb-continue-watching");
    localStorage.removeItem("continue_watching");
    window.dispatchEvent(new Event(HISTORY_CHANGE_EVENT));
  } catch {
    // Ignore storage restrictions.
  }
}

export { HISTORY_CHANGE_EVENT };