import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createExampleCv } from "../example";
import { createEmptyCv } from "../model";
import {
  deleteDraft,
  draftKey,
  DRAFTS_KEY,
  LEGACY_DRAFT_KEY,
  listDrafts,
  loadDraft,
  openInitialDraft,
  saveDraft,
  setActiveDraft,
} from "../storage";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("drafts", () => {
  it("keeps several drafts, listed most recently edited first", () => {
    vi.useFakeTimers({ now: new Date("2026-12-01T10:00:00Z") });
    saveDraft("english", createExampleCv("en"));
    vi.setSystemTime(new Date("2026-12-02T10:00:00Z"));
    saveDraft("spanish", createExampleCv("es"));

    expect(listDrafts()).toEqual([
      { id: "spanish", updatedAt: Date.parse("2026-12-02T10:00:00Z"), fullName: "Mariana R. Castillo", headline: "", language: "es" },
      { id: "english", updatedAt: Date.parse("2026-12-01T10:00:00Z"), fullName: "Alex J. Rivera", headline: "", language: "en" },
    ]);
    expect(loadDraft("english")?.personal.fullName).toBe("Alex J. Rivera");
  });

  it("removes a draft that was emptied, rather than keeping an empty entry", () => {
    saveDraft("one", createExampleCv("en"));
    saveDraft("one", createEmptyCv());

    expect(listDrafts()).toEqual([]);
    expect(window.localStorage.getItem(draftKey("one"))).toBeNull();
  });

  it("deletes a draft and forgets it was the open one", () => {
    saveDraft("one", createExampleCv("en"));
    saveDraft("two", createExampleCv("es"));
    setActiveDraft("one");

    expect(deleteDraft("one")).toBe(true);
    expect(listDrafts().map((draft) => draft.id)).toEqual(["two"]);
    expect(loadDraft("one")).toBeNull();
    expect(openInitialDraft().id).toBe("two");
  });

  it("reopens the draft that was open last, even if it's empty now", () => {
    saveDraft("one", createExampleCv("en"));
    setActiveDraft("fresh");

    expect(openInitialDraft()).toEqual({ id: "fresh", cv: null });
  });

  it("starts with a new id and no CV when nothing is saved", () => {
    const { id, cv } = openInitialDraft();
    expect(id).toMatch(/^[\w-]+$/);
    expect(cv).toBeNull();
  });

  it("survives a corrupt index", () => {
    window.localStorage.setItem(DRAFTS_KEY, '{"drafts": [{"id": "<bad>"}, 42]');
    expect(listDrafts()).toEqual([]);
    expect(saveDraft("one", createExampleCv("en"))).toBe(true);
    expect(listDrafts()).toHaveLength(1);
  });
});

describe("the single draft from before drafts existed", () => {
  it("moves into the drafts and opens", () => {
    window.localStorage.setItem(LEGACY_DRAFT_KEY, JSON.stringify(createExampleCv("en")));

    const { id, cv } = openInitialDraft();
    expect(cv?.personal.fullName).toBe("Alex J. Rivera");
    expect(listDrafts().map((draft) => draft.id)).toEqual([id]);
    expect(window.localStorage.getItem(LEGACY_DRAFT_KEY)).toBeNull();
  });

  it("is dropped when it can't be read", () => {
    window.localStorage.setItem(LEGACY_DRAFT_KEY, "{not json");

    expect(openInitialDraft().cv).toBeNull();
    expect(listDrafts()).toEqual([]);
    expect(window.localStorage.getItem(LEGACY_DRAFT_KEY)).toBeNull();
  });
});
