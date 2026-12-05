import type { summarizeProjection } from "@/lib/studio/editorial-projection";

type Summary = ReturnType<typeof summarizeProjection>;

const STATUS_LABEL: Record<string, string> = {
  PUBLISHED: "Published",
  SCHEDULED: "Scheduled (not yet published)",
  PLANNED_NOT_SCHEDULED: "Planned, not scheduled",
  UNKNOWN_RECONCILE: "Outcome unknown: reconcile before any new post",
  NOT_PLANNED: "Not planned",
};
const WEBSITE_LABEL: Record<string, string> = {
  VERIFIED_LIVE: "Live (verified)",
  PENDING: "Not live",
  MISMATCH: "Mismatch",
  UNKNOWN: "Unknown",
};
const VERIFICATION_LABEL: Record<string, string> = {
  api_verified: "API verified",
  human_confirmed: "Human confirmed",
  read_only_listing: "Read-only listing",
  unverified: "Unverified",
};
const MEASURE_LABEL: Record<string, string> = {
  not_due: "Not due",
  pending: "Pending",
  unavailable: "Unavailable",
  expired: "Expired",
};
const utc = (v: string | null) =>
  v ? `${v.slice(0, 16).replace("T", " ")} UTC` : "Unknown";

export function EditorialPublications({ summary }: { summary: Summary }) {
  const s = summary;
  return (
    <section
      className="s-panel s-analytics-section"
      aria-labelledby="editorial-publications"
    >
      <h2 id="editorial-publications">Editorial publications</h2>
      <p className="s-info-strip" data-testid="editorial-provenance">
        {s.mode === "fixture"
          ? `Fixture data (${s.provenance.kind.replaceAll("_", " ")}), not a live feed. `
          : "Live read-only projection. "}
        As of {utc(s.as_of)}; content source{" "}
        {s.source_revision.content?.slice(0, 7) ?? "unknown"}. Read-only: Studio
        does not publish, schedule or change these records.
      </p>
      <p>
        {s.counts.contentItems} content items · {s.counts.trackingRoutes}{" "}
        tracked links · {s.counts.publications} platform publications (
        {s.counts.amplifications} reshares) · {s.counts.executionIncidents}{" "}
        execution {s.counts.executionIncidents === 1 ? "incident" : "incidents"}
        . Reshares share their original link, so they add reach, not separate
        acquisitions.
      </p>

      <h3>Delivery status</h3>
      <div className="s-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Content</th>
              <th>Website</th>
              <th>Distribution</th>
              <th>Planned slot</th>
            </tr>
          </thead>
          <tbody>
            {s.delivery.map((d) => (
              <tr key={d.content_id}>
                <th scope="row">
                  {d.content_id}
                  {d.studio_content_id ? null : (
                    <small> · not mapped to a Studio item</small>
                  )}
                </th>
                <td>{WEBSITE_LABEL[d.website_state]}</td>
                <td>{STATUS_LABEL[d.status]}</td>
                <td>{d.planned_at ? utc(d.planned_at) : "None"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Publications by tracked link</h3>
      {s.routes.map((r) => (
        <div key={r.tracking_key} className="s-analytics-route">
          <p>
            <strong>{r.short_url}</strong> <small>({r.tracking_key})</small>
          </p>
          {r.publications.length ? (
            <div className="s-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Placement</th>
                    <th>State</th>
                    <th>Evidence</th>
                    <th>Published</th>
                  </tr>
                </thead>
                <tbody>
                  {r.publications.map((p) => (
                    <tr key={p.native_post_key}>
                      <th scope="row">
                        {p.placement === "company_page"
                          ? "Company Page"
                          : "Founder reshare"}
                      </th>
                      <td>{p.state}</td>
                      <td>{VERIFICATION_LABEL[p.verification]}</td>
                      <td>
                        {p.state === "PUBLISHED" || p.state === "DELETED"
                          ? utc(p.published_at)
                          : "Not published"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No platform publication recorded.</p>
          )}
          {r.executions.map((e) => (
            <p
              key={`${e.kind}:${e.native_post_key}`}
              className="s-analytics-row"
            >
              <span>Execution incident: {e.kind.replaceAll("_", " ")}</span>
              <strong>{e.outcome.replaceAll("_", " ").toLowerCase()}</strong>
            </p>
          ))}
          <p>
            Website views for this link:{" "}
            <strong>{r.metrics.content_views ?? "Not available"}</strong> ·
            Gross impressions:{" "}
            <strong>{r.grossImpressions.value ?? "Not available"}</strong>
            {r.perPlacementSplit === "unknown"
              ? " · Split between placements: unknown"
              : null}
          </p>
        </div>
      ))}

      <h3>Measurements</h3>
      <div className="s-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Subject</th>
              <th>Metric</th>
              <th>Source</th>
              <th>Window (UTC)</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {s.measurements.map((m) => (
              <tr
                key={`${m.source}:${m.subject_key}:${m.metric}:${m.window_start}`}
              >
                <th scope="row">{m.subject_key}</th>
                <td>{m.metric.replaceAll("_", " ")}</td>
                <td>{m.source.replaceAll("_", " ")}</td>
                <td>
                  {m.window_start.slice(0, 10)} to {m.window_end.slice(0, 10)}
                </td>
                <td title={m.reason ?? undefined}>
                  {m.state === "observed"
                    ? m.value
                    : `${MEASURE_LABEL[m.state]}: ${m.reason}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>
        Missing, unavailable, expired and not-yet-due measurements are shown as
        such, never as zero. No universal performance score is calculated.
      </small>
    </section>
  );
}
