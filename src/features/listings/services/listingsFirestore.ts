import {
  collection,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  where,
  type Query,
  type QueryDocumentSnapshot,
} from '@react-native-firebase/firestore';
import { LISTINGS_COLLECTION } from '../constants';
import type { Listing } from '../types';

type QueryWithCount = Query & {
  count(): { get(): Promise<{ data(): { count: number } }> };
};

function listingsCollection() {
  return collection(getFirestore(), LISTINGS_COLLECTION);
}

function baseListingQuery(
  category: string | null,
  area: string | null,
): Query {
  const col = listingsCollection();
  if (category && area) {
    return query(
      col,
      where('category', '==', category),
      where('area', '==', area),
      orderBy('postedDate', 'desc'),
    );
  }
  if (category) {
    return query(col, where('category', '==', category), orderBy('postedDate', 'desc'));
  }
  if (area) {
    return query(col, where('area', '==', area), orderBy('postedDate', 'desc'));
  }
  return query(col, orderBy('postedDate', 'desc'));
}

export function mapListingDoc(
  docSnap: QueryDocumentSnapshot,
): Listing | null {
  const data = docSnap.data();
  const title = typeof data.title === 'string' ? data.title : '';
  const cat = typeof data.category === 'string' ? data.category : '';
  const ar = typeof data.area === 'string' ? data.area : '';
  let postedDate = new Date(0);
  const posted = data.postedDate;
  if (posted instanceof Timestamp) {
    postedDate = posted.toDate();
  }
  return {
    id: docSnap.id,
    title,
    category: cat,
    area: ar,
    postedDate,
  };
}

export async function fetchListingsCount(
  category: string | null,
  area: string | null,
): Promise<number> {
  const q = baseListingQuery(category, area) as QueryWithCount;
  const countSnap = await q.count().get();
  return countSnap.data().count;
}

export async function fetchListingsPage(
  category: string | null,
  area: string | null,
  pageSize: number,
  startAfterDoc: QueryDocumentSnapshot | null,
): Promise<{
  listings: Listing[];
  lastDoc: QueryDocumentSnapshot | null;
}> {
  const base = baseListingQuery(category, area);
  const pageQuery = startAfterDoc
    ? query(base, startAfter(startAfterDoc), limit(pageSize))
    : query(base, limit(pageSize));

  const snap = await getDocs(pageQuery);
  const listings: Listing[] = [];
  let lastDoc: QueryDocumentSnapshot | null = null;

  snap.docs.forEach(d => {
    const mapped = mapListingDoc(d);
    if (mapped) {
      listings.push(mapped);
    }
    lastDoc = d;
  });

  if (listings.length === 0) {
    lastDoc = null;
  }

  return { listings, lastDoc };
}
