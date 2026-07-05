// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MobileNav } from "./MobileNav";

let pathname = "/notes";

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string | { toString(): string };
    children: React.ReactNode;
  }) =>
    React.createElement(
      "a",
      { href: typeof href === "string" ? href : String(href), ...rest },
      children,
    ),
}));

const links = [
  { href: "/learn", label: "Lessons" },
  { href: "/plan", label: "Plan" },
  { href: "/notes", label: "Notes" },
  { href: "/review", label: "Review" },
] as const;

afterEach(() => {
  cleanup();
  pathname = "/notes";
});

describe("MobileNav", () => {
  it("starts closed with a phone-safe menu button", () => {
    render(<MobileNav links={links} />);

    const button = screen.getByRole("button", { name: /open menu/i });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("class")).toContain("h-11");
    expect(button.getAttribute("class")).toContain("w-11");
    expect(screen.queryByRole("navigation", { name: /primary/i })).toBeNull();
  });

  it("opens the primary links and marks the active route", () => {
    pathname = "/notes/algebra";
    render(<MobileNav links={links} />);

    fireEvent.click(screen.getByRole("button", { name: /open menu/i }));

    expect(screen.getByRole("button", { name: /close menu/i }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("navigation", { name: /primary/i })).toBeTruthy();
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getByRole("link", { name: /notes/i }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: /lessons/i }).getAttribute("aria-current")).toBeNull();
  });

  it("closes on Escape", () => {
    render(<MobileNav links={links} />);

    fireEvent.click(screen.getByRole("button", { name: /open menu/i }));
    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.getByRole("button", { name: /open menu/i }).getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("navigation", { name: /primary/i })).toBeNull();
  });

  it("closes when the route changes", () => {
    const { rerender } = render(<MobileNav links={links} />);

    fireEvent.click(screen.getByRole("button", { name: /open menu/i }));
    expect(screen.getByRole("navigation", { name: /primary/i })).toBeTruthy();

    pathname = "/review";
    rerender(<MobileNav links={links} />);

    expect(screen.getByRole("button", { name: /open menu/i }).getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("navigation", { name: /primary/i })).toBeNull();
  });
});
