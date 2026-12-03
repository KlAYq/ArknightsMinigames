import React from "react";
import { render, screen } from "@testing-library/react";
import DailyWinBanner from "./DailyWinBanner";

const stats = { currentStreak: 4, maxStreak: 9 };

describe("DailyWinBanner", () => {
  test("shows the answer, stats and countdown", () => {
    render(
      <DailyWinBanner
        answerName="Amiya"
        guessCount={3}
        stats={stats}
        countdown="12:34:56"
      />
    );

    expect(screen.getByText(/Today's Operator is Amiya/)).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(screen.getByText("12:34:56")).toBeInTheDocument();
  });

  test("pluralizes the guess count correctly", () => {
    const { rerender } = render(
      <DailyWinBanner answerName="Amiya" guessCount={1} stats={stats} countdown="00:00:01" />
    );
    expect(screen.getByText(/Guessed in/)).toHaveTextContent("Guessed in 1 try");

    rerender(
      <DailyWinBanner answerName="Amiya" guessCount={2} stats={stats} countdown="00:00:01" />
    );
    expect(screen.getByText(/Guessed in/)).toHaveTextContent("Guessed in 2 tries");
  });
});
