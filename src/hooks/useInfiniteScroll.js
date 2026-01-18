import { useState, useCallback, useEffect } from 'react';

/**
 * A custom hook to implement infinite scrolling.
 * @param {Function} fetchFunction - The async function to fetch more data.
 * @returns {{items: Array, loading: boolean, error: Error|null, hasMore: boolean, loadMore: Function}} - The state and loadMore function.
 */
export function useInfiniteScroll(fetchFunction) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    setError(null);
    try {
      const newItems = await fetchFunction(page);
      if (newItems.length === 0) {
        setHasMore(false);
      } else {
        setItems(prevItems => [...prevItems, ...newItems]);
        setPage(prevPage => prevPage + 1);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [fetchFunction, page, loading, hasMore]);

  // Reset items when the fetch function changes
  useEffect(() => {
    setItems([]);
    setPage(1);
    setHasMore(true);
    setError(null);
  }, [fetchFunction]);

  return { items, loading, error, hasMore, loadMore };
}
