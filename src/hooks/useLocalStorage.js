import { useState, useEffect } from "react";

export function useLocalStorage(key, initialValue) {

  // Read from localStorage once on first render. This function runs only once (on first render), This is called lazy initialization
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initialValue;
    } 
    catch {
      return initialValue;
    }
  });

  useEffect(() => {
    // Persist every state change so data survives page refreshes.
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);

  return [value, setValue];
}
