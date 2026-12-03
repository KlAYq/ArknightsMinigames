import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ModeSwitchBar from "./ModeSwitchBar";

describe("ModeSwitchBar", () => {
  const setup = (props = {}) => {
    const handlers = {
      onSwitchMode: jest.fn(),
      onOpenStats: jest.fn(),
    };
    render(<ModeSwitchBar mode="daily" {...handlers} {...props} />);
    return handlers;
  };

  test("marks the current mode as active", () => {
    setup({ mode: "daily" });
    expect(screen.getByRole("button", { name: "Daily" })).toHaveClass("active");
    expect(screen.getByRole("button", { name: "Infinite" })).not.toHaveClass("active");
  });

  test("marks infinite mode as active", () => {
    setup({ mode: "infinite" });
    expect(screen.getByRole("button", { name: "Infinite" })).toHaveClass("active");
    expect(screen.getByRole("button", { name: "Daily" })).not.toHaveClass("active");
  });

  test("switching modes reports the requested mode", () => {
    const { onSwitchMode } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Infinite" }));
    expect(onSwitchMode).toHaveBeenCalledWith("infinite");
  });

  test("the stats button opens stats without switching modes", () => {
    const { onSwitchMode, onOpenStats } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Stats" }));
    expect(onOpenStats).toHaveBeenCalledTimes(1);
    expect(onSwitchMode).not.toHaveBeenCalled();
  });
});
