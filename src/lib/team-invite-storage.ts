const key = "hashvil.team.invite";
export function readInvite() {
  const token = new URLSearchParams(window.location.hash.slice(1)).get("invite");
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    try {
      sessionStorage.setItem(key, token);
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    } catch {
      /* Leave the original link available. */
    }
    return token;
  }
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
export function forgetInvite() {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* Storage disabled. */
  }
}
