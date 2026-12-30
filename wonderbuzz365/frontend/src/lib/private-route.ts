const privateRoute = /^\/(?:admin|account|bookmarks|login|register|forgot-password|reset-password)(?:\/|$)/;

/** Pages for signed-in users and account forms, which load no analytics or ads. */
export function isPrivateRoute(pathname: string): boolean {
  return privateRoute.test(pathname);
}
