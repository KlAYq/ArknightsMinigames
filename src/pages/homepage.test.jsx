import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import HomePage from "./homepage";

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

const renderHome = () =>
  render(
    <MemoryRouter initialEntries={["/"]}>
      <HomePage />
      <LocationDisplay />
      <Routes>
        <Route path="/" element={null} />
        <Route path="/classic" element={<div>classic page</div>} />
        <Route path="/emoji" element={<div>emoji page</div>} />
        <Route path="/originium-circuitry" element={<div>puzzle page</div>} />
      </Routes>
    </MemoryRouter>
  );

describe("HomePage", () => {
  test("lists every game with its title and description", () => {
    renderHome();
    expect(screen.getByText("Classic")).toBeInTheDocument();
    expect(screen.getByText("Emoji (Beta)")).toBeInTheDocument();
    expect(screen.getByText("Originium Circuitry Module")).toBeInTheDocument();
    expect(screen.getByText("Guess the operator with clues")).toBeInTheDocument();
  });

  test("clicking a card navigates to that game", () => {
    renderHome();
    fireEvent.click(screen.getByAltText("Classic"));

    expect(screen.getByTestId("location")).toHaveTextContent("/classic");
    expect(screen.getByText("classic page")).toBeInTheDocument();
  });

  test("each card routes to its own game", () => {
    const routes = {
      Classic: "/classic",
      "Emoji (Beta)": "/emoji",
      "Originium Circuitry Module": "/originium-circuitry",
    };

    Object.entries(routes).forEach(([title, path]) => {
      const { unmount } = renderHome();
      fireEvent.click(screen.getByAltText(title));
      expect(screen.getByTestId("location")).toHaveTextContent(path);
      unmount();
    });
  });
});
