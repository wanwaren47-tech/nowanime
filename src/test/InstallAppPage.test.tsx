import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InstallAppPage from "@/pages/InstallAppPage";

describe("InstallAppPage", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", {
      configurable: true,
      value: true,
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("counts an invite after returning from a platform and unlocks at five", async () => {
    await act(async () => {
      root.render(
        <HelmetProvider>
          <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <InstallAppPage />
          </MemoryRouter>
        </HelmetProvider>,
      );
    });

    const progress = container.querySelector('[role="progressbar"]');
    const downloadButton = () =>
      Array.from(container.querySelectorAll("button")).find((button) =>
        button.textContent?.includes("Invite"),
      );
    const copyButton = () =>
      Array.from(container.querySelectorAll("button")).find((button) =>
        button.textContent?.includes("Copy message") || button.textContent?.includes("Message copied"),
      );
    const whatsapp = container.querySelector<HTMLAnchorElement>('a[href^="https://wa.me"]');
    expect(whatsapp).not.toBeNull();
    expect(downloadButton()?.disabled).toBe(true);

    for (let count = 1; count <= 5; count += 1) {
      await act(async () => {
        whatsapp!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
        await Promise.resolve();
      });

      expect(progress?.getAttribute("aria-valuenow")).toBe(String(count - 1));

      act(() => {
        window.dispatchEvent(new Event("blur"));
        window.dispatchEvent(new Event("focus"));
      });

      expect(progress?.getAttribute("aria-valuenow")).toBe(String(count));
      expect(copyButton()?.textContent).toContain("Copy message");

      if (count === 1) {
        await act(async () => {
          copyButton()?.click();
          await Promise.resolve();
        });
        expect(copyButton()?.textContent).toContain("Message copied");
      }
    }

    const downloadLink = container.querySelector<HTMLAnchorElement>('a[href="/nowanime.apk"]');
    expect(downloadLink).not.toBeNull();
    expect(localStorage.getItem("nowanime-install-share-count")).toBe("5");
  });
});
