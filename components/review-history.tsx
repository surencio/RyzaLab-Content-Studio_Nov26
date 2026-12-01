"use client";

import { useState, type ComponentType } from "react";
import type { Package, StudioState } from "@/lib/studio/types";
import { matchesStudioChannel, type StudioChannelFilter } from "@/lib/studio/channel-filter";
import { historyRecords, type HistoryRecord } from "@/lib/studio/review-history";
import { isLongForm } from "@/lib/studio/channel-writing";
import { PostPreview } from "./post-preview";

export function ReviewHistory({
  state, AssetMedia, onPlan, onExport, onOpenLinkedIn, channelFilter = "All channels",
}: {
  state: StudioState;
  AssetMedia: ComponentType<{ source: string; kind?: "image" | "video" | "audio" }>;
  onPlan: (pkg: Package) => void;
  onExport: (pkg: Package) => void;
  onOpenLinkedIn?: (pkg: Package) => void;
  channelFilter?: StudioChannelFilter;
}) {
  const [selected, setSelected] = useState<HistoryRecord>();
  const [showOlder, setShowOlder] = useState({ approved: false, published: false });
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: state.settings.timezone, dateStyle: "medium", timeStyle: "short",
  });

  return (
    <section className="s-review-history" aria-label="Approved and published history">
      <h2>Approved &amp; Published</h2>
      {(["approved", "published"] as const).map(status => {
        const records = historyRecords(state, status).filter(record =>
          record.package ? matchesStudioChannel(channelFilter, record.package.channel) : channelFilter === "All channels");
        return (
          <section key={status} className="s-panel s-review-history-list" aria-label={status === "approved" ? "Approved" : "Published"}>
            <div className="s-section-heading">
              <h3>{status === "approved" ? "Approved · awaiting publication" : "Published"}</h3>
            </div>
            {!records.length && <p className="s-list-row">{status === "approved" ? "No posts awaiting publication." : "No published posts recorded."}</p>}
            {records.slice(0, showOlder[status] ? undefined : 5).map(record => {
              const pkg = record.package;
              return (
                <div className="s-list-row" key={record.id}>
                  <div>
                    <strong>{pkg?.title || "Publication record — saved package unavailable"}</strong>
                    <p>{date.format(new Date(record.at))} · {pkg?.channel || "Unknown channel"}{pkg && ` · ${pkg.format} · Revision ${pkg.revision}`}</p>
                  </div>
                  {pkg && <div className="s-actions">
                    <button className="s-btn" onClick={() => setSelected(record)}>Preview</button>
                    {status === "approved" && pkg.channel === "LinkedIn" && !isLongForm(pkg.channel, pkg.format) && onOpenLinkedIn && (
                      <button className="s-btn" onClick={() => onOpenLinkedIn(pkg)}>LinkedIn publishing handoff</button>
                    )}
                    {status === "approved" && <button className="s-btn" onClick={() => onPlan(pkg)}>Plan publication</button>}
                    <button className="s-btn" onClick={() => onExport(pkg)}>Download package</button>
                  </div>}
                </div>
              );
            })}
            {records.length > 5 && <button className="s-btn" style={{ margin: 16 }}
              onClick={() => setShowOlder(previous => ({ ...previous, [status]: !previous[status] }))}>
              {showOlder[status] ? "Show latest five" : "Show older posts"}
            </button>}
          </section>
        );
      })}
      {selected?.package && <PostPreview
        title={selected.package.title} text={selected.package.text} account={selected.package.account}
        channel={selected.package.channel} format={selected.package.format} media={selected.package.media}
        unsaved={false} review status={selected.status === "published" ? "Published" : "Approved"}
        publicationUrl={selected.schedule?.publicationUrl} AssetMedia={AssetMedia}
        onClose={() => setSelected(undefined)} />}
    </section>
  );
}
