/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('../src/features/listings/screens/ListingsFeedScreen', () => ({
  ListingsFeedScreen: () => {
    const { Text } = require('react-native');
    return <Text>Listings</Text>;
  },
}));

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
