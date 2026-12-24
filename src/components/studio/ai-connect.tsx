"use client";

import { useId, type FormEvent } from "react";
import { PROVIDERS } from "@/lib/ai/providers";
import type { useAiConnect } from "@/lib/ai/session";
import type { ProviderId } from "@/lib/ai/types";

/** Asks for the visitor's own key and says in plain words where it goes. */
export function AiConnect({ connect }: { connect: ReturnType<typeof useAiConnect> }) {
  const id = useId();
  const { provider, status, error } = connect;
  const isCustom = provider === "custom";
  const { keyUrl, label } = PROVIDERS[provider];
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void connect.submit();
  };
  return (
    <form className="fields" onSubmit={submit} autoComplete="off">
      <div className="field">
        <label htmlFor={`${id}-provider`}>Who runs the AI?</label>
        <select id={`${id}-provider`} value={provider} onChange={(event) => connect.setProvider(event.target.value as ProviderId)}>
          {Object.values(PROVIDERS).map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
      {isCustom && (
        <>
          <div className="field">
            <label htmlFor={`${id}-url`}>Address</label>
            <input id={`${id}-url`} type="url" value={connect.baseUrl} onChange={(event) => connect.setBaseUrl(event.target.value)} placeholder="https://openrouter.ai/api/v1" required />
          </div>
          <div className="field">
            <label htmlFor={`${id}-model`}>Name of the model</label>
            <input id={`${id}-model`} value={connect.customModel} onChange={(event) => connect.setCustomModel(event.target.value)} spellCheck={false} />
          </div>
        </>
      )}
      <div className="field">
        <label htmlFor={`${id}-key`}>API key{isCustom && ", if it needs one"}</label>
        {keyUrl && (
          <a href={keyUrl} target="_blank" rel="noreferrer">
            Get a key from {label.split(" ")[0]}
          </a>
        )}
        <input id={`${id}-key`} type="password" autoComplete="off" value={connect.apiKey} onChange={(event) => connect.setApiKey(event.target.value)} required={!isCustom} aria-describedby={`${id}-truth`} />
      </div>
      <label className="check">
        <input type="checkbox" checked={connect.remember} onChange={(event) => connect.setRemember(event.target.checked)} />
        Remember until I close this tab
      </label>
      <p id={`${id}-truth`} className="help">
        Your key goes straight from this browser to the provider. It is never sent to our server. It is gone when you reload the page, unless you tick the box.
      </p>
      {error && <p role="alert">{error.message}</p>}
      <button type="submit" className="button-main" disabled={status === "checking"}>
        {status === "checking" ? "Checking the key" : "Connect"}
      </button>
    </form>
  );
}
