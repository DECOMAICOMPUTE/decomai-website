"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  bestFit,
  contexts,
  estimate,
  fitLabel,
  fitsAcross,
  formatGb,
  formatTokens,
  models,
  modes,
  precisions,
  USABLE,
  type Mode,
  type Precision,
} from "@/lib/sizing";

const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const PART_FILLS = ["var(--color-paper)", "var(--color-dust)", "var(--color-concrete)"];

type Custom = { params: number; layers: number; kvHeads: number; headDim: number };

function Segmented<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="label text-(--muted)">{legend}</legend>
      <div className="seg mt-3">
        {options.map((option) => (
          <label key={option.id} className="seg-option">
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
              className="sr-only"
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid gap-2">
      <span className="label text-(--muted)">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, next)));
        }}
        className="field tabular"
      />
    </label>
  );
}

export function MemoryCalculator() {
  const [mode, setMode] = useState<Mode>("serve");
  const [modelId, setModelId] = useState("llama-3.1-8b");
  const [custom, setCustom] = useState<Custom>({ params: 13, layers: 40, kvHeads: 8, headDim: 128 });
  const [precision, setPrecision] = useState<Precision>("fp16");
  const [context, setContext] = useState(8192);
  const [requests, setRequests] = useState(4);

  // Read a shared configuration from the address once, then keep the address in
  // step so a result can be sent to a colleague.
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time read of the URL after hydration */
    const m = query.get("mode") as Mode | null;
    if (m && modes.some((item) => item.id === m)) setMode(m);
    const id = query.get("model");
    if (id && (id === "custom" || models.some((item) => item.id === id))) setModelId(id);
    const p = query.get("precision") as Precision | null;
    if (p && precisions.some((item) => item.id === p)) setPrecision(p);
    const c = Number(query.get("context"));
    if (contexts.includes(c)) setContext(c);
    const r = Number(query.get("requests"));
    if (Number.isInteger(r) && r >= 1 && r <= 1024) setRequests(r);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    const query = new URLSearchParams({ mode, model: modelId });
    if (mode === "serve") {
      query.set("precision", precision);
      query.set("context", String(context));
      query.set("requests", String(requests));
    }
    window.history.replaceState(null, "", `?${query}`);
  }, [mode, modelId, precision, context, requests]);

  const preset = models.find((item) => item.id === modelId);
  const model = preset ?? custom;
  const modelName = preset?.name ?? `a ${custom.params}B model`;
  const result = useMemo(
    () => estimate({ model, mode, precision, context, requests }),
    [model, mode, precision, context, requests],
  );
  const rows = fitsAcross(result.total);
  const best = bestFit(result.total);
  const modeLabel = modes.find((item) => item.id === mode)?.label ?? "";

  const summary =
    mode === "serve"
      ? `${modelName}, serving in ${precisions.find((item) => item.id === precision)?.label}, ${formatTokens(context)} tokens × ${requests} at once: about ${formatGb(result.total)}.`
      : `${modelName}, ${modeLabel}: about ${formatGb(result.total)} before activations.`;
  const contactHref = `/contact?${new URLSearchParams({ ...(best ? { gpu: best.plan.id } : {}), sizing: summary })}`;

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
      <form className="grid content-start gap-8" onSubmit={(event) => event.preventDefault()}>
        <Segmented legend="What are you doing?" name="mode" value={mode} options={modes} onChange={setMode} />
        <p className="-mt-5 text-sm text-(--muted)">{modes.find((item) => item.id === mode)?.hint}</p>

        <label className="grid gap-2">
          <span className="label text-(--muted)">Model</span>
          <select value={modelId} onChange={(event) => setModelId(event.target.value)} className="field">
            {models.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
            <option value="custom">Another model (enter its numbers)</option>
          </select>
        </label>

        {!preset && (
          <div className="grid grid-cols-2 gap-4">
            <NumberField label="Parameters (billions)" value={custom.params} min={0.1} max={2000} step={0.1} onChange={(params) => setCustom({ ...custom, params })} />
            {mode === "serve" && (
              <>
                <NumberField label="Layers" value={custom.layers} min={1} max={512} onChange={(layers) => setCustom({ ...custom, layers })} />
                <NumberField label="KV heads" value={custom.kvHeads} min={1} max={256} onChange={(kvHeads) => setCustom({ ...custom, kvHeads })} />
                <NumberField label="Head dimension" value={custom.headDim} min={16} max={1024} onChange={(headDim) => setCustom({ ...custom, headDim })} />
              </>
            )}
          </div>
        )}

        {mode === "serve" && (
          <>
            <Segmented
              legend="Precision"
              name="precision"
              value={precision}
              options={precisions}
              onChange={setPrecision}
            />
            <div className="grid grid-cols-2 gap-4">
              <label className="grid gap-2">
                <span className="label text-(--muted)">Longest context</span>
                <select value={context} onChange={(event) => setContext(Number(event.target.value))} className="field tabular">
                  {contexts.map((item) => (
                    <option key={item} value={item}>
                      {formatTokens(item)} tokens
                    </option>
                  ))}
                </select>
              </label>
              <NumberField label="Requests at once" value={requests} min={1} max={1024} onChange={setRequests} />
            </div>
          </>
        )}
      </form>

      <section aria-labelledby="calc-result" className="calc-result tone-carbon rounded-sm p-5 sm:p-8">
        <h2 id="calc-result" className="label text-dust">
          Estimated GPU memory
        </h2>
        <p className="t-hero tabular mt-4" aria-hidden="true">
          {formatGb(result.total)}
        </p>
        <p className="sr-only" aria-live="polite">
          {summary} {best ? `Smallest good fit on our list: ${best.plan.name}.` : "Too large for one GPU on our list."}
        </p>

        <div className="calc-stack mt-6" aria-hidden="true">
          {result.parts.map((part, index) => (
            <span
              key={part.label}
              style={{ flexGrow: Math.max(part.gb, 0.0001), background: PART_FILLS[index] }}
            />
          ))}
        </div>
        <dl className="mt-4 grid gap-2 text-sm">
          {result.parts.map((part, index) => (
            <div key={part.label} className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2 text-dust">
                <span aria-hidden="true" className="calc-key" style={{ background: PART_FILLS[index] }} />
                {part.label}
              </dt>
              <dd className="tabular">{formatGb(part.gb)}</dd>
            </div>
          ))}
        </dl>
        {result.excludesActivations && (
          <p className="mt-4 text-sm text-dust">
            Plus activations, which grow with batch size and sequence length. Gradient checkpointing reduces them.
          </p>
        )}

        <h3 className="label mt-10 border-b border-(--line) pb-3 text-dust">On one GPU from our list</h3>
        <ul className="mt-2">
          {rows.map(({ plan, fit, share }) => (
            <li key={plan.id} className="calc-row" data-fit={fit} data-best={best?.plan.id === plan.id}>
              <Link href={`/gpus/${plan.id}`} className="font-semibold hover:underline">
                {plan.name}
              </Link>
              <span className="tabular text-sm text-dust">
                {plan.memoryGb} GB · ₹{rupees.format(plan.pricePerHour)}/hr
              </span>
              <span className="calc-track" aria-hidden="true">
                <span style={{ width: `${Math.min(1, share) * 100}%` }} />
                <i style={{ left: `${USABLE * 100}%` }} />
              </span>
              <span className="calc-fit label">
                {best?.plan.id === plan.id ? "Best fit" : fitLabel[fit]}
              </span>
            </li>
          ))}
        </ul>
        {!best && (
          <p className="mt-5 text-sm text-dust">
            Too large for one GPU on our list. Try a lower precision, a shorter context or fewer requests at once, or
            ask an engineer about the options.
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={contactHref} className="btn btn-primary max-w-full whitespace-normal">
            Talk to an engineer about this
            <span aria-hidden="true" className="btn-bay" />
          </Link>
          <p className="text-sm text-dust">An estimate, not a guarantee.</p>
        </div>
      </section>
    </div>
  );
}
