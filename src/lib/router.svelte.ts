export type Route =
  | { name: 'today' }
  | { name: 'habits' }
  | { name: 'habit'; id: string }
  | { name: 'edit'; id: string | null }
  | { name: 'identities' }
  | { name: 'scorecard' }
  | { name: 'tasks' }
  /** id null = new task; habitId presets the linked habit (e.g. "add task" from a habit page). */
  | { name: 'taskEdit'; id: string | null; habitId: string | null }
  | { name: 'settings' };

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  switch (parts[0]) {
    case 'habits':
      return { name: 'habits' };
    case 'new':
      return { name: 'edit', id: null };
    case 'habit':
      if (parts[1] && parts[2] === 'edit') return { name: 'edit', id: parts[1] };
      if (parts[1]) return { name: 'habit', id: parts[1] };
      return { name: 'habits' };
    case 'identities':
      return { name: 'identities' };
    case 'scorecard':
      return { name: 'scorecard' };
    case 'tasks':
      return { name: 'tasks' };
    case 'task':
      if (parts[1] === 'new') return { name: 'taskEdit', id: null, habitId: parts[2] === 'habit' ? (parts[3] ?? null) : null };
      if (parts[1]) return { name: 'taskEdit', id: parts[1], habitId: null };
      return { name: 'tasks' };
    case 'settings':
      return { name: 'settings' };
    default:
      return { name: 'today' };
  }
}

export const router = $state({ route: parse(location.hash) });

function sync() {
  const next = parse(location.hash);
  if (JSON.stringify(next) === JSON.stringify(router.route)) return;
  router.route = next;
  window.scrollTo(0, 0);
}

// Tab links change the hash (hashchange); go()/back() use the History API (popstate).
window.addEventListener('hashchange', sync);
window.addEventListener('popstate', sync);

/** Marks history entries created by go(), so back() knows the previous entry is in the app. */
const IN_APP = { habitTracker: true };

/**
 * Navigate within the app. Use `replace` after an action that makes the current screen
 * meaningless to return to (e.g. after creating or deleting a habit).
 */
export function go(path: string, { replace = false } = {}) {
  const url = `#${path}`;
  if (replace) history.replaceState(history.state, '', url);
  else history.pushState(IN_APP, '', url);
  sync();
}

/**
 * Return to the previous screen if it is part of the app; otherwise (opened from a link or
 * bookmark) go to `fallback` without leaving the app.
 */
export function back(fallback: string) {
  if (history.state?.habitTracker) history.back();
  else go(fallback, { replace: true });
}
