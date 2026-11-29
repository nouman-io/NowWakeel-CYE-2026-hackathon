"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AuthForm } from "@/components/auth-form";
import { InputField, SelectField, TextField } from "@/components/form-fields";
import { PakistanLocationFields } from "@/components/pakistan-location-fields";
import { punjabCityCoords, punjabLocation } from "@/lib/pakistan-cities";
import { saveIntake } from "./actions";
import type { Intake, OnlineLawyerPin } from "./api";
import { categories, urgentModes } from "./constants";
import { WorkspaceIcon, type WorkspaceIconName } from "@/components/workspace/icons";
import { WorkspaceHeadingArt } from "@/components/workspace/workspace-heading-art";
import styles from "./intake.module.css";
import { startSearchPolling } from "./search-polling";
import { LocationMap, type NearbyLawyerPin } from "./location-map";
import { deviceLocation, geocodePlaces, type Coordinates, type Place } from "./locations";

const quickCategories = [
  ["police-arrest", "Police detention", "shield"],
  ["family-safety-protection", "Domestic violence", "user"],
  ["court-deadlines", "Court matter", "briefcase"],
  ["other-urgent", "Other urgent matter", "support"],
] as const satisfies readonly (readonly [string, string, WorkspaceIconName])[];

export function UrgentWizard({ initial, profile }: { initial?: Intake; profile?: { city: string | null; district: string | null } }) {
  const [category, setCategory] = useState(initial?.category ?? "");
  const [situation, setSituation] = useState(initial?.situation ?? "");
  const [mode, setMode] = useState(initial?.mode ?? "PHONE");
  const [offerPkr, setOfferPkr] = useState(
    typeof initial?.offeredAmountMinor === "number" && initial.offeredAmountMinor > 0
      ? String(Math.round(initial.offeredAmountMinor / 100))
      : ""
  );
  const [radiusKm, setRadiusKm] = useState<number>(
    typeof initial?.radiusKm === "number" ? Math.min(400, Math.max(10, Math.round(initial.radiusKm))) : 10
  );

  const initialCity = initial?.city ?? profile?.city ?? "";
  const savedLocation = punjabLocation(initialCity);
  const savedDistrict = punjabLocation(initial?.district ?? profile?.district ?? "");
  const [location, setLocation] = useState({
    division: savedLocation?.division ?? initialCity,
    district: savedDistrict?.division === savedLocation?.division
      ? savedDistrict?.district ?? savedLocation?.district ?? ""
      : savedLocation?.district ?? "",
  });
  const [placeLabel, setPlaceLabel] = useState("");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [query, setQuery] = useState("");
  const [showAddressSearch, setShowAddressSearch] = useState(false);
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
  const [onlineLawyers, setOnlineLawyers] = useState<OnlineLawyerPin[]>([]);
  const [allowRouting, setAllowRouting] = useState(initial?.allowRouting ?? true);
  const removedPinRef = useRef(false);

  useEffect(() => {
    if (coords) return;
    let active = true;
    deviceLocation()
      .then((point) => {
        if (!active) return;
        setCoords({ latitude: point.latitude, longitude: point.longitude });
        setPlaceLabel((prev) => prev || "Current location");
      })
      .catch(() => {
        // Silent fallback: user can still pick a pin on the map or choose a city.
      });
    return () => { active = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => startSearchPolling(async (signal) => {
    const qs = new URLSearchParams({ radiusKm: String(radiusKm) });
    if (coords) {
      qs.set("latitude", String(coords.latitude));
      qs.set("longitude", String(coords.longitude));
    }
    if (category) qs.set("category", category);
    if (mode) qs.set("mode", mode);
    const res = await fetch(`/api/emergency-dispatch/online-lawyers?${qs}`, { cache: "no-store", signal });
    if (!res.ok || signal.aborted) return;
    const items = (await res.json()) as OnlineLawyerPin[];
    if (!signal.aborted) setOnlineLawyers(items);
  }), [coords, radiusKm, category, mode]);

  const nearbyPins = useMemo<NearbyLawyerPin[]>(() => (
    onlineLawyers
      .filter((item) => typeof item.latitude === "number" && typeof item.longitude === "number")
      .map((item) => ({
        id: item.lawyerId,
        name: item.displayName,
        latitude: item.latitude as number,
        longitude: item.longitude as number,
        distanceKm: item.distanceKm,
        amountMinor: item.amountMinor ?? undefined,
      }))
  ), [onlineLawyers]);

  async function resolveFallbackPin(queryText: string) {
    if (coords || removedPinRef.current || queryText.trim().length < 2) return;
    try {
      const results = await geocodePlaces("search", new URLSearchParams({ q: queryText.trim() }));
      if (!removedPinRef.current && results[0]) {
        setCoords({ latitude: results[0].latitude, longitude: results[0].longitude });
        setPlaceLabel((prev) => prev || results[0].label);
        setGps("Location pinned for turn-by-turn routing. Drag the pin to refine.");
      }
    } catch {
      // Optional auto-pin; user can still pick a pin on the map manually.
    }
  }

  async function locate() {
    setLocating(true);
    setGps("Detecting your current location…");
    try {
      const point = await deviceLocation();
      const nextCoords = { latitude: point.latitude, longitude: point.longitude };
      removedPinRef.current = false;
      setCoords(nextCoords);
      setPlaceLabel("Current location");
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
    removedPinRef.current = false;
    setCoords({ latitude: place.latitude, longitude: place.longitude });
    setPlaceLabel(place.label);
    setPlaces([]);
    setLookupStatus("Location selected on map. Review your details before searching.");
  }

  function pickFromMap(point: Coordinates) {
    removedPinRef.current = false;
    setCoords(point);
    setPlaceLabel("Selected map pin");
    setGps("Search location selected. Choose your city or look up the pin address.");
  }

  const area = location.district || location.division;
  const locationLabel = placeLabel || (coords ? "Selected map pin" : area || "Choose your location");

  return (
    <div className={styles.intake}>
      <section className={styles.mapCard} aria-label="Search location map">
        <div className={styles.mapHeader}>
          <WorkspaceIcon name="search" />
          {locationLabel}
          {nearbyPins.length > 0 && ` · ${nearbyPins.length} online`}
        </div>
        <LocationMap meeting={coords} radiusKm={coords ? radiusKm : null} nearbyLawyers={nearbyPins} onPick={pickFromMap} appearance="dispatch" overlayPanel />
        <button type="button" data-no-loading className={styles.recenter} aria-label="Use my current location on the map" disabled={locating} onClick={() => void locate()}>
          <WorkspaceIcon name="target" />
        </button>
        <div className={styles.mapLegend}>
          <span />
          {coords ? `${radiusKm} km search radius` : "Click the map to place your pin"}
          {nearbyPins.length > 0 ? ` · ${nearbyPins.length} online ${nearbyPins.length === 1 ? "lawyer" : "lawyers"}` : ""}
        </div>
      </section>
      <AuthForm action={saveIntake} label="Find nearby lawyers">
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
        <div className={styles.controlPanel}>
          <header className={styles.hero} data-workspace-heading>
            <span>Emergency assistance</span>
            <h1>Find legal help near you</h1>
            <p>Tell us where you are and what kind of help you need.</p>
            <WorkspaceHeadingArt />
          </header>

          <section className={`${styles.step} ${styles.locationStep}`} aria-labelledby="urgent-location">
            <h2 id="urgent-location">Your location</h2>
            <p className={styles.sectionHint}>Search for an address, use your current location, or select a point on the map.</p>
            <div className={styles.addressSearch} id="urgent-address-search" data-expanded={showAddressSearch}>
              <WorkspaceIcon name="search" />
              <input type="search" aria-label="Search area or address" placeholder="Search area or address" value={query}
                maxLength={160} onChange={event => setQuery(event.target.value)}
                onKeyDown={event => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (!busy) void lookup();
                  }
                }} />
              <button type="button" data-no-loading aria-label="Search locations" disabled={busy || query.trim().length < 2} onClick={() => void lookup()}>
                <WorkspaceIcon name="arrow" />
              </button>
            </div>
            <button type="button" data-no-loading className={styles.gps} onClick={() => void locate()} disabled={locating}>
              <WorkspaceIcon name="target" /> {locating ? "Detecting location…" : "Use my current location"}
            </button>
            <div className={styles.locationSummary}>
              <WorkspaceIcon name="pin" />
              <span><strong>{locationLabel}</strong><small>{coords ? "Move the pin to adjust your search" : "Use GPS, choose an area, or place a pin"}</small></span>
              <button type="button" data-no-loading className={styles.mobileLocation} aria-expanded={showAddressSearch}
                aria-controls="urgent-address-search" aria-label="Toggle address search" onClick={() => setShowAddressSearch(!showAddressSearch)}>
                <WorkspaceIcon name="search" />
              </button>
              <button type="button" data-no-loading className={styles.mobileLocation} aria-label="Use my current location" disabled={locating} onClick={() => void locate()}>
                <WorkspaceIcon name="target" />
              </button>
            </div>
            {gps && <p role="status">{gps}</p>}
            {lookupStatus && <p role="status">{lookupStatus}</p>}
            {places.length > 0 && <ul className={styles.placeResults}>{places.map((place, index) => (
              <li key={`${place.label}-${index}`}><button type="button" data-no-loading onClick={() => choose(place)}><WorkspaceIcon name="pin" /><span>{place.label}</span></button></li>
            ))}</ul>}
            <div className={styles.locationReview}>
              <h3>Service area</h3>
              <div className={styles.locationFields}>
                <PakistanLocationFields initialCity={initialCity} value={location} onChange={(next) => {
                  setLocation(next);
                  if (!coords && !removedPinRef.current) {
                    const fallback = punjabCityCoords(next.district || next.division);
                    if (fallback) {
                      setCoords(fallback);
                      setPlaceLabel((prev) => prev || next.district || next.division);
                    }
                    if (mode === "ON_SITE" && next.district) {
                      void resolveFallbackPin(`${address.trim() ? `${address.trim()}, ` : ""}${next.district}, Punjab, Pakistan`);
                    }
                  }
                }} required compactLocationClassName={styles.locationRegion} />
              </div>
              {coords && <div className="emergency-actions">
                <button type="button" data-no-loading className={styles.secondary} disabled={busy} onClick={() => void lookup(true)}>Look up pin address</button>
                <button type="button" data-no-loading className={styles.secondary} onClick={() => {
                  removedPinRef.current = true;
                  setCoords(null);
                  setPlaceLabel("");
                  setGps("Pin removed. Matching will use the selected service area.");
                }}>Remove pin</button>
              </div>}
            </div>
          </section>

          <section className={styles.step} aria-labelledby="urgent-problem">
            <h2 id="urgent-problem">What happened?</h2>
            <p className={styles.sectionHint}>Choose the option that best describes your situation.</p>
            <fieldset className={styles.categories} aria-labelledby="urgent-problem">
              {quickCategories.map(([value, label, icon]) => (
                <label key={value}>
                  <input type="radio" name="category" value={value} checked={category === value} onChange={() => setCategory(value)} required />
                  <span><WorkspaceIcon name={icon} />{label}</span>
                </label>
              ))}
            </fieldset>
            <details open={category !== "" && !quickCategories.some(([value]) => value === category) || undefined} onInvalidCapture={event => { event.currentTarget.open = true; }}>
              <summary>More categories</summary>
              <fieldset className={styles.extraCategories} aria-label="More urgent categories">
                {categories.filter(([value]) => !quickCategories.some(([quick]) => quick === value)).map(([value, label]) => (
                  <label key={value}><input type="radio" name="category" value={value} checked={category === value} onChange={() => setCategory(value)} /> {label}</label>
                ))}
              </fieldset>
            </details>
            <TextField name="situation" label="Describe your legal problem" placeholder="What help do you need?"
              value={situation} onChange={e => setSituation(e.target.value)} required maxLength={1500} />
            <div className={styles.assistance}>
              <SelectField name="mode" label="Assistance mode" value={mode} required onChange={e => setMode(e.target.value)}
                options={urgentModes.map(([value, label]) => ({ value, label }))} />
              <small style={{ display: "block", marginTop: "-0.35rem", marginBottom: "0.55rem", color: "#536177", fontSize: "11.5px" }}>
                Select <strong>On site</strong> to share your pin and see the advocate&apos;s live road route after acceptance.
              </small>
              {mode === "ON_SITE" && <>
                <InputField label="Meeting address" name="address" required value={address}
                  onChange={e => setAddress(e.target.value)}
                  onBlur={() => {
                    if (!coords && !removedPinRef.current && address.trim().length >= 4) {
                      void resolveFallbackPin(`${address.trim()}, ${area || "Punjab"}, Pakistan`);
                    }
                  }}
                  maxLength={400} />
                <label className={styles.consent}><input type="checkbox" name="shareLocation" value="yes" required defaultChecked={initial?.shareLocation ?? true} /> Share the meeting location with the advocate you choose.</label>
                {coords && <label className={styles.consent}><input type="checkbox" name="allowRouting" value="yes" checked={allowRouting} onChange={e => setAllowRouting(e.target.checked)} /> Allow road routing after acceptance.</label>}
              </>}
              <InputField name="offerPkr" label="Optional consultation offer (PKR)" type="number" min={500} max={1000000} step={1}
                value={offerPkr} onChange={e => setOfferPkr(e.target.value)} />
            </div>
          </section>

          <section className={styles.step} aria-labelledby="urgent-radius">
            <h2 id="urgent-radius">Search radius ({radiusKm} km)</h2>
            <p className={styles.sectionHint}>Choose how far from your pin to search (10 km – 400 km).</p>
            <input type="hidden" name="radiusKm" value={radiusKm} />
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.65rem" }}>
              <input
                type="range"
                aria-labelledby="urgent-radius"
                min={10}
                max={400}
                step={5}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                style={{ flex: 1 }}
              />
              <strong style={{ minWidth: "4.5rem", textAlign: "right" }}>{radiusKm} km</strong>
            </div>
            <div className="emergency-radius-group" role="group" aria-label="Quick radius presets">
              {([10, 25, 50, 100, 200, 400] as const).map(radius => (
                <button
                  key={radius}
                  type="button"
                  data-no-loading
                  className={radiusKm === radius ? "emergency-pill emergency-pill--active" : "emergency-pill"}
                  onClick={() => setRadiusKm(radius)}
                >
                  {radius} km
                </button>
              ))}
            </div>
            {!coords && <p>Without a pin, results use your service area.</p>}
          </section>
          <footer className={styles.help}><Link href="/client/emergency/requests">Urgent history</Link><p>If someone is in immediate danger, contact local police or rescue services.</p></footer>
        </div>
      </AuthForm>
    </div>
  );
}
