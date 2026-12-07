import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseProjection,
  refreshProjection,
  scopeProjection,
  summarizeProjection,
  type EditorialProjection,
} from "../lib/studio/editorial-projection";
import { EDITORIAL_PROJECTION_FIXTURE } from "../lib/studio/editorial-projection.fixture";

const clone = <T>(v: T): T => structuredClone(v);
const fixture = () =>
  clone(EDITORIAL_PROJECTION_FIXTURE) as EditorialProjection;
const parsed = (raw: unknown) => {
  const r = parseProjection(raw);
  if (!r.ok) throw new Error(r.error);
  return r.projection;
};

// SYNTHETIC fixture (not a real record): one route, a Company Page post and a
// commentary reshare that inherits the route, plus scheduled/unknown posts.
function synthetic(): EditorialProjection {
  return parsed({
    schema_version: 1,
    as_of: "2026-12-01T00:00:00Z",
    mode: "fixture",
    provenance: { kind: "synthetic", note: "spec T11 example" },
    source_revision: { content: "synthetic" },
    content: [
      {
        content_id: "example-note",
        studio_content_id: "c1",
        channel: "LinkedIn",
        website_state: "VERIFIED_LIVE",
      },
      {
        content_id: "other-note",
        studio_content_id: "c2",
        channel: "LinkedIn",
        website_state: "PENDING",
      },
    ],
    distributions: [
      {
        tracking_key: "example-key",
        content_id: "example-note",
        channel: "LinkedIn",
        short_url: "https://example.invalid/n/demo",
      },
      {
        tracking_key: "other-key",
        content_id: "other-note",
        channel: "LinkedIn",
        short_url: "https://example.invalid/n/other",
      },
    ],
    publications: [
      {
        native_post_key: "page-post",
        channel: "LinkedIn",
        content_id: "example-note",
        tracking_key: "example-key",
        parent_post_key: null,
        placement: "company_page",
        state: "PUBLISHED",
        verification: "api_verified",
        scheduled_at: null,
        published_at: "2026-11-17T14:02:00Z",
        evidence_ref: "synthetic:page",
      },
      {
        native_post_key: "reshare-post",
        channel: "LinkedIn",
        content_id: "example-note",
        tracking_key: "example-key",
        parent_post_key: "page-post",
        placement: "founder_profile",
        state: "PUBLISHED",
        verification: "human_confirmed",
        scheduled_at: null,
        published_at: null,
        evidence_ref: "synthetic:reshare",
      },
      {
        native_post_key: "sched-post",
        channel: "LinkedIn",
        content_id: "other-note",
        tracking_key: "other-key",
        parent_post_key: null,
        placement: "company_page",
        state: "SCHEDULED",
        verification: "human_confirmed",
        scheduled_at: "2026-12-08T14:00:00Z",
        published_at: null,
        evidence_ref: "synthetic:sched",
      },
      {
        native_post_key: "unknown-post",
        channel: "LinkedIn",
        content_id: "other-note",
        tracking_key: "other-key",
        parent_post_key: null,
        placement: "company_page",
        state: "UNKNOWN",
        verification: "unverified",
        scheduled_at: null,
        published_at: null,
        evidence_ref: "synthetic:unknown",
      },
    ],
    executions: [],
    observations: [
      {
        source: "linkedin_native",
        subject_type: "publication",
        subject_key: "page-post",
        metric: "impressions",
        window_start: "2026-11-17T00:00:00Z",
        window_end: "2026-11-24T00:00:00Z",
        value: 300,
        state: "observed",
        definition_version: 1,
        retention_class: "fixture",
        reason: null,
      },
      {
        source: "linkedin_native",
        subject_type: "publication",
        subject_key: "reshare-post",
        metric: "impressions",
        window_start: "2026-11-17T00:00:00Z",
        window_end: "2026-11-24T00:00:00Z",
        value: 500,
        state: "observed",
        definition_version: 1,
        retention_class: "fixture",
        reason: null,
      },
      {
        source: "owned_events",
        subject_type: "tracking_route",
        subject_key: "example-key",
        metric: "content_views",
        window_start: "2026-11-17T00:00:00Z",
        window_end: "2026-11-24T00:00:00Z",
        value: 20,
        state: "observed",
        definition_version: 1,
        retention_class: "fixture",
        reason: null,
      },
      {
        source: "booking_crm",
        subject_type: "tracking_route",
        subject_key: "example-key",
        metric: "bookings",
        window_start: "2026-11-17T00:00:00Z",
        window_end: "2026-11-24T00:00:00Z",
        value: 1,
        state: "observed",
        definition_version: 1,
        retention_class: "fixture",
        reason: null,
      },
      {
        source: "owned_events",
        subject_type: "tracking_route",
        subject_key: "other-key",
        metric: "content_views",
        window_start: "2026-12-08T00:00:00Z",
        window_end: "2026-12-15T00:00:00Z",
        value: null,
        state: "not_due",
        definition_version: 1,
        retention_class: "fixture",
        reason: "T+7 window not reached",
      },
      {
        source: "linkedin_native",
        subject_type: "publication",
        subject_key: "sched-post",
        metric: "impressions",
        window_start: "2026-12-08T00:00:00Z",
        window_end: "2026-12-15T00:00:00Z",
        value: null,
        state: "expired",
        definition_version: 1,
        retention_class: "fixture",
        reason: "provider report retention elapsed",
      },
    ],
  });
}

