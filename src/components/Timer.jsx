import React, { useEffect, useState, useRef } from "react";

export default function Timer() {
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    // Start a one-second countdown while the timer is running.
    // Cleanup avoids multiple intervals building up across renders.
    if (running) {
      intervalRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const reset = (mins = 25) => {
    // Reset also stops the timer so the next session starts cleanly.
    clearInterval(intervalRef.current);
    setSeconds(mins * 60);
    setRunning(false);
  };

  const fmt = (s) => {
    const m = Math.floor(s / 60)
      .toString()
      .padStart(2, "0");
    const ss = (s % 60).toString().padStart(2, "0");
    return `${m}:${ss}`;
  };

  return (
    <div className="timer">
      <div className="time">{fmt(seconds)}</div>
      <div className="timer-controls">
        <button onClick={() => setRunning((r) => !r)}>{running ? "Pause" : "Start"}</button>
        <button onClick={() => reset(25)}>Reset 25</button>
        <button onClick={() => reset(5)}>Short 5</button>
      </div>
    </div>
  );
}
