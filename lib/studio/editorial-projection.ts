// Read-only editorial projection (spec EDITORIAL_PUBLISHING_STUDIO_INTEGRATION_v0.1 §7.1).
// Studio displays production publication facts here; it never writes them back, publishes,
// schedules, or holds provider credentials. Unknown stays unknown: a missing, unavailable,
// expired or not-yet-due measurement is `null` with a reason, never zero.
import type { Channel } from "./types";

export const PROJECTION_SCHEMA_VERSION = 1;

export type WebsiteState = "VERIFIED_LIVE" | "PENDING" | "MISMATCH" | "UNKNOWN";
export type PublicationState =
  "UNPUBLISHED" | "SCHEDULED" | "PUBLISHED" | "DELETED" | "UNKNOWN";
export type Verification =
  "api_verified" | "human_confirmed" | "read_only_listing" | "unverified";
export type Placement = "company_page" | "founder_profile";
export type ObservationState =
  "observed" | "not_due" | "pending" | "unavailable" | "expired";
export type ProvenanceKind =
  "reconstructed_from_source_records" | "synthetic" | "exporter";

export interface ProjectionContent {
  content_id: string;
  /** Explicit approved mapping to a Studio content id; null when unmapped (never title-matched). */
  studio_content_id: string | null;
  channel: Channel;
  website_state: WebsiteState;
  website_checked_at?: string | null;
  planned_at?: string | null;
  native_schedule_state?: string | null;
}
export interface ProjectionDistribution {
  tracking_key: string;
  content_id: string;
  channel: Channel;
  short_url: string;
}
export interface ProjectionPublication {
  native_post_key: string;
  channel: Channel;
  content_id: string;
  tracking_key: string | null;
  parent_post_key: string | null;
  placement: Placement;
  state: PublicationState;
  verification: Verification;
  scheduled_at: string | null;
  published_at: string | null;
  evidence_ref: string;
}
export interface ProjectionExecution {
  content_id: string;
  tracking_key: string;
  kind: string;
  outcome: string;
  native_post_key: string | null;
  at: string | null;
  evidence_ref: string;
}
export interface ProjectionObservation {
  source: string;
  subject_type: "publication" | "tracking_route";
  subject_key: string;
  metric: string;
  window_start: string;
  window_end: string;
  value: number | null;
  state: ObservationState;
  definition_version: number;
  retention_class: string;
  reason: string | null;
}
export interface EditorialProjection {
  schema_version: 1;
  as_of: string;
  mode: "fixture" | "live";
  provenance: { kind: ProvenanceKind; note: string };
  source_revision: Record<string, string>;
  content: ProjectionContent[];
  distributions: ProjectionDistribution[];
  publications: ProjectionPublication[];
  executions: ProjectionExecution[];
  observations: ProjectionObservation[];
}

const FORBIDDEN_KEY =
  /token|secret|password|authori[sz]ation|cookie|bearer|api[_-]?key|raw[_-]?(payload|response)|signed[_-]?url|upload[_-]?url|credential/i;
const PUB_STATES = new Set<PublicationState>([
  "UNPUBLISHED",
  "SCHEDULED",
  "PUBLISHED",
  "DELETED",
  "UNKNOWN",
]);
const VERIFS = new Set<Verification>([
  "api_verified",
  "human_confirmed",
  "read_only_listing",
  "unverified",
]);
const OBS_STATES = new Set<ObservationState>([
  "observed",
  "not_due",
  "pending",
  "unavailable",
  "expired",
]);
const WEB_STATES = new Set<WebsiteState>([
  "VERIFIED_LIVE",
  "PENDING",
  "MISMATCH",
  "UNKNOWN",
]);
const isIso = (v: unknown) =>
  typeof v === "string" && !Number.isNaN(Date.parse(v));
const isStr = (v: unknown): v is string =>
  typeof v === "string" && v.length > 0;

function forbiddenKey(value: unknown, path = "$"): string | null {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const hit = forbiddenKey(value[i], `${path}[${i}]`);
      if (hit) return hit;
    }
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_KEY.test(k)) return `${path}.${k}`;
      const hit = forbiddenKey(v, `${path}.${k}`);
      if (hit) return hit;
    }
  }
  return null;
}

export type ParseResult =
  { ok: true; projection: EditorialProjection } | { ok: false; error: string };