// ---- Real-record fixture (reconstructed from ryzalab-content distribution.yaml) ----

test("real fixture is labeled reconstructed, not live, and parses", () => {
  const p = parsed(fixture());
  assert.equal(p.mode, "fixture");
  assert.equal(p.provenance.kind, "reconstructed_from_source_records");
  assert.match(p.source_revision.content, /^[0-9a-f]{40}$/);
});

test("T01 junk drawer: one route, original post kept, deleted API duplicate is an execution not a new route", () => {
  const s = summarizeProjection(parsed(fixture()));
  const route = s.routes.find(
    (r) => r.tracking_key === "linkedin-20261117-junkdrawer-01",
  )!;
  assert.ok(route);
  assert.equal(
    s.routes.filter((r) => r.content_id === "smart-home-junk-drawer").length,
    1,
  );
  const page = route.publications.find((p) => p.placement === "company_page")!;
  assert.equal(page.state, "PUBLISHED");
  assert.equal(page.native_post_key, "urn:li:activity:7528457638745899008");
  assert.equal(route.executions.length, 1);
  assert.equal(route.executions[0].outcome, "DELETED_DUPLICATE");
  assert.ok(
    !route.publications.some(
      (p) => p.native_post_key === route.executions[0].native_post_key,
    ),
  );
});

test("T02 commentary reshares inherit the Company Page route and do not add a route or acquisition", () => {
  const s = summarizeProjection(parsed(fixture()));
  for (const key of [
    "linkedin-20261117-junkdrawer-01",
    "linkedin-20261123-cameras-01",
  ]) {
    const route = s.routes.find((r) => r.tracking_key === key)!;
    const page = route.publications.find(
      (p) => p.placement === "company_page",
    )!;
    const reshare = route.publications.find(
      (p) => p.placement === "founder_profile",
    )!;
    assert.equal(reshare.tracking_key, key);
    assert.equal(reshare.parent_post_key, page.native_post_key);
    assert.notEqual(reshare.native_post_key, page.native_post_key);
  }
  assert.equal(s.counts.trackingRoutes, 3);
  assert.equal(s.counts.publications, 4);
  assert.equal(s.counts.amplifications, 2);
  assert.equal(s.counts.executionIncidents, 1);
});

