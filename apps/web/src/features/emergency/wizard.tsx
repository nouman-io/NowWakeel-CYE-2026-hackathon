"use client";

import { useState,type FormEvent } from "react";
import { AuthForm } from "@/components/auth-form";
import { InputField,SelectField,TextField } from "@/components/form-fields";
import { PakistanLocationFields } from "@/components/pakistan-location-fields";
import { punjabLocation } from "@/lib/pakistan-cities";
import { saveIntake } from "./actions";
import type { Intake } from "./api";
import { categories,urgentModes } from "./constants";
import { LocationMap } from "./location-map";
import { deviceLocation, geocodePlaces, type Place } from "./locations";

export function UrgentWizard({initial,startAt=0}:{initial?:Intake;startAt?:number}){
  const [step,setStep]=useState(initial?2:startAt);
  const [category,setCategory]=useState(initial?.category??"");
  const [situation,setSituation]=useState(initial?.situation??"");
  const [mode,setMode]=useState(initial?.mode??"");
  const savedLocation = punjabLocation(initial?.city ?? "");
  const savedDistrict = punjabLocation(initial?.district ?? "");
  const [location, setLocation] = useState({
    division: savedLocation?.division ?? initial?.city ?? "",
    district: savedDistrict?.division === savedLocation?.division ? savedDistrict?.district ?? savedLocation?.district ?? "" : savedLocation?.district ?? "",
  });
  const [address,setAddress]=useState(initial?.address??"");
  const [query,setQuery]=useState("");
  const [places,setPlaces]=useState<Place[]>([]);
  const [busy,setBusy]=useState(false);
  const [lookupStatus,setLookupStatus]=useState("");
  const [coords,setCoords]=useState<{latitude:number;longitude:number}|null>(
    typeof initial?.latitude==="number"&&typeof initial?.longitude==="number"
      ?{latitude:initial.latitude,longitude:initial.longitude}:null);
  const [gps,setGps]=useState("");
  function next(event:FormEvent<HTMLFormElement>){event.preventDefault();setStep(step+1)}
  async function locate(){
    setGps("Requesting device location…");
    try {
      setCoords(await deviceLocation());
      setGps("Meeting pin centered on your device location.");
    } catch(error) {
      setGps(`${(error as Error).message} Continue with a manual address.`);
    }
  }
  async function lookup(reverse=false){
    if (reverse ? !coords : query.trim().length < 2) return;
    setBusy(true);
    setPlaces([]);
    setLookupStatus("Looking up locations…");
    try {
      const parameters=reverse&&coords
        ?new URLSearchParams({latitude:String(coords.latitude),longitude:String(coords.longitude)})
        :new URLSearchParams({q:query.trim()});
      const results=await geocodePlaces(reverse?"reverse":"search",parameters);
      setPlaces(results);
      setLookupStatus(results.length?"Select a matching place.":"No matches found. Try a different search or enter the address manually.");
    } catch(error) {
      setLookupStatus((error as Error).message);
    } finally { setBusy(false) }
  }
  function choose(place: Place) {
    const match = punjabLocation(place.district ?? "") ?? punjabLocation(place.city ?? "");
    if ((place.city || place.district) && !match) {
      setLookupStatus("Choose a location in a supported Punjab district.");
      return;
    }
    if (match) setLocation(match);
    setAddress(place.label);
    setCoords({latitude:place.latitude,longitude:place.longitude});
    setPlaces([]);
    setLookupStatus("Location selected. Check the city, district and address before submitting.");
  }
  if(step===0)return <form onSubmit={next}>
    <SelectField label="Urgent category" required value={category} onChange={e=>setCategory(e.target.value)}
      options={categories.map(([value,label])=>({value,label}))}/>
    <button type="submit">Continue to situation</button>
  </form>;
  if(step===1)return <form onSubmit={next}>
    <TextField label="Situation details" required maxLength={1500} value={situation} onChange={e=>setSituation(e.target.value)}/>
    <SelectField label="Assistance mode" required value={mode} onChange={e=>setMode(e.target.value)}
      options={urgentModes.map(([value,label])=>({value,label}))}/>
    <button type="button" onClick={()=>setStep(0)}>Back</button>{" "}
    <button type="submit">Continue to location</button>
  </form>;
  return <AuthForm action={saveIntake} label="Find available lawyers">
    {initial&&<><input type="hidden" name="id" value={initial.id}/><input type="hidden" name="version" value={initial.version}/></>}
    <input type="hidden" name="category" value={category}/><input type="hidden" name="situation" value={situation}/>
    <input type="hidden" name="mode" value={mode}/>
    <PakistanLocationFields initialCity={initial?.city} value={location} onChange={setLocation} required />
    {mode==="ON_SITE"&&<>
      <InputField label="Meeting address" name="address" required value={address} onChange={event=>setAddress(event.target.value)} maxLength={400}/>
      <InputField label="Search for an address or place" value={query} maxLength={160}
        onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{
          if(event.key==="Enter"){event.preventDefault();if(!busy)void lookup()}
        }}/>
      <button type="button" disabled={busy||query.trim().length<2} onClick={()=>void lookup()}>Search locations</button>
      {lookupStatus&&<p className="emergency-live" role="status">{lookupStatus}</p>}
      {places.length>0&&<ul>{places.map((place,index)=><li key={`${place.label}-${index}`}>
        <button type="button" onClick={()=>choose(place)}>{place.label}</button>
      </li>)}</ul>}
      <LocationMap meeting={coords} onPick={setCoords}/>
      <p><button type="button" onClick={locate}>Use my location (optional)</button></p>
      {gps&&<p className="emergency-live" role="status">{gps}</p>}
      {coords&&<><input type="hidden" name="latitude" value={coords.latitude}/>
        <input type="hidden" name="longitude" value={coords.longitude}/>
        <button type="button" disabled={busy} onClick={()=>void lookup(true)}>Look up pin address</button>{" "}
        <button type="button" onClick={()=>{setCoords(null);setGps("Coordinates removed. Your manual address can still be used.");}}>Remove coordinates</button>
        <p><label><input type="checkbox" name="allowRouting" value="yes" defaultChecked={initial?.allowRouting}/> Allow sending the meeting pin to the road routing provider after acceptance.</label></p></>}
      <p><label><input type="checkbox" name="shareLocation" value="yes" required/> Share this meeting location only with the selected lawyer after acceptance.</label></p>
    </>}
    <p><button type="button" onClick={()=>setStep(1)}>Edit situation and mode</button></p>
  </AuthForm>;
}
