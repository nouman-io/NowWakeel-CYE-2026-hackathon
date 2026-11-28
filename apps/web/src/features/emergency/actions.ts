"use server";

import { redirect } from "next/navigation";
import type { AuthState } from "@/lib/auth/actions";
import { catalogRequest,uuid } from "@/lib/catalog/api";
import { punjabCityCoords } from "@/lib/pakistan-cities";
import type { Intake,UrgentRequest } from "./api";
import { urgentRoot,urgentApi } from "./api";

const field=(data:FormData,name:string)=>{
  const value=data.get(name);
  return typeof value==="string"?value.trim():"";
};
async function error(response:Response|null):Promise<AuthState>{
  const info=await response?.json().catch(()=>null);
  const reasons:Record<string,string>={
    URGENT_LAWYER_OR_QUOTE_UNAVAILABLE:"The lawyer is no longer available or the quote changed. Refresh and choose again.",
    URGENT_OPEN_REQUEST:"This intake already has an open request. Check your urgent request history.",
    URGENT_VERSION_CONFLICT:"The request changed or expired. Refresh and review its status.",
    URGENT_RATE_LIMIT:"Too many urgent requests. Wait a few minutes before trying again.",
    URGENT_INTAKE_CONFLICT:"Refresh the intake. Open requests must be resolved before editing it.",
    URGENT_ACCESS_RESTRICTED:"Urgent access is restricted for this account.",
    URGENT_LOCATION_CONSENT_REQUIRED:"The client stopped sharing the on-site meeting location.",
  };
  if(info?.code&&Object.hasOwn(reasons,info.code))return {error:reasons[info.code]};
  if(response?.status===401)return {error:"Sign in again to continue."};
  if(response?.status===422)return {error:"Check the required details and location for this assistance mode."};
  return {error:"This urgent action could not be completed. Refresh and try again."};
}
export async function saveIntake(_state:AuthState,data:FormData):Promise<AuthState>{
  const id=field(data,"id"),mode=field(data,"mode");
  if(id&&!uuid.test(id))return {error:"This intake reference is invalid."};
  const lat=field(data,"latitude"),lon=field(data,"longitude");
  const sLat=field(data,"searchLatitude"),sLon=field(data,"searchLongitude");
  const radiusRaw=Number(field(data,"radiusKm")||"10");
  const radiusKm=Number.isFinite(radiusRaw)?Math.min(400,Math.max(10,Math.round(radiusRaw))):10;
  const offerPkrRaw=field(data,"offerPkr");
  const offerPkr=offerPkrRaw?Number(offerPkrRaw):NaN;
  const offeredAmountMinor=Number.isFinite(offerPkr)&&offerPkr>0?Math.round(offerPkr*100):null;
  const city=field(data,"city"),district=field(data,"district");
  const fallbackCoords = punjabCityCoords(district || city);
  const searchLatitude=sLat?Number(sLat):lat?Number(lat):(fallbackCoords?.latitude ?? null);
  const searchLongitude=sLon?Number(sLon):lon?Number(lon):(fallbackCoords?.longitude ?? null);
  const onsiteLat=lat?Number(lat):(fallbackCoords?.latitude ?? null);
  const onsiteLon=lon?Number(lon):(fallbackCoords?.longitude ?? null);
  const hasOnsiteCoords=onsiteLat!==null&&onsiteLon!==null;
  const body={category:field(data,"category"),situation:field(data,"situation"),mode,city,
    district:district||null,
    radiusKm,
    offeredAmountMinor,
    ...(searchLatitude!==null&&searchLongitude!==null?{searchLatitude,searchLongitude}:{}),
    ...(mode==="ON_SITE"?{address:field(data,"address"),shareLocation:field(data,"shareLocation")==="yes",
      allowRouting:hasOnsiteCoords?(field(data,"allowRouting")==="yes"||!lat):false,
      latitude:onsiteLat,longitude:onsiteLon}:{}),
    ...(id?{version:Number(field(data,"version"))}:{})};
  const response=await catalogRequest(id?`${urgentApi}/intakes/${id}`:`${urgentApi}/intakes`,{
    authenticated:true,method:id?"PATCH":"POST",body});
  if(!response?.ok)return error(response);
  const row=await response.json() as Intake;
  redirect(`${urgentRoot}/available-lawyers?id=${row.id}`);
}
export async function sendRequest(_state:AuthState,data:FormData):Promise<AuthState>{
  const fields=Object.fromEntries(["intakeId","lawyerId","serviceId","feeVersionId"].map(k=>[k,field(data,k)]));
  const idempotencyKey=field(data,"key");
  if(![...Object.values(fields),idempotencyKey].every(value=>uuid.test(value)))return {error:"Select an available lawyer and service."};
  const response=await catalogRequest(`${urgentApi}/requests`,{authenticated:true,method:"POST",idempotencyKey,
    body:{...fields,intakeVersion:Number(field(data,"version")),agreed:field(data,"agreed")==="yes"}});
  if(!response?.ok)return error(response);
  const row=await response.json() as UrgentRequest;
  redirect(`${urgentRoot}/requests/${row.id}`);
}
export async function updateRequest(_state:AuthState,data:FormData):Promise<AuthState>{
  const id=field(data,"id"),operation=field(data,"operation");
  if(!uuid.test(id)||!["accept","decline","cancel","progress","location-consent"].includes(operation))return {error:"Invalid request action."};
  const response=await catalogRequest(`${urgentApi}/requests/${id}/${operation}`,{
    authenticated:true,method:operation==="location-consent"?"PATCH":"POST",
    body:{version:Number(field(data,"version")),...(operation==="progress"?{step:field(data,"step")}:{})}});
  if(!response?.ok)return error(response);
  const row=await response.json() as UrgentRequest;
  redirect(`${row.viewer==="lawyer"?"/lawyer/urgent":`${urgentRoot}/requests`}/${id}`);
}
export async function setAvailability(_state:AuthState,data:FormData):Promise<AuthState>{
  const response=await catalogRequest(`${urgentApi}/availability`,{authenticated:true,method:"POST",body:{
    accepting:field(data,"accepting")==="yes",categories:data.getAll("categories"),modes:data.getAll("modes")}});
  if(!response?.ok)return error(response);
  redirect("/lawyer/urgent");
}
