import type { StaffUser } from "@/lib/sellers/api-client";
import { formatDate } from "@/lib/sellers/format";
import { initials, roleBadge } from "@/lib/sellers/staff-view";

export function StaffRow({ user }: { user: StaffUser }) {
  const badge = roleBadge(user.role);
  return (
    <div className="staff-row" role="listitem">
      <span className="avatar" aria-hidden="true">
        {initials(user.name)}
      </span>
      <div className="who">
        <strong>{user.name}</strong>
        <div className="text-sm text-muted">{user.email}</div>
      </div>
      <span className={`badge badge-${badge.tone}`}>{badge.label}</span>
      <span className="text-sm text-muted">Added {formatDate(user.addedAt)}</span>
    </div>
  );
}
