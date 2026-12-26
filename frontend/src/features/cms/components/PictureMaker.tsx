"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { makePicture, prepareGuide } from "../makePicture";
import type { PreparedPhoto } from "../preparePhoto";
import { getPictureStatus } from "../services/pictureService";
import type { PictureStatus, PictureSubject } from "../types/pictures.types";
import { BlobImage } from "./BlobImage";
import { pictureErrorText } from "./cmsErrorText";

export type PictureMakerProps = {
  subject: PictureSubject;
  /** The name on the menu; the picture is made from it. */
  name: string;
  /** What is in the dish, as customers read it. */
  description?: string;
  /** Address of the picture customers see now, which a new one can stay true to. */
  current?: string;
  /** Nothing is saved yet when this is called. */
  onUse: (photo: PreparedPhoto) => void;
};

/** The button that opens the picture maker. */
export function MakePictureButton(props: PictureMakerProps) {
  // Outside of any form, so that Enter in the note does not send that form.
  const [host, setHost] = useState<Element | null>(null);
  return (
    <>
      <Button
        variant="secondary"
        disabled={!props.name.trim()}
        title={props.name.trim() ? undefined : "Enter the name first"}
        onClick={(event) => setHost(event.currentTarget.closest(".cms") ?? document.body)}
      >
        Make with AI
      </Button>
      {host ? createPortal(<PictureMaker {...props} onClose={() => setHost(null)} />, host) : null}
    </>
  );
}

type Guide = "none" | "current" | "own";

