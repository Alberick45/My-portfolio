// Admin auth is enforced on the server (api/_auth.js, ADMIN_TOKEN env var).
// The token lives in sessionStorage only, so it disappears when the tab closes.
// The 'isAdminLoggedIn' localStorage flag is just a UI hint that shows the admin controls.

const TOKEN_KEY = 'admin_token';
const FLAG_KEY = 'isAdminLoggedIn';

export function adminHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = sessionStorage.getItem(TOKEN_KEY);
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra;
}

export async function adminLogin(password: string): Promise<boolean> {
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { Authorization: `Bearer ${password}` },
    });
    if (!res.ok) return false;
    sessionStorage.setItem(TOKEN_KEY, password);
    localStorage.setItem(FLAG_KEY, 'true');
    window.dispatchEvent(new Event('storage'));
    return true;
  } catch {
    return false;
  }
}

export function adminLogout(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(FLAG_KEY);
  window.dispatchEvent(new Event('storage'));
}
