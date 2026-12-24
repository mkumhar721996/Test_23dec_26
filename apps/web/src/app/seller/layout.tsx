import type { ReactNode } from "react";
import "./seller.css";

export default function SellerLayout({ children }: { children: ReactNode }) {
  return <main className="seller-page">{children}</main>;
}
