import { RefObject, useEffect, useState } from 'react';

/** Whether the element is on screen, or one screen below. */
export function useNear(ref: RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { root: ref.current?.closest('[data-lw-scroller]') ?? null, rootMargin: '0px 0px 100% 0px' });
    if (ref.current) watch.observe(ref.current);
    return () => watch.disconnect();
  }, [ref]);
  return near;
}
