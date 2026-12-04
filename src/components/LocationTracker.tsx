"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/fetcher";

export function LocationTracker({ tripId, active }: { tripId: string; active: boolean }) {
  const watchId = useRef<number | null>(null);
  const lastSentAt = useRef(0);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function stop() {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setSharing(false);
    setMessage("Location sharing stopped.");
  }

  function start() {
    setError(""); setMessage("");
    if (!active) {
      setError("Location sharing is available after the driver starts travelling to pickup.");
      return;
    }
    if (!navigator.geolocation) {
      setError("This browser does not support location sharing.");
      return;
    }
    if (watchId.current !== null) return;
    setSharing(true);
    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        const now = Date.now();
        if (now - lastSentAt.current < 10_000) return;
        lastSentAt.current = now;
        void apiFetch(`/api/trips/${tripId}/location`, {
          method: "POST",
          body: JSON.stringify({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracyMeters: position.coords.accuracy,
          }),
        })
          .then(() => setMessage(`Location updated at ${new Date().toLocaleTimeString()}. Keep this page open.`))
          .catch((caught) => setError(caught instanceof Error ? caught.message : "Location update failed."));
      },
      (positionError) => {
        setError(positionError.message || "Location permission was denied.");
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
  }

  useEffect(() => {
    if (!active && watchId.current !== null) stop();
  }, [active]);

  useEffect(() => () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
  }, []);

  return (
    <div className="location-tracker">
      <div><strong>Live location</strong><span>V1 updates only while this page remains open.</span></div>
      <button type="button" className={`button ${sharing ? "button-danger" : "button-secondary"}`} onClick={sharing ? stop : start}>{sharing ? "Stop sharing" : "Share location"}</button>
      {message && <small className="success-text">{message}</small>}
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
