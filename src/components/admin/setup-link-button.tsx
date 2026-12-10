"use client";

import { useState } from "react";
import { createTeamMemberSetupLinkAction } from "@/lib/actions/team-actions";

export function SetupLinkButton({ teamMemberId }: { teamMemberId: string }) {
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function generate() {
    setError(null);
    const result = await createTeamMemberSetupLinkAction(teamMemberId);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setLink(`${window.location.origin}${result.path}`);
  }

  async function copy() {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  if (!link) {
    return (
      <div>
        <button onClick={generate} className="text-[11px] font-medium text-brand-gold hover:underline">
          Jelszó-beállító link
        </button>
        {error ? <p className="text-[11px] text-red-600">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-1 text-left">
      <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="w-full rounded border border-zinc-300 px-1.5 py-1 text-[10px]" />
      <button onClick={copy} className="text-[11px] font-medium text-brand-gold hover:underline">
        {copied ? "Másolva" : "Link másolása"}
      </button>
    </div>
  );
}
