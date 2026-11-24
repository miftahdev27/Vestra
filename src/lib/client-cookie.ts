/** Client-side cookie writer (kept outside components to satisfy React purity lint rules). */
export function setClientCookie(name: string, value: string, maxAge = 31536000) {
  document.cookie = `${name}=${value};path=/;max-age=${maxAge}`;
}
