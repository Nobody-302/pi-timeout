/**
 * shell-timeout — default time limit for the built-in bash and powershell tools.
 *
 * They have no default timeout, so a command that hangs blocks the
 * session until someone cancels it. This gives every call that does not
 * set its own `timeout` a limit of 10 minutes. A timeout the model sets itself
 * is left alone, and bg_run jobs are not affected.
 *
 * bash needs no limit while pi-background is installed: that moves a bash command
 * to the background after 2 minutes. Without it, bash gets the same limit here.
 *
 * Change the limit with the PI_BASH_DEFAULT_TIMEOUT_S environment variable.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const envLimit = Number(process.env.PI_BASH_DEFAULT_TIMEOUT_S);
const DEFAULT_TIMEOUT_S = envLimit > 0 ? envLimit : 600;

export default function (pi: ExtensionAPI) {
	const limited = new Set<string>(); // calls that got the default limit

	pi.on("tool_call", (event) => {
		if (event.toolName !== "bash" && event.toolName !== "powershell") return;
		if (event.toolName === "bash" && pi.getAllTools().some((t) => t.name === "bg_run")) return;
		const input = event.input as { command: string; timeout?: number };
		if (input.timeout !== undefined && input.timeout > 0) return;
		input.timeout = DEFAULT_TIMEOUT_S;
		limited.add(event.toolCallId);
	});

	pi.on("tool_result", (event) => {
		if (!limited.delete(event.toolCallId) || !event.isError) return;
		const timedOut = event.content.some(
			(c) => c.type === "text" && c.text.includes(`Command timed out after ${DEFAULT_TIMEOUT_S} seconds`),
		);
		if (!timedOut) return;
		return {
			content: [
				...event.content,
				{
					type: "text" as const,
					text:
						`This is the default ${DEFAULT_TIMEOUT_S}s limit for ${event.toolName}. Do not just rerun the command: check why it hung first. ` +
						(pi.getActiveTools().includes("bg_run")
							? "If it really needs longer, run it with bg_run — you're woken automatically when it finishes — or pass a larger `timeout`."
							: pi.getActiveTools().includes("bg_start")
								? "If it really needs longer, run it with bg_start and poll it with bg_check, or pass a larger `timeout`."
								: "If it really needs longer, pass a larger `timeout`."),
				},
			],
		};
	});
}
