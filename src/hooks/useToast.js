import { useCallback, useEffect, useRef, useState } from 'react';

/** `const [message, show] = useToast()` — `show('Saved')` displays it for `duration` ms. */
export default function useToast(duration = 2500) {
  const [message, setMessage] = useState('');
  const timer = useRef(null);

  const show = useCallback(
    (text) => {
      setMessage(text);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(''), duration);
    },
    [duration]
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [message, show];
}
