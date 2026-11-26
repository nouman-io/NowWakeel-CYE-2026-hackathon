import { getCatalog } from "@/lib/catalog/api";
import { categories,urgentModes } from "./constants";

export const urgentRoot="/client/emergency";
export const urgentApi="/emergency";
export type Intake={id:string;version:number;category:string;situation:string;mode:string;city:string;district:string|null;
  address:string|null; latitude:number|null;longitude:number|null;shareLocation:boolean;allowRouting:boolean};
export type Quote={lawyerId:string;serviceId:string;feeVersionId:string;displayName:string;serviceName:string;
  scope:string;amountMinor:number;currency:"PKR";durationMinutes:number};
export type Summary={id:string;state:string;city:string;mode:string;category:string;createdAt:string;expiresAt:string};
export type UrgentRequest=Omit<Summary,"createdAt"> & {intakeId:string;version:number;viewer:"client"|"lawyer"; district:string|null;
  situation:string|null;quote:Quote;progress:string|null;handoff:"READY"|"UNAVAILABLE";
  meeting:{address:string;latitude:number|null;longitude:number|null}|null;
  phone:string;video:string;liveTracking:string;history:{event:string;occurredAt:string}[]};
export type Presence={accepting:boolean;fresh:boolean;categories:string[];modes:string[];heartbeatAt:string|null};
export const intakeLookup=(id:string)=>getCatalog<Intake>(`${urgentApi}/intakes/${id}`,true);
export const requestLookup=(id:string)=>getCatalog<UrgentRequest>(`${urgentApi}/requests/${id}`,true);
export function categoryLabel(slug:string){return categories.find(([value])=>value===slug)?.[1]??slug}
export function modeLabel(value:string){return urgentModes.find(([mode])=>mode===value)?.[1]??value}
