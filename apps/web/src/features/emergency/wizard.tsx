"use client";

import { useState, type FormEvent } from "react";
import { AuthForm } from "@/components/auth-form";
import { InputField, SelectField, TextField } from "@/components/form-fields";
import { PakistanLocationFields } from "@/components/pakistan-location-fields";
import { punjabLocation } from "@/lib/pakistan-cities";
import { saveIntake } from "./actions";
import type { Intake } from "./api";
import { categories, urgentModes } from "./constants";
import { LocationMap } from "./location-map";
import { deviceLocation, geocodePlaces, type Coordinates, type Place } from "./locations";

export function UrgentWizard({ initial, startAt = 0 }: { initial?: Intake; startAt?: number }) {
  const [step, setStep] = useState(initial ? 2 : startAt);
  const [category, setCategory] = useState(initial?.category ?? "");
  const [situation, setSituation] = useState(initial?.situation ?? "");
  const [mode, setMode] = useState(initial?.mode ?? "");
  const [offerPkr, setOfferPkr] = useState(
    typeof initial?.offeredAmountMinor === "number" && initial.offeredAmountMinor > 0
      ? String(Math.round(initial.offeredAmountMinor / 100))
      : ""
  );
  const [radiusKm, setRadiusKm] = useState<5 | 10>(initial?.radiusKm === 5 ? 5 : 10);

  const savedLocation = punjabLocation(initial?.city ?? "");
  const savedDistrict = punjabLocation(initial?.district ?? "");
  const [location, setLocation] = useState({
    division: savedLocation?.division ?? initial?.city ?? "",
    district: savedDistrict?.division === savedLocation?.division
      ? savedDistrict?.district ?? savedLocation?.district ?? ""
      : savedLocation?.district ?? "",
  });
  const [address, setAddress] = useState(initial?.address ?? "");
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [lookupStatus, setLookupStatus] = useState("");

  const initialLat = initial?.searchLatitude ?? initial?.latitude;
  const initialLon = initial?.searchLongitude ?? initial?.longitude;
  const [coords, setCoords] = useState<Coordinates | null>(
    typeof initialLat === "number" && typeof initialLon === "number"
      ? { latitude: initialLat, longitude: initialLon }
      : null
  );
  const [gps, setGps] = useState("");

  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStep(step + 1);
  }

  async function locate() {
    setGps("Detecting your current location…");
    try {
      const point = await deviceLocation();
      const nextCoords = { latitude: point.latitude, longitude: point.longitude };
      setCoords(nextCoords);
      setGps("Location pinned on map. Nearby online lawyers within your radius will be matched.");
      try {
        const results = await geocodePlaces(
          "reverse",
          new URLSearchParams({ latitude: String(point.latitude), longitude: String(point.longitude) })
        );
        const first = results[0];
        if (first) {
          const match = punjabLocation(first.district ?? "") ?? punjabLocation(first.city ?? "");
          if (match) setLocation(match);
          if (mode === "ON_SITE" && !address.trim()) setAddress(first.label);
        }
      } catch {
        // Coordinates remain valid even if reverse lookup is unavailable.
      }
    } catch (error) {
      setGps(`${(error as Error).message} You can click directly on the map or select your city below.`);
    }
  }

  async function lookup(reverse = false) {
    if (reverse ? !coords : query.trim().length < 2) return;
    setBusy(true);
    setPlaces([]);
    setLookupStatus("Looking up locations…");
    try {
      const parameters = reverse && coords
        ? new URLSearchParams({ latitude: String(coords.latitude), longitude: String(coords.longitude) })
        : new URLSearchParams({ q: query.trim() });
      const results = await geocodePlaces(reverse ? "reverse" : "search", parameters);
      setPlaces(results);
      setLookupStatus(results.length ? "Select a matching place." : "No matches found. Try clicking on the map or entering your city manually.");
    } catch (error) {
      setLookupStatus((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function choose(place: Place) {
    const match = punjabLocation(place.district ?? "") ?? punjabLocation(place.city ?? "");
    if (match) setLocation(match);
    if (mode === "ON_SITE" || !address.trim()) setAddress(place.label);
    setCoords({ latitude: place.latitude, longitude: place.longitude });
    setPlaces([]);
    setLookupStatus("Location selected on map. Review your details before searching.");
  }

  function pickFromMap(point: Coordinates) {
    setCoords(point);
    setGps(`Pinned coordinates: ${point.latitude.toFixed(4)}, ${point.longitude.toFixed(4)}`);
  }

  if (step === 0) {
    return (
      <form onSubmit={next}>
        <SelectField
          label="Urgent category"
          required
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={categories.map(([value, label]) => ({ value, label }))}
        />
        <button type="submit">Continue to situation &amp; offer</button>
      </form>
    );
  }

  if (step === 1) {
    return (
      <form onSubmit={next}>
        <TextField
          label="Describe your legal problem"
          placeholder="Explain what happened and what urgent help you need…"
          required
          maxLength={1500}
          value={situation}
          onChange={(e) => setSituation(e.target.value)}
        />
        <SelectField
          label="Assistance mode"
          required
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          options={urgentModes.map(([value, label]) => ({ value, label }))}
        />
        <InputField
          label="Your offer (PKR)"
          type="number"
          min={500}
          max={1000000}
          step={100}
          placeholder="e.g. 3000"
          value={offerPkr}
          onChange={(e) => setOfferPkr(e.target.value)}
        />
        <fieldset className="emergency-radius-fieldset">
          <legend>Nearby search radius</legend>
          <div className="emergency-radius-group">
            <label className="emergency-radius-option">
              <input type="radio" name="wizardRadius" checked={radiusKm === 5} onChange={() => setRadiusKm(5)} />
              <span>Within 5 km</span>
            </label>
            <label className="emergency-radius-option">
              <input type="radio" name="wizardRadius" checked={radiusKm === 10} onChange={() => setRadiusKm(10)} />
              <span>Within 10 km</span>
            </label>
          </div>
        </fieldset>
        <div className="emergency-actions">
          <button type="button" onClick={() => setStep(0)}>Back</button>
          <button type="submit">Continue to location &amp; map</button>
        </div>
      </form>
    );
  }

  return (
    <AuthForm action={saveIntake} label="Search nearby lawyers">
      {initial && (
        <>
          <input type="hidden" name="id" value={initial.id} />
          <input type="hidden" name="version" value={initial.version} />
        </>
      )}
      <input type="hidden" name="category" value={category} />
      <input type="hidden" name="situation" value={situation} />
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="radiusKm" value={radiusKm} />
      <input type="hidden" name="offerPkr" value={offerPkr} />

      <div className="emergency-inset">
        <strong>{categories.find(([v]) => v === category)?.[1] ?? category}</strong> ·{" "}
        {urgentModes.find(([v]) => v === mode)?.[1] ?? mode} ·{" "}
        {offerPkr ? `Offer PKR ${Number(offerPkr).toLocaleString("en-PK")}` : "Open fee"} ·{" "}
        Radius {radiusKm} km
      </div>

      <div className="emergency-radius-bar">
        <span>Search radius:</span>
        <button
          type="button"
          className={radiusKm === 5 ? "emergency-pill emergency-pill--active" : "emergency-pill"}
          onClick={() => setRadiusKm(5)}
        >
          5 km
        </button>
        <button
          type="button"
          className={radiusKm === 10 ? "emergency-pill emergency-pill--active" : "emergency-pill"}
          onClick={() => setRadiusKm(10)}
        >
          10 km
        </button>
        <button type="button" className="emergency-pill" onClick={locate}>
          Use my current location
        </button>
      </div>

      {gps && <p className="emergency-live" role="status">{gps}</p>}

      <InputField
        label="Search your area or address"
        placeholder="e.g. Gulberg III, Lahore"
        value={query}
        maxLength={160}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            if (!busy) void lookup();
          }
        }}
      />
      <div className="emergency-actions">
        <button type="button" disabled={busy || query.trim().length < 2} onClick={() => void lookup()}>
          Search locations
        </button>
        {coords && (
          <>
            <button type="button" disabled={busy} onClick={() => void lookup(true)}>
              Look up pin address
            </button>
            <button
              type="button"
              onClick={() => {
                setCoords(null);
                setGps("Coordinates cleared. City-based matching will be used.");
              }}
            >
              Remove pin
            </button>
          </>
        )}
      </div>
      {lookupStatus && <p className="emergency-live" role="status">{lookupStatus}</p>}
      {places.length > 0 && (
        <ul className="emergency-roster">
          {places.map((place, index) => (
            <li key={`${place.label}-${index}`}>
              <button type="button" onClick={() => choose(place)}>{place.label}</button>
            </li>
          ))}
        </ul>
      )}

      <LocationMap meeting={coords} radiusKm={coords ? radiusKm : null} onPick={pickFromMap} />

      {coords && (
        <>
          <input type="hidden" name="searchLatitude" value={coords.latitude} />
          <input type="hidden" name="searchLongitude" value={coords.longitude} />
          {mode === "ON_SITE" && (
            <>
              <input type="hidden" name="latitude" value={coords.latitude} />
              <input type="hidden" name="longitude" value={coords.longitude} />
            </>
          )}
        </>
      )}

      <PakistanLocationFields initialCity={initial?.city} value={location} onChange={setLocation} required />

      {mode === "ON_SITE" && (
        <>
          <InputField
            label="Meeting address"
            name="address"
            required
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            maxLength={400}
          />
          {coords && (
            <p>
              <label>
                <input type="checkbox" name="allowRouting" value="yes" defaultChecked={initial?.allowRouting} />{" "}
                Allow sending the meeting pin to the road routing provider after acceptance.
              </label>
            </p>
          )}
          <p>
            <label>
              <input type="checkbox" name="shareLocation" value="yes" required defaultChecked={initial?.shareLocation} />{" "}
              Share this meeting location only with the lawyer you choose.
            </label>
          </p>
        </>
      )}
      <p>
        <button type="button" onClick={() => setStep(1)}>Edit problem, offer &amp; mode</button>
      </p>
    </AuthForm>
  );
}
