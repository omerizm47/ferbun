import AsyncStorage from '@react-native-async-storage/async-storage';

/** Waits between the attempts to read a key. */
const RETRY_DELAYS_MS = [150, 600];

/**
 * Read a key, trying twice more before giving up: right after launch the disk can
 * be busy for a moment. Rejects when it stays unreadable, so a caller can tell
 * "nothing stored" (null) from "could not look".
 */
export async function readStored(key: string): Promise<string | null> {
  for (const delay of RETRY_DELAYS_MS) {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  return AsyncStorage.getItem(key);
}
