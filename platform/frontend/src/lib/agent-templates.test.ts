import { describe, expect, it } from "vitest";
import {
  AGENT_TEMPLATES,
  buildImportPayloadFromTemplate,
} from "./agent-templates";

describe("agent-templates", () => {
  it("exposes at least one template", () => {
    expect(AGENT_TEMPLATES.length).toBeGreaterThan(0);
  });

  it("uses unique ids and unique agent names across templates", () => {
    const ids = AGENT_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);

    const names = AGENT_TEMPLATES.map((t) => t.config.agent.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("only ships internal agents (agentType: 'agent')", () => {
    for (const template of AGENT_TEMPLATES) {
      expect(template.config.agent.agentType).toBe("agent");
    }
  });

  it("ships personal-scope templates with non-empty system prompts", () => {
    for (const template of AGENT_TEMPLATES) {
      expect(template.config.agent.scope).toBe("personal");
      expect(template.config.agent.systemPrompt).toBeTruthy();
      expect(template.config.agent.systemPrompt?.length ?? 0).toBeGreaterThan(
        20,
      );
    }
  });

  it("materialises a payload that satisfies the import schema's required fields", () => {
    const payload = buildImportPayloadFromTemplate(AGENT_TEMPLATES[0]);

    expect(payload.version).toBe("1");
    expect(typeof payload.exportedAt).toBe("string");
    // exportedAt should round-trip through Date.
    expect(Number.isNaN(Date.parse(payload.exportedAt))).toBe(false);
    expect(payload.agent.name).toBeTruthy();
    expect(payload.agent.agentType).toBe("agent");
    expect(Array.isArray(payload.tools)).toBe(true);
    expect(Array.isArray(payload.labels)).toBe(true);
    expect(Array.isArray(payload.suggestedPrompts)).toBe(true);
    expect(Array.isArray(payload.delegations)).toBe(true);
    expect(Array.isArray(payload.knowledgeBases)).toBe(true);
    expect(Array.isArray(payload.connectors)).toBe(true);
  });

  it("references catalog names for tool entries when requiredMcpServers is set", () => {
    for (const template of AGENT_TEMPLATES) {
      if (template.requiredMcpServers.length === 0) {
        // Tool-free templates should have no tools either.
        expect(template.config.tools.length).toBe(0);
        continue;
      }
      // Every tool entry must declare a catalogName so the import resolver
      // can route it to the right MCP catalog item.
      for (const tool of template.config.tools) {
        expect(tool.catalogName).toBeTruthy();
      }
    }
  });
});
