export type AreaRoute = "/area/buyer" | "/area/seller" | "/area/warehouse" | "/area/admin" | "/area/partner";

const AREAS: Record<string, AreaRoute> = {
  buyer: "/area/buyer",
  seller: "/area/seller",
  warehouse_staff: "/area/warehouse",
  admin: "/area/admin",
  delivery_partner: "/area/partner",
};

/** The first role decides the landing area. */
export function areaForRole(roles: string[]): AreaRoute {
  return AREAS[roles[0]] ?? "/area/buyer";
}

export const AREA_TITLES: Record<string, { title: string; role: string }> = {
  buyer: { title: "Buyer area", role: "Buyer" },
  seller: { title: "Seller area", role: "Seller" },
  warehouse: { title: "Warehouse area", role: "Warehouse staff" },
  admin: { title: "Admin area", role: "Admin" },
  partner: { title: "Delivery partner area", role: "Delivery partner" },
};
