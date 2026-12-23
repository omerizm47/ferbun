import { Ionicons } from '@expo/vector-icons';

/**
 * An icon is drawn as a letter of an icon font, so a screen reader stops on it
 * and has nothing to say. Every icon in the app stands next to its text or in a
 * control with a label of its own, so none of them is offered to it. Importing
 * this once, before the first screen, is enough.
 */
Ionicons.defaultProps = { ...Ionicons.defaultProps, accessible: false, importantForAccessibility: 'no' };
