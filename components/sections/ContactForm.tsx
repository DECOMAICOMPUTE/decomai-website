"use client";

import { useEffect, useRef, useState } from "react";
import { pricing } from "@/data/pricing";
import { SubmitButton } from "@/components/ui/Button";

const fields = [
  { name: "name", label: "Name", type: "text", autoComplete: "name" },
  { name: "email", label: "Work email", type: "email", autoComplete: "email" },
  { name: "company", label: "Company name", type: "text", autoComplete: "organization" },
];

const errors: Record<string, string> = {
  invalid: "Check that every field is filled in and the email address is valid.",
  rate_limited: "Too many requests from this connection. Wait 10 minutes, then send again.",
  not_configured: "This form is not accepting requests yet.",
};
const fallbackError = "Your request was not sent. Check your connection and send it again.";

type Status = "idle" | "sending" | "sent" | "error";

export function ContactForm({ enabled }: { enabled: boolean }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState(fallbackError);
  const requirements = useRef<HTMLTextAreaElement>(null);

  // Arriving from a pricing card (?gpu=...) or the memory calculator (?sizing=...)
  // starts the request with what the visitor already chose. Plain text only.
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const plan = pricing.plans.find((item) => item.id === query.get("gpu"));
    const sizing = query.get("sizing")?.replace(/[\u0000-\u001f]/g, " ").slice(0, 300);
    const lines = [
      plan ? `Interested in ${plan.name}.` : "",
      sizing ? `Memory calculator estimate: ${sizing}` : "",
    ].filter(Boolean);
    if (lines.length && requirements.current && !requirements.current.value) {
      requirements.current.value = `${lines.join("\n")}\n`;
    }
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))),
    }).catch(() => null);
    if (response?.ok) {
      setStatus("sent");
      return;
    }
    const result = await response?.json().catch(() => null);
    setError(errors[result?.error] ?? fallbackError);
    setStatus("error");
  }

  if (status === "sent") {
    return (
      <p role="status" className="text-lead">
        Request sent. An engineer will follow up at your work email.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      {!enabled && (
        <p role="status" className="rounded-sm border border-carbon p-4 text-sm">
          This form is not accepting requests yet.
        </p>
      )}
      {fields.map((field) => (
        <label key={field.name} className="block font-semibold">
          {field.label}
          <input
            required
            name={field.name}
            type={field.type}
            autoComplete={field.autoComplete}
            className="field mt-2 font-normal"
          />
        </label>
      ))}
      <label className="block font-semibold">
        GPU requirements
        <textarea
          required
          ref={requirements}
          name="requirements"
          rows={4}
          placeholder="What are you running, and roughly how much capacity do you need?"
          className="field mt-2 font-normal"
        />
      </label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <SubmitButton disabled={!enabled || status === "sending"}>
        {status === "sending" ? "Sending request" : "Send request"}
      </SubmitButton>
      {status === "error" && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </form>
  );
}
