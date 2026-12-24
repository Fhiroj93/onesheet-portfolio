"use client";

import { useEffect, useId, useState } from "react";
import { keepPicture, pictureBlob, PictureError } from "@/lib/draft/pictures";
import type { PictureRef } from "@/lib/draft/types";
import type { FieldSpec } from "./fields";

interface FieldProps {
  spec: FieldSpec;
  value: string;
  onChange: (value: string) => void;
}

export function Field({ spec, value, onChange }: FieldProps) {
  const id = useId();
  const shared = { id, value, placeholder: spec.placeholder, "aria-describedby": spec.help ? `${id}-help` : undefined, dir: "auto" as const };
  return (
    <div className={spec.isHalf ? "field is-half" : "field"}>
      <label htmlFor={id}>{spec.label}</label>
      {spec.help && (
        <p id={`${id}-help`} className="help">
          {spec.help}
        </p>
      )}
      {spec.rows ? (
        <textarea {...shared} rows={spec.rows} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input {...shared} type={spec.type === "url" ? "text" : (spec.type ?? "text")} inputMode={spec.type === "url" ? "url" : undefined} autoCapitalize={spec.type ? "none" : undefined} spellCheck={spec.type ? false : undefined} onChange={(event) => onChange(event.target.value)} />
      )}
    </div>
  );
}

/** A small copy of a stored picture. */
function Thumbnail({ id }: { id: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let isGone = false;
    let made: string | null = null;
    void pictureBlob(id).then((blob) => {
      if (isGone || !blob) return;
      made = URL.createObjectURL(blob);
      setUrl(made);
    });
    return () => {
      isGone = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [id]);
  // eslint-disable-next-line @next/next/no-img-element -- the picture only exists in this browser, so no server can make it smaller
  return url ? <img src={url} alt="" /> : <span className="thumb-wait" />;
}

interface PictureFieldProps {
  label: string;
  picture: PictureRef | null;
  onChange: (picture: PictureRef | null) => void;
}

export function PictureField({ label, picture, onChange }: PictureFieldProps) {
  const id = useId();
  const [state, setState] = useState<{ isBusy: boolean; trouble?: string }>({ isBusy: false });
  const add = async (file: File) => {
    setState({ isBusy: true });
    try {
      onChange(await keepPicture(file, picture?.alt));
      setState({ isBusy: false });
    } catch (error) {
      setState({ isBusy: false, trouble: error instanceof PictureError ? error.message : "That did not work. Try another picture." });
    }
  };
  return (
    <div className="field picture-field">
      <span className="field-name">{label}</span>
      <div className="picture-row">
        {picture && <Thumbnail id={picture.id} />}
        <label className="button-line">
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void add(file);
            }}
          />
          {state.isBusy ? "One moment" : picture ? "Choose another" : "Choose a picture"}
        </label>
        {picture && (
          <button type="button" className="button-text" onClick={() => onChange(null)}>
            Remove
          </button>
        )}
      </div>
      {state.trouble && <p role="alert">{state.trouble}</p>}
      {picture && (
        <>
          <label htmlFor={`${id}-alt`}>What does it show?</label>
          <p id={`${id}-help`} className="help">
            For people who cannot see it, and for search engines.
          </p>
          <input id={`${id}-alt`} value={picture.alt} aria-describedby={`${id}-help`} onChange={(event) => onChange({ ...picture, alt: event.target.value })} />
        </>
      )}
    </div>
  );
}
