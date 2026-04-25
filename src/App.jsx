import React from "react";
import { Routes, Route, NavLink, Outlet } from "react-router-dom";

import Home from "./pages/Home";
import VideoPage from "./pages/VideoPage";
import Playlists from "./pages/Playlists";
import PlaylistDetail from "./pages/PlaylistDetail";
import "./App.css";

function Layout() {
  return (
    <div className="app">
      <header className="header">
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <h1 className="focus-title">FocusTube</h1>
          {/* home and playlists 2 nav links */}
          <nav style={{ display: "flex", gap: 12 }}>
            <NavLink
              to="/"
              className={({ isActive }) => (isActive ? "navlink active" : "navlink")}>Home</NavLink>
            <NavLink
              to="/playlists"
              className={({ isActive }) => (isActive ? "navlink active" : "navlink")}> Playlists </NavLink>
          </nav>
        </div>
        {/* <div className="help">
          Space: play/pause • n/p: next/prev • f: fullscreen
        </div> */}
      </header>

      <main style={{ padding: "18px" }}>
        <Outlet />
      </main>

      <footer className="footer"></footer>
    </div>
  );
}

export default function App() {
  return (
    // Central route map for the app.
    // Layout gives every page the same shared header and navigation.
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="video/:videoId" element={<VideoPage />} />
        <Route path="playlists" element={<Playlists />} />
        <Route path="playlist/:pid" element={<PlaylistDetail />} />
        <Route path="*" element={<div>Page not found</div>} />
      </Route>
    </Routes>
  );
}
