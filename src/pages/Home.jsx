// src/pages/Home.jsx
import React, { useEffect, useState } from "react";
import Player from "../components/Player";
import Playlist from "../components/Playlist";
import Timer from "../components/Timer";
import { parseYouTubeId } from "../utils";
import { useLocalStorage } from "../hooks/useLocalStorage";
import "./Home.css";

const SUMMARY_PLACEHOLDER = "Summary will appear here...";
const SUMMARY_API_URL = "http://localhost:4000/api/summary";
const DEFAULT_QUEUE = [
  { id: "FhI19ZW4ArM", title: "Video FhI19ZW4ArM", channel: "Unknown" },
  { id: "6AfiXy3QIog", title: "Video 6AfiXy3QIog", channel: "Unknown" },
  { id: "6vFTrxXuEMY", title: "Video 6vFTrxXuEMY", channel: "Unknown" },
];

export default function Home() {
  // Persistent study-session data.
  // The queue and current index survive refreshes via localStorage.
  const [queue, setQueue] = useLocalStorage("ft_queue", DEFAULT_QUEUE);
  const [currentIndex, setCurrentIndex] = useLocalStorage("ft_current", 0);

  // View state for the current screen.
  const [playing, setPlaying] = useState(false);
  const [summary, setSummary] = useState(SUMMARY_PLACEHOLDER);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [notes, setNotes] = useState("");
  const [input, setInput] = useState("");

  const current = queue[currentIndex];

  const generateSummary = async () => {
    // Send the current video id to the backend.
    // The backend handles transcript fetching and Gemini summarization.
    if (!current?.id) return;

    setLoadingSummary(true);
    setSummary("Generating summary...");

    try {
      const response = await fetch(SUMMARY_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId: current.id }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.details || data?.error || "Failed to generate summary");
      }

      const nextSummary = data?.summary?.trim();
      if (!nextSummary) {
        throw new Error("Summary response was empty");
      }

      setSummary(nextSummary);
    } catch (error) {
      console.error("Error generating summary...", error);
      setSummary(`Unable to generate summary. ${error.message}`);
    } finally {
      setLoadingSummary(false);
    }
  };

  const fetchMetaForId = async (id) => {
    // noembed gives lightweight YouTube metadata without needing
    // the full YouTube Data API setup for this demo.
    try {
      const res = await fetch(
        `https://noembed.com/embed?url=https://www.youtube.com/watch?v=${id}`
      );
      if (!res.ok) throw new Error("noembed failed");
      const data = await res.json();
      return {
        id,
        title: data.title || `Video ${id}`,
        channel: data.author_name || "Unknown",
        description: data.description || "",
      };
    } catch {
      return { id, title: `Video ${id}`, channel: "Unknown", description: "" };
    }
  };

  const addVideo = async () => {
    // Parse user input into a video id, enrich it, then append to the queue.
    const id = parseYouTubeId(input.trim());
    if (!id) return alert("Invalid YouTube URL/ID");

    const meta = await fetchMetaForId(id);
    setQueue((q) => [...q, meta]);
    setInput("");
    setCurrentIndex(queue.length);
    setPlaying(true);
  };

  const playIndex = (i) => {
    setCurrentIndex(i);
    setPlaying(true);
  };

  const removeIndex = (i) => {
    // Keep the selected index valid even after removing items.
    setQueue((prev) => prev.filter((_, idx) => idx !== i));
    setCurrentIndex((cur) =>
      i < cur
        ? Math.max(0, cur - 1)
        : i === cur
        ? Math.min(cur, Math.max(0, queue.length - 2))
        : cur
    );
  };

  const onVideoEnd = () => {
    if (currentIndex < queue.length - 1) {
      setCurrentIndex((i) => i + 1);
      setPlaying(true);
    } else {
      setPlaying(false);
    }
  };

  useEffect(() => {
    // Notes are stored per video so each queued item has separate study notes.
    if (!current?.id) return;
    const saved = localStorage.getItem(`ft_notes_${current.id}`);
    setNotes(saved || "");
  }, [current?.id]);

  useEffect(() => {
    // Clear the previous summary when the active video changes.
    if (!current?.id) {
      setSummary(SUMMARY_PLACEHOLDER);
      return;
    }

    setSummary(SUMMARY_PLACEHOLDER);
  }, [current?.id]);

  const handleNotesChange = (e) => {
    // Auto-save notes on every change for a smoother study flow.
    const val = e.target.value;
    setNotes(val);
    if (current?.id) {
      localStorage.setItem(`ft_notes_${current.id}`, val);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const fixMissingMeta = async () => {
      // Backfill metadata for items that were saved with only an id/title stub.
      const needs = queue
        .map((it, idx) => ({ it, idx }))
        .filter(
          ({ it }) =>
            !it ||
            !it.title ||
            it.title.startsWith("Video ") ||
            it.channel === "Unknown" ||
            it.description === undefined
        );

      if (needs.length === 0) return;

      const updated = await Promise.all(
        queue.map(async (it) => {
          if (
            !it ||
            !it.title ||
            it.title.startsWith("Video ") ||
            it.channel === "Unknown" ||
            it.description === undefined
          ) {
            return fetchMetaForId(it.id);
          }
          return it;
        })
      );

      if (!cancelled) {
        setQueue(updated);
      }
    };

    fixMissingMeta();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue.length]);

  return (
    // Main dashboard:
    // left side contains the active study tools, right side shows the queue.
    <div className="home-grid">
      <section className="player-area">
        <Player videoId={current?.id} playing={playing} onEnded={onVideoEnd} />

        <div className="controls">
          <button onClick={() => setPlaying((p) => !p)}>
            {playing ? "Pause" : "Play"}
          </button>
          <button onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}>
            Prev
          </button>
          <button
            onClick={() =>
              setCurrentIndex((i) =>
                Math.min(i + 1, Math.max(0, queue.length - 1))
              )
            }
          >
            Next
          </button>

          <div className="add">
            <input
              placeholder="YouTube URL or ID"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button onClick={addVideo}>Add</button>
          </div>
        </div>

        <Timer />

        <div className="summary-section">
          <h3>AI Summary</h3>
          <p style={{ whiteSpace: "pre-wrap" }}>
            {loadingSummary ? "Loading..." : summary}
          </p>
          <button onClick={generateSummary} disabled={loadingSummary || !current?.id}>
            Generate Summary
          </button>
        </div>

        <div className="notes-section">
          <h3>Your Notes</h3>
          <textarea
            value={notes}
            onChange={handleNotesChange}
            placeholder="Write your thoughts, ideas, or summary for this video..."
          />
          <div className="notes-hint">Notes are auto-saved for this video</div>
        </div>
      </section>

      <aside className="sidebar">
        <Playlist
          items={queue}
          currentIndex={currentIndex}
          onPlay={playIndex}
          onRemove={removeIndex}
          showLinks
        />
      </aside>
    </div>
  );
}
