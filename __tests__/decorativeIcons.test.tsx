/** A screen reader must not stop on an icon: it is a letter of an icon font with nothing to say. */
import React from 'react';
import { Text } from 'react-native';
import * as Font from 'expo-font';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Ionicons } from '@expo/vector-icons';
import '../src/components/ui/decorativeIcons';

interface Rendered { root: { findAll: (test: (n: { type: unknown; props: object }) => boolean) => { props: object }[] }; unmount: () => void }
// react-test-renderer ships without types; this is the part of it used here.
const { act, create } = jest.requireActual<{
  act: (work: () => Promise<void>) => Promise<void>;
  create: (el: React.ReactElement) => Rendered;
}>('react-test-renderer');

jest.mock('expo-font', () => ({ isLoaded: jest.fn(() => true), loadAsync: jest.fn(async () => {}) }));

it('hides icons from the screen reader on both platforms', async () => {
  let r!: Rendered;
  await act(async () => { r = create(<Ionicons name="search" size={18} color="#000" />); });
  expect(Font.isLoaded).toHaveBeenCalled();
  const icon = r.root.findAll((n) => n.type === Text)[0];
  expect(icon.props).toMatchObject({ accessible: false, importantForAccessibility: 'no' });
  // The size the icon set starts from is still there.
  expect(Ionicons.defaultProps.size).toBeGreaterThan(0);
  await act(async () => { r.unmount(); });
});

it('is switched on where the app starts', () => {
  expect(readFileSync(join(__dirname, '../App.tsx'), 'utf8')).toContain("import './src/components/ui/decorativeIcons';");
});
