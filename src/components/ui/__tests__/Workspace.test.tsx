import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { Workspace } from "../Workspace";

// jsdom applies no stylesheet, so which pane a phone shows is read from the
// `hidden` class Workspace toggles (wide screens override it with lg:block).
const paneOf = (text: string) => screen.getByText(text).parentElement as HTMLElement;

describe("Workspace", () => {
  it("renders the toolbar, the editor and the preview", () => {
    render(<Workspace toolbar={<p>Settings</p>} editor={<p>Form</p>} preview={<p>Result</p>} />);

    expect(screen.getByText("Settings")).toBeInTheDocument();
    expect(screen.getByText("Form")).toBeInTheDocument();
    expect(screen.getByText("Result")).toBeInTheDocument();
  });

  it("shows one pane at a time on small screens, switched by Edit / Preview", () => {
    render(<Workspace editor={<p>Form</p>} preview={<p>Result</p>} />);
    const edit = screen.getByRole("button", { name: "Edit" });
    const preview = screen.getByRole("button", { name: "Preview" });

    expect(screen.getByRole("group", { name: "Show" })).toBeInTheDocument();
    expect(edit).toHaveAttribute("aria-pressed", "true");
    expect(paneOf("Form")).not.toHaveClass("hidden");
    // The preview sits in the sticky wrapper inside its pane, which keeps
    // its scrollbar's room so the preview's width never depends on it.
    expect(paneOf("Result")).toHaveClass("lg:[scrollbar-gutter:stable]");
    expect(paneOf("Result").parentElement).toHaveClass("hidden");

    fireEvent.click(preview);
    expect(preview).toHaveAttribute("aria-pressed", "true");
    expect(paneOf("Form")).toHaveClass("hidden");
    expect(paneOf("Result").parentElement).not.toHaveClass("hidden");
    // Both stay mounted, so a preview keeps its state across switches.
    expect(screen.getByText("Form")).toBeInTheDocument();
  });

  it("hides the preview on wide screens and gives the editor the room, until shown again", () => {
    render(<Workspace editor={<p>Form</p>} preview={<p>Result</p>} />);
    const toggle = screen.getByRole("button", { name: "Hide preview" });
    const previewPane = paneOf("Result").parentElement as HTMLElement;

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAttribute("aria-controls", previewPane.id);
    expect(previewPane).toHaveClass("lg:block");

    fireEvent.click(toggle);
    expect(toggle).toHaveAccessibleName("Show preview");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(previewPane).toHaveClass("lg:hidden");
    expect(previewPane).not.toHaveClass("lg:block");
    expect(paneOf("Form")).toHaveClass("lg:max-w-4xl");
    // Still mounted, so the preview comes back without reloading.
    expect(screen.getByText("Result")).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAccessibleName("Hide preview");
    expect(previewPane).toHaveClass("lg:block");
    expect(paneOf("Form")).not.toHaveClass("lg:max-w-4xl");
  });

  it("leaves the phone switch alone when the wide-screen preview is hidden", () => {
    render(<Workspace editor={<p>Form</p>} preview={<p>Result</p>} />);
    fireEvent.click(screen.getByRole("button", { name: "Hide preview" }));
    fireEvent.click(screen.getByRole("button", { name: "Preview" }));

    // A phone still shows the preview; only lg: screens keep it hidden.
    expect(paneOf("Result").parentElement).not.toHaveClass("hidden");
  });

  it("labels the switch in Spanish on a Spanish page", () => {
    render(
      <LocaleProvider locale="es">
        <Workspace editor={<p>Formulario</p>} preview={<p>Resultado</p>} />
      </LocaleProvider>,
    );

    expect(screen.getByRole("group", { name: "Mostrar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Vista previa" })).toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: "Ocultar vista previa" });
    fireEvent.click(toggle);
    expect(toggle).toHaveAccessibleName("Mostrar vista previa");
  });
});
