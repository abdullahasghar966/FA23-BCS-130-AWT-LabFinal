import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BookingForm } from "@/components/BookingForm";
import type { Resource } from "@/lib/types";

const resources: Resource[] = [
  {
    id: 7,
    name: "Soldering Station",
    category: "Workshop",
    location: "Hardware Workshop",
    description: "Temperature-controlled soldering iron.",
    totalUnits: 8,
    unitsAvailable: 5,
  },
];

describe("BookingForm", () => {
  it("shows validation messages for empty input and does not submit", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(<BookingForm resources={resources} onSubmit={onSubmit} />);

    await user.clear(screen.getByLabelText("Quantity"));
    await user.click(screen.getByRole("button", { name: "Request loan" }));

    expect(screen.getByText("Please choose an equipment item")).toBeInTheDocument();
    expect(screen.getByText("Quantity must be 1 or more")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits the chosen equipment and quantity", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(<BookingForm resources={resources} onSubmit={onSubmit} />);

    await user.selectOptions(screen.getByLabelText("Equipment"), "7");
    await user.clear(screen.getByLabelText("Quantity"));
    await user.type(screen.getByLabelText("Quantity"), "2");
    await user.click(screen.getByRole("button", { name: "Request loan" }));

    expect(onSubmit).toHaveBeenCalledWith({ resourceId: 7, quantity: 2, note: "" });
  });

  it("shows the API's 409 message next to the form", () => {
    const message = "Not enough units left: you asked for 9, but 5 of 8 are available for Soldering Station";
    render(<BookingForm resources={resources} serverError={message} onSubmit={jest.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent(message);
  });
});
