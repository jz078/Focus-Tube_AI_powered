import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Player from "../components/Player";

export default function VideoPage(){
  // Standalone player page for opening a single video outside the dashboard.
  const { videoId } = useParams();
  const [playing, setPlaying] = useState(true);
  const navigate = useNavigate();

  return (
    <div style={{maxWidth:980, margin:"0 auto"}}>
      <div style={{marginBottom:12}}>
        <button onClick={() => navigate(-1)} style={{marginRight:8}}>← Back</button>
        <button onClick={() => setPlaying(p => !p)}>{playing ? "Pause" : "Play"}</button>
      </div>

      <div style={{background:"var(--card)",padding:12,borderRadius:8}}>
        <Player videoId={videoId} playing={playing} />
      </div>

      <div style={{marginTop:12,color:"var(--muted)"}}>Video id: {videoId}</div>
    </div>
  );
}
