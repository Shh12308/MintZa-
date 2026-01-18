import { useState, useEffect, useRef } from 'react';

/**
 * A custom hook to use the Intersection Observer API.
 * @param {object} options - The options for the Intersection Observer.
 * @param {number} [options.threshold=0] - A number or array of numbers indicating at what percentage of the target's visibility the observer's callback should be executed.
 * @param {string} [options.rootMargin='0px'] - A string which specifies a set of offsets to add to the root's bounding_box when calculating intersections.
 * @param {Element} [options.root=null] - The element that is used as the viewport for checking visibility of the target.
 * @returns {[React.RefObject, boolean]} - A tuple containing the ref to attach to the element and a boolean indicating if the element is intersecting.
 */
export function useIntersectionObserver(options = {}) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(([entry]) => {
      setIsIntersecting(entry.isIntersecting);
    }, {
      threshold: options.threshold || 0,
      rootMargin: options.rootMargin || '0px',
      root: options.root || null,
    });

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [ref, options.threshold, options.rootMargin, options.root]);

  return [ref, isIntersecting];
}