test("T03 an independently tagged personal post keeps its own route", () => {
  const p = synthetic();
  p.distributions.push({
    tracking_key: "personal-key",
    content_id: "example-note",
    channel: "LinkedIn",
    short_url: "https://example.invalid/n/p",
  });
  p.publications.push({
    native_post_key: "personal-post",
    channel: "LinkedIn",
    content_id: "example-note",
    tracking_key: "personal-key",
    parent_post_key: null,
    placement: "founder_profile",
    state: "PUBLISHED",
    verification: "human_confirmed",
    scheduled_at: null,
    published_at: null,
    evidence_ref: "synthetic:personal",
  });
  const s = summarizeProjection(parsed(p));
  assert.equal(
    s.routes.filter((r) => r.content_id === "example-note").length,
    2,
  );
  assert.equal(
    s.routes.find((r) => r.tracking_key === "personal-key")!.publications
      .length,
    1,
  );
});

test("T04 linkless publication is recorded without a fabricated route; unavailable metrics are not zero", () => {
  const p = synthetic();
  p.publications.push({
    native_post_key: "linkless",
    channel: "LinkedIn",
    content_id: "example-note",
    tracking_key: null,
    parent_post_key: null,
    placement: "company_page",
    state: "PUBLISHED",
    verification: "human_confirmed",
    scheduled_at: null,
    published_at: null,
    evidence_ref: "synthetic:linkless",
  });
  const s = summarizeProjection(parsed(p));
  assert.equal(s.unroutedPublications.length, 1);
  assert.equal(s.counts.trackingRoutes, 2);
  const real = summarizeProjection(parsed(fixture()));
  for (const m of real.measurements) {
    if (m.state !== "observed") {
      assert.equal(m.value, null);
      assert.ok(m.reason, `missing reason for ${m.subject_key}/${m.metric}`);
    }
  }
  assert.ok(real.measurements.some((m) => m.state === "unavailable"));
});

test("acceptance 3: verified, scheduled, uncertain, deleted and pending states stay distinct", () => {
  const s = summarizeProjection(synthetic());
  assert.deepEqual(s.counts.byState, {
    PUBLISHED: 2,
    SCHEDULED: 1,
    UNKNOWN: 1,
  });
  const real = summarizeProjection(parsed(fixture()));
  const pizza = real.delivery.find((d) => d.content_id === "smart-home-pizza")!;
  assert.equal(pizza.status, "PLANNED_NOT_SCHEDULED");
  assert.equal(pizza.planned_at, "2026-12-08T14:00:00Z");
  assert.equal(pizza.website_state, "PENDING");
  assert.equal(
    real.routes.find((r) => r.tracking_key.includes("junkdrawer"))!
      .executions[0].outcome,
    "DELETED_DUPLICATE",
  );
});

// ---- T11 / T14 measurement semantics ----

test("T11 gross impressions sum only comparable observations; route views and bookings count once; split unknown", () => {
  const s = summarizeProjection(synthetic());
  const route = s.routes.find((r) => r.tracking_key === "example-key")!;
  assert.equal(route.grossImpressions.value, 800);
  assert.equal(route.metrics.content_views, 20);
  assert.equal(route.metrics.bookings, 1);
  assert.equal(route.perPlacementSplit, "unknown");
  assert.equal(s.totals.content_views, 20);
  assert.equal(s.totals.bookings, 1);
});

test("T11 gross impressions are withheld, not partial, when a placement is missing or windows differ", () => {
  const p = synthetic();
  p.observations[1] = {
    ...p.observations[1],
    value: null,
    state: "unavailable",
    reason: "share_statistics 400",
  };
  const s = summarizeProjection(parsed(p));
  const route = s.routes.find((r) => r.tracking_key === "example-key")!;
  assert.equal(route.grossImpressions.value, null);
  assert.match(route.grossImpressions.reason!, /not comparable|missing/i);
  const q = synthetic();
  q.observations[1] = {
    ...q.observations[1],
    window_end: "2026-11-25T00:00:00Z",
  };
  assert.equal(
    summarizeProjection(parsed(q)).routes.find(
      (r) => r.tracking_key === "example-key",
    )!.grossImpressions.value,
    null,
  );
});

