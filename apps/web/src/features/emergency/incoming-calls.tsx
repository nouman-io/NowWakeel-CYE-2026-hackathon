import Link from "next/link";
import { getCatalog } from "@/lib/catalog/api";

type Notice = { requestId: string; mode: "voice" | "video"; participant: string };

export async function IncomingCalls({ lawyer = false }: { lawyer?: boolean }) {
  const result = await getCatalog<Notice[]>("/emergency/calls/incoming", true);
  if (!result.data?.length) return null;
  const path = lawyer ? "/lawyer/urgent" : "/client/emergency/requests";
  return (
    <ul className="call-incoming-list" aria-label="Incoming Emergency calls">
      {result.data.map((item) => (
        <li key={item.requestId} className="call-incoming-banner">
          <div>
            <strong>{item.participant}</strong>
            <span> · Incoming {item.mode === "voice" ? "audio" : "video"} call</span>
          </div>
          <Link className="call-btn call-btn--accept" href={`${path}/${item.requestId}`}>
            Open &amp; answer →
          </Link>
        </li>
      ))}
    </ul>
  );
}
