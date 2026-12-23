import { describe, expect, it } from "vitest";
import { canAdd, initials, refusalMessage, roleBadge, roleNotice } from "@/lib/sellers/staff-view";

describe("staff view", () => {
  it("lets only the owner add (AC13, AC14)", () => {
    expect(canAdd("owner")).toBe(true);
    expect(canAdd("manager")).toBe(false);
    expect(canAdd("staff")).toBe(false);
  });

  it("badges the owner as success and others as neutral (AC10)", () => {
    expect(roleBadge("owner")).toEqual({ label: "Owner", tone: "success" });
    expect(roleBadge("manager")).toEqual({ label: "Manager", tone: "neutral" });
    expect(roleBadge("staff")).toEqual({ label: "Staff", tone: "neutral" });
  });

  it("builds initials from a name", () => {
    expect(initials("Maria Okafor")).toBe("MO");
    expect(initials("Cher")).toBe("C");
  });

  it("words the refusal with the owner named (AC13, AC14)", () => {
    expect(refusalMessage("manager", "Maria Okafor")).toBe(
      "Managers cannot add staff users. Ask the account owner, Maria Okafor.",
    );
    expect(refusalMessage("staff", "Maria Okafor")).toBe(
      "Staff users have read-only access and cannot add staff users. Ask the account owner, Maria Okafor.",
    );
  });

  it("explains why a manager or staff user cannot add", () => {
    expect(roleNotice({ name: "Tomas Reyes", role: "manager" })).toBe(
      "You are signed in as Tomas Reyes (manager). Only the owner manages staff users.",
    );
    expect(roleNotice({ name: "Priya Nair", role: "staff" })).toContain("(staff)");
    expect(roleNotice({ name: "Maria Okafor", role: "owner" })).toBeUndefined();
  });
});