test("T14 expired and not-due reports keep explicit status and never total as zero", () => {
  const s = summarizeProjection(synthetic());
  const expired = s.measurements.find((m) => m.state === "expired")!;
  assert.equal(expired.value, null);
  const notDue = s.measurements.find((m) => m.state === "not_due")!;
  assert.equal(notDue.value, null);
  const other = s.routes.find((r) => r.tracking_key === "other-key")!;
  assert.equal(other.metrics.content_views, null);
  const real = summarizeProjection(parsed(fixture()));
  assert.equal(
    real.totals.content_views,
    null,
    "no observed views anywhere: total is unknown, not 0",
  );
});

test("parse rejects observed values on non-observed states and negative or missing observed values", () => {
  const p = synthetic();
  p.observations[4] = { ...p.observations[4], value: 0 };
  assert.equal(parseProjection(p).ok, false);
  const q = synthetic();
  q.observations[0] = { ...q.observations[0], value: null };
  assert.equal(parseProjection(q).ok, false);
});

// ---- T12 refresh semantics ----

test("T12 refresh with the same revision is idempotent", () => {
  const a = parsed(fixture());
  const r1 = refreshProjection(null, a);
  assert.equal(r1.outcome, "applied");
  const r2 = refreshProjection(r1.projection, parsed(fixture()));
  assert.equal(r2.outcome, "unchanged");
  assert.deepEqual(r2.projection, r1.projection);
});

test("T12 older snapshot is rejected and cannot regress a published post", () => {
  const current = parsed(fixture());
  const older = fixture();
  older.as_of = "2026-11-01T00:00:00Z";
  assert.equal(
    refreshProjection(current, parsed(older)).outcome,
    "rejected_stale",
  );
  const regress = fixture();
  regress.as_of = "2026-12-06T00:00:00Z";
  regress.publications[0] = {
    ...regress.publications[0],
    state: "SCHEDULED",
    published_at: null,
  };
  const r = refreshProjection(current, parsed(regress));
  assert.equal(r.outcome, "rejected_regression");
  assert.deepEqual(r.projection, current);
  const dropped = fixture();
  dropped.as_of = "2026-12-06T00:00:00Z";
  dropped.publications.splice(0, 1);
  dropped.publications = dropped.publications.filter(
    (x) => x.parent_post_key !== current.publications[0].native_post_key,
  );
  const kept = new Set(dropped.publications.map((x) => x.native_post_key));
  dropped.observations = dropped.observations.filter(
    (o) => o.subject_type !== "publication" || kept.has(o.subject_key),
  );
  assert.equal(
    refreshProjection(current, parsed(dropped)).outcome,
    "rejected_regression",
  );
});

test("T12 a recorded deletion is a newer evidenced state, not loss of history", () => {
  const current = parsed(fixture());
  const next = fixture();
  next.as_of = "2026-12-06T00:00:00Z";
  next.publications[0] = {
    ...next.publications[0],
    state: "DELETED",
    evidence_ref: "fixture:deleted",
  };
  assert.equal(refreshProjection(current, parsed(next)).outcome, "applied");
});

test("T12 conflicting same-as_of snapshot, mode change and unknown schema are rejected", () => {
  const current = parsed(fixture());
  const conflict = fixture();
  conflict.publications[0] = {
    ...conflict.publications[0],
    evidence_ref: "changed",
  };
  assert.equal(
    refreshProjection(current, parsed(conflict)).outcome,
    "rejected_conflict",
  );
  const live = fixture();
  live.as_of = "2026-12-06T00:00:00Z";
  live.mode = "live";
  live.provenance = { kind: "exporter", note: "x" };
  assert.equal(
    refreshProjection(current, parsed(live)).outcome,
    "rejected_source_mismatch",
  );
  assert.equal(parseProjection({ ...fixture(), schema_version: 2 }).ok, false);
  assert.equal(parseProjection(null).ok, false);
});

test("T12 live mode refuses synthetic or reconstructed provenance", () => {
  const p = fixture();
  p.mode = "live";
  const r = parseProjection(p);
  assert.equal(r.ok, false);
});

