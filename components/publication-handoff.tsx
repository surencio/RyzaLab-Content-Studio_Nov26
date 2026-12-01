"use client";
import { useEffect, useRef, useState } from "react";
import type { Package } from "@/lib/studio/types";
import { downloadImageAsset, exportContentDocument } from "@/lib/studio/exports";
import { isLongForm } from "@/lib/studio/channel-writing";

export function PublicationHandoff({
  pkg,
  onClose,
}: {
  pkg: Package;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    [message, setMessage] = useState("");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const newsletter = isLongForm(pkg.channel, pkg.format);
  const linkedInPost = pkg.channel === "LinkedIn" && !newsletter;
  async function copy(openingLinkedIn = false) {
    try {
      await navigator.clipboard.writeText(pkg.text);
      setMessage(
        openingLinkedIn
          ? "Approved text copied. In LinkedIn, choose Start a post and paste it."
          : "Approved content copied. Paste it into your publishing platform.",
      );
    } catch {
      setMessage(
        "Copy was unavailable. Select and copy the approved text below.",
      );
    }
  }
  async function downloadPostImage() {
    if (!pkg.media.imageUrl) return;
    try {
      await downloadImageAsset(pkg.media.imageUrl, "linkedin-post-image");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Image download failed.");
    }
  }
  async function download(format: "docx" | "pdf") {
    try {
      await exportContentDocument(pkg.title, pkg.text, pkg.revision, format,{layout:pkg.documentLayout,imageUrl:pkg.media.imageUrl,imageAlt:pkg.media.imageAlt,imageCaption:pkg.media.imageCaption,sectionImages:pkg.media.sectionImages});
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Download failed.");
    }
  }
  return (
    <dialog
      ref={dialog}
      className="s-review-dialog"
      onClose={onClose}
      aria-label="Ready to publish"
    >
      <div className="s-dialog-head">
        <h2>Ready to publish</h2>
        <button className="s-btn" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
      <div style={{ padding: 24 }}>
        <h3>{pkg.title}</h3>
        <p>
          {linkedInPost
            ? "In LinkedIn, choose Start a post, paste the approved text, attach the image if needed, then review and publish."
            : "Your review decision is saved. Copy or download the approved content and publish it on your platform."}
        </p>
        <div className="s-actions">
          <button className={linkedInPost ? "s-btn" : "s-btn s-primary"} onClick={() => void copy()}>
            Copy approved content
          </button>
          {linkedInPost && (
            <a
              className="s-btn s-primary"
              href="https://www.linkedin.com/feed/"
              onClick={() => void copy(true)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Copy post &amp; open LinkedIn
            </a>
          )}
          {linkedInPost && pkg.media.imageUrl && (
            <button className="s-btn" onClick={() => void downloadPostImage()}>
              Download approved image
            </button>
          )}
          {newsletter && (
            <>
              <button className="s-btn" onClick={() => void download("docx")}>
                Download DOCX
              </button>
              <button className="s-btn" onClick={() => void download("pdf")}>
                Download PDF
              </button>
            </>
          )}
        </div>
        <p role="status">{message}</p>
        <details>
          <summary>Approved text</summary>
          <p style={{ whiteSpace: "pre-wrap" }}>{pkg.text}</p>
        </details>

      </div>
    </dialog>
  );
}
