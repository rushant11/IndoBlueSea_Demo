import { useCallback, useEffect, useRef, useState } from 'react';
import type { QueryDocumentSnapshot } from '@react-native-firebase/firestore';
import { LISTINGS_PAGE_SIZE } from '../constants';
import {
  fetchListingsCount,
  fetchListingsPage,
} from '../services/listingsFirestore';
import type { Listing } from '../types';

type FeedStatus = 'idle' | 'loading' | 'ready' | 'error';

function formatFirestoreError(e: unknown, fallback: string): string {
  const raw = e instanceof Error ? e.message : fallback;
  if (/currently building|cannot be used yet/i.test(raw)) {
    return 'Indexes still building. Wait until Enabled in Console, then Retry.';
  }
  if (/permission|PERMISSION_DENIED|insufficient permissions/i.test(raw)) {
    return 'Permission denied. Check Firestore rules and App Check.';
  }
  return raw;
}

export function useListingsFeed() {
  const [category, setCategory] = useState<string | null>(null);
  const [area, setArea] = useState<string | null>(null);

  const [listings, setListings] = useState<Listing[]>([]);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const [feedStatus, setFeedStatus] = useState<FeedStatus>('idle');
  const [loadMoreStatus, setLoadMoreStatus] = useState<'idle' | 'loading'>(
    'idle',
  );
  const [countStatus, setCountStatus] = useState<'idle' | 'loading'>('idle');
  const [totalCount, setTotalCount] = useState<number | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const generationRef = useRef(0);

  const resetAndLoadFirstPage = useCallback(async () => {
    const gen = ++generationRef.current;
    setFeedStatus('loading');
    setCountStatus('loading');
    setErrorMessage(null);
    setListings([]);
    setLastDoc(null);
    setHasMore(true);

    try {
      const [count, page] = await Promise.all([
        fetchListingsCount(category, area),
        fetchListingsPage(category, area, LISTINGS_PAGE_SIZE, null),
      ]);

      if (gen !== generationRef.current) {
        return;
      }

      setTotalCount(count);
      setCountStatus('idle');
      setListings(page.listings);
      setLastDoc(page.lastDoc);
      setHasMore(page.listings.length === LISTINGS_PAGE_SIZE);
      setFeedStatus('ready');
    } catch (e) {
      if (gen !== generationRef.current) {
        return;
      }
      setErrorMessage(formatFirestoreError(e, 'Failed to load listings.'));
      setFeedStatus('error');
      setCountStatus('idle');
      setTotalCount(null);
    }
  }, [category, area]);

  useEffect(() => {
    resetAndLoadFirstPage();
  }, [resetAndLoadFirstPage]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loadMoreStatus === 'loading' || feedStatus !== 'ready') {
      return;
    }
    if (!lastDoc) {
      return;
    }

    const gen = generationRef.current;
    setLoadMoreStatus('loading');
    setErrorMessage(null);

    try {
      const page = await fetchListingsPage(
        category,
        area,
        LISTINGS_PAGE_SIZE,
        lastDoc,
      );

      if (gen !== generationRef.current) {
        return;
      }

      setListings(prev => [...prev, ...page.listings]);
      setLastDoc(page.lastDoc);
      setHasMore(page.listings.length === LISTINGS_PAGE_SIZE);
    } catch (e) {
      if (gen !== generationRef.current) {
        return;
      }
      setErrorMessage(
        formatFirestoreError(e, 'Failed to load more listings.'),
      );
    } finally {
      if (gen === generationRef.current) {
        setLoadMoreStatus('idle');
      }
    }
  }, [area, category, feedStatus, hasMore, lastDoc, loadMoreStatus]);

  const isInitialLoading = feedStatus === 'loading';
  const isCountLoading = countStatus === 'loading';

  return {
    category,
    area,
    setCategory,
    setArea,
    listings,
    totalCount,
    isCountLoading,
    isInitialLoading,
    loadMoreStatus,
    hasMore,
    loadMore,
    errorMessage,
    feedStatus,
    retry: resetAndLoadFirstPage,
  };
}
