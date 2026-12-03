import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CvBuilderTool from "../Tool";
import { createExampleCv } from "../example";
import type { CvDocument } from "../model";
import { LEGACY_DRAFT_KEY, listDrafts, loadDraft, saveDraft, setActiveDraft } from "../storage";

// Printing drives window.print through an iframe, which jsdom does not
// implement; mocking this seam keeps the component's behaviour testable.
const printDocument = vi.hoisted(() => vi.fn<(html: string) => Promise<void>>(() => Promise.resolve()));
vi.mock("../print", () => ({ printDocument }));

// jsdom has no object URLs and doesn't download.
const downloadTextFile = vi.hoisted(() => vi.fn<(fileName: string, contents: string, type: string) => void>());
vi.mock("../download", () => ({ downloadTextFile }));

beforeEach(() => {
  printDocument.mockClear();
  downloadTextFile.mockClear();
  window.localStorage.clear();
});

/** Saves `cv` as the draft the builder opens with. */
function seedDraft(cv: CvDocument, id = "seeded") {
  saveDraft(id, cv);
  setActiveDraft(id);
}

afterEach(() => {
  vi.useRealTimers();
});

const saveButton = () => screen.getByRole("button", { name: "Save as PDF" });

function loadExample() {
  fireEvent.click(screen.getByRole("button", { name: "Load an example" }));
}

