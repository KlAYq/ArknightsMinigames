import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import NotFound from "./notFoundPages";

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<div>homepage</div>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </MemoryRouter>
  );

describe("NotFound", () => {
  test("renders a 404 message for unknown routes", () => {
    renderAt("/does-not-exist");
    expect(screen.getByRole("heading", { name: "404" })).toBeInTheDocument();
    expect(screen.getByText(/doesn't exist/)).toBeInTheDocument();
  });

  test("the button returns to the homepage", () => {
    renderAt("/does-not-exist");
    fireEvent.click(screen.getByRole("button", { name: /go to homepage/i }));
    expect(screen.getByText("homepage")).toBeInTheDocument();
  });
});
