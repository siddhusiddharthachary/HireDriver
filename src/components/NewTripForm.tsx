"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { EXTENDED_FARE_PAISE, LOCAL_FARE_PAISE, NIGHT_FEE_PAISE } from "@/lib/constants";
import { apiFetch } from "@/lib/fetcher";
import type { FareTier, FuelType, Transmission, Zone } from "@/lib/types";
import { formatMoney } from "@/lib/utils";

function today() {
  return new Date().toISOString().slice(0, 10);
}

function isNightInIndia() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).formatToParts(new Date());
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "12");
  return hour >= 22 || hour < 6;
}

export function NewTripForm() {
  const router = useRouter();
  const [zones, setZones] = useState<Zone[]>([]);
  const [pickupZoneId, setPickupZoneId] = useState("");
  const [dropZoneId, setDropZoneId] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [destinationAddress, setDestinationAddress] = useState("");
  const [pickupLatitude, setPickupLatitude] = useState<number | null>(null);
  const [pickupLongitude, setPickupLongitude] = useState<number | null>(null);
  const [locationMessage, setLocationMessage] = useState("");
  const [fareTier, setFareTier] = useState<FareTier>("local");
  const [passengerCount, setPassengerCount] = useState(1);
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [makeModel, setMakeModel] = useState("");
  const [transmission, setTransmission] = useState<Transmission>("automatic");
  const [fuelType, setFuelType] = useState<FuelType>("petrol");
  const [seatCount, setSeatCount] = useState(5);
  const [insuranceValidUntil, setInsuranceValidUntil] = useState("");
  const [pucValidUntil, setPucValidUntil] = useState("");
  const [notes, setNotes] = useState("");
  const [ownerPresentConfirmed, setOwnerPresentConfirmed] = useState(false);
  const [documentsConfirmed, setDocumentsConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<{ zones: Zone[] }>("/api/zones")
      .then((response) => {
        setZones(response.zones);
        setPickupZoneId(response.zones[0]?.id ?? "");
        setDropZoneId(response.zones[0]?.id ?? "");
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load pilot zones."));
  }, []);

  const quotedFare = useMemo(() => {
    const base = fareTier === "local" ? LOCAL_FARE_PAISE : EXTENDED_FARE_PAISE;
    return base + (isNightInIndia() ? NIGHT_FEE_PAISE : 0);
  }, [fareTier]);

  function captureLocation() {
    setLocationMessage("");
    if (!navigator.geolocation) {
      setLocationMessage("Location is not supported by this browser. Enter the address manually.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPickupLatitude(position.coords.latitude);
        setPickupLongitude(position.coords.longitude);
        setLocationMessage("Current pickup coordinates captured.");
      },
      () => setLocationMessage("Location permission was not granted. The typed address will be used."),
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!ownerPresentConfirmed || !documentsConfirmed) {
      setError("Confirm both owner-presence and vehicle-document declarations.");
      return;
    }
    setLoading(true);
    try {
      const result = await apiFetch<{ tripId: string }>("/api/trips", {
        method: "POST",
        body: JSON.stringify({
          pickupZoneId,
          dropZoneId,
          pickupAddress,
          destinationAddress,
          pickupLatitude,
          pickupLongitude,
          fareTier,
          passengerCount,
          notes,
          registrationNumber,
          makeModel,
          transmission,
          fuelType,
          seatCount,
          insuranceValidUntil,
          pucValidUntil: fuelType === "electric" ? null : pucValidUntil,
          ownerPresentConfirmed,
          documentsConfirmed,
        }),
      });
      router.push(`/owner/trips/${result.tripId}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create the trip request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="panel order-form form-stack" onSubmit={submit}>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="form-section-heading"><span className="step-number small">1</span><div><h2>Pickup and destination</h2><p>V1 accepts immediate bookings only inside the pilot zones.</p></div></div>
      <div className="form-grid two-columns">
        <label className="field"><span>Pickup zone</span><select required value={pickupZoneId} onChange={(event) => setPickupZoneId(event.target.value)}>{zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}</select></label>
        <label className="field"><span>Destination zone</span><select required value={dropZoneId} onChange={(event) => setDropZoneId(event.target.value)}>{zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}</select></label>
      </div>
      <label className="field"><span>Exact pickup address</span><textarea required minLength={5} maxLength={300} rows={3} value={pickupAddress} onChange={(event) => setPickupAddress(event.target.value)} placeholder="Restaurant, entrance, landmark, floor, or parking bay" /></label>
      <div className="location-row"><button className="button button-secondary button-small" type="button" onClick={captureLocation}>Use my current coordinates</button>{locationMessage && <small>{locationMessage}</small>}</div>
      <label className="field"><span>Destination address</span><textarea required minLength={5} maxLength={300} rows={3} value={destinationAddress} onChange={(event) => setDestinationAddress(event.target.value)} placeholder="Home address and useful landmark" /></label>

      <div className="form-divider" />
      <div className="form-section-heading"><span className="step-number small">2</span><div><h2>Vehicle and fare</h2><p>Only private four-wheelers with valid insurance and PUC are supported.</p></div></div>
      <div className="fare-picker">
        <label className={fareTier === "local" ? "selected" : ""}><input type="radio" name="fareTier" checked={fareTier === "local"} onChange={() => setFareTier("local")} /><strong>Local · ₹299</strong><span>Up to 10 km and 60 minutes</span></label>
        <label className={fareTier === "extended" ? "selected" : ""}><input type="radio" name="fareTier" checked={fareTier === "extended"} onChange={() => setFareTier("extended")} /><strong>Extended · ₹449</strong><span>Up to 20 km and 90 minutes</span></label>
      </div>
      <div className="form-grid two-columns">
        <label className="field"><span>Registration number</span><input required minLength={6} maxLength={20} value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} placeholder="TS09AB1234" /></label>
        <label className="field"><span>Make and model</span><input required minLength={2} maxLength={100} value={makeModel} onChange={(event) => setMakeModel(event.target.value)} placeholder="Hyundai i20" /></label>
        <label className="field"><span>Transmission</span><select value={transmission} onChange={(event) => setTransmission(event.target.value as Transmission)}><option value="automatic">Automatic</option><option value="manual">Manual</option></select></label>
        <label className="field"><span>Fuel type</span><select value={fuelType} onChange={(event) => setFuelType(event.target.value as FuelType)}><option value="petrol">Petrol</option><option value="diesel">Diesel</option><option value="cng">CNG</option><option value="hybrid">Hybrid</option><option value="electric">Electric</option></select></label>
        <label className="field"><span>Seat count</span><input type="number" min={2} max={7} value={seatCount} onChange={(event) => setSeatCount(Number(event.target.value))} /></label>
        <label className="field"><span>Passengers including owner</span><input type="number" min={1} max={Math.max(1, seatCount - 1)} value={passengerCount} onChange={(event) => setPassengerCount(Number(event.target.value))} /></label>
        <label className="field"><span>Insurance valid until</span><input type="date" min={today()} required value={insuranceValidUntil} onChange={(event) => setInsuranceValidUntil(event.target.value)} /></label>
        <label className="field"><span>PUC valid until</span><input type="date" min={today()} required={fuelType !== "electric"} disabled={fuelType === "electric"} value={fuelType === "electric" ? "" : pucValidUntil} onChange={(event) => setPucValidUntil(event.target.value)} /><small>{fuelType === "electric" ? "Not applicable to an electric vehicle in this pilot." : "Required for non-electric vehicles."}</small></label>
      </div>
      <label className="field"><span>Notes for the driver</span><textarea maxLength={500} rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Parking gate, accessibility needs, child seat, or other relevant information" /></label>

      <div className="fare-summary">
        <div><span>Selected fare</span><strong>{formatMoney(fareTier === "local" ? LOCAL_FARE_PAISE : EXTENDED_FARE_PAISE)}</strong></div>
        <div><span>Night fee (10 PM–6 AM)</span><strong>{isNightInIndia() ? formatMoney(NIGHT_FEE_PAISE) : "Not currently applicable"}</strong></div>
        <div className="total"><span>Current quote</span><strong>{formatMoney(quotedFare)}</strong></div>
      </div>

      <label className="checkbox-row"><input type="checkbox" checked={ownerPresentConfirmed} onChange={(event) => setOwnerPresentConfirmed(event.target.checked)} /><span>I confirm that I, or an authorised adult named by me, will remain inside the car for the entire trip. The driver will never take the car alone.</span></label>
      <label className="checkbox-row"><input type="checkbox" checked={documentsConfirmed} onChange={(event) => setDocumentsConfirmed(event.target.checked)} /><span>I confirm the vehicle is privately registered, roadworthy, insured, has valid PUC, and my policy permits an authorised hired driver.</span></label>
      <button className="button button-primary button-large button-full" disabled={loading || zones.length === 0}>{loading ? "Creating request…" : "Continue to payment"}</button>
      <p className="microcopy centered-copy">Destination changes after trip start are not supported in V1. Stop safely and contact support if plans change.</p>
    </form>
  );
}
