import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Refresh due counts after time passes or the app returns to the foreground. */
export function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    const subscription = AppState.addEventListener('change', () => setNow(Date.now()));
    return () => { clearInterval(timer); subscription.remove(); };
  }, []);
  return now;
}
