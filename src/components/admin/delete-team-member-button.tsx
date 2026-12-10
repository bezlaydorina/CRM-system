"use client";

import { deleteTeamMemberAction } from "@/lib/actions/team-actions";

export function DeleteTeamMemberButton({ teamMemberId, name }: { teamMemberId: string; name: string }) {
  return (
    <form
      action={() => {
        if (confirm(`Biztosan törlöd ${name} csapattagot? Ez nem visszavonható.`)) {
          return deleteTeamMemberAction(teamMemberId);
        }
      }}
    >
      <button className="text-[11px] text-red-600 hover:underline">Csapattag törlése</button>
    </form>
  );
}
