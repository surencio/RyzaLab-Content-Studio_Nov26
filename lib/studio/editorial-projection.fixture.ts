// RECONSTRUCTED fixture, not live data. Hand-transcribed from ryzalab-content
// content/<id>/distribution.yaml at the source revision below, plus a read-only public
// HTTP check of the Note pages and short links at as_of. First-party publication facts
// only: no LinkedIn API-derived metrics, member data or credentials. Every unobserved
// measurement is null with its recorded reason. Studio content mapping is deliberately
// null (no approved handoff mapping exists yet), so only workspace administrators see it.
import type { EditorialProjection } from "./editorial-projection";

const T7_MISSING =
  "No committed T+7 first-party readout; distribution telemetry_status is PENDING (founder-owned RECORD_TELEMETRY, TASK-1657).";
const LI_UNAVAILABLE =
  "LinkedIn share_statistics returned 400 ILLEGAL_ARGUMENT; no analytics import admitted (TASK-1237).";

export const EDITORIAL_PROJECTION_FIXTURE: EditorialProjection = {
  schema_version: 1,
  as_of: "2026-12-05T05:24:02Z",
  mode: "fixture",
  provenance: {
    kind: "reconstructed_from_source_records",
    note: "Transcribed from ryzalab-content distribution.yaml records; website states from a read-only public check at as_of.",
  },
  source_revision: { content: "a99eaa7ae09ebab0aacce5793d2da1ae1385e863" },
  content: [
    {
      content_id: "smart-home-junk-drawer",
      studio_content_id: null,
      channel: "LinkedIn",
      website_state: "VERIFIED_LIVE",
      website_checked_at: "2026-12-05T05:24:02Z",
    },
    {
      content_id: "security-cameras-recorded-everything",
      studio_content_id: null,
      channel: "LinkedIn",
      website_state: "VERIFIED_LIVE",
      website_checked_at: "2026-12-05T05:24:02Z",
    },
    {
      content_id: "smart-home-pizza",
      studio_content_id: null,
      channel: "LinkedIn",
      website_state: "PENDING",
      website_checked_at: "2026-12-05T05:24:02Z",
      planned_at: "2026-12-08T14:00:00Z",
      native_schedule_state: "PENDING_HITL",
    },
  ],
  distributions: [
    {
      tracking_key: "linkedin-20261117-junkdrawer-01",
      content_id: "smart-home-junk-drawer",
      channel: "LinkedIn",
      short_url: "https://ryzalab.com/n/junkdrawer",
    },
    {
      tracking_key: "linkedin-20261123-cameras-01",
      content_id: "security-cameras-recorded-everything",
      channel: "LinkedIn",
      short_url: "https://ryzalab.com/n/cameras",
    },
    {
      tracking_key: "linkedin-20261208-smartpizza-01",
      content_id: "smart-home-pizza",
      channel: "LinkedIn",
      short_url: "https://ryzalab.com/n/smartpizza",
    },
  ],
  publications: [
    {
      native_post_key: "urn:li:activity:7528457638745899008",
      channel: "LinkedIn",
      content_id: "smart-home-junk-drawer",
      tracking_key: "linkedin-20261117-junkdrawer-01",
      parent_post_key: null,
      placement: "company_page",
      state: "PUBLISHED",
      verification: "human_confirmed",
      scheduled_at: "2026-11-17T14:00:00Z",
      published_at: "2026-11-17T14:02:00Z",
      evidence_ref:
        "content:smart-home-junk-drawer/distribution.yaml platform_post_url (founder-reported native post; time from activity id)",
    },
    {
      native_post_key: "urn:li:activity:7528498948383170564",
      channel: "LinkedIn",
      content_id: "smart-home-junk-drawer",
      tracking_key: "linkedin-20261117-junkdrawer-01",
      parent_post_key: "urn:li:activity:7528457638745899008",
      placement: "founder_profile",
      state: "PUBLISHED",
      verification: "read_only_listing",
      scheduled_at: null,
      published_at: "2026-11-17T16:47:02Z",
      evidence_ref:
        "content:smart-home-junk-drawer/distribution.yaml member_reshare_post_url (read-only activity page 2026-12-04; option A, content#237)",
    },
    {
      native_post_key: "urn:li:activity:7530632009195401216",
      channel: "LinkedIn",
      content_id: "security-cameras-recorded-everything",
      tracking_key: "linkedin-20261123-cameras-01",
      parent_post_key: null,
      placement: "company_page",
      state: "PUBLISHED",
      verification: "read_only_listing",
      scheduled_at: "2026-11-23T14:00:00Z",
      published_at: "2026-11-23T14:03:00Z",
      evidence_ref:
        "content:security-cameras-recorded-everything/distribution.yaml platform_post_url (Company Page listing read 2026-12-04)",
    },
    {
      native_post_key: "urn:li:activity:7530990182834216961",
      channel: "LinkedIn",
      content_id: "security-cameras-recorded-everything",
      tracking_key: "linkedin-20261123-cameras-01",
      parent_post_key: "urn:li:activity:7530632009195401216",
      placement: "founder_profile",
      state: "PUBLISHED",
      verification: "read_only_listing",
      scheduled_at: null,
      published_at: "2026-11-24T13:46:18Z",
      evidence_ref:
        "content:security-cameras-recorded-everything/distribution.yaml member_reshare_post_url (read-only activity page 2026-12-04; option A, content#237)",
    },
  ],
  executions: [
    {
      content_id: "smart-home-junk-drawer",
      tracking_key: "linkedin-20261117-junkdrawer-01",
      kind: "api_publish",
      outcome: "DELETED_DUPLICATE",
      native_post_key: "urn:li:share:7534674428094308352",
      at: "2026-12-04T17:46:00Z",
      evidence_ref:
        "content:smart-home-junk-drawer/distribution.yaml execution_events[0]; ryzalab-content#233, ryzalab-platform#2382",
    },
  ],
  observations: [
    {
      source: "owned_events",
      subject_type: "tracking_route",
      subject_key: "linkedin-20261117-junkdrawer-01",
      metric: "content_views",
      window_start: "2026-11-17T14:02:00Z",
      window_end: "2026-11-24T14:02:00Z",
      value: null,
      state: "unavailable",
      definition_version: 1,
      retention_class: "first_party_record",
      reason: T7_MISSING,
    },
    {
      source: "owned_events",
      subject_type: "tracking_route",
      subject_key: "linkedin-20261123-cameras-01",
      metric: "content_views",
      window_start: "2026-11-23T14:03:00Z",
      window_end: "2026-11-30T14:03:00Z",
      value: null,
      state: "unavailable",
      definition_version: 1,
      retention_class: "first_party_record",
      reason: T7_MISSING,
    },
    {
      source: "owned_events",
      subject_type: "tracking_route",
      subject_key: "linkedin-20261208-smartpizza-01",
      metric: "content_views",
      window_start: "2026-12-08T14:00:00Z",
      window_end: "2026-12-15T14:00:00Z",
      value: null,
      state: "not_due",
      definition_version: 1,
      retention_class: "first_party_record",
      reason: "Not published; T+7 window has not started.",
    },
    {
      source: "linkedin_native",
      subject_type: "publication",
      subject_key: "urn:li:activity:7528457638745899008",
      metric: "impressions",
      window_start: "2026-11-17T14:02:00Z",
      window_end: "2026-11-24T14:02:00Z",
      value: null,
      state: "unavailable",
      definition_version: 1,
      retention_class: "first_party_record",
      reason: LI_UNAVAILABLE,
    },
    {
      source: "linkedin_native",
      subject_type: "publication",
      subject_key: "urn:li:activity:7530632009195401216",
      metric: "impressions",
      window_start: "2026-11-23T14:03:00Z",
      window_end: "2026-11-30T14:03:00Z",
      value: null,
      state: "unavailable",
      definition_version: 1,
      retention_class: "first_party_record",
      reason: LI_UNAVAILABLE,
    },
  ],
};
