import type { StaffRole } from "./api-client";
import type { Tone } from "./verification-view";

export function canAdd(role: StaffRole): boolean {
  return role === "owner";
}

export function roleBadge(role: StaffRole): { label: string; tone: Tone } {
  return {
    label: role.charAt(0).toUpperCase() + role.slice(1),
    tone: role === "owner" ? "success" : "neutral",
  };
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function refusalMessage(role: StaffRole, ownerName: string): string {
  return role === "manager"
    ? `Managers cannot add staff users. Ask the account owner, ${ownerName}.`
    : `Staff users have read-only access and cannot add staff users. Ask the account owner, ${ownerName}.`;
}

export function roleNotice(me: { name: string; role: StaffRole }): string | undefined {
  return canAdd(me.role)
    ? undefined
    : `You are signed in as ${me.name} (${me.role}). Only the owner manages staff users.`;
}
