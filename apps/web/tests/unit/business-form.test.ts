import { describe, expect, it } from "vitest";
import { clientErrors, fieldsFor, type FormValues } from "@/lib/sellers/business-form";

const regions = [
  { code: "US-OR", name: "Oregon, United States", taxRegistration: false },
  { code: "CA-ON", name: "Ontario, Canada", taxRegistration: true },
];

const complete: FormValues = {
  businessName: "Harbor & Pine",
  region: "US-OR",
  contactName: "Maria Okafor",
  contactEmail: "maria@harborpine.example",
  contactPhone: "+1 206 555 0142",
  address: "418 Harbor Way",
  bankAccount: "000123454821",
  taxId: "",
  hasGovernmentId: true,
  hasBankStatement: true,
};

describe("fieldsFor", () => {
  it("shows tax details only where tax registration applies", () => {
    expect(fieldsFor(regions, "US-OR").showTaxId).toBe(false);
    expect(fieldsFor(regions, "CA-ON").showTaxId).toBe(true);
  });
});

describe("clientErrors", () => {
  it("accepts a region without tax registration and no tax ID (AC1)", () => {
    expect(clientErrors(regions, complete)).toEqual({});
  });

  it("requires a tax ID where tax registration applies (AC8)", () => {
    expect(clientErrors(regions, { ...complete, region: "CA-ON" }).taxId).toBe(
      "Enter your tax ID. It is required where tax registration applies.",
    );
  });

  it("accepts a tax ID where tax registration applies (AC9)", () => {
    expect(clientErrors(regions, { ...complete, region: "CA-ON", taxId: "CA 8231 5567 RT0001" })).toEqual({});
  });

  it("requires both documents", () => {
    const errors = clientErrors(regions, { ...complete, hasGovernmentId: false, hasBankStatement: false });
    expect(Object.keys(errors).sort()).toEqual(["bankStatement", "governmentId"]);
  });
});
