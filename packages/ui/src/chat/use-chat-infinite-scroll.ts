import { useCallback, useEffect, type RefObject } from "react";

export function useChatInfiniteScroll({
  loaderRef,
  rootRef,
  observeKey,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: {
  loaderRef: RefObject<HTMLDivElement | null>;
  rootRef?: RefObject<HTMLElement | null>;
  observeKey?: string | number | boolean;
  hasNextPage?: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
}) {
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [hasNextPage, isFetchingNextPage, fetchNextPage],
  );

  useEffect(() => {
    const el = loaderRef.current;
    if (!el) return;

    const root = rootRef?.current ?? null;
    const observer = new IntersectionObserver(handleObserver, {
      root,
      rootMargin: "500px",
      threshold: 0.1,
    });

    observer.observe(el);

    return () => {
      observer.unobserve(el);
    };
  }, [loaderRef, rootRef, handleObserver, observeKey]);
}
