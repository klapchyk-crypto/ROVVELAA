import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";
import {
  __resetPwaStateForTest,
  __setPwaStateForTest,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa";
import { PWAInstallButton } from "@/modules/shared/ui/pwa-controls";

const ROOT = process.cwd();

describe("Mobile-only PWA install button («Додаток»)", () => {
  beforeEach(() => {
    setLocale("uk");
    __resetPwaStateForTest();
  });

  afterEach(() => {
    __resetPwaStateForTest();
    setLocale("uk");
  });

  it("hides the install button on desktop (md:hidden) and removes all desktop mount classes from HomePage & TravelShell", () => {
    render(<PWAInstallButton compact />);
    const btn = screen.getByTestId("pwa-install-btn");
    expect(btn.className).toContain("md:hidden");
    expect(btn.className).not.toContain("xl:inline-flex");
    expect(btn.className).not.toContain("lg:inline-flex");

    const homeSrc = readFileSync(resolve(ROOT, "src/modules/travel/pages/HomePage.tsx"), "utf-8");
    expect(homeSrc).not.toMatch(/<PWAInstallButton[^>]*xl:inline-flex/);
    expect(homeSrc).not.toMatch(/<PWAInstallButton[^>]*lg:inline-flex/);
    expect(homeSrc).toMatch(/<PWAInstallButton[\s\S]*?md:hidden/);

    const shellSrc = readFileSync(resolve(ROOT, "src/modules/travel/TravelShell.tsx"), "utf-8");
    expect(shellSrc).not.toMatch(/<PWAInstallButton[^>]*lg:inline-flex/);
    expect(shellSrc).not.toMatch(/<PWAInstallButton[^>]*xl:inline-flex/);
  });

  it("renders compact mobile button with small ROVVELA app icon and always-visible localized label", () => {
    const { rerender } = render(<PWAInstallButton compact />);
    const btn = screen.getByTestId("pwa-install-btn");

    const icon = btn.querySelector("img");
    expect(icon).not.toBeNull();
    expect(icon?.getAttribute("src")).toContain("pwa-192x192.png");

    const label = btn.querySelector("span");
    expect(label?.textContent).toBe("Додаток");
    // Label must stay visible on mobile (< 640px), never hidden via `hidden sm:inline`
    expect(label?.className ?? "").not.toContain("hidden");

    act(() => {
      setLocale("ru");
    });
    rerender(<PWAInstallButton compact />);
    expect(screen.getByTestId("pwa-install-btn").textContent).toContain("Приложение");

    act(() => {
      setLocale("en");
    });
    rerender(<PWAInstallButton compact />);
    expect(screen.getByTestId("pwa-install-btn").textContent).toContain("Install");
  });

  it("triggers native Android one-tap install prompt and hides button immediately once accepted", async () => {
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    const fakeEvent = {
      prompt: promptSpy,
      userChoice: Promise.resolve({ outcome: "accepted" as const }),
    } as unknown as BeforeInstallPromptEvent;

    __setPwaStateForTest({
      installPrompt: fakeEvent,
      isInstalled: false,
      isIOS: false,
    });

    render(<PWAInstallButton compact />);
    const btn = screen.getByTestId("pwa-install-btn");
    fireEvent.click(btn);

    await waitFor(() => {
      expect(promptSpy).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(screen.queryByTestId("pwa-install-btn")).toBeNull();
    });
  });

  it("opens concise iPhone Add-to-Home-Screen guide modal on iOS and closes cleanly", async () => {
    __setPwaStateForTest({
      installPrompt: null,
      isInstalled: false,
      isIOS: true,
    });

    render(<PWAInstallButton compact />);
    fireEvent.click(screen.getByTestId("pwa-install-btn"));

    const modal = await screen.findByTestId("pwa-install-guide-modal");
    expect(modal.textContent).toContain("Поділитися");
    expect(modal.textContent).toContain("На початковий екран");

    // Verify Russian localization inside iPhone guide
    act(() => {
      setLocale("ru");
    });
    expect(modal.textContent).toContain("Поделиться");
    expect(modal.textContent).toContain("На экран «Домой»");

    // Closes via Escape key
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByTestId("pwa-install-guide-modal")).toBeNull();
    });
  });

  it("does not render the install button when PWA is already installed", () => {
    __setPwaStateForTest({ isInstalled: true });
    render(<PWAInstallButton compact />);
    expect(screen.queryByTestId("pwa-install-btn")).toBeNull();
  });
});
