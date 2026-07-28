import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { auth } from "@superset/auth/server";
import { createMcpServer } from "@superset/mcp";
import { verifyAccessToken } from "better-auth/oauth2";
import { env } from "@/env";
import { posthog } from "@/lib/analytics";
import { handleMcpRequest, type McpRequestDeps } from "./auth-flow";

const deps: McpRequestDeps = {
	apiUrl: env.NEXT_PUBLIC_API_URL,
	authApi: auth.api,
	createServer: createMcpServer,
	createTransport: () => new WebStandardStreamableHTTPServerTransport(),
	verifyAccessToken,
};

async function handleRequest(req: Request): Promise<Response> {
	// Sunset gate for the deprecated v1 endpoint: v1 tool calls emit no
	// per-tool analytics, so this request counter is the only PostHog
	// signal that external clients still hit /api/agent/mcp.
	posthog.capture({
		distinctId: "mcp-v1-endpoint",
		event: "mcp_v1_endpoint_hit",
		properties: {
			method: req.method,
			has_auth: req.headers.has("authorization"),
		},
	});
	return handleMcpRequest(req, deps);
}

export const maxDuration = 800;

export { handleRequest as GET, handleRequest as POST, handleRequest as DELETE };
