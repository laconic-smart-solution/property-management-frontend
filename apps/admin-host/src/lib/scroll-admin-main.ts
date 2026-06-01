/** Scroll the admin shell `<main>` region (not `window`). */
export function scrollAdminMainToTop(behavior: ScrollBehavior = "smooth") {
  document.querySelector("main")?.scrollTo({ top: 0, behavior });
}
