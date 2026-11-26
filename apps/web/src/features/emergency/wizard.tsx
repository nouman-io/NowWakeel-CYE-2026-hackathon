"use client";

import { useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { InputField, SelectField, TextField } from "@/components/form-fields";
import { PakistanLocationFields } from "@/components/pakistan-location-fields";
import { punjabLocation } from "@/lib/pakistan-cities";
import { saveIntake } from "./actions";
import type { Intake } from "./api";
import { categories, urgentModes } from "./constants";
import { WorkspaceIcon } from "@/components/workspace/icons";
import styles from "./intake.module.css";
import { LocationMap } from "./location-map";
import { deviceLocation, geocodePlaces, type Coordinates, type Place } from "./locations";

export function UrgentWizard({ initial, profile }: { initial?: Intake; profile?: { city: string | null; district: string | null } }) {
  const [category, setCategory] = useState(initial?.category ?? "");
  const [situation, setSituation] = useState(initial?.situation ?? "");
  const [mode, setMode] = useState(initial?.mode ?? "");
  const [offerPkr, setOfferPkr] = useState(
    typeof initial?.offeredAmountMinor === "number" && initial.offeredAmountMinor > 0
      ? String(Math.round(initial.offeredAmountMinor / 100))
      : ""
  );
  const [radiusKm, setRadiusKm] = useState<5 | 10>(initial?.radiusKm === 5 ? 5 : 10);

  const initialCity = initial?.city ?? profile?.city ?? "";
  const savedLocation = punjabLocation(initialCity);
  const savedDistrict = punjabLocation(initial?.district ?? profile?.district ?? "");
  const [location, setLocation] = useState({
    division: savedLocation?.division ?? initialCity,
    district: savedDistrict?.division === savedLocation?.division
      ? savedDistrict?.district ?? savedLocation?.district ?? ""
      : savedLocation?.district ?? "",
  });
  const [address, setAddress] = useState(initial?.address ?? "");
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [lookupStatus, setLookupStatus] = useState("");

  const initialLat = initial?.searchLatitude ?? initial?.latitude;
  const initialLon = initial?.searchLongitude ?? initial?.longitude;
  const [coords, setCoords] = useState<Coordinates | null>(
    typeof initialLat === "number" && typeof initialLon === "number"
      ? { latitude: initialLat, longitude: initialLon }
      : null
  );
  const [gps, setGps] = useState("");

  async function locate() {
    setLocating(true);
    setGps("Detecting your current location…");
    try {
      const point = await deviceLocation();
      const nextCoords = { latitude: point.latitude, longitude: point.longitude };
      setCoords(nextCoords);
      setGps("GPS location selected. Review the service area before searching.");
    } catch (error) {
      setGps(`${(error as Error).message} Pick a point on the map or select your city.`);
    } finally {
      setLocating(false);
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
    setGps("Search location selected. Choose your city or look up the pin address.");
  }

  return (
    <div className={styles.intake}>
      <AuthForm action={saveIntake} label="Find nearby advocates">
        {initial && <>
          <input type="hidden" name="id" value={initial.id} />
          <input type="hidden" name="version" value={initial.version} />
        </>}
        {coords && <>
          <input type="hidden" name="searchLatitude" value={coords.latitude} />
          <input type="hidden" name="searchLongitude" value={coords.longitude} />
          {mode === "ON_SITE" && <>
            <input type="hidden" name="latitude" value={coords.latitude} />
            <input type="hidden" name="longitude" value={coords.longitude} />
          </>}
        </>}
        <section className={styles.mapCard} aria-label="Search location map">
          <div className={styles.mapHeader}>
            <span><WorkspaceIcon name="siren" />{coords ? "Search location selected" : "Choose a search location"}</span>
            <span>{coords ? `${radiusKm} km radius` : "Service-area search available"}</span>
          </div>
          <LocationMap meeting={coords} radiusKm={coords ? radiusKm : null} onPick={pickFromMap} />
        </section>

        <div className={styles.controlPanel}>
          <header className={styles.hero}>
            <span>Urgent legal assistance</span>
            <h1>Every minute matters.</h1>
            <p>Find online advocates near your location. You choose whose response to accept.</p>
          </header>

          <section className={styles.step} aria-labelledby="urgent-location">
            <h2 id="urgent-location"><span>01</span> Your location</h2>
            <button type="button" data-no-loading className={styles.secondary} onClick={() => void locate()} disabled={locating}>
              <WorkspaceIcon name="search" /> {locating ? "Detecting location…" : "Use my current location"}
            </button>
            {gps && <p role="status">{gps}</p>}
            <details>
              <summary>Find an address or edit location</summary>
              <InputField label="Search your area or address" placeholder="e.g. Gulberg III, Lahore" value={query}
                maxLength={160} onChange={event => setQuery(event.target.value)}
                onKeyDown={event => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (!busy) void lookup();
                  }
                }} />
              <div className="emergency-actions">
                <button type="button" data-no-loading className={styles.secondary} disabled={busy || query.trim().length < 2} onClick={() => void lookup()}>Search locations</button>
                {coords && <>
                  <button type="button" data-no-loading className={styles.secondary} disabled={busy} onClick={() => void lookup(true)}>Look up pin address</button>
                  <button type="button" data-no-loading className={styles.secondary} onClick={() => {
                    setCoords(null);
                    setGps("Pin removed. Matching will use the selected service area.");
                  }}>Remove pin</button>
                </>}
              </div>
              {lookupStatus && <p role="status">{lookupStatus}</p>}
              {places.length > 0 && <ul className="emergency-roster">{places.map((place, index) => (
                <li key={`${place.label}-${index}`}><button type="button" data-no-loading className={styles.secondary} onClick={() => choose(place)}>{place.label}</button></li>
              ))}</ul>}
            </details>
            <div className={styles.locationFields}>
              <PakistanLocationFields initialCity={initialCity} value={location} onChange={setLocation} required />
            </div>
          </section>

          <section className={styles.step} aria-labelledby="urgent-problem">
            <h2 id="urgent-problem"><span>02</span> What happened?</h2>
            <SelectField name="category" label="Urgent category" value={category} required onChange={e => setCategory(e.target.value)}
              options={categories.map(([value, label]) => ({ value, label }))} />
            <TextField name="situation" label="Describe your legal problem" placeholder="Explain what happened and what help you need."
              value={situation} onChange={e => setSituation(e.target.value)} required maxLength={1500} />
            <SelectField name="mode" label="Assistance mode" value={mode} required onChange={e => setMode(e.target.value)}
              options={urgentModes.map(([value, label]) => ({ value, label }))} />
            {mode === "ON_SITE" && <>
              <InputField label="Meeting address" name="address" required value={address} onChange={e => setAddress(e.target.value)} maxLength={400} />
              <label className={styles.consent}><input type="checkbox" name="shareLocation" value="yes" required defaultChecked={initial?.shareLocation} /> Share the meeting location with the advocate you choose.</label>
              {coords && <label className={styles.consent}><input type="checkbox" name="allowRouting" value="yes" defaultChecked={initial?.allowRouting} /> Allow road routing after acceptance.</label>}
            </>}
          </section>

          <section className={styles.step} aria-labelledby="urgent-radius">
            <h2 id="urgent-radius"><span>03</span> Search radius</h2>
            <div className="emergency-radius-group" role="group" aria-labelledby="urgent-radius">
              {([5, 10] as const).map(radius => (
                <label className="emergency-radius-option" key={radius}>
                  <input type="radio" name="radiusKm" value={radius} checked={radiusKm === radius} onChange={() => setRadiusKm(radius)} />
                  <span>{radius} km</span>
                </label>
              ))}
            </div>
            {!coords && <p>Without a pin, results use your service area.</p>}
            <details open={offerPkr ? true : undefined}>
              <summary>Optional consultation offer</summary>
              <InputField name="offerPkr" label="Your offer (PKR)" type="number" min={500} max={1000000} step={1}
                placeholder="e.g. 3000" value={offerPkr} onChange={e => setOfferPkr(e.target.value)} />
            </details>
          </section>
        </div>
      </AuthForm>
    </div>
  );
}
