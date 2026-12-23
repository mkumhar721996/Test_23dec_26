import { describe, expect, it } from "vitest";
import { areaForRole } from "@/lib/auth/area-routes";

describe("areaForRole", () => {
  it.each([
    [["buyer"], "/area/buyer"],
    [["seller"], "/area/seller"],
    [["warehouse_staff"], "/area/warehouse"],
    [["admin"], "/area/admin"],
    [["delivery_partner"], "/area/partner"],
  ])("sends %j to %s", (roles, area) => {
    expect(areaForRole(roles)).toBe(area);
  });

  it("uses the first role", () => {
    expect(areaForRole(["seller", "buyer"])).toBe("/area/seller");
  });
});
