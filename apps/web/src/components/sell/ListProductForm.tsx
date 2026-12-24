"use client";

import Link from "next/link";
import { useActionState } from "react";
import { listProduct, type ListProductState } from "@/app/sell/new/actions";
import type { CategoryChoice } from "@/lib/commerce-api";

interface ViewProps {
  choices: CategoryChoice[];
  state: ListProductState;
  action: (formData: FormData) => void;
  pending: boolean;
}

export function ListProductFormView({ choices, state, action, pending }: ViewProps) {
  const categoryError = state.error?.field === "category" ? state.error.message : undefined;
  const topLevel = (choice: CategoryChoice) => !choice.label.includes(" / ");
  const groups = choices.filter(topLevel).map((parent) => ({
    parent,
    children: choices.filter((c) => c.label.startsWith(`${parent.label} / `)),
  }));

  return (
    <div className="container stack-lg">
      <h1 className="page-title">List a product</h1>

      {state.error && (
        <div className="alert alert-danger" role="alert">
          <strong>Listing not saved.</strong> {state.error.message}
        </div>
      )}
      {state.saved && (
        <div className="alert alert-success" role="status">
          <strong>Listing saved.</strong> Your product now appears in {state.saved.categoryPath}.
        </div>
      )}

      <form className="stack" action={action} noValidate>
        <div className="field">
          <label htmlFor="name">Product name</label>
          <input className="input" id="name" name="name" required />
        </div>
        <div className="field">
          <label htmlFor="sellerName">Seller name</label>
          <input className="input" id="sellerName" name="sellerName" required />
        </div>
        <div className="field">
          <label htmlFor="price">Price (INR)</label>
          <input className="input" id="price" name="price" inputMode="numeric" required />
        </div>
        <div className="field">
          <label htmlFor="category">Category</label>
          <select
            className={categoryError ? "input is-invalid" : "input"}
            id="category"
            name="categorySlug"
            defaultValue=""
            aria-invalid={categoryError ? true : undefined}
            aria-describedby={categoryError ? "category-error" : undefined}
          >
            <option value="">Choose a category</option>
            {groups.map(({ parent, children }) =>
              children.length > 0 ? (
                <optgroup key={parent.slug} label={parent.label}>
                  <option value={parent.slug}>{parent.label}</option>
                  {children.map((child) => (
                    <option key={child.slug} value={child.slug}>
                      {child.label}
                    </option>
                  ))}
                </optgroup>
              ) : (
                <option key={parent.slug} value={parent.slug}>
                  {parent.label}
                </option>
              ),
            )}
          </select>
          {categoryError ? (
            <span className="field-error" id="category-error">
              {categoryError}
            </span>
          ) : (
            <span className="field-hint">You can only choose from the platform&apos;s categories.</span>
          )}
        </div>
        <div className="cluster">
          <button className="btn btn-primary" type="submit" disabled={pending}>
            List product
          </button>
          <Link className="btn btn-ghost" href="/categories">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

export function ListProductForm({ choices }: { choices: CategoryChoice[] }) {
  const [state, action, pending] = useActionState(listProduct, {});
  return <ListProductFormView choices={choices} state={state} action={action} pending={pending} />;
}
