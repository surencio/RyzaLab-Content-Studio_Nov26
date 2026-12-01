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
