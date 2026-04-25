// src/pages/Home.jsx
import React, { useEffect, useState } from "react";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Player from "../components/Player";
import Playlist from "../components/Playlist";
import Timer from "../components/Timer";
import { parseYouTubeId } from "../utils";
import { useLocalStorage } from "../hooks/useLocalStorage";
import "./Home.css";

const SUMMARY_PLACEHOLDER = "Summary will appear here...";
const DEFAULT_QUEUE = [
  { id: "FhI19ZW4ArM", title: "Video FhI19ZW4ArM", channel: "Unknown" },
  { id: "6AfiXy3QIog", title: "Video 6AfiXy3QIog", channel: "Unknown" },
  { id: "6vFTrxXuEMY", title: "Video 6vFTrxXuEMY", channel: "Unknown" },
];
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;
const model = genAI?.getGenerativeModel({ model: "gemini-2.5-flash" });

const buildPrompt = ({ title, channel, description }) => `
You are helping a student study from a YouTube video.

Create a clear, accurate summary using only the information below.
Return markdown with exactly these sections:

## Key Idea
- 3 to 5 bullets

## Important Points
- 5 to 8 bullets

## Study Notes
- 3 short bullets focused on revision or takeaways

Keep the writing simple, specific, and useful for studying. Do not invent facts.

Video title: ${title}
Channel: ${channel}
Description: ${description || "Not available"}
`.trim();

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

  const generateSummary = async () => {
    // Frontend-only Gemini flow:
    // fetch metadata here, build the prompt here, and ask Gemini directly.
    if (!current?.id) return;
    if (!model) {
      setSummary("Unable to generate summary. Missing VITE_GEMINI_API_KEY.");
      return;
    }

    setLoadingSummary(true);
    setSummary("Generating summary...");

    try {
      const video =
        current?.description !== undefined && current?.title && current?.channel
          ? current
          : await fetchMetaForId(current.id);

      const prompt = buildPrompt(video);
      const result = await model.generateContent(prompt);
      const nextSummary = result.response.text().trim();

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
