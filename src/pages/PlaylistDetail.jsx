// src/pages/PlaylistDetail.jsx
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { parseYouTubeId } from "../utils";
import "./PlaylistDetail.css";

export default function PlaylistDetail() {
  const { pid } = useParams();
  const navigate = useNavigate();

  const [playlists, setPlaylists] = useLocalStorage("ft_playlists", []);
  const [input, setInput] = useState("");
  const [error, setError] = useState(null);

  const playlistIndex = playlists.findIndex((p) => p.id === pid);
  if (playlistIndex === -1)
    return <div className="not-found">Playlist not found</div>;

  const playlist = playlists[playlistIndex];

  const savePlaylist = (updated) => {
    // Update only the current playlist inside the stored playlist array.
    const next = playlists.map((p) => (p.id === pid ? updated : p));
    setPlaylists(next);
  };

  const addVideoByUrl = () => {
    // Add a minimal record first; metadata is enriched after load.
    setError(null);
    const id = parseYouTubeId(input.trim());
    if (!id) {
      setError("Invalid YouTube URL or ID");
      return;
    }

    const item = { id, title: `Video ${id}`, channel: "Unknown" };
    const updated = {
      ...playlist,
      items: [...(playlist.items || []), item],
    };
    savePlaylist(updated);
    setInput("");
  };

  const addQueueToPlaylist = () => {
    // Lets the user save the current study queue into a reusable playlist.
    try {
      const rawQueue = localStorage.getItem("ft_queue");
      const queue = rawQueue ? JSON.parse(rawQueue) : [];
      if (!queue || queue.length === 0) {
        setError("No videos in current queue to add.");
        return;
      }
      const updated = {
        ...playlist,
        items: [...(playlist.items || []), ...queue],
      };
      savePlaylist(updated);
      setError(null);
    } catch {
      setError("Failed to read current queue.");
    }
  };

  const removeAt = (idx) => {
    // Remove one playlist item by index.
    const updated = {
      ...playlist,
      items: (playlist.items || []).filter((_, i) => i !== idx),
    };
    savePlaylist(updated);
  };

  const playAll = () => {
    // Merge playlist videos into the live queue and jump back home to study.
    try {
      const rawQueue = localStorage.getItem("ft_queue");
      const existingQueue = rawQueue ? JSON.parse(rawQueue) : [];

      const newVideos = playlist.items || [];
      if (newVideos.length === 0) {
        setError("No videos to play in this playlist.");
        return;
      }

      const updatedQueue = [...existingQueue, ...newVideos];
      localStorage.setItem("ft_queue", JSON.stringify(updatedQueue));

      if (!existingQueue.length) {
        localStorage.setItem("ft_current", "0");
      }

      navigate("/");
    } catch (err) {
      console.error("Error adding playlist to queue:", err);
      setError("Something went wrong while adding videos to the queue.");
    }
  };

  // ✅ Fetch YouTube video description for each video
  useEffect(() => {
    const fetchDescriptions = async () => {
      // Enrich playlist items with titles/channel/description after page load.
      const updatedItems = await Promise.all(
        (playlist.items || []).map(async (it) => {
          if (it.description) return it;

          try {
            const res = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${it.id}`);
            const data = await res.json();

            return {
              ...it,
              title: data.title || it.title,
              channel: data.author_name || "Unknown",
              description: data.description || "",
            };
          } catch {
            return { ...it, description: "" };
          }
        })
      );

      savePlaylist({ ...playlist, items: updatedItems });
    };

    fetchDescriptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    // Detail page for managing one playlist.
    <div className="playlist-detail-container">
      <div className="playlist-header">
        <h2>{playlist.name}</h2>
        <div className="header-buttons">
          <button className="btn play-btn" onClick={playAll}>
            ▶ Play all
          </button>
          <button
            className="btn rename-btn"
            onClick={() => {
              const newName = prompt("Rename playlist", playlist.name);
              if (newName !== null && newName.trim() !== "") {
                savePlaylist({ ...playlist, name: newName.trim() });
              }
            }}
          >
            ✏ Rename
          </button>
        </div>
      </div>

      <div className="add-video-section">
        <input
          className="url-input"
          placeholder="Paste YouTube URL or video ID"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="btn add-btn" onClick={addVideoByUrl}>
          Add
        </button>
        <button className="btn queue-btn" onClick={addQueueToPlaylist}>
          ➕ Add current queue
        </button>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <div className="playlist-videos">
        {(playlist.items?.length ?? 0) === 0 && (
          <div className="empty">No videos in this playlist</div>
        )}

        <ul className="video-list">
          {(playlist.items || []).map((it, idx) => (
            <li key={it.id + "-" + idx} className="video-item">
              <img
                src={`https://i.ytimg.com/vi/${it.id}/mqdefault.jpg`}
                alt=""
                className="thumbnail"
              />
              <div className="video-info">
                <div className="video-title">{it.title}</div>
                <div className="video-channel">{it.channel}</div>
                {/* ✅ Only show if there’s an actual description
                {it.description && (
                  <div className="video-description">{it.description}</div>
                )} */}
              </div>
              <div className="video-actions">
                <a href={`/video/${it.id}`} className="btn small-btn open-btn">
                  Open
                </a>
                <button
                  className="btn small-btn remove-btn"
                  onClick={() => {
                    if (confirm("Remove this video from playlist?"))
                      removeAt(idx);
                  }}
                >
                  ❌ Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