/** Validate an untrusted projection. Rejects rather than repairs. */
export function parseProjection(raw: unknown): ParseResult {
  const fail = (error: string): ParseResult => ({ ok: false, error });
  if (!raw || typeof raw !== "object")
    return fail("projection must be an object");
  const p = raw as EditorialProjection;
  if (p.schema_version !== PROJECTION_SCHEMA_VERSION)
    return fail(`unsupported schema_version ${String(p.schema_version)}`);
  const secret = forbiddenKey(raw);
  if (secret)
    return fail(`credential or raw provider field not allowed: ${secret}`);
  if (!isIso(p.as_of)) return fail("as_of must be an ISO timestamp");
  if (p.mode !== "fixture" && p.mode !== "live")
    return fail("mode must be fixture or live");
  if (!p.provenance || !isStr(p.provenance.kind))
    return fail("provenance required");
  if (p.mode === "live" && p.provenance.kind !== "exporter")
    return fail("live mode requires exporter provenance");
  if (p.mode === "fixture" && p.provenance.kind === "exporter")
    return fail(
      "fixture mode must label reconstructed or synthetic provenance",
    );
  if (
    !p.source_revision ||
    typeof p.source_revision !== "object" ||
    !Object.keys(p.source_revision).length
  )
    return fail("source_revision required");
  for (const k of [
    "content",
    "distributions",
    "publications",
    "executions",
    "observations",
  ] as const)
    if (!Array.isArray(p[k])) return fail(`${k} must be an array`);

  const contentIds = new Set<string>();
  for (const c of p.content) {
    if (!isStr(c.content_id) || contentIds.has(c.content_id))
      return fail(`bad or duplicate content_id ${c.content_id}`);
    if (!WEB_STATES.has(c.website_state))
      return fail(`bad website_state for ${c.content_id}`);
    if (c.studio_content_id !== null && !isStr(c.studio_content_id))
      return fail(`bad studio mapping for ${c.content_id}`);
    if (c.planned_at != null && !isIso(c.planned_at))
      return fail(`bad planned_at for ${c.content_id}`);
    contentIds.add(c.content_id);
  }
  const routes = new Set<string>();
  for (const d of p.distributions) {
    if (!isStr(d.tracking_key) || routes.has(d.tracking_key))
      return fail(`bad or duplicate tracking_key ${d.tracking_key}`);
    if (!contentIds.has(d.content_id))
      return fail(`route ${d.tracking_key} references unknown content`);
    routes.add(d.tracking_key);
  }
  const posts = new Set<string>();
  for (const x of p.publications) {
    if (!isStr(x.native_post_key) || posts.has(x.native_post_key))
      return fail(`bad or duplicate native_post_key ${x.native_post_key}`);
    posts.add(x.native_post_key);
  }
  for (const x of p.publications) {
    const id = x.native_post_key;
    if (!contentIds.has(x.content_id))
      return fail(`publication ${id} references unknown content`);
    if (x.tracking_key !== null && !routes.has(x.tracking_key))
      return fail(`publication ${id} references unissued route`);
    if (x.parent_post_key !== null && !posts.has(x.parent_post_key))
      return fail(`publication ${id} has unknown parent`);
    if (!PUB_STATES.has(x.state) || !VERIFS.has(x.verification))
      return fail(`publication ${id} has bad state`);
    if (!isStr(x.evidence_ref))
      return fail(`publication ${id} needs evidence_ref`);
    if (
      x.verification === "api_verified" &&
      x.state !== "PUBLISHED" &&
      x.state !== "DELETED"
    )
      return fail(
        `publication ${id}: api_verified requires a published outcome`,
      );
    if (x.published_at !== null && !isIso(x.published_at))
      return fail(`publication ${id} bad published_at`);
    if (
      x.state !== "PUBLISHED" &&
      x.state !== "DELETED" &&
      x.published_at !== null
    )
      return fail(`publication ${id}: published_at without a published state`);
    if (x.scheduled_at !== null && !isIso(x.scheduled_at))
      return fail(`publication ${id} bad scheduled_at`);
  }
  for (const e of p.executions) {
    if (!routes.has(e.tracking_key) || !contentIds.has(e.content_id))
      return fail("execution references unknown route");
    if (e.native_post_key && posts.has(e.native_post_key))
      return fail("execution duplicates a publication identity");
  }
  for (const o of p.observations) {
    if (!OBS_STATES.has(o.state))
      return fail(`bad observation state ${o.state}`);
    const known =
      o.subject_type === "publication"
        ? posts.has(o.subject_key)
        : routes.has(o.subject_key);
    if (!known) return fail(`observation subject ${o.subject_key} unknown`);
    if (!isIso(o.window_start) || !isIso(o.window_end))
      return fail("observation window must be ISO");
    if (o.state === "observed") {
      if (
        typeof o.value !== "number" ||
        !Number.isFinite(o.value) ||
        o.value < 0
      )
        return fail(
          `observed ${o.metric} for ${o.subject_key} needs a non-negative value`,
        );
    } else {
      if (o.value !== null)
        return fail(
          `${o.state} ${o.metric} for ${o.subject_key} must not carry a value`,
        );
      if (!isStr(o.reason))
        return fail(
          `${o.state} ${o.metric} for ${o.subject_key} needs a reason`,
        );
    }
  }
  return { ok: true, projection: structuredClone(p) };
}

