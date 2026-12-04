"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/fetcher";

const TAGS = ["Safe driving", "On time", "Polite", "Clear communication", "Vehicle clean", "Needs improvement"];

export function RatingForm({ tripId, targetLabel }: { tripId: string; targetLabel: string }) {
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function toggle(tag: string) {
    setTags((current) => current.includes(tag) ? current.filter((item) => item !== tag) : current.length < 5 ? [...current, tag] : current);
  }

  async function save() {
    setLoading(true); setError("");
    try {
      await apiFetch("/api/ratings", { method: "POST", body: JSON.stringify({ tripId, rating, tags }) });
      setMessage("Rating saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the rating.");
    } finally { setLoading(false); }
  }

  return (
    <section className="panel">
      <span className="eyebrow">Feedback</span><h2>Rate {targetLabel}</h2>
      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}
      <div className="star-row" aria-label="Rating">{[1,2,3,4,5].map((value) => <button type="button" key={value} className={value <= rating ? "selected" : ""} onClick={() => setRating(value)}>★</button>)}</div>
      <div className="tag-row">{TAGS.map((tag) => <button type="button" key={tag} className={tags.includes(tag) ? "selected" : ""} onClick={() => toggle(tag)}>{tag}</button>)}</div>
      <button type="button" className="button button-secondary" onClick={save} disabled={loading}>{loading ? "Saving…" : "Save rating"}</button>
    </section>
  );
}
