import type { Channel } from "./types";

export type StudioChannelFilter = Channel | "All channels" | "AI Video";

export function isVideoDestination(channel: string) {
  return channel === "Instagram" || channel === "YouTube";
}

export function matchesStudioChannel(filter: StudioChannelFilter, channel: Channel) {
  return filter === "All channels" || (filter === "AI Video" ? isVideoDestination(channel) : filter === channel);
}

export function groupedStudioChannels(channels: readonly Channel[]): StudioChannelFilter[] {
  return [...new Set(channels.map(channel => isVideoDestination(channel) ? "AI Video" as const : channel))];
}

export const STUDIO_SECTIONS = ["LinkedIn Post", "Article", "Newsletter", "Insta/YouTube"] as const;
export type StudioSection = typeof STUDIO_SECTIONS[number];

export function sectionChannel(section: StudioSection): StudioChannelFilter {
  if (section === "Insta/YouTube") return "AI Video";
  return section === "Newsletter" ? "Newsletter" : "LinkedIn";
}

export function matchesStudioSection(section: StudioSection, record: { channel: Channel; format?: string }) {
  if (!matchesStudioChannel(sectionChannel(section), record.channel)) return false;
  if (record.channel !== "LinkedIn") return true;
  const format = record.format ?? "";
  const article = /article|blog/i.test(format) && !/\bpost\s+or\s+article\b/i.test(format);
  return section === "Article" ? article : !article;
}