const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, val) =>
    val && typeof val === "object" && !Array.isArray(val)
      ? Object.fromEntries(
          Object.entries(val).sort(([a], [b]) => a.localeCompare(b)),
        )
      : val,
  );
const TERMINAL = new Set<PublicationState>(["PUBLISHED", "DELETED"]);

export type RefreshOutcome =
  | "applied"
  | "unchanged"
  | "rejected_stale"
  | "rejected_conflict"
  | "rejected_regression"
  | "rejected_source_mismatch";

/** Apply an already-parsed snapshot. Never lets an older or regressing snapshot replace newer evidence. */
export function refreshProjection(
  current: EditorialProjection | null,
  incoming: EditorialProjection,
): { projection: EditorialProjection | null; outcome: RefreshOutcome } {
  if (!current)
    return { projection: structuredClone(incoming), outcome: "applied" };
  const keep = (outcome: RefreshOutcome) => ({ projection: current, outcome });
  if (current.mode !== incoming.mode) return keep("rejected_source_mismatch");
  const cur = Date.parse(current.as_of),
    next = Date.parse(incoming.as_of);
  if (next < cur) return keep("rejected_stale");
  if (next === cur)
    return keep(
      stable(current) === stable(incoming) ? "unchanged" : "rejected_conflict",
    );
  const incomingPosts = new Map(
    incoming.publications.map((x) => [x.native_post_key, x]),
  );
  for (const old of current.publications) {
    const now = incomingPosts.get(old.native_post_key);
    if (!now) return keep("rejected_regression");
    if (TERMINAL.has(old.state) && !TERMINAL.has(now.state))
      return keep("rejected_regression");
    if (old.state === "DELETED" && now.state !== "DELETED")
      return keep("rejected_regression");
  }
  const incomingExec = new Set(incoming.executions.map((e) => stable(e)));
  if (current.executions.some((e) => !incomingExec.has(stable(e))))
    return keep("rejected_regression");
  return { projection: structuredClone(incoming), outcome: "applied" };
}

/** Server-side style scope filter: a viewer sees only records mapped to Studio content they can read. */
export function scopeProjection(
  p: EditorialProjection,
  visibleStudioContentIds: Set<string>,
  canSeeAll: boolean,
): EditorialProjection {
  if (canSeeAll) return structuredClone(p);
  const content = p.content.filter(
    (c) =>
      c.studio_content_id !== null &&
      visibleStudioContentIds.has(c.studio_content_id),
  );
  const ids = new Set(content.map((c) => c.content_id));
  const distributions = p.distributions.filter((d) => ids.has(d.content_id));
  const publications = p.publications.filter((x) => ids.has(x.content_id));
  const routes = new Set(distributions.map((d) => d.tracking_key));
  const posts = new Set(publications.map((x) => x.native_post_key));
  return structuredClone({
    ...p,
    content,
    distributions,
    publications,
    executions: p.executions.filter((e) => ids.has(e.content_id)),
    observations: p.observations.filter((o) =>
      o.subject_type === "publication"
        ? posts.has(o.subject_key)
        : routes.has(o.subject_key),
    ),
  });
}

export type DeliveryStatus =
  | "PUBLISHED"
  | "SCHEDULED"
  | "PLANNED_NOT_SCHEDULED"
  | "UNKNOWN_RECONCILE"
  | "NOT_PLANNED";

const sumIfAll = (values: (number | null)[]) =>
  values.length && values.every((v) => v !== null)
    ? values.reduce<number>((a, b) => a + (b as number), 0)
    : null;

