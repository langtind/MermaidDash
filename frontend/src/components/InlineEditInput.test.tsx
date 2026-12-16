import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InlineEditInput } from "./InlineEditInput";

const setup = () => {
  const onCommit = vi.fn();
  const onClose = vi.fn();
  render(<InlineEditInput aria-label="name" initialValue="Old" onCommit={onCommit} onClose={onClose} />);
  return { input: screen.getByLabelText("name"), onCommit, onClose };
};

describe("InlineEditInput", () => {
  it("saves the trimmed value when focus leaves the field", () => {
    const { input, onCommit, onClose } = setup();
    fireEvent.change(input, { target: { value: "  New name " } });
    fireEvent.blur(input);
    expect(onCommit).toHaveBeenCalledExactlyOnceWith("New name");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("saves only once for Enter followed by blur", () => {
    const { input, onCommit } = setup();
    fireEvent.change(input, { target: { value: "New" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);
    expect(onCommit).toHaveBeenCalledOnce();
  });

  it("discards the edit on Escape", () => {
    const { input, onCommit, onClose } = setup();
    fireEvent.change(input, { target: { value: "New" } });
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.blur(input);
    expect(onCommit).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("does not save an empty or unchanged name", () => {
    const { input, onCommit } = setup();
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.blur(input);
    expect(onCommit).not.toHaveBeenCalled();
  });
});
