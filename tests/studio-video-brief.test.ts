import assert from "node:assert/strict";
import { test } from "node:test";
import { applyCommand } from "../lib/studio/engine";
import { DEMO_ACTOR, initialState } from "../lib/studio/seed";
import type { Command } from "../lib/studio/types";

test("shared video creation preserves the selected draft context without dispatching AI", () => {
  const state = initialState(DEMO_ACTOR, true);
  const source = state.contents[0];
  source.text = "Existing copy about home automation.";
  const command = {
    type: "content.create", channel: "YouTube", title: "A home automation short", format: "Video",
    account: "RyzaLab",
    videoBrief: { requestKey: "video-request", duration: 60, context: "For homeowners", source: { kind: "content", id: source.id } },
  } satisfies Command;
  const next = applyCommand(state, DEMO_ACTOR, command);
  const video = next.contents[0];
  assert.equal(video.media.aspect, "9:16");
  assert.equal(video.videoBrief?.duration, 60);
  assert.equal(video.videoBrief?.source?.text, source.text);
  assert.equal(video.text, "");
  assert.equal(next.jobs.length, state.jobs.length);
  assert.equal(applyCommand(next, DEMO_ACTOR, command).contents.length, next.contents.length);
  assert.throws(() => applyCommand(state, DEMO_ACTOR, { ...command, videoBrief: { ...command.videoBrief, duration: 121 } }));
  assert.throws(() => applyCommand(state, DEMO_ACTOR, { ...command, channel: "LinkedIn" }), /video destination/);
});
