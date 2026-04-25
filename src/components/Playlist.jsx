import React from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Playlist({
  items = [],
  currentIndex = 0,
  onPlay,
  onRemove,
  showLinks = false,
}) {
  const navigate = useNavigate();
  return (
    // Queue sidebar used on the home page.
    // Displays queued videos and provides play/remove actions.
    <div className="playlist">
      <h3>Queue</h3>
      {items.length === 0 && <div className="empty">Queue is empty</div>}
      <ul>
        {items.map((it, idx) => (
          <li
            key={it.id + "-" + idx}
            className={`item ${idx === currentIndex ? "active" : ""}`}
          >
            <img
              src={`https://i.ytimg.com/vi/${it.id}/mqdefault.jpg`}
              alt=""
            />
            <div className="meta">
              <div className="title">
                {showLinks ? (
                  <a
                    style={{ cursor: "pointer" }}
                    onClick={() => navigate(`/video/${it.id}`)}
                  >
                    {it.title}
                  </a>
                ) : (
                  it.title
                )}
              </div>
              <div className="channel">{it.channel}</div>

              {/* show description only if present (no "No description..." fallback) */}
              {it.description && (
                <div className="description">{it.description}</div>
              )}
            </div>

            <div className="actions">
              <button onClick={() => onPlay(idx)}>Play</button>
              <button onClick={() => onRemove(idx)}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
