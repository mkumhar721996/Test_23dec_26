import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ListProductFormView } from "@/components/sell/ListProductForm";

const choices = [
  { id: 1, slug: "electronics", label: "Electronics" },
  { id: 2, slug: "phones", label: "Electronics / Phones" },
  { id: 3, slug: "books", label: "Books" },
];

describe("ListProductForm", () => {
  it("offers exactly the platform categories after the placeholder", () => {
    const html = renderToStaticMarkup(<ListProductFormView choices={choices} state={{}} action={() => {}} pending={false} />);
    const options = [...html.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map((m) => m[1]);
    expect(options).toEqual(["Choose a category", "Electronics", "Electronics / Phones", "Books"]);
    expect(html).toContain("You can only choose from the platform&#x27;s categories.");
  });

  it("shows the API message as an alert and marks the select invalid", () => {
    const html = renderToStaticMarkup(
      <ListProductFormView
        choices={choices}
        state={{ error: { field: "category", message: 'Pick a platform category. "Gadgets" isn\'t one.' } }}
        action={() => {}}
        pending={false}
      />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain("is-invalid");
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain("Pick a platform category");
  });

  it("confirms a saved listing with its category path", () => {
    const html = renderToStaticMarkup(
      <ListProductFormView choices={choices} state={{ saved: { categoryPath: "Electronics / Phones" } }} action={() => {}} pending={false} />,
    );
    expect(html).toContain('role="status"');
    expect(html).toContain("Your product now appears in Electronics / Phones.");
  });
});
