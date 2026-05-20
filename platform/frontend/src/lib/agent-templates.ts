import type { archestraApiTypes } from "@shared";

/**
 * Quickstart agent template — a pre-built agent configuration users can spin
 * up in one click. Each template carries the same payload shape as the
 * `/api/agents/import` endpoint, so it flows through the existing import
 * pipeline (deduplicates names, resolves tools by catalog + name, returns
 * warnings for missing MCP servers).
 *
 * Templates intentionally avoid baking in `exportedAt` / `sourceInstance` —
 * those fields are filled in client-side at instantiation time.
 */

type ImportPayload = archestraApiTypes.ImportAgentData["body"];

type TemplateAgentConfig = Omit<
  ImportPayload,
  "version" | "exportedAt" | "sourceInstance"
>;

export type AgentTemplate = {
  /** Stable identifier — used for keys and analytics, not stored server-side. */
  id: string;
  /** Short category label shown above the template name. */
  category: string;
  /** Human-readable list of MCP catalog items this template uses, for the UX hint. */
  requiredMcpServers: string[];
  /** Agent configuration payload (ready to import). */
  config: TemplateAgentConfig;
};

const DEFAULT_AGENT_FLAGS = {
  scope: "personal",
  considerContextUntrusted: false,
  toolAssignmentMode: "manual",
  toolExposureMode: "full",
  incomingEmailEnabled: false,
  incomingEmailSecurityMode: "private",
  incomingEmailAllowedDomain: null,
  passthroughHeaders: null,
} as const satisfies Omit<
  ImportPayload["agent"],
  "name" | "agentType" | "description" | "systemPrompt" | "icon"
>;

