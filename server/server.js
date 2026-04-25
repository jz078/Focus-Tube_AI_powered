import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

// Minimal backend used only to keep the Gemini API key off the client.
const app = express();
app.use(cors());
app.use(express.json());

const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("Missing GEMINI_API_KEY in server environment");
}

const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

const fetchVideoMetadata = async (videoId) => {
  const response = await fetch(
    `https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch metadata (${response.status})`);
  }

  const data = await response.json();

  return {
    title: data.title || `Video ${videoId}`,
    channel: data.author_name || "Unknown",
    description: data.description || "",
  };
};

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

app.post("/api/summary", async (req, res) => {
  try {
    const { videoId } = req.body ?? {};

    if (!videoId || typeof videoId !== "string") {
      return res.status(400).json({ error: "videoId is required" });
    }

    const video = await fetchVideoMetadata(videoId);
    const prompt = buildPrompt(video);
    const result = await model.generateContent(prompt);
    const summary = result.response.text().trim();

    if (!summary) {
      throw new Error("Summary response was empty");
    }

    return res.json({
      summary,
      source: "metadata",
      model: "gemini-2.5-flash",
      video,
    });
  } catch (error) {
    console.error("Summary generation failed:", error);
    return res.status(500).json({
      error: "Failed to generate summary",
      details: error.message,
    });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
