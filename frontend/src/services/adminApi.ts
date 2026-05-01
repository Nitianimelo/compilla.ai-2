export type OpenRouterStatus = {
  configured: boolean;
  source: string | null;
  masked_key: string | null;
  default_model: string;
  connection?: "unknown" | "missing_key" | "auth_error" | "ok" | "error";
  fallback_active?: boolean;
  ok?: boolean;
  error?: string;
};

export type OpenRouterModel = {
  id: string;
  name: string;
  price_input_per_million: number;
  price_output_per_million: number;
  context_length: number | null;
  description: string | null;
};

export type EvaluationLogEntry = {
  run_id: string;
  project_id: string;
  conversation_id?: string | null;
  path: string;
  success: boolean;
  request?: string | null;
  model_used?: string | null;
  duration?: number | null;
  tools: string[];
  errors: string[];
  final_response?: any;
  verification_result?: any;
  files_changed?: string[];
  patches?: string[];
  tool_results?: any[];
};

export type EvaluationLogDetail = {
  run_id: string;
  project_id: string;
  path: string;
  data: any | null;
  raw_text: string;
  parse_error?: string | null;
};

export async function fetchOpenRouterStatus(): Promise<OpenRouterStatus> {
  const response = await fetch("/api/admin/openrouter-status");
  if (!response.ok) throw new Error("failed to fetch OpenRouter status");
  return response.json();
}

export async function saveOpenRouterKey(payload: { api_key?: string; default_model?: string }): Promise<OpenRouterStatus> {
  const response = await fetch("/api/admin/openrouter-key", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("failed to save OpenRouter key");
  return response.json();
}

export async function testOpenRouterConnection(apiKey?: string): Promise<OpenRouterStatus> {
  const response = await fetch("/api/admin/openrouter-test", {
    method: "POST",
    headers: apiKey ? { "Content-Type": "application/json" } : undefined,
    body: apiKey ? JSON.stringify({ api_key: apiKey }) : undefined,
  });
  if (!response.ok) throw new Error("failed to test OpenRouter connection");
  return response.json();
}

export async function fetchOpenRouterModels(apiKey?: string): Promise<OpenRouterModel[]> {
  const query = apiKey?.trim() ? `?api_key=${encodeURIComponent(apiKey.trim())}` : "";
  const response = await fetch(`/api/admin/openrouter-models${query}`);
  if (!response.ok) throw new Error("failed to fetch OpenRouter models");
  const data = await response.json();
  return data.models as OpenRouterModel[];
}

export async function fetchEvaluationLogs(limit = 50): Promise<{ logs: EvaluationLogEntry[]; copy_text: string }> {
  const response = await fetch(`/api/admin/evaluation-logs?limit=${limit}`);
  if (!response.ok) throw new Error("failed to fetch evaluation logs");
  return response.json();
}


export async function fetchEvaluationLogDetail(projectId: string, runId: string): Promise<EvaluationLogDetail> {
  const response = await fetch("/api/admin/evaluation-logs/" + encodeURIComponent(projectId) + "/" + encodeURIComponent(runId));
  if (!response.ok) throw new Error("failed to fetch evaluation log detail");
  return response.json();
}