function PictureMaker({ subject, name, description = "", current, onUse, onClose }: PictureMakerProps & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const id = useId();
  const [status, setStatus] = useState<PictureStatus | null>(null);
  const [details, setDetails] = useState("");
  const [guide, setGuide] = useState<Guide>(current ? "current" : "none");
  const [ownPhoto, setOwnPhoto] = useState<File | null>(null);
  const [best, setBest] = useState(false);
  const [made, setMade] = useState<PreparedPhoto[]>([]);
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const picture = made[shown];

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    let left = false;
    getPictureStatus().then(
      (value) => {
        if (!left) setStatus(value);
      },
      (cause) => {
        if (!left) setError(pictureErrorText(cause));
      },
    );
    return () => {
      left = true;
      element?.close();
    };
  }, []);

  async function make() {
    setBusy(true);
    setError("");
    try {
      let source: Blob | null = guide === "own" ? ownPhoto : null;
      if (guide === "current" && current) {
        const response = await fetch(current);
        if (!response.ok) throw new Error("The current picture could not be loaded.");
        source = await response.blob();
      }
      const { photo, leftToday } = await makePicture({
        subject,
        name,
        description,
        details,
        guide: source ? await prepareGuide(source) : null,
        best,
      });
      setStatus({ ready: true, leftToday });
      setShown(made.length);
      setMade([...made, photo]);
    } catch (cause) {
      setError(pictureErrorText(cause));
      // A failed try may count too.
      getPictureStatus().then(setStatus, () => undefined);
    } finally {
      setBusy(false);
    }
  }

  function use() {
    if (!picture) return;
    dialog.current?.close();
    onUse(picture);
  }

  const guides: [Guide, string][] = [
    ["none", "Only the name and description"],
    ...(current ? [["current", "The picture customers see now"] as [Guide, string]] : []),
    ["own", "My own photo of it"],
  ];

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        // The picture under way is already paid for.
        if (busy) event.preventDefault();
      }}
      onClose={(event) => {
        // In development React opens it twice, and the first close is reported late.
        if (!event.currentTarget.open) onClose();
      }}
      className="m-auto max-h-[92dvh] w-[min(56rem,calc(100vw-2rem))] overflow-y-auto rounded-xl bg-white p-6 text-primary backdrop:bg-primary/50"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={`${id}-title`} className="text-lg font-bold">New picture of {name}</h2>
        <Button variant="ghost" onClick={() => dialog.current?.close()} disabled={busy}>Close</Button>
      </div>

      {status && !status.ready ? (
        <p className="mt-2 text-sm">Pictures can be made only on the published site, not on this computer.</p>
      ) : (
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div className="min-w-0">
            <div
              aria-busy={busy}
              className={`grid aspect-square place-items-center overflow-hidden rounded-lg bg-surface ${busy ? "motion-safe:animate-pulse" : ""}`}
            >
              {picture ? (
                <BlobImage
                  blob={picture.files[picture.files.length - 1]}
                  alt={`New picture of ${name}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <p className="px-6 text-center text-sm text-secondary">
                  {busy ? "This takes a few seconds, or up to a minute in best quality." : "The new picture appears here."}
                </p>
              )}
            </div>
            {made.length > 1 ? (
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Pictures made now">
                {made.map((item, index) => (
                  <li key={index}>
                    <button
                      type="button"
                      aria-label={`Picture ${index + 1}`}
                      aria-pressed={index === shown}
                      onClick={() => setShown(index)}
                      className={`block h-14 w-14 overflow-hidden rounded-lg border-2 bg-surface ${index === shown ? "border-brand" : "border-transparent"}`}
                    >
                      <BlobImage blob={item.files[0]} className="h-full w-full object-contain" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {picture ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm">
                  Does it look like the {name} you serve? Use it only if a customer would recognise the food.
                </p>
                <Button onClick={use} disabled={busy}>Yes, use this picture</Button>
              </div>
            ) : null}
          </div>

          <fieldset disabled={busy} className="min-w-0 space-y-5">
            <div className="text-sm">
              <p className="font-bold">Made from</p>
              <p className="mt-1 text-secondary">{description.trim() ? `${name}: ${description.trim()}` : name}</p>
              {subject === "dish" && !description.trim() ? (
                <p className="mt-1">Write a description first and the picture will match the food better.</p>
              ) : null}
            </div>
            <label className="block text-sm font-bold">
              Anything to add?
              <Input
                value={details}
                maxLength={300}
                placeholder={subject === "dish" ? "On a sesame bun, with two pickles" : "Shredded, light green"}
                onChange={(event) => setDetails(event.target.value)}
                className="mt-1.5 font-normal"
              />
            </label>
            <fieldset className="min-w-0">
              <legend className="text-sm font-bold">Stay true to</legend>
              <div className="mt-1">
                {guides.map(([value, label]) => (
                  <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                    <input type="radio" name={`${id}-guide`} checked={guide === value} onChange={() => setGuide(value)} className="h-4 w-4 accent-brand" />
                    {label}
                  </label>
                ))}
              </div>
              {guide === "own" ? (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    tabIndex={-1}
                    aria-label={`Your own photo of ${name}`}
                    onChange={(event) => {
                      setOwnPhoto(event.target.files?.[0] ?? null);
                      event.target.value = "";
                    }}
                  />
                  <Button variant="secondary" onClick={() => fileInput.current?.click()}>
                    {ownPhoto ? "Choose another" : "Choose a photo"}
                  </Button>
                  <span className="min-w-0 break-all text-sm text-secondary">{ownPhoto?.name ?? "A quick phone photo is enough."}</span>
                </div>
              ) : null}
            </fieldset>
            <fieldset className="min-w-0">
              <legend className="text-sm font-bold">Quality</legend>
              <div className="mt-1">
                {([[false, "Fast, for trying things out"], [true, "Best, uses over ten times as much of the free allowance"]] as const).map(([value, label]) => (
                  <label key={label} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                    <input type="radio" name={`${id}-quality`} checked={best === value} onChange={() => setBest(value)} className="h-4 w-4 accent-brand" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant={picture ? "secondary" : "primary"}
                onClick={() => void make()}
                disabled={!status || status.leftToday === 0 || (guide === "own" && !ownPhoto)}
              >
                {busy ? "Making…" : picture ? "Make another" : "Make picture"}
              </Button>
              {status ? <span className="text-sm tabular-nums text-secondary">{status.leftToday} left today</span> : null}
            </div>
            {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
          </fieldset>
        </div>
      )}
    </dialog>
  );
}
