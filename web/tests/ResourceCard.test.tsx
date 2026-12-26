import { render, screen } from "@testing-library/react";
import { ResourceCard } from "@/components/ResourceCard";
import type { Resource } from "@/lib/types";

const resource: Resource = {
  id: 1,
  name: "Digital Oscilloscope 100 MHz",
  category: "Electronics",
  location: "Electronics Lab 1",
  description: "Two-channel oscilloscope.",
  totalUnits: 5,
  unitsAvailable: 3,
};

describe("ResourceCard", () => {
  it("shows how many units are available and links to the detail page", () => {
    render(<ResourceCard resource={resource} />);

    expect(screen.getByText("3 of 5 available")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: resource.name })).toHaveAttribute("href", "/resources/1");
  });

  it("says Unavailable when no units are left", () => {
    render(<ResourceCard resource={{ ...resource, unitsAvailable: 0 }} />);

    expect(screen.getByText("Unavailable")).toBeInTheDocument();
  });
});
