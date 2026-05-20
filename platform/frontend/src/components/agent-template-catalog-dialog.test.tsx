/**
 * Unit tests for the AgentTemplateCatalogDialog component.
 *
 * Tests:
 * - Renders one card per template with name, description and category
 * - Clicking "Use template" triggers the import mutation with the materialised payload
 * - Success state shows the created agent name and a Done button
 * - Warnings from the backend are surfaced after creation
 * - Backend errors are surfaced as a destructive alert
 * - Dialog can be closed via Cancel
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AgentTemplateCatalogDialog } from "./agent-template-catalog-dialog";

const mutate = vi.fn().mockImplementation((payload, options) => {
  options?.onSuccess?.({
    agent: { id: "agent-123", name: payload.agent.name },
    warnings: [],
  });
});

vi.mock("@/lib/agent.query", () => ({
  useImportAgent: () => ({
    mutate,
    isPending: false,
  }),
}));

beforeEach(() => {
  mutate.mockClear();
  mutate.mockImplementation((payload, options) => {
    options?.onSuccess?.({
      agent: { id: "agent-123", name: payload.agent.name },
      warnings: [],
    });
  });
});

describe("AgentTemplateCatalogDialog", () => {
  it("renders the catalog with a card per template", () => {
    render(<AgentTemplateCatalogDialog open onOpenChange={vi.fn()} />);

    expect(screen.getByText("Agent Template Catalog")).toBeInTheDocument();
    // A couple of representative templates are rendered.
    expect(screen.getByText("Research Assistant")).toBeInTheDocument();
    expect(screen.getByText("GitHub Engineer")).toBeInTheDocument();
    expect(screen.getByText("Documentation Writer")).toBeInTheDocument();
    // Each card has a "Use template" button.
    const useButtons = screen.getAllByRole("button", { name: /use template/i });
    expect(useButtons.length).toBeGreaterThan(0);
  });

  it("does not render when open is false", () => {
    render(<AgentTemplateCatalogDialog open={false} onOpenChange={vi.fn()} />);

    expect(
      screen.queryByText("Agent Template Catalog"),
    ).not.toBeInTheDocument();
  });

  it("calls the import mutation with a materialised payload when a template is used", async () => {
    const user = userEvent.setup();
    render(<AgentTemplateCatalogDialog open onOpenChange={vi.fn()} />);

    // Use the first card's "Use template" button.
    const useButtons = screen.getAllByRole("button", { name: /use template/i });
    await user.click(useButtons[0]);

    expect(mutate).toHaveBeenCalledOnce();
    const [payload] = mutate.mock.calls[0];
    expect(payload.version).toBe("1");
    expect(payload.agent.agentType).toBe("agent");
    expect(typeof payload.exportedAt).toBe("string");
    // The materialised payload should keep the original template arrays.
    expect(Array.isArray(payload.tools)).toBe(true);
    expect(Array.isArray(payload.labels)).toBe(true);
    expect(Array.isArray(payload.suggestedPrompts)).toBe(true);
  });

  it("shows a success state with the created agent name", async () => {
    const user = userEvent.setup();
    render(<AgentTemplateCatalogDialog open onOpenChange={vi.fn()} />);

    const useButtons = screen.getAllByRole("button", { name: /use template/i });
    await user.click(useButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/agent created/i)).toBeInTheDocument();
    });

    // The "Done" button replaces "Cancel" after success.
    expect(screen.getByRole("button", { name: /done/i })).toBeInTheDocument();
  });

  it("surfaces backend warnings after creation", async () => {
    mutate.mockImplementation((payload, options) => {
      options?.onSuccess?.({
        agent: { id: "agent-456", name: payload.agent.name },
        warnings: [
          {
            type: "tool",
            name: "brave_web_search",
            message:
              'Tool "brave_web_search" not found in catalog "Brave Search".',
          },
        ],
      });
    });
    const user = userEvent.setup();
    render(<AgentTemplateCatalogDialog open onOpenChange={vi.fn()} />);

    const useButtons = screen.getAllByRole("button", { name: /use template/i });
    await user.click(useButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/created with 1 warning/i)).toBeInTheDocument();
      expect(screen.getByText(/brave_web_search/i)).toBeInTheDocument();
    });
  });

  it("renders a destructive alert when the mutation errors out", async () => {
    mutate.mockImplementation((_payload, options) => {
      options?.onError?.({
        error: { message: "Server exploded" },
      });
    });
    const user = userEvent.setup();
    render(<AgentTemplateCatalogDialog open onOpenChange={vi.fn()} />);

    const useButtons = screen.getAllByRole("button", { name: /use template/i });
    await user.click(useButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/could not create agent/i)).toBeInTheDocument();
      expect(screen.getByText(/server exploded/i)).toBeInTheDocument();
    });
  });

  it("Cancel closes the dialog", async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(<AgentTemplateCatalogDialog open onOpenChange={onOpenChange} />);

    await user.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("calls onCreated with the created agent", async () => {
    const onCreated = vi.fn();
    const user = userEvent.setup();
    render(
      <AgentTemplateCatalogDialog
        open
        onOpenChange={vi.fn()}
        onCreated={onCreated}
      />,
    );

    const useButtons = screen.getAllByRole("button", { name: /use template/i });
    await user.click(useButtons[0]);

    await waitFor(() => {
      expect(onCreated).toHaveBeenCalledWith({
        id: "agent-123",
        name: expect.any(String),
      });
    });
  });
});
