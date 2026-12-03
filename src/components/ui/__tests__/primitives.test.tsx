import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../Button";
import { ChoiceGroup } from "../ChoiceGroup";
import { FilePicker } from "../FilePicker";
import { Notice } from "../Notice";

describe("Button", () => {
  it("is type=button by default so it never submits a form by accident", () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button>Plain</Button>
        <Button type="submit">Send</Button>
      </form>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Plain" }));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe("ChoiceGroup", () => {
  const options = [
    { value: "a4", label: "A4" },
    { value: "letter", label: "Letter" },
    { value: "legal", label: "Legal", disabled: true },
  ] as const;

  it("is a labelled radio group: one checked, disabled options unavailable", () => {
    render(<ChoiceGroup legend="Page size" options={options} value="a4" onChange={vi.fn()} />);

    expect(screen.getByRole("group", { name: "Page size" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "A4" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Letter" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Legal" })).toBeDisabled();
  });

  it("reports the picked value", () => {
    const onChange = vi.fn();
    render(<ChoiceGroup legend="Page size" options={options} value="a4" onChange={onChange} />);

    fireEvent.click(screen.getByRole("radio", { name: "Letter" }));
    expect(onChange).toHaveBeenCalledWith("letter");
  });

  it("keeps a hidden legend as the group's accessible name", () => {
    render(<ChoiceGroup legend="Scale" hideLegend options={options} value="a4" onChange={vi.fn()} />);
    expect(screen.getByRole("group", { name: "Scale" })).toBeInTheDocument();
  });

  it("shows descriptions as part of each option when given", () => {
    render(
      <ChoiceGroup
        legend="Backdrop"
        options={[
          { value: "boxed", label: "Boxed", description: "A card in your colour." },
          { value: "bare", label: "Bare", description: "Type only." },
        ]}
        value="boxed"
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("radio", { name: /Boxed/ })).toBeChecked();
    expect(screen.getByText("Type only.")).toBeInTheDocument();
  });
});

describe("Notice", () => {
  it("announces errors as alerts and everything else as status", () => {
    const { rerender } = render(<Notice tone="error">Broken</Notice>);
    expect(screen.getByRole("alert")).toHaveTextContent("Broken");

    rerender(<Notice tone="success">Saved</Notice>);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });
});

describe("FilePicker", () => {
  it("hands over the picked file and resets the input so the same file can be picked again", () => {
    const onFile = vi.fn();
    render(
      <FilePicker accept="image/*" inputLabel="Choose image file" onFile={onFile}>
        Choose image
      </FilePicker>,
    );

    const input = screen.getByLabelText("Choose image file") as HTMLInputElement;
    const file = new File(["x"], "a.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });

    expect(onFile).toHaveBeenCalledWith(file);
    expect(input.value).toBe("");
    expect(screen.getByRole("button", { name: "Choose image" })).toBeInTheDocument();
  });
});
