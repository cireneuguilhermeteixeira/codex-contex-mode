#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { appendCheckpoint, searchCheckpoints } from "./store.js";

const server = new McpServer({
  name: "codex-context-mode",
  version: "0.1.0",
});

server.registerTool(
  "ctx_checkpoint",
  {
    title: "Save Checkpoint",
    description:
      "Save a compact project checkpoint for later recovery in Codex. Use this after meaningful progress, decisions, or task changes.",
    inputSchema: z.object({
      task: z.string().describe("Current task or subtask name"),
      summary: z.string().describe("Short summary of what was learned or changed"),
      files: z
        .array(z.string())
        .optional()
        .default([])
        .describe("Files that matter for this checkpoint"),
      decisions: z
        .array(z.string())
        .optional()
        .default([])
        .describe("Important decisions or constraints"),
      next_steps: z
        .array(z.string())
        .optional()
        .default([])
        .describe("Best next steps to continue later"),
    }),
  },
  async ({ task, summary, files, decisions, next_steps }) => {
    const entry = appendCheckpoint({
      task,
      summary,
      files,
      decisions,
      nextSteps: next_steps,
    });

    return {
      content: [
        {
          type: "text",
          text:
            `Checkpoint saved: ${entry.id}\n` +
            `Task: ${entry.task}\n` +
            `Files: ${entry.files.length}\n` +
            `Decisions: ${entry.decisions.length}\n` +
            `Next steps: ${entry.nextSteps.length}`,
        },
      ],
    };
  },
);

server.registerTool(
  "ctx_resume",
  {
    title: "Resume From Checkpoints",
    description:
      "Search saved checkpoints and return the most relevant project memory for the current task.",
    inputSchema: z.object({
      query: z.string().describe("What you need to recover"),
      limit: z.number().optional().default(3),
    }),
  },
  async ({ query, limit }) => {
    const results = searchCheckpoints(query, limit);

    if (results.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: "No checkpoints matched this query.",
          },
        ],
      };
    }

    const text = results
      .map((item, index) => {
        const files = item.files.length > 0 ? item.files.join(", ") : "(none)";
        const decisions = item.decisions.length > 0 ? item.decisions.join(" | ") : "(none)";
        const nextSteps = item.nextSteps.length > 0 ? item.nextSteps.join(" | ") : "(none)";

        return [
          `${index + 1}. ${item.task}`,
          `Created: ${item.createdAt}`,
          `Summary: ${item.summary}`,
          `Files: ${files}`,
          `Decisions: ${decisions}`,
          `Next steps: ${nextSteps}`,
        ].join("\n");
      })
      .join("\n\n---\n\n");

    return {
      content: [
        {
          type: "text",
          text,
        },
      ],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
