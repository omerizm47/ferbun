import { useCallback, useRef, useState } from 'react';
import { NativeSyntheticEvent, TextInput, TextInputSelectionChangeEventData } from 'react-native';

/**
 * State for a typed-answer field that is fed both by the system keyboard and by
 * the on-screen Kurmanji letter row (ê î û ş ç x q). Letters from the row are
 * inserted at the caret (replacing any selection) — not appended to the end —
 * so a learner can fix a letter in the middle of a word.
 */
export function useKurdishTextInput() {
  const [value, setValue] = useState('');
  const inputRef = useRef<TextInput>(null);
  const valueRef = useRef('');
  const selectionRef = useRef<{ start: number; end: number } | null>(null);

  const onChangeText = useCallback((text: string) => {
    valueRef.current = text;
    setValue(text);
  }, []);

  const onSelectionChange = useCallback(
    (e: NativeSyntheticEvent<TextInputSelectionChangeEventData>) => {
      selectionRef.current = e.nativeEvent.selection;
    },
    [],
  );

  const insert = useCallback((char: string) => {
    const prev = valueRef.current;
    // No known caret yet (field never focused) → append.
    const sel = selectionRef.current ?? { start: prev.length, end: prev.length };
    const start = Math.max(0, Math.min(sel.start, sel.end, prev.length));
    const end = Math.min(Math.max(sel.start, sel.end), prev.length);
    const next = prev.slice(0, start) + char + prev.slice(end);
    const caret = start + char.length;
    valueRef.current = next;
    selectionRef.current = { start: caret, end: caret };
    setValue(next);
    const input = inputRef.current;
    input?.focus();
    // Move the native caret after React has committed the new value.
    requestAnimationFrame(() => {
      const node = inputRef.current as
        | (TextInput & {
            setSelection?: (s: number, e: number) => void;
            setSelectionRange?: (s: number, e: number) => void; // web (DOM input)
          })
        | null;
      if (!node) return;
      if (typeof node.setSelection === 'function') node.setSelection(caret, caret);
      else if (typeof node.setSelectionRange === 'function') node.setSelectionRange(caret, caret);
    });
  }, []);

  return { value, inputRef, onChangeText, onSelectionChange, insert };
}