/** Pure read model for the analytics view. Counts content, routes, publications and incidents separately. */
export function summarizeProjection(p: EditorialProjection) {
  const obsFor = (type: ProjectionObservation["subject_type"], key: string) =>
    p.observations.filter(
      (o) => o.subject_type === type && o.subject_key === key,
    );
  const metricValue = (
    obs: ProjectionObservation[],
    metric: string,
  ): number | null => {
    const hits = obs
      .filter((o) => o.metric === metric)
      .sort((a, b) => Date.parse(a.window_start) - Date.parse(b.window_start));
    // Sum only disjoint windows under one definition; cumulative or overlapping
    // snapshots (T+7 and T+14 of the same route) would double-count.
    for (let i = 1; i < hits.length; i++) {
      if (hits[i].definition_version !== hits[0].definition_version)
        return null;
      if (Date.parse(hits[i].window_start) < Date.parse(hits[i - 1].window_end))
        return null;
    }
    return sumIfAll(hits.map((o) => (o.state === "observed" ? o.value : null)));
  };
  const routes = p.distributions.map((d) => {
    const publications = p.publications.filter(
      (x) => x.tracking_key === d.tracking_key,
    );
    const routeObs = obsFor("tracking_route", d.tracking_key);
    const impressions = publications.map((x) =>
      obsFor("publication", x.native_post_key).find(
        (o) => o.metric === "impressions",
      ),
    );
    let grossImpressions: { value: number | null; reason: string | null };
    if (!publications.length)
      grossImpressions = {
        value: null,
        reason: "no publication on this route",
      };
    else if (impressions.some((o) => !o || o.state !== "observed"))
      grossImpressions = {
        value: null,
        reason:
          "missing or unavailable for at least one placement; not comparable",
      };
    else {
      const first = impressions[0]!;
      const comparable = impressions.every(
        (o) =>
          o!.window_start === first.window_start &&
          o!.window_end === first.window_end &&
          o!.definition_version === first.definition_version,
      );
      grossImpressions = comparable
        ? {
            value: impressions.reduce((a, o) => a + (o!.value as number), 0),
            reason: null,
          }
        : {
            value: null,
            reason: "windows or definitions differ; not comparable",
          };
    }
    return {
      tracking_key: d.tracking_key,
      content_id: d.content_id,
      short_url: d.short_url,
      publications,
      executions: p.executions.filter((e) => e.tracking_key === d.tracking_key),
      metrics: {
        content_views: metricValue(routeObs, "content_views"),
        cta_clicks: metricValue(routeObs, "cta_clicks"),
        bookings: metricValue(routeObs, "bookings"),
      },
      grossImpressions,
      perPlacementSplit:
        publications.length > 1
          ? ("unknown" as const)
          : ("single_placement" as const),
    };
  });
  const byState: Partial<Record<PublicationState, number>> = {};
  for (const x of p.publications)
    byState[x.state] = (byState[x.state] || 0) + 1;
  const delivery = p.content.map((c) => {
    const posts = p.publications.filter(
      (x) => x.content_id === c.content_id && !x.parent_post_key,
    );
    const status: DeliveryStatus = posts.some((x) => x.state === "UNKNOWN")
      ? "UNKNOWN_RECONCILE"
      : posts.some((x) => x.state === "PUBLISHED")
        ? "PUBLISHED"
        : posts.some((x) => x.state === "SCHEDULED")
          ? "SCHEDULED"
          : c.planned_at
            ? "PLANNED_NOT_SCHEDULED"
            : "NOT_PLANNED";
    return {
      content_id: c.content_id,
      studio_content_id: c.studio_content_id,
      website_state: c.website_state,
      planned_at: c.planned_at ?? null,
      status,
    };
  });
  const routeTotal = (m: "content_views" | "bookings") => {
    const observed = routes
      .map((r) => r.metrics[m])
      .filter((v): v is number => v !== null);
    return observed.length ? observed.reduce((a, b) => a + b, 0) : null;
  };
  return {
    mode: p.mode,
    provenance: p.provenance,
    as_of: p.as_of,
    source_revision: p.source_revision,
    counts: {
      contentItems: p.content.length,
      trackingRoutes: p.distributions.length,
      publications: p.publications.length,
      amplifications: p.publications.filter((x) => x.parent_post_key !== null)
        .length,
      executionIncidents: p.executions.length,
      byState,
    },
    delivery,
    routes,
    unroutedPublications: p.publications.filter((x) => x.tracking_key === null),
    measurements: p.observations.map((o) => ({ ...o })),
    /** Sum of observed route values only; null when nothing was observed. Partial coverage is reported in `measurements`. */
    totals: {
      content_views: routeTotal("content_views"),
      bookings: routeTotal("bookings"),
    },
  };
}
