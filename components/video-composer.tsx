"use client";

import { useRef, useState } from "react";
import type { Command, Content, StudioState } from "@/lib/studio/types";

type Destination = "Instagram" | "YouTube";
const sourceKinds = ["context", "idea", "content", "package"] as const;

export function VideoComposer({ state, destinations, disabled, send, open }: {
  state: StudioState;
  destinations: Destination[];
  disabled: boolean;
  send: (command: Command) => Promise<unknown>;
  open: (draft: Content) => void;
}) {
  const [kind, setKind] = useState<typeof sourceKinds[number]>("context");
  const [sourceId, setSourceId] = useState("");
  const [title, setTitle] = useState("");
  const [context, setContext] = useState("");
  const [duration, setDuration] = useState(60);
  const [destination, setDestination] = useState(destinations[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const operation = useRef<{ signature: string; requestKey: string } | null>(null);
  const options = kind === "idea" ? state.ideas.filter(idea => idea.state !== "rejected") :
    kind === "package" ? state.packages.filter(pkg => pkg.text.trim()) :
      kind === "content" ? state.contents.filter(draft => !draft.deletedAt && draft.text.trim()) : [];
  const selected = options.find(item => item.id === sourceId);
  if (!destinations.length) return null;
  return (
    <form onSubmit={async event => {
      event.preventDefault();
      if (busy || disabled || !title.trim() || (kind === "context" ? !context.trim() : !selected)) return;
      const source = kind === "context" ? undefined : { kind, id: sourceId };
      const brief = { context: context.trim(), duration, source };
      const signature = JSON.stringify([title.trim(), destination, brief]);
      if (operation.current?.signature !== signature) operation.current = { signature, requestKey: crypto.randomUUID() };
      const { requestKey } = operation.current;
      setBusy(true);
      setError("");
      try {
        const result = await send({
          type: "content.create", title: title.trim(), channel: destination, format: "Video", account: "RyzaLab",
          videoBrief: { ...brief, requestKey },
        }) as { state: StudioState };
        const draft = result.state.contents.find(item => item.videoBrief?.requestKey === requestKey);
        if (!draft) throw new Error("The saved video draft is unavailable. Refresh Create to check it.");
        open(draft);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not create the video draft.");
      } finally {
        setBusy(false);
      }
    }}>
      <fieldset disabled={disabled || busy} className="s-panel s-panel-padding">
        <legend>Create a video draft</legend>
        <div className="pipeline-fields">
          <label className="s-field">Start from
            <select value={kind} onChange={event => { setKind(event.target.value as typeof kind); setSourceId(""); }}>
              <option value="context">New context</option>
              <option value="idea">Saved idea</option>
              <option value="content">Content in Create</option>
              <option value="package">Approved or published post</option>
            </select>
          </label>
          {kind !== "context" && <label className="s-field">Source
            <select required value={sourceId} onChange={event => {
              setSourceId(event.target.value);
              if (!title.trim()) setTitle(options.find(item => item.id === event.target.value)?.title.slice(0, 150) ?? "");
            }}>
              <option value="">Choose a source</option>
              {options.map(item => <option key={item.id} value={item.id}>{item.title} · {item.channel}</option>)}
            </select>
          </label>}
          <label className="s-field">Video title
            <input required maxLength={150} value={title} onChange={event => setTitle(event.target.value)} />
          </label>
          <label className="s-field">Destination
            <select value={destination} onChange={event => setDestination(event.target.value as Destination)}>
              {destinations.map(item => <option key={item} value={item}>{item === "Instagram" ? "Instagram Reels" : "YouTube Shorts"}</option>)}
            </select>
          </label>
          <label className="s-field">Target duration
            <select value={duration} onChange={event => setDuration(Number(event.target.value))}>
              {[30, 60, 90, 120].map(seconds => <option key={seconds} value={seconds}>{seconds} seconds</option>)}
            </select>
          </label>
        </div>
        <label className="s-field">{kind === "context" ? "Video context" : "Additional context (optional)"}
          <textarea required={kind === "context"} maxLength={12000} value={context}
            onChange={event => setContext(event.target.value)} rows={3}
            placeholder="Describe the point the video should make and who it’s for." />
        </label>
        <button type="submit" className="s-btn s-primary">{busy ? "Creating…" : "Create video draft"}</button>
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </form>
  );
}
