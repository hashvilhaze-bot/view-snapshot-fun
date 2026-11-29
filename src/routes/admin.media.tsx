import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Module } from "@/components/admin/operations";
import { MediaBrowser, MediaMetadata } from "@/components/admin/media-browser";
import { MediaUpload } from "@/components/admin/media-upload";
import type { MediaAsset } from "@/lib/media-catalog";
export const Route = createFileRoute("/admin/media")({ component: MediaPage });
function MediaPage() {
  const [selected, choose] = useState<MediaAsset>(),
    [refresh, reload] = useState(0);
  return (
    <Module title="ספריית מדיה">
      <section className="ops-panel">
        <MediaUpload
          use="file"
          standalone
          apply={(_url, asset) => {
            choose(asset);
            reload((n) => n + 1);
          }}
        />
      </section>
      <div className="ops-split">
        <section className="ops-panel">
          <MediaBrowser refresh={refresh} pick={choose} />
        </section>
        {selected && (
          <section className="ops-panel">
            <h3>{selected.meta.title || selected.name}</h3>
            {selected.mime.startsWith("image/") && (
              <img className="cms-asset-preview" src={selected.path} alt={selected.meta.alt} />
            )}
            <MediaMetadata
              key={selected.path + selected.revision}
              asset={selected}
              saved={(a) => {
                choose(a);
                reload((n) => n + 1);
              }}
            />
          </section>
        )}
      </div>
    </Module>
  );
}
