import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Pager } from "@/components/category/Pager";
import { listing } from "./fixtures";

describe("Pager", () => {
  it("shows next and previous controls when there is more than one page", () => {
    const html = renderToStaticMarkup(<Pager listing={listing("phones", "Phones", 31)} />);
    expect(html).toContain("Next page");
    expect(html).toContain("Previous page");
    expect(html).toContain("Page 1 of 2");
    expect(html).toContain('href="/categories/phones?page=2"');
  });

  it("disables previous on the first page", () => {
    const html = renderToStaticMarkup(<Pager listing={listing("phones", "Phones", 31)} />);
    expect(html).toMatch(/aria-disabled="true"[^>]*>Previous page/);
  });

  it("disables next on the last page and links previous", () => {
    const html = renderToStaticMarkup(
      <Pager listing={listing("phones", "Phones", 31, { page: 2, hasNext: false, hasPrevious: true })} />,
    );
    expect(html).toMatch(/aria-disabled="true"[^>]*>Next page/);
    expect(html).toContain('href="/categories/phones"');
  });

  it("shows no next control for exactly 24 products", () => {
    const html = renderToStaticMarkup(<Pager listing={listing("audio", "Audio", 24)} />);
    expect(html).not.toContain("Next page");
    expect(html).toContain("Showing all 24 products. No next page.");
  });

  it("renders nothing for fewer than 24 products", () => {
    expect(renderToStaticMarkup(<Pager listing={listing("audio", "Audio", 3)} />)).toBe("");
  });
});
