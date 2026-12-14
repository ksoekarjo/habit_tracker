export type Route =
  | { name: 'today' }
  | { name: 'habits' }
  | { name: 'habit'; id: string }
  | { name: 'edit'; id: string | null }
  | { name: 'identities' }
  | { name: 'scorecard' }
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
    case 'settings':
      return { name: 'settings' };
    default:
      return { name: 'today' };
  }
}

export const router = $state({ route: parse(location.hash) });

window.addEventListener('hashchange', () => {
  router.route = parse(location.hash);
  window.scrollTo(0, 0);
});

export function go(path: string) {
  location.hash = path;
}

/** Use the browser history when possible, so Android's back button stays consistent. */
export function back(fallback: string) {
  if (history.length > 1) history.back();
  else go(fallback);
}