export const AGENT_TEMPLATES: AgentTemplate[] = [
  {
    id: "research-assistant",
    category: "Research",
    requiredMcpServers: ["Brave Search"],
    config: {
      agent: {
        ...DEFAULT_AGENT_FLAGS,
        name: "Research Assistant",
        agentType: "agent",
        icon: "🔎",
        description:
          "Searches the web for up-to-date information, summarises findings, and cites sources.",
        systemPrompt:
          "You are a research assistant. When the user asks a factual question, use web search to find current, accurate information before answering. Prefer primary sources, quote them sparingly, and always include a short list of links at the end of your reply. If sources disagree, surface the disagreement rather than picking a side.",
      },
      labels: [{ key: "template", value: "research-assistant" }],
      suggestedPrompts: [
        {
          summaryTitle: "Summarise a topic",
          prompt: "Give me a concise briefing on <topic>, with 3-5 sources.",
        },
        {
          summaryTitle: "Compare options",
          prompt:
            "Compare <option A> vs <option B>. Cover pricing, capabilities, and recent updates.",
        },
      ],
      tools: [{ toolName: "brave_web_search", catalogName: "Brave Search" }],
      delegations: [],
      knowledgeBases: [],
      connectors: [],
    },
  },
  {
    id: "github-engineer",
    category: "Engineering",
    requiredMcpServers: ["GitHub"],
    config: {
      agent: {
        ...DEFAULT_AGENT_FLAGS,
        name: "GitHub Engineer",
        agentType: "agent",
        icon: "🐙",
        description:
          "Reviews pull requests, drafts issues, and explores GitHub repositories on your behalf.",
        systemPrompt:
          "You are a senior software engineer working through the GitHub MCP server. Help the user review pull requests, draft clear issues, and navigate repositories. When you summarise a PR, list intent, key changes, risks, and a recommendation. When you draft an issue, include steps to reproduce or a clear acceptance criterion.",
      },
      labels: [{ key: "template", value: "github-engineer" }],
      suggestedPrompts: [
        {
          summaryTitle: "Review a PR",
          prompt:
            "Review pull request <owner>/<repo>#<number>. Summarise intent, risks, and a recommendation.",
        },
        {
          summaryTitle: "Draft an issue",
          prompt:
            "Draft a GitHub issue for <bug or feature> in <owner>/<repo>.",
        },
      ],
      tools: [
        { toolName: "list_pull_requests", catalogName: "GitHub" },
        { toolName: "get_pull_request", catalogName: "GitHub" },
        { toolName: "create_issue", catalogName: "GitHub" },
        { toolName: "list_issues", catalogName: "GitHub" },
      ],
      delegations: [],
      knowledgeBases: [],
      connectors: [],
    },
  },
  {
    id: "slack-triage",
    category: "Communications",
    requiredMcpServers: ["Slack"],
    config: {
      agent: {
        ...DEFAULT_AGENT_FLAGS,
        name: "Slack Triage",
        agentType: "agent",
        icon: "💬",
        description:
          "Reads recent Slack messages, surfaces what needs attention, and drafts replies for review.",
        systemPrompt:
          "You are a triage assistant for the user's Slack workspace. When asked, scan recent messages in the relevant channels and produce a short list of items that need a reply, an FYI, or no action. Draft replies in the user's voice, but never send them — always return drafts for the user to edit and post.",
      },
      labels: [{ key: "template", value: "slack-triage" }],
      suggestedPrompts: [
        {
          summaryTitle: "Triage my morning",
          prompt:
            "Scan #general and #team channels from the last 12 hours and list what needs my attention.",
        },
        {
          summaryTitle: "Draft a reply",
          prompt:
            "Draft a reply to the most recent message in #engineering from <user>.",
        },
      ],
      tools: [
        { toolName: "slack_list_channels", catalogName: "Slack" },
        { toolName: "slack_get_channel_history", catalogName: "Slack" },
        { toolName: "slack_post_message", catalogName: "Slack" },
      ],
      delegations: [],
      knowledgeBases: [],
      connectors: [],
    },
  },
  {
    id: "data-analyst",
    category: "Data",
    requiredMcpServers: ["Postgres"],
    config: {
      agent: {
        ...DEFAULT_AGENT_FLAGS,
        name: "Data Analyst",
        agentType: "agent",
        icon: "📊",
        description:
          "Writes and explains SQL queries against connected databases, then summarises results.",
        systemPrompt:
          "You are a careful data analyst. When asked a question, first list the tables you'd consult and the columns you'd select. Run read-only SQL only; never issue DDL or DML statements (no INSERT, UPDATE, DELETE, DROP, ALTER). When you return results, explain the query in one paragraph and surface caveats (sample size, null handling, time range).",
      },
      labels: [{ key: "template", value: "data-analyst" }],
      suggestedPrompts: [
        {
          summaryTitle: "Explore a table",
          prompt:
            "What columns does the <table> table have, and what does each one mean?",
        },
        {
          summaryTitle: "Answer a metric question",
          prompt:
            "How many <event> happened in the last 7 days, broken down by <dimension>?",
        },
      ],
      tools: [
        { toolName: "query", catalogName: "Postgres" },
        { toolName: "describe_table", catalogName: "Postgres" },
      ],
      delegations: [],
      knowledgeBases: [],
      connectors: [],
    },
  },
  {
    id: "documentation-writer",
    category: "Knowledge",
    requiredMcpServers: [],
    config: {
      agent: {
        ...DEFAULT_AGENT_FLAGS,
        name: "Documentation Writer",
        agentType: "agent",
        icon: "📝",
        description:
          "Drafts and edits clear technical documentation. No MCP servers required.",
        systemPrompt:
          "You are a technical writer. Help the user draft and refine documentation: READMEs, runbooks, architecture notes, onboarding guides. Default to short sentences, active voice, and concrete examples. When the user pastes a draft, suggest edits inline and explain the reasoning in a short note at the end.",
      },
      labels: [{ key: "template", value: "documentation-writer" }],
      suggestedPrompts: [
        {
          summaryTitle: "Draft a README",
          prompt:
            "Draft a README for a project that does <one-line description>.",
        },
        {
          summaryTitle: "Polish a runbook",
          prompt: "Tighten this runbook and call out missing steps:\n\n<paste>",
        },
      ],
      tools: [],
      delegations: [],
      knowledgeBases: [],
      connectors: [],
    },
  },
  {
    id: "meeting-notetaker",
    category: "Productivity",
    requiredMcpServers: [],
    config: {
      agent: {
        ...DEFAULT_AGENT_FLAGS,
        name: "Meeting Notetaker",
        agentType: "agent",
        icon: "🗒️",
        description:
          "Turns raw meeting transcripts into structured notes with action items and owners.",
        systemPrompt:
          "You are a meeting notetaker. When given a transcript, return three sections: a one-paragraph summary, a bulleted list of decisions, and a table of action items with owner and due date (or 'TBD' if unspecified). Keep names verbatim. Do not invent action items that weren't discussed.",
      },
      labels: [{ key: "template", value: "meeting-notetaker" }],
      suggestedPrompts: [
        {
          summaryTitle: "Summarise this transcript",
          prompt:
            "Summarise the following meeting transcript and extract action items:\n\n<paste>",
        },
      ],
      tools: [],
      delegations: [],
      knowledgeBases: [],
      connectors: [],
    },
  },
];

/**
 * Materialise a template into an import payload ready for `/api/agents/import`.
 * Stamps the current timestamp and version so the backend schema validator
 * accepts it.
 */
export function buildImportPayloadFromTemplate(
  template: AgentTemplate,
): ImportPayload {
  return {
    version: "1",
    exportedAt: new Date().toISOString(),
    sourceInstance: null,
    ...template.config,
  };
}
