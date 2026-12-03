import { describe, expect, it } from "vitest";
import { continueListEdit, linkEdit, toggleBulletsEdit, wrapEdit, type TextEdit } from "../editing";

function apply(value: string, edit: TextEdit) {
  const next = value.slice(0, edit.start) + edit.insert + value.slice(edit.end);
  return { value: next, selected: next.slice(edit.selectStart, edit.selectEnd) };
}

describe("wrapEdit", () => {
  it("wraps the selection and keeps it selected", () => {
    const value = "led 4 stores";
    expect(apply(value, wrapEdit(value, 4, 12, "**", "bold"))).toEqual({
      value: "led **4 stores**",
      selected: "4 stores",
    });
  });

  it("keeps whitespace a double-click picked up outside the markers", () => {
    const value = "led stores now";
    expect(apply(value, wrapEdit(value, 4, 11, "**", "bold")).value).toBe("led **stores** now");
  });

  it("unwraps an already-wrapped selection", () => {
    const value = "led **4 stores**";
    expect(apply(value, wrapEdit(value, 6, 14, "**", "bold"))).toEqual({ value: "led 4 stores", selected: "4 stores" });
  });

  it("inserts a selected placeholder when nothing is selected", () => {
    expect(apply("", wrapEdit("", 0, 0, "*", "italic text"))).toEqual({ value: "*italic text*", selected: "italic text" });
  });
});

describe("toggleBulletsEdit", () => {
  it("bullets every selected line, then removes them again", () => {
    const value = "One\nTwo";
    const bulleted = apply(value, toggleBulletsEdit(value, 0, value.length)).value;
    expect(bulleted).toBe("- One\n- Two");
    expect(apply(bulleted, toggleBulletsEdit(bulleted, 0, bulleted.length)).value).toBe("One\nTwo");
  });

  it("starts a bullet on an empty line", () => {
    expect(apply("", toggleBulletsEdit("", 0, 0)).value).toBe("- ");
  });
});

describe("continueListEdit", () => {
  it("starts the next bullet on Enter", () => {
    const value = "- First";
    expect(apply(value, continueListEdit(value, value.length)!).value).toBe("- First\n- ");
  });

  it("ends the list when Enter is pressed on an empty bullet", () => {
    const value = "- First\n- ";
    expect(apply(value, continueListEdit(value, value.length)!).value).toBe("- First\n");
  });

  it("leaves Enter alone outside a list", () => {
    expect(continueListEdit("Plain", 5)).toBeNull();
  });
});

describe("linkEdit", () => {
  it("wraps the selection and selects the URL to type over", () => {
    const value = "my portfolio";
    expect(apply(value, linkEdit(value, 3, 12))).toEqual({ value: "my [portfolio](https://)", selected: "https://" });
  });
});
