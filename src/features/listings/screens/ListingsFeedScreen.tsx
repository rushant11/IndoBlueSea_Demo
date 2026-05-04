import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  LISTING_AREA_OPTIONS,
  LISTING_CATEGORY_OPTIONS,
} from '../constants';
import { useListingsLayout } from '../hooks/useListingsLayout';
import type { ListingFilterOption } from '../types';
import { useListingsFeed } from '../hooks/useListingsFeed';
import { FilterSelect } from '../components/FilterSelect';
import { ListingCard } from '../components/ListingCard';

function buildFilterOptions(values: string[]): ListingFilterOption[] {
  return [
    { label: 'All', value: null },
    ...values.map(v => ({ label: v, value: v })),
  ];
}

function ListingsFeedBody() {
  const scheme = useColorScheme();
  const { narrow, horizontalPadding, contentWidth } = useListingsLayout();

  const categoryOptions = useMemo(
    () => buildFilterOptions(LISTING_CATEGORY_OPTIONS),
    [],
  );
  const areaOptions = useMemo(
    () => buildFilterOptions(LISTING_AREA_OPTIONS),
    [],
  );

  const {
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
    retry,
  } = useListingsFeed();

  const palette = useMemo(
    () =>
      scheme === 'dark'
        ? {
            bg: '#000000',
            text: '#f2f2f7',
            muted: '#98989d',
            errorBg: '#3a1515',
            errorText: '#ffb4b4',
            buttonBg: '#0a84ff',
            buttonText: '#ffffff',
            sheet: '#1c1c1e',
            sheetBorder: '#38383a',
            pillBg: '#312e81',
            pillText: '#e0e7ff',
          }
        : {
            bg: '#f0f2f5',
            text: '#111827',
            muted: '#6b7280',
            errorBg: '#fef2f2',
            errorText: '#b91c1c',
            buttonBg: '#2563eb',
            buttonText: '#ffffff',
            sheet: '#ffffff',
            sheetBorder: '#e5e7eb',
            pillBg: '#eef2ff',
            pillText: '#3730a3',
          },
    [scheme],
  );

  const filterCardShadow = useMemo(
    () =>
      Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 10,
        },
        android: { elevation: 2 },
        default: {},
      }),
    [],
  );

  const countLabel = useMemo(() => {
    if (isCountLoading) {
      return 'Counting results…';
    }
    if (totalCount === null) {
      return feedStatus === 'error' ? 'Could not load count' : '—';
    }
    if (totalCount === 1) {
      return '1 result';
    }
    return `${totalCount} results`;
  }, [feedStatus, isCountLoading, totalCount]);

  const header = (
    <View style={[styles.headerWrap, { width: contentWidth, alignSelf: 'center' }]}>
      <Text style={[styles.screenTitle, { color: palette.text }]}>Listings</Text>
      <View
        style={[styles.countPill, { backgroundColor: palette.pillBg }]}
        accessibilityLabel={countLabel}>
        <Text style={[styles.countPillText, { color: palette.pillText }]}>
          {countLabel}
        </Text>
      </View>
      <Text style={[styles.filtersHeading, { color: palette.muted }]}>
        Filters
      </Text>
      <View
        style={[
          styles.filterCard,
          {
            backgroundColor: palette.sheet,
            borderColor: palette.sheetBorder,
          },
          filterCardShadow,
        ]}>
        <View
          style={[
            styles.filtersRow,
            narrow ? styles.filtersColumn : styles.filtersRowWide,
          ]}>
          <FilterSelect
            label="Category"
            value={category}
            options={categoryOptions}
            onChange={setCategory}
            flex={narrow ? undefined : 1}
          />
          <View style={narrow ? styles.filterGapVertical : styles.filterGap} />
          <FilterSelect
            label="Area"
            value={area}
            options={areaOptions}
            onChange={setArea}
            flex={narrow ? undefined : 1}
          />
        </View>
      </View>

      {errorMessage ? (
        <View
          style={[styles.errorBanner, { backgroundColor: palette.errorBg }]}>
          <Text style={[styles.errorText, { color: palette.errorText }]}>
            {errorMessage}
          </Text>
          <Pressable
            onPress={retry}
            style={({ pressed }) => [
              styles.retryBtn,
              { backgroundColor: palette.buttonBg, opacity: pressed ? 0.88 : 1 },
            ]}>
            <Text style={[styles.retryBtnText, { color: palette.buttonText }]}>
              Retry
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  if (isInitialLoading && listings.length === 0) {
    return (
      <SafeAreaView
        style={[styles.root, { backgroundColor: palette.bg }]}
        edges={['top', 'bottom']}>
        <View style={{ paddingHorizontal: horizontalPadding, flex: 1 }}>
          {header}
          <View style={styles.centerFill}>
            <ActivityIndicator size="large" color={palette.buttonBg} />
            <Text style={[styles.loadingCaption, { color: palette.muted }]}>
              Loading listings…
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: palette.bg }]}
      edges={['top', 'bottom']}>
      <FlatList
        data={listings}
        keyExtractor={item => item.id}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: horizontalPadding }}>
            {header}
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={{
              paddingHorizontal: horizontalPadding,
              width: '100%',
              alignItems: 'center',
            }}>
            <ListingCard listing={item} style={{ width: contentWidth }} />
          </View>
        )}
        ListEmptyComponent={
          !isInitialLoading && listings.length === 0 ? (
            <View
              style={[
                styles.emptyWrap,
                { paddingHorizontal: horizontalPadding },
              ]}>
              <View style={{ width: contentWidth, alignSelf: 'center' }}>
                {feedStatus === 'error' ? (
                  <>
                    <Text style={[styles.emptyTitle, { color: palette.text }]}>
                      Something went wrong
                    </Text>
                    <Text style={[styles.emptyBody, { color: palette.muted }]}>
                      Tap Retry or check Firestore rules.
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={[styles.emptyTitle, { color: palette.text }]}>
                      No listings found
                    </Text>
                    <Text style={[styles.emptyBody, { color: palette.muted }]}>
                      Adjust filters or add documents to the{' '}
                      <Text style={{ fontWeight: '600' }}>listings</Text>{' '}
                      collection.
                    </Text>
                  </>
                )}
              </View>
            </View>
          ) : null
        }
        ListFooterComponent={
          <View
            style={{
              paddingHorizontal: horizontalPadding,
              paddingBottom: 24,
              alignItems: 'center',
            }}>
            {hasMore && listings.length > 0 ? (
              <Pressable
                onPress={loadMore}
                disabled={loadMoreStatus === 'loading'}
                style={({ pressed }) => [
                  styles.loadMore,
                  {
                    backgroundColor: palette.buttonBg,
                    opacity:
                      loadMoreStatus === 'loading'
                        ? 0.6
                        : pressed
                          ? 0.85
                          : 1,
                    width: contentWidth,
                  },
                ]}>
                {loadMoreStatus === 'loading' ? (
                  <ActivityIndicator color={palette.buttonText} />
                ) : (
                  <Text
                    style={[
                      styles.loadMoreText,
                      { color: palette.buttonText },
                    ]}>
                    Load more
                  </Text>
                )}
              </Pressable>
            ) : null}
            {!hasMore && listings.length > 0 ? (
              <Text style={[styles.endHint, { color: palette.muted }]}>
                You're up to date
              </Text>
            ) : null}
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
}

export function ListingsFeedScreen() {
  return <ListingsFeedBody />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  listContent: {
    paddingTop: 12,
    flexGrow: 1,
  },
  headerWrap: {
    paddingBottom: 4,
  },
  screenTitle: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginBottom: 10,
  },
  countPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginBottom: 18,
  },
  countPillText: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  filtersHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  filterCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 4,
  },
  filtersRow: {
    marginBottom: 0,
  },
  filtersRowWide: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  filtersColumn: {
    flexDirection: 'column',
  },
  filterGap: {
    width: 12,
  },
  filterGapVertical: {
    height: 12,
  },
  errorBanner: {
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
    marginBottom: 4,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  retryBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  retryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  centerFill: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 48,
  },
  loadingCaption: {
    marginTop: 12,
    fontSize: 15,
  },
  emptyWrap: {
    paddingTop: 40,
    paddingBottom: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  loadMore: {
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  loadMoreText: {
    fontSize: 16,
    fontWeight: '600',
  },
  endHint: {
    marginTop: 12,
    fontSize: 14,
    textAlign: 'center',
  },
});
