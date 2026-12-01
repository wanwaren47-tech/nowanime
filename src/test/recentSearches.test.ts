import { beforeEach, describe, expect, it } from "vitest";
import { clearLocalHistory, getRecentSearches, recordRecentSearch } from "@/lib/recentSearches";

describe("recent search history", () => {
  beforeEach(() => localStorage.clear());

  it("keeps recent unique searches first and caps the stored list", () => {
    recordRecentSearch("  Jujutsu   Kaisen ");
    recordRecentSearch("Chainsaw Man");
    recordRecentSearch("jujutsu kaisen");

    expect(getRecentSearches()).toEqual(["jujutsu kaisen", "Chainsaw Man"]);

    for (let index = 0; index < 10; index += 1) recordRecentSearch(`Anime ${index}`);
    expect(getRecentSearches()).toHaveLength(8);
    expect(getRecentSearches()[0]).toBe("Anime 9");
  });

  it("clears search and viewing history together", () => {
    recordRecentSearch("Frieren");
    localStorage.setItem("bb-continue-watching", "[]");
    localStorage.setItem("continue_watching", "[]");

    clearLocalHistory();

    expect(getRecentSearches()).toEqual([]);
    expect(localStorage.getItem("bb-continue-watching")).toBeNull();
    expect(localStorage.getItem("continue_watching")).toBeNull();
  });
});