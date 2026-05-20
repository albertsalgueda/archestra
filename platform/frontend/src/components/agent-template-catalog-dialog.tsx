"use client";

import { AlertTriangle, MessageSquare, Server, Wrench } from "lucide-react";
import { useCallback, useState } from "react";
import { FormDialog } from "@/components/form-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogStickyFooter } from "@/components/ui/dialog";
import { useImportAgent } from "@/lib/agent.query";
import {
  AGENT_TEMPLATES,
  type AgentTemplate,
  buildImportPayloadFromTemplate,
} from "@/lib/agent-templates";
import { cn } from "@/lib/utils";

type AgentTemplateCatalogDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (agent: { id: string; name: string }) => void;
};

type State =
  | { status: "browsing"; selectedId: string | null }
  | {
      status: "created";
      agent: { id: string; name: string };
      warnings: Array<{ type: string; name: string; message: string }>;
    }
  | { status: "error"; message: string };

export function AgentTemplateCatalogDialog({
  open,
  onOpenChange,
  onCreated,
}: AgentTemplateCatalogDialogProps) {
  const [state, setState] = useState<State>({
    status: "browsing",
    selectedId: null,
  });
  const importMutation = useImportAgent();

  const resetState = useCallback(() => {
    setState({ status: "browsing", selectedId: null });
  }, []);

  const handleOpenChange = useCallback(
    (value: boolean) => {
      if (!value) {
        resetState();
      }
      onOpenChange(value);
    },
    [onOpenChange, resetState],
  );

  const handleUseTemplate = useCallback(
    (template: AgentTemplate) => {
      setState({ status: "browsing", selectedId: template.id });
      importMutation.mutate(buildImportPayloadFromTemplate(template), {
        onSuccess: (result) => {
          if (!result) {
            setState({
              status: "error",
              message: "Could not create the agent. Please try again.",
            });
            return;
          }
          setState({
            status: "created",
            agent: { id: result.agent.id, name: result.agent.name },
            warnings: result.warnings,
          });
          onCreated?.({ id: result.agent.id, name: result.agent.name });
        },
        onError: (err) => {
          const maybeMessage =
            typeof err === "object" &&
            err !== null &&
            "error" in err &&
            typeof (err as { error?: unknown }).error === "object" &&
            (err as { error?: unknown }).error !== null &&
            "message" in (err as { error: { message?: unknown } }).error &&
            typeof (err as { error: { message: unknown } }).error.message ===
              "string"
              ? (err as { error: { message: string } }).error.message
              : null;
          setState({
            status: "error",
            message:
              maybeMessage ?? "Could not create the agent. Please try again.",
          });
        },
      });
    },
    [importMutation, onCreated],
  );

  const pendingTemplateId =
    state.status === "browsing" && importMutation.isPending
      ? state.selectedId
      : null;

  return (
    <FormDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Agent Template Catalog"
      description="Spin up a fully-configured agent in one click. Tools point at common MCP servers — install missing ones from the MCP Catalog to enable them."
      size="large"
    >
      <DialogBody>
        {state.status === "error" && (
          <Alert variant="destructive" className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Could not create agent</AlertTitle>
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        )}

        {state.status === "created" ? (
          <div className="space-y-4">
            <Alert variant="info">
              <MessageSquare className="h-4 w-4" />
              <AlertTitle>Agent created</AlertTitle>
              <AlertDescription>
                <span className="block text-sm">
                  Created agent: <strong>{state.agent.name}</strong>
                </span>
              </AlertDescription>
            </Alert>
            {state.warnings.length > 0 && (
              <Alert variant="warning">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>
                  Created with {state.warnings.length} warning
                  {state.warnings.length === 1 ? "" : "s"}
                </AlertTitle>
                <AlertDescription>
                  <div className="mt-2 space-y-1">
                    {state.warnings.slice(0, 5).map((w) => (
                      <div key={`${w.type}-${w.name}`} className="text-sm">
                        {w.message}
                      </div>
                    ))}
                    {state.warnings.length > 5 && (
                      <div className="text-xs text-muted-foreground">
                        + {state.warnings.length - 5} more
                      </div>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
            )}
            <p className="text-xs text-muted-foreground">
              Open the agent from the table to refine the system prompt, attach
              knowledge bases, or wire up additional tools.
            </p>
          </div>
        ) : (
          <ul
            className="grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2"
            aria-label="Agent templates"
          >
            {AGENT_TEMPLATES.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                disabled={importMutation.isPending}
                pending={pendingTemplateId === template.id}
                onUse={handleUseTemplate}
              />
            ))}
          </ul>
        )}
      </DialogBody>

      <DialogStickyFooter className="mt-0">
        <div className="flex w-full justify-end gap-2">
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            {state.status === "created" ? "Done" : "Cancel"}
          </Button>
        </div>
      </DialogStickyFooter>
    </FormDialog>
  );
}

function TemplateCard({
  template,
  disabled,
  pending,
  onUse,
}: {
  template: AgentTemplate;
  disabled: boolean;
  pending: boolean;
  onUse: (template: AgentTemplate) => void;
}) {
  const { agent } = template.config;
  const toolCount = template.config.tools.length;

  return (
    <li
      className={cn(
        "flex h-full flex-col gap-3 rounded-lg border p-4 transition-colors",
        pending && "border-primary bg-primary/5",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-muted text-2xl">
          {agent.icon}
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {template.category}
          </div>
          <h3 className="text-sm font-semibold leading-tight">{agent.name}</h3>
          {agent.description && (
            <p className="mt-1 text-xs text-muted-foreground line-clamp-3">
              {agent.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {toolCount > 0 && (
          <Badge variant="outline" className="gap-1">
            <Wrench className="h-3 w-3" /> {toolCount} tool
            {toolCount === 1 ? "" : "s"}
          </Badge>
        )}
        {template.requiredMcpServers.length > 0 ? (
          template.requiredMcpServers.map((server) => (
            <Badge
              key={server}
              variant="outline"
              className="gap-1 text-muted-foreground"
            >
              <Server className="h-3 w-3" /> {server}
            </Badge>
          ))
        ) : (
          <Badge variant="outline" className="text-muted-foreground">
            No MCP servers required
          </Badge>
        )}
      </div>

      <div className="mt-auto">
        <Button
          size="sm"
          className="w-full"
          disabled={disabled}
          onClick={() => onUse(template)}
        >
          {pending ? "Creating..." : "Use template"}
        </Button>
      </div>
    </li>
  );
}
