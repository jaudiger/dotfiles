import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { createPiExec } from "../pi-exec.js";
import { runSubagent } from "./standalone.js";

const SUBAGENT_MAX_BUFFER = 8 * 1024 * 1024;

export function registerSubagentTool(pi: ExtensionAPI): void {
  const agentNames = (process.env.PI_SUBAGENT_AGENT_NAMES ?? "")
    .split(",")
    .filter((name) => name.length > 0);

  if (
    agentNames.length === 0 ||
    new Set(agentNames).size !== agentNames.length
  ) {
    throw new Error(
      "PI_SUBAGENT_AGENT_NAMES must contain unique subagent roles",
    );
  }

  const agentDescriptions = JSON.parse(
    process.env.PI_SUBAGENT_AGENT_DESCRIPTIONS ?? "{}",
  ) as Record<string, string>;
  const availableRoles = agentNames
    .map(
      (name) =>
        `${name}: ${agentDescriptions[name] ?? "configured specialist"}`,
    )
    .join("; ");
  const agentParameters = Type.Union(
    agentNames.map((name) => Type.Literal(name)),
    { description: availableRoles },
  );
  const parameters = Type.Object(
    {
      agent: agentParameters,
      task: Type.String({
        minLength: 1,
        description: "Standalone task with relevant context and constraints.",
      }),
    },
    { additionalProperties: false },
  );
  const exec = createPiExec(pi, SUBAGENT_MAX_BUFFER);

  pi.registerTool({
    name: "subagent",
    label: "Pi subagent",
    description: `Run a Pi specialist in a separate process only when the user explicitly asks for a specialist or delegation. Roles: ${availableRoles}. Give it a standalone task; it returns a report.`,
    promptSnippet: "Run a user-requested Pi specialist task.",
    promptGuidelines: [
      "Invoke subagent only when the user explicitly asks for a specialist or delegation; do not delegate proactively.",
      "Evaluate the report and complete any required follow-up before answering.",
    ],
    parameters,
    executionMode: "sequential",
    async execute(_toolCallId, params, signal, _onUpdate, ctx) {
      return runSubagent(exec, params.agent, params.task, ctx.cwd, signal);
    },
  });
}
