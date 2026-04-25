import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage";
import "./Playlists.css"; // ✅ Import the new minimal CSS

export default function Playlists() {
  // Saved playlists are persisted locally in this version of the app.
  const [playlists, setPlaylists] = useLocalStorage("ft_playlists", []);
  const [name, setName] = useState("");

  const createFromInput = (items = []) => {
    // A playlist is a named collection of saved video objects.
    if (!name.trim()) return alert("Enter a playlist name");
    const pid = Date.now().toString();
    const p = { id: pid, name: name.trim(), items };
    setPlaylists((prev) => [p, ...prev]);
    setName("");
  };

  const createEmpty = () => createFromInput([]);

  const handleDeletePlaylist = (id) => {
    // Protect against accidental deletion because playlists are persistent.
    if (window.confirm("Are you sure you want to delete this playlist?")) {
      const updated = playlists.filter((p) => p.id !== id);
      setPlaylists(updated);
    }
  };

  return (
    // Overview page for all saved playlists.
    <div className="playlists-container">
      <h2 className="page-title">Your Playlists</h2>

      <div className="create-section">
        <input
          placeholder="Enter playlist name..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="playlist-input"
        />
        <button className="btn create-btn" onClick={createEmpty}>
          + Create
        </button>
      </div>

      {playlists.length === 0 && (
        <div className="empty-msg">No playlists yet. Create one!</div>
      )}

      <ul className="playlist-list">
        {playlists.map((p) => (
          <li key={p.id} className="playlist-card">
            <div className="playlist-info">
              <div>
                <div className="playlist-name">{p.name}</div>
                <div className="playlist-count">
                  {p.items?.length ?? 0} videos
                </div>
              </div>

              <Link to={`/playlist/${p.id}`} className="btn open-btn">
                Open
              </Link>
            </div>

            <button
              className="btn delete-btn"
              onClick={() => handleDeletePlaylist(p.id)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
