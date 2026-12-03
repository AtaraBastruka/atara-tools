import { describe, expect, it } from "vitest";
import {
  createCustomSection,
  createEmptyCv,
  createEntry,
  createItem,
  createPresetSection,
  type EntriesSection,
  type ItemsSection,
  type TextSection,
} from "../model";
import { cvReducer, editorReducer, type EditorState } from "../state";

function withSections() {
  const experience = createPresetSection("experience") as EntriesSection;
  const skills = createPresetSection("skills") as TextSection;
  const languages = createPresetSection("languages") as ItemsSection;
  const cv = { ...createEmptyCv(), sections: [experience, skills, languages] };
  return { cv, experience, skills, languages };
}

describe("cvReducer", () => {
  it("adds, reorders and removes sections", () => {
    const { cv, experience, skills, languages } = withSections();
    const awards = createPresetSection("awards");

    const added = cvReducer(cv, { type: "section/add", section: awards });
    expect(added.sections.map((s) => s.id)).toEqual([experience.id, skills.id, languages.id, awards.id]);

    const moved = cvReducer(added, { type: "section/move", sectionId: awards.id, delta: -1 });
    expect(moved.sections.map((s) => s.id)).toEqual([experience.id, skills.id, awards.id, languages.id]);

    const removed = cvReducer(moved, { type: "section/remove", sectionId: skills.id, undoMessage: "x" });
    expect(removed.sections.map((s) => s.id)).toEqual([experience.id, awards.id, languages.id]);
  });

  it("returns the same document when a move would leave the list", () => {
    const { cv, experience, languages } = withSections();
    expect(cvReducer(cv, { type: "section/move", sectionId: experience.id, delta: -1 })).toBe(cv);
    expect(cvReducer(cv, { type: "section/move", sectionId: languages.id, delta: 1 })).toBe(cv);
  });

  it("keeps untouched sections' identity so memoised editors can skip them", () => {
    const { cv, experience, skills, languages } = withSections();
    const next = cvReducer(cv, { type: "section/update", sectionId: skills.id, patch: { body: "- SQL" } });

    expect(next.sections[0]).toBe(experience);
    expect(next.sections[1]).not.toBe(skills);
    expect((next.sections[1] as TextSection).body).toBe("- SQL");
    expect(next.sections[2]).toBe(languages);
  });

  it("applies kind-specific patches only to the matching kind", () => {
    const { cv, experience, skills } = withSections();
    const next = cvReducer(
      cvReducer(cv, { type: "section/update", sectionId: experience.id, patch: { body: "ignored" } }),
      { type: "section/update", sectionId: skills.id, patch: { fields: { dates: false } } },
    );
    expect("body" in next.sections[0]).toBe(false);
    expect("fields" in next.sections[1]).toBe(false);

    const fieldsOff = cvReducer(cv, {
      type: "section/update",
      sectionId: experience.id,
      patch: { fields: { location: false } },
    });
    expect((fieldsOff.sections[0] as EntriesSection).fields).toEqual({
      subtitle: true,
      location: false,
      dates: true,
      details: true,
    });
  });

  it("switches an items section to its on-request note and back, keeping the items", () => {
    const { cv, skills, languages } = withSections();
    const filled = cvReducer(cv, {
      type: "item/update",
      sectionId: languages.id,
      itemId: languages.items[0].id,
      patch: { label: "English" },
    });
    const privateOn = cvReducer(filled, {
      type: "section/update",
      sectionId: languages.id,
      patch: { onRequest: true, onRequestNote: "On request." },
    });
    const section = privateOn.sections[2] as ItemsSection;
    expect(section.onRequest).toBe(true);
    expect(section.onRequestNote).toBe("On request.");
    expect(section.items[0].label).toBe("English");

    const ignored = cvReducer(cv, { type: "section/update", sectionId: skills.id, patch: { onRequest: true } });
    expect("onRequest" in ignored.sections[1]).toBe(false);
  });

  it("adds, updates, moves and removes entries inside a section", () => {
    const { cv, experience } = withSections();
    const first = experience.entries[0];
    const second = createEntry();

    let next = cvReducer(cv, { type: "entry/add", sectionId: experience.id, entry: second });
    next = cvReducer(next, {
      type: "entry/update",
      sectionId: experience.id,
      entryId: second.id,
      patch: { title: "Harbor Lane" },
    });
    next = cvReducer(next, { type: "entry/move", sectionId: experience.id, entryId: second.id, delta: -1 });

    const entries = (next.sections[0] as EntriesSection).entries;
    expect(entries.map((e) => e.id)).toEqual([second.id, first.id]);
    expect(entries[0].title).toBe("Harbor Lane");

    next = cvReducer(next, { type: "entry/remove", sectionId: experience.id, entryId: first.id, undoMessage: "x" });
    expect((next.sections[0] as EntriesSection).entries.map((e) => e.id)).toEqual([second.id]);
  });

  it("adds, updates and removes items", () => {
    const { cv, languages } = withSections();
    const item = createItem();
    let next = cvReducer(cv, { type: "item/add", sectionId: languages.id, item });
    next = cvReducer(next, { type: "item/update", sectionId: languages.id, itemId: item.id, patch: { label: "English" } });
    expect((next.sections[2] as ItemsSection).items.at(-1)?.label).toBe("English");

    next = cvReducer(next, { type: "item/remove", sectionId: languages.id, itemId: item.id, undoMessage: "x" });
    expect((next.sections[2] as ItemsSection).items).toHaveLength(1);
  });

  it("ignores entry actions aimed at a non-entries section", () => {
    const { cv, skills } = withSections();
    expect(cvReducer(cv, { type: "entry/add", sectionId: skills.id, entry: createEntry() })).toBe(cv);
  });
});

describe("editorReducer undo", () => {
  function start(): EditorState {
    return { cv: withSections().cv, undo: null };
  }

  it("offers an undo after a removal and restores the snapshot", () => {
    const state = start();
    const sectionId = state.cv.sections[1].id;

    const removed = editorReducer(state, { type: "section/remove", sectionId, undoMessage: "Removed Skills." });
    expect(removed.cv.sections).toHaveLength(2);
    expect(removed.undo?.message).toBe("Removed Skills.");

    const restored = editorReducer(removed, { type: "undo/apply" });
    expect(restored.cv).toBe(state.cv);
    expect(restored.undo).toBeNull();
  });

  it("retires the offer on the next edit, so undo never rolls back newer typing", () => {
    const state = start();
    const removed = editorReducer(state, {
      type: "section/remove",
      sectionId: state.cv.sections[0].id,
      undoMessage: "Removed.",
    });
    const edited = editorReducer(removed, { type: "personal", patch: { fullName: "Ada" } });

    expect(edited.undo).toBeNull();
    expect(editorReducer(edited, { type: "undo/apply" })).toBe(edited);
  });

  it("does not create an offer when the action changed nothing", () => {
    const state = start();
    expect(editorReducer(state, { type: "section/remove", sectionId: "missing", undoMessage: "x" })).toBe(state);
  });

  it("offers undo for replacing the whole CV", () => {
    const state = start();
    const replaced = editorReducer(state, {
      type: "replace",
      cv: { ...createEmptyCv(), sections: [createCustomSection("text", "Notes")] },
      undoMessage: "Started a new CV.",
    });
    expect(replaced.undo?.snapshot).toBe(state.cv);
  });
});
