import React, { forwardRef, useEffect, useRef } from "react";

const Player = forwardRef(({ videoId, playing, onEnded }, ref) => {
  const iframeRef = useRef();

  // Build a more focused YouTube embed URL.
  // These parameters reduce related-video noise and follow app play state.
  const src = videoId
    ? `https://www.youtube.com/embed/${videoId}?autoplay=${playing ? 1 : 0}&controls=1&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1`
    : "";

  // Placeholder hook for future iframe event handling.
  // A production version would parse real YouTube player messages here.
  useEffect(() => {
    function handleMessage(e) {
      const data = typeof e.data === "string" ? e.data : JSON.stringify(e.data);
      void data;
      void onEnded;
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onEnded]);

  // Expose the iframe DOM node to parent components when needed.
  useEffect(() => {
    if (ref) {
      if (typeof ref === "function") ref(iframeRef.current);
      else ref.current = iframeRef.current;
    }
  }, [ref]);

  return (
    <div className="player">
      {videoId ? (
        <iframe
          ref={iframeRef}
          title="FocusTube Player"
          src={src}
          allow="autoplay; fullscreen; picture-in-picture"
          frameBorder="0"
        />
      ) : (
        <div className="empty">Paste a YouTube URL or ID to start</div>
      )}
    </div>
  );
});

export default Player;