test("T12 structural integrity: duplicate post keys, unknown routes and orphan parents are rejected", () => {
  const dup = fixture();
  dup.publications.push(clone(dup.publications[0]));
  assert.equal(parseProjection(dup).ok, false);
  const route = fixture();
  route.publications[0] = {
    ...route.publications[0],
    tracking_key: "not-issued",
  };
  assert.equal(parseProjection(route).ok, false);
  const orphan = fixture();
  orphan.publications[1] = {
    ...orphan.publications[1],
    parent_post_key: "missing",
  };
  assert.equal(parseProjection(orphan).ok, false);
  const api = fixture();
  api.publications[0] = {
    ...api.publications[0],
    verification: "api_verified",
    state: "SCHEDULED",
    published_at: null,
  };
  assert.equal(parseProjection(api).ok, false);
});

// ---- T13 access boundaries and secrets ----

test("T13 credential-like or raw payload fields are rejected anywhere in the input", () => {
  for (const key of [
    "access_token",
    "Authorization",
    "client_secret",
    "raw_payload",
    "upload_url",
    "cookie",
  ]) {
    const p = fixture() as unknown as Record<string, unknown>;
    (p.publications as Record<string, unknown>[])[0][key] = "x";
    assert.equal(parseProjection(p).ok, false, key);
  }
  const nested = fixture() as unknown as Record<string, unknown>;
  (nested.provenance as Record<string, unknown>).extra = { refresh_token: "x" };
  assert.equal(parseProjection(nested).ok, false);
});

test("T13 scoped viewer sees only mapped, visible content; unmapped records stay admin-only", () => {
  const p = synthetic();
  const scoped = scopeProjection(p, new Set(["c1"]), false);
  assert.deepEqual(
    scoped.content.map((c) => c.content_id),
    ["example-note"],
  );
  assert.ok(scoped.publications.every((x) => x.content_id === "example-note"));
  assert.ok(scoped.distributions.every((x) => x.content_id === "example-note"));
  assert.ok(
    !scoped.observations.some(
      (o) => o.subject_key === "other-key" || o.subject_key === "sched-post",
    ),
  );
  assert.equal(scopeProjection(p, new Set(), false).publications.length, 0);
  const real = parsed(fixture());
  assert.equal(
    scopeProjection(real, new Set(["anything"]), false).content.length,
    0,
    "unmapped real records hidden from scoped viewers",
  );
  assert.equal(scopeProjection(real, new Set(), true).content.length, 3);
});

test("T13 the projection exposes no publishing action", () => {
  const mod = Object.keys(require("../lib/studio/editorial-projection"));
  assert.ok(
    !mod.some((k) => /publish|post|schedule|write|send/i.test(k)),
    mod.join(","),
  );
});

test("codex P1: overlapping or cumulative windows for one route metric are not summed", () => {
  const p = synthetic();
  const base = p.observations[2];
  p.observations.push({
    ...base,
    window_end: "2026-12-01T00:00:00Z",
    value: 25,
  });
  const s = summarizeProjection(parsed(p));
  assert.equal(
    s.routes.find((r) => r.tracking_key === "example-key")!.metrics
      .content_views,
    null,
  );
  const q = synthetic();
  q.observations.push({
    ...q.observations[2],
    window_start: "2026-11-24T00:00:00Z",
    window_end: "2026-12-01T00:00:00Z",
    value: 5,
  });
  assert.equal(
    summarizeProjection(parsed(q)).routes.find(
      (r) => r.tracking_key === "example-key",
    )!.metrics.content_views,
    25,
    "disjoint, comparable windows may be summed",
  );
  const v = synthetic();
  v.observations.push({
    ...v.observations[2],
    window_start: "2026-11-24T00:00:00Z",
    window_end: "2026-12-01T00:00:00Z",
    value: 5,
    definition_version: 2,
  });
  assert.equal(
    summarizeProjection(parsed(v)).routes.find(
      (r) => r.tracking_key === "example-key",
    )!.metrics.content_views,
    null,
  );
});
