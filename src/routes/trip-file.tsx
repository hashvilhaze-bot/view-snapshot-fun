import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { TripDocument } from "@/components/trip-document";
import type { TripFile } from "@/lib/trips";
import { getTripFile } from "@/lib/trip-api";
export const Route = createFileRoute("/trip-file")({
  component: Page,
  head: () => ({
    meta: [
      { title: "השביל הזה | Private trip" },
      { name: "robots", content: "noindex,nofollow,noarchive" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
});
function Page() {
  const [token, change] = useState("");
  useEffect(() => {
    const read = () => change(location.hash.slice(1) || "-");
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  return token ? <Document key={token} token={token} /> : null;
}
function Document({ token }: { token: string }) {
  const [data, set] = useState<TripFile | null>(),
    [pending, warn] = useState(false);
  useEffect(() => {
    let active = true;
    getTripFile(token)
      .then((value) => {
        if (active) set(value);
      })
      .catch(() => {
        if (active) set(null);
      });
    return () => {
      active = false;
    };
  }, [token]);
  if (!data)
    return (
      <div className="trip-file" role="status">
        {data === null
          ? "הקישור אינו זמין. בקשו מאוהד קישור עדכני. · This link is no longer available. Please request a new link."
          : "טוענים את פרטי הטיול… · Loading…"}
      </div>
    );
  return (
    <div>
      {pending && <p role="status">שומרים… · Saving…</p>}
      <TripDocument
        data={data}
        onReply={async (a) => {
          warn(true);
          try {
            set(await getTripFile(token, a));
          } finally {
            warn(false);
          }
        }}
      />
    </div>
  );
}