describe("empty state", () => {
  it("starts with default sections, an example offer, and saving disabled", () => {
    render(<CvBuilderTool />);

    expect(screen.getByRole("heading", { name: /Personal details/ })).toBeInTheDocument();
    for (const title of ["Profile", "Professional experience", "Education", "Skills", "Languages"]) {
      expect(screen.getByRole("button", { name: new RegExp(title) , expanded: false })).toBeInTheDocument();
    }
    expect(screen.getByText("Your CV appears here as you type.")).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it("loads the example, which enables saving and shows the preview", () => {
    render(<CvBuilderTool />);
    loadExample();

    expect(saveButton()).toBeEnabled();
    expect(screen.getByTitle("CV preview")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Alex J. Rivera")).toBeInTheDocument();
  });
});

describe("saving", () => {
  it("prints the current CV as a standalone document", async () => {
    render(<CvBuilderTool />);
    loadExample();
    fireEvent.click(saveButton());

    await waitFor(() => expect(printDocument).toHaveBeenCalledTimes(1));
    const html = printDocument.mock.calls[0][0];
    expect(html).toContain("<title>CV - Alex J. Rivera</title>");
    expect(html).toContain("Professional experience");
  });

  it("reports a failed print instead of failing silently", async () => {
    printDocument.mockRejectedValueOnce(new Error("blocked"));
    render(<CvBuilderTool />);
    loadExample();
    fireEvent.click(saveButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(/print dialog couldn't be opened/);
  });
});

describe("sections", () => {
  it("adds a custom section with the fields the user picked", async () => {
    render(<CvBuilderTool />);
    fireEvent.click(screen.getByRole("button", { name: "Add section" }));

    const dialog = screen.getByRole("dialog", { name: "Add a section" });
    fireEvent.change(within(dialog).getByLabelText("Section title"), { target: { value: "Shifts covered" } });
    fireEvent.click(within(dialog).getByLabelText(/Location/));
    fireEvent.click(within(dialog).getByRole("button", { name: "Add section" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const section = screen.getByRole("region", { name: "Shifts covered section" });
    expect(within(section).getByRole("button", { name: /Shifts covered/, expanded: true })).toBeInTheDocument();
    expect(within(section).getByLabelText("Location")).not.toBeChecked();
    expect(within(section).getByLabelText("Title")).toHaveFocus();
  });

  it("asks for a title before adding a custom section", () => {
    render(<CvBuilderTool />);
    fireEvent.click(screen.getByRole("button", { name: "Add section" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Add section" }));

    expect(within(dialog).getByRole("alert")).toHaveTextContent(/Give the section a title/);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("adds a suggested section that isn't in the CV yet", () => {
    render(<CvBuilderTool />);
    fireEvent.click(screen.getByRole("button", { name: "Add section" }));
    const dialog = screen.getByRole("dialog");
    // Already present, so not suggested again.
    expect(within(dialog).queryByRole("button", { name: /^Skills/ })).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /^References/ }));

    expect(screen.getByRole("region", { name: "References section" })).toBeInTheDocument();
  });

  it("removes a section with an Undo that brings it back", () => {
    render(<CvBuilderTool />);
    loadExample();
    fireEvent.click(screen.getByRole("button", { name: "Remove Skills" }));

    expect(screen.queryByRole("region", { name: "Skills section" })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Removed the “Skills” section.");

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByRole("region", { name: "Skills section" })).toBeInTheDocument();
  });

  it("reorders sections with the move buttons", () => {
    render(<CvBuilderTool />);
    fireEvent.click(screen.getByRole("button", { name: "Move Education up" }));

    const titles = screen
      .getAllByRole("region")
      .map((region) => region.getAttribute("aria-label"))
      .filter((label): label is string => Boolean(label));
    expect(titles.indexOf("Education section")).toBeLessThan(titles.indexOf("Professional experience section"));
    expect(screen.getByRole("button", { name: "Move Profile up" })).toBeDisabled();
  });

  it("hides a section from the PDF without deleting it", async () => {
    render(<CvBuilderTool />);
    loadExample();
    fireEvent.click(screen.getByRole("button", { name: "Hide Skills from the PDF" }));

    expect(screen.getByRole("region", { name: "Skills section" })).toHaveTextContent("Hidden");
    fireEvent.click(saveButton());
    await waitFor(() => expect(printDocument).toHaveBeenCalled());
    expect(printDocument.mock.calls[0][0]).not.toContain(">Skills</h2>");
  });

  it("keeps references private, printing only an 'available upon request' note", async () => {
    render(<CvBuilderTool />);
    loadExample();
    const references = screen.getByRole("region", { name: "References section" });
    fireEvent.click(within(references).getByRole("button", { name: /References/, expanded: false }));
    expect(within(references).getByDisplayValue("Jordan Avery – Lumen Data Group")).toBeInTheDocument();

    fireEvent.click(within(references).getByRole("checkbox", { name: "Keep references private" }));

    // The people leave the editor's way but stay in the draft.
    expect(within(references).queryByDisplayValue("Jordan Avery – Lumen Data Group")).not.toBeInTheDocument();
    expect(within(references).getByText("Your reference stays saved in this draft, but isn't printed.")).toBeInTheDocument();
    expect(within(references).getByLabelText("Text to print")).toHaveAttribute("placeholder", "Available upon request.");

    fireEvent.click(saveButton());
    await waitFor(() => expect(printDocument).toHaveBeenCalled());
    expect(printDocument.mock.calls[0][0]).toContain("Available upon request.");
    expect(printDocument.mock.calls[0][0]).not.toContain("Jordan Avery");

    fireEvent.click(within(references).getByRole("checkbox", { name: "Keep references private" }));
    expect(within(references).getByDisplayValue("Jordan Avery – Lumen Data Group")).toBeInTheDocument();
  });

  it("offers the private option on references only", () => {
    render(<CvBuilderTool />);
    loadExample();
    const languages = screen.getByRole("region", { name: "Languages section" });
    fireEvent.click(within(languages).getByRole("button", { name: /Languages/, expanded: false }));
    expect(within(languages).queryByRole("checkbox", { name: /private/ })).not.toBeInTheDocument();
  });

  it("names a section after the CV language until the user renames it", () => {
    render(<CvBuilderTool />);
    fireEvent.change(screen.getByLabelText("CV language"), { target: { value: "es" } });
    expect(screen.getByRole("region", { name: "Experiencia profesional section" })).toBeInTheDocument();
  });
});

describe("photo", () => {
  it("shows no photo field at all in a design without a photo slot", () => {
    render(<CvBuilderTool />);
    expect(screen.getByLabelText("Design")).toHaveValue("ats-classic");
    expect(screen.queryByText("Photo")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add photo" })).not.toBeInTheDocument();
  });

  it("offers the photo field once a photo design is chosen", () => {
    render(<CvBuilderTool />);
    fireEvent.change(screen.getByLabelText("Design"), { target: { value: "classic-photo" } });
    expect(screen.getByRole("button", { name: "Add photo" })).toBeInTheDocument();
  });

  it("keeps an existing photo when switching to a design without one, and brings it back", () => {
    const pixel =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqPtfDwAEgQHAUM6GVwAAAABJRU5ErkJggg==";
    const cv = createExampleCv("en", "classic-photo");
    seedDraft({ ...cv, personal: { ...cv.personal, photo: pixel } });
    render(<CvBuilderTool />);
    expect(screen.getByRole("img", { name: "Your CV photo" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Design"), { target: { value: "ats-classic" } });
    expect(screen.queryByRole("img", { name: "Your CV photo" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Design"), { target: { value: "classic-photo" } });
    expect(screen.getByRole("img", { name: "Your CV photo" })).toBeInTheDocument();
  });
});

describe("draft persistence", () => {
  it("autosaves to this browser and restores the draft on the next visit", () => {
    vi.useFakeTimers();
    const { unmount } = render(<CvBuilderTool />);
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Ada Lovelace" } });
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    const [draft] = listDrafts();
    expect(draft.fullName).toBe("Ada Lovelace");
    expect(loadDraft(draft.id)?.personal.fullName).toBe("Ada Lovelace");
    unmount();

    render(<CvBuilderTool />);
    expect(screen.getByLabelText("Full name")).toHaveValue("Ada Lovelace");
  });

  it("clears the stored draft when the CV is emptied with Start over", () => {
    vi.useFakeTimers();
    seedDraft(createExampleCv("en"));
    render(<CvBuilderTool />);
    expect(screen.getByLabelText("Full name")).toHaveValue("Alex J. Rivera");

    fireEvent.click(screen.getByRole("button", { name: "Start over" }));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(listDrafts()).toEqual([]);
    expect(screen.getByRole("status")).toHaveTextContent("Started a new CV.");
  });

  it("opens the single draft saved before drafts existed", () => {
    window.localStorage.setItem(LEGACY_DRAFT_KEY, JSON.stringify(createExampleCv("en")));
    render(<CvBuilderTool />);
    expect(screen.getByLabelText("Full name")).toHaveValue("Alex J. Rivera");
  });

  it("ignores a corrupt draft rather than crashing", () => {
    window.localStorage.setItem(LEGACY_DRAFT_KEY, "{not json");
    render(<CvBuilderTool />);
    expect(screen.getByLabelText("Full name")).toHaveValue("");
  });
});

describe("drafts", () => {
  const openDrafts = () => {
    fireEvent.click(screen.getByRole("button", { name: "Drafts" }));
    return screen.getByRole("dialog", { name: "Your drafts" });
  };

  it("starts a new CV without losing the open one, and switches back", () => {
    render(<CvBuilderTool />);
    loadExample();

    const dialog = openDrafts();
    expect(within(dialog).getByText("Alex J. Rivera").closest("li")).toHaveAttribute("aria-current", "true");
    fireEvent.click(within(dialog).getByRole("button", { name: "New CV" }));

    expect(screen.getByLabelText("Full name")).toHaveValue("");
    expect(screen.getByText("Started a new CV. Your other drafts are in Drafts.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Ada Lovelace" } });

    fireEvent.click(within(openDrafts()).getByRole("button", { name: "Open Alex J. Rivera" }));
    expect(screen.getByLabelText("Full name")).toHaveValue("Alex J. Rivera");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(within(openDrafts()).getByRole("button", { name: "Open Ada Lovelace" }));
    expect(screen.getByLabelText("Full name")).toHaveValue("Ada Lovelace");
  });

  it("duplicates a draft, for a version in another language", () => {
    render(<CvBuilderTool />);
    loadExample();
    fireEvent.click(within(openDrafts()).getByRole("button", { name: "Duplicate Alex J. Rivera" }));
    expect(screen.getByText("Made a copy of “Alex J. Rivera”. You're editing the copy.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("CV language"), { target: { value: "es" } });
    const dialog = openDrafts();
    expect(within(dialog).getByText("In Spanish")).toBeInTheDocument();
    expect(within(dialog).getByText(/^In English · edited/)).toBeInTheDocument();
    expect(listDrafts().map((draft) => draft.language).toSorted()).toEqual(["en", "es"]);
  });

  it("deletes a draft only once it's confirmed", () => {
    seedDraft(createExampleCv("es"), "spanish");
    seedDraft(createExampleCv("en"), "english");
    render(<CvBuilderTool />);

    const dialog = openDrafts();
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete Mariana R. Castillo" }));
    const question = within(dialog).getByRole("group", { name: /Delete “Mariana R. Castillo” from this browser/ });
    expect(within(question).getByRole("button", { name: "Cancel" })).toHaveFocus();
    expect(listDrafts()).toHaveLength(2);

    fireEvent.click(within(question).getByRole("button", { name: "Delete" }));
    expect(within(dialog).getByRole("status")).toHaveTextContent("Deleted “Mariana R. Castillo”.");
    expect(within(dialog).queryByText("Mariana R. Castillo")).not.toBeInTheDocument();
    expect(listDrafts().map((draft) => draft.id)).toEqual(["english"]);
  });

  it("opens the most recent other draft when the open one is deleted", () => {
    seedDraft(createExampleCv("es"), "spanish");
    seedDraft(createExampleCv("en"), "english");
    render(<CvBuilderTool />);

    const dialog = openDrafts();
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete Alex J. Rivera" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(screen.getByLabelText("Full name")).toHaveValue("Mariana R. Castillo");
    expect(listDrafts().map((draft) => draft.id)).toEqual(["spanish"]);
  });
});

describe("save a copy", () => {
  const openSaveCopy = () => {
    fireEvent.click(screen.getByRole("button", { name: "Save copy" }));
    return screen.getByRole("dialog", { name: "Save a copy" });
  };

  it("downloads the complete CV", () => {
    render(<CvBuilderTool />);
    loadExample();
    fireEvent.click(within(openSaveCopy()).getByRole("button", { name: "Download complete copy" }));

    const [fileName, contents] = downloadTextFile.mock.calls[0];
    expect(fileName).toBe("cv-alex-j-rivera.json");
    expect(contents).toContain("alex.rivera@example.com");
    expect(screen.getByRole("status")).toHaveTextContent("Saved a .json copy.");
  });

  it("downloads a copy for AI without the name, contact details or references", () => {
    render(<CvBuilderTool />);
    loadExample();
    fireEvent.click(within(openSaveCopy()).getByRole("button", { name: "Download copy for AI" }));

    const [fileName, contents] = downloadTextFile.mock.calls[0];
    expect(fileName).toBe("cv-for-ai-en.json");
    for (const secret of ["Alex", "alex.rivera@example.com", "+1 555 0199", "Jordan Avery"]) {
      expect(contents).not.toContain(secret);
    }
    expect(JSON.parse(contents).instructions).toMatch(/left out on purpose/);
    expect(contents).toContain("Harbor Lane Coffee");
    expect(screen.getByRole("status")).toHaveTextContent("Saved a copy for AI");
  });

  it("copies the copy for AI to the clipboard", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<CvBuilderTool />);
    loadExample();
    const dialog = openSaveCopy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Copy to clipboard" }));

    expect(await within(dialog).findByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(writeText.mock.calls[0][0]).not.toContain("Alex");
    expect(writeText.mock.calls[0][0]).toContain('"aiCopy"');
  });

  it("fills the details back in when the AI's answer is opened", async () => {
    render(<CvBuilderTool />);
    loadExample();
    fireEvent.click(within(openSaveCopy()).getByRole("button", { name: "Download copy for AI" }));

    // The AI translates it and makes up a placeholder name.
    const answer = JSON.parse(downloadTextFile.mock.calls[0][1]);
    answer.settings.language = "es";
    answer.personal.fullName = "[Your name]";
    const file = new File([JSON.stringify(answer)], "cv-es.json", { type: "application/json" });
    fireEvent.change(screen.getByLabelText("Choose a CV .json file"), { target: { files: [file] } });

    const choice = await screen.findByRole("dialog", { name: "Open “cv-es.json”" });
    fireEvent.click(within(choice).getByRole("button", { name: "Open as a new draft" }));

    expect(screen.getByLabelText("Full name")).toHaveValue("Alex J. Rivera");
    expect(screen.getByLabelText("Email")).toHaveValue("alex.rivera@example.com");
    expect(screen.getByLabelText("CV language")).toHaveValue("es");
    expect(screen.getByRole("status")).toHaveTextContent("filled back in from your draft");
    const references = screen.getByRole("region", { name: "Referencias section" });
    fireEvent.click(within(references).getByRole("button", { name: /Referencias/, expanded: false }));
    expect(within(references).getByDisplayValue("Jordan Avery – Lumen Data Group")).toBeInTheDocument();
    // The English original is still there.
    expect(listDrafts().map((draft) => draft.language).toSorted()).toEqual(["en", "es"]);
  });
});

describe("open a saved copy", () => {
  it("rejects a file that isn't a CV from this tool", async () => {
    render(<CvBuilderTool />);
    const file = new File(['{"hello": "world"}'], "notes.json", { type: "application/json" });
    fireEvent.change(screen.getByLabelText("Choose a CV .json file"), { target: { files: [file] } });

    expect(await screen.findByRole("alert")).toHaveTextContent("“notes.json” isn't a CV saved from this tool.");
  });

  it("opens an exported CV straight into an empty editor", async () => {
    render(<CvBuilderTool />);
    const file = new File([JSON.stringify(createExampleCv("es"))], "cv.json", { type: "application/json" });
    fireEvent.change(screen.getByLabelText("Choose a CV .json file"), { target: { files: [file] } });

    expect(await screen.findByDisplayValue("Mariana R. Castillo")).toBeInTheDocument();
    expect(screen.getByLabelText("CV language")).toHaveValue("es");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks before replacing a CV with content, and can undo it", async () => {
    render(<CvBuilderTool />);
    loadExample();
    const file = new File([JSON.stringify(createExampleCv("es"))], "cv.json", { type: "application/json" });
    fireEvent.change(screen.getByLabelText("Choose a CV .json file"), { target: { files: [file] } });

    const choice = await screen.findByRole("dialog", { name: "Open “cv.json”" });
    fireEvent.click(within(choice).getByRole("button", { name: "Replace “Alex J. Rivera”" }));
    expect(screen.getByLabelText("Full name")).toHaveValue("Mariana R. Castillo");

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByLabelText("Full name")).toHaveValue("Alex J. Rivera");
  });

  it("opens a file as a new draft, keeping the CV that was open", async () => {
    render(<CvBuilderTool />);
    loadExample();
    const file = new File([JSON.stringify(createExampleCv("es"))], "cv.json", { type: "application/json" });
    fireEvent.change(screen.getByLabelText("Choose a CV .json file"), { target: { files: [file] } });
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Open as a new draft" }));

    expect(screen.getByLabelText("Full name")).toHaveValue("Mariana R. Castillo");
    expect(screen.getByRole("status")).toHaveTextContent("Opened “cv.json” as a new draft.");
    expect(listDrafts().map((draft) => draft.fullName).toSorted()).toEqual(["Alex J. Rivera", "Mariana R. Castillo"]);
  });
});
