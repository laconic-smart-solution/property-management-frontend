export function scrollChatToBottom(
  el: HTMLElement | null,
  behavior: ScrollBehavior = "smooth",
) {
  if (!el) return;
  el.scrollTo({ top: el.scrollHeight, behavior });
}
