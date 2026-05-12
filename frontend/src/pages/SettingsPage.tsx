import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Copy, FileText, KeyRound, Loader2, RefreshCw, Search, ShieldAlert, Wifi } from "lucide-react";
import {
  fetchEvaluationLogDetail,
  fetchEvaluationLogs,
  fetchOpenRouterStatus,
  fetchOpenRouterModels,
  saveOpenRouterKey,
  testOpenRouterConnection,
  type EvaluationLogDetail,
  type EvaluationLogEntry,
  type OpenRouterModel,
  type OpenRouterStatus,
} from "@/services/adminApi";
import { ConnectGithubCard } from "@/components/github/ConnectGithubCard";
import { GithubIcon } from "@/components/github/GithubIcon";

const defaultModel = "anthropic/claude-sonnet-4.5";

export function SettingsPage() {
  const [status, setStatus] = useState<OpenRouterStatus | null>(null);
  const [models, setModels] = useState<OpenRouterModel[]>([]);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(defaultModel);
  const [query, setQuery] = useState("");
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [validating, setValidating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [validatedKey, setValidatedKey] = useState("");
  const [logs, setLogs] = useState<EvaluationLogEntry[]>([]);
  const [logsCopyText, setLogsCopyText] = useState("");
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<EvaluationLogEntry | null>(null);
  const [selectedLogDetail, setSelectedLogDetail] = useState<EvaluationLogDetail | null>(null);
  const [loadingLogDetail, setLoadingLogDetail] = useState(false);
  const [logDetailError, setLogDetailError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      setLoadingStatus(true);
      try {
        const currentStatus = await fetchOpenRouterStatus();
        if (!active) return;

        setStatus(currentStatus);
        setModel(currentStatus.default_model || defaultModel);

        if (currentStatus.configured) {
          setLoadingModels(true);
          const list = await fetchOpenRouterModels();
          if (!active) return;
          const merged = mergeSelectedModel(list, currentStatus.default_model || defaultModel);
          setModels(merged);
          setModel(currentStatus.default_model || merged[0]?.id || defaultModel);
        } else {
          setModels([]);
        }
      } catch (error) {
        if (!active) return;
        setMessage(error instanceof Error ? error.message : "Erro ao carregar status.");
      } finally {
        if (active) {
          setLoadingStatus(false);
          setLoadingModels(false);
        }
      }
    }

    bootstrap();
    loadEvaluationLogs();

    return () => {
      active = false;
    };
  }, []);

  const filteredModels = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return models;
    return models.filter((item) => {
      const haystack = [item.id, item.name, item.description || ""].join(" ").toLowerCase();
      return haystack.includes(term);
    });
  }, [models, query]);

  const trimmedKey = apiKey.trim();
  const canValidate = trimmedKey.length > 0;
  const isValidatedForDraft = validatedKey.trim() === trimmedKey && validatedKey.trim().length > 0;
  const usingStoredConfig = Boolean(status?.configured && !trimmedKey);
  const catalogReady = models.length > 0 && (usingStoredConfig || isValidatedForDraft);
  const canSave = Boolean(model.trim()) && ((trimmedKey.length > 0 && isValidatedForDraft) || Boolean(status?.configured && !trimmedKey));

  async function loadModelsForKey(key?: string) {
    setLoadingModels(true);
    try {
      const list = await fetchOpenRouterModels(key);
      const merged = mergeSelectedModel(list, model || defaultModel);
      setModels(merged);
      if (!merged.some((item) => item.id === model)) {
        setModel(merged[0]?.id || defaultModel);
      }
      setQuery("");
    } finally {
      setLoadingModels(false);
    }
  }

  async function save() {
    if (!canSave) {
      setMessage(status?.configured && !trimmedKey ? "Escolha um modelo." : "Cole e valide a conexao antes de salvar.");
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const data = await saveOpenRouterKey({
        api_key: trimmedKey.length > 0 ? trimmedKey : undefined,
        default_model: model,
      });
      setStatus(data);
      setValidatedKey(trimmedKey);
      setApiKey("");
      setMessage("Chave salva no runtime local.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erro ao salvar chave.");
    } finally {
      setSaving(false);
    }
  }

  async function test() {
    if (!canValidate) {
      setMessage("Cole uma chave para validar.");
      return;
    }

    setValidating(true);
    setMessage(null);
    try {
      const data = await testOpenRouterConnection(trimmedKey);
      setStatus(data);
      if (!data.ok) {
        const detail =
          data.error ||
          (data.connection === "auth_error"
            ? "Chave rejeitada pelo OpenRouter."
            : "Conexao falhou. Veja o status.");
        setMessage(detail);
        return;
      }
      setValidatedKey(trimmedKey);
      await loadModelsForKey(trimmedKey);
      setModel(data.default_model || defaultModel);
      setMessage("Conexao com OpenRouter OK. Selecione um modelo e salve.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erro ao testar conexao.");
    } finally {
      setValidating(false);
    }
  }

  async function loadEvaluationLogs() {
    setLoadingLogs(true);
    try {
      const data = await fetchEvaluationLogs(100);
      const nextLogs = data.logs ?? [];
      setLogs(nextLogs);
      setLogsCopyText(data.copy_text ?? "");
      if (selectedLog && !nextLogs.some((log) => log.project_id === selectedLog.project_id && log.run_id === selectedLog.run_id)) {
        setSelectedLog(null);
        setSelectedLogDetail(null);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erro ao carregar logs.");
    } finally {
      setLoadingLogs(false);
    }
  }


  async function selectEvaluationLog(log: EvaluationLogEntry) {
    setSelectedLog(log);
    setSelectedLogDetail(null);
    setLogDetailError(null);
    setLoadingLogDetail(true);
    try {
      const detail = await fetchEvaluationLogDetail(log.project_id, log.run_id);
      setSelectedLogDetail(detail);
    } catch (error) {
      setLogDetailError(error instanceof Error ? error.message : "Erro ao carregar JSON da execucao.");
    } finally {
      setLoadingLogDetail(false);
    }
  }

  const visibleLogText = selectedLog
    ? selectedLogDetail?.raw_text || (loadingLogDetail ? "Carregando JSON da execucao..." : logDetailError || "Selecione novamente para carregar o JSON.")
    : logsCopyText;

  async function copyLogs() {
    const text = visibleLogText || JSON.stringify({ logs }, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus(selectedLog ? "JSON da execucao copiado." : "Logs copiados para enviar a uma IA.");
    } catch {
      setCopyStatus("Nao consegui copiar automaticamente. Selecione o texto abaixo.");
    }
  }

  return (
    <div className="h-screen overflow-y-auto bg-bg">
      <div className="mx-auto max-w-5xl px-8 py-8">
        <div className="mb-6">
          <p className="text-sm font-medium text-tertiary">Settings</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Integrations</h1>
        </div>

        <section className="mb-6">
          <div className="mb-3 flex items-center gap-2">
            <GithubIcon className="h-4 w-4 text-secondary" />
            <h2 className="text-sm font-semibold tracking-tight text-text">GitHub</h2>
          </div>
          <p className="mb-3 max-w-2xl text-xs leading-5 text-secondary">
            Connect your GitHub account to import repos as Compilla projects, push commits, and open pull requests.
          </p>
          <ConnectGithubCard />
        </section>

        <div className="mb-6">
          <h2 className="text-sm font-semibold tracking-tight text-text">OpenRouter</h2>
          <p className="mt-2 max-w-2xl text-xs leading-5 text-secondary">
            Cole a chave, valide a conexao, escolha o modelo e salve. A chave fica somente no backend local e nunca e
            enviada em SSE ou logs de execucao.
          </p>
        </div>

        <section className="rounded-md border border-border bg-surface1">
          <div className="grid gap-4 border-b border-border p-5 md:grid-cols-2 xl:grid-cols-4">
            <StatusItem
              icon={KeyRound}
              label="Chave"
              value={status?.configured ? status.masked_key || "configurada" : "nao configurada"}
              tone={status?.configured ? "ok" : "warn"}
            />
            <StatusItem
              icon={Wifi}
              label="Conexao"
              value={status?.connection || "unknown"}
              tone={status?.connection === "ok" ? "ok" : status?.connection === "auth_error" ? "bad" : "warn"}
            />
            <StatusItem
              icon={ShieldAlert}
              label="Fallback"
              value={status?.fallback_active ? "ativo" : "inativo"}
              tone={status?.fallback_active ? "warn" : "ok"}
            />
            <StatusItem icon={CheckCircle2} label="Modelo" value={model || status?.default_model || "aguardando"} tone="neutral" />
          </div>

          <div className="space-y-5 p-5">
            <div className="grid gap-3 md:grid-cols-[1.3fr_0.7fr]">
              <label className="block">
                <span className="text-sm font-medium text-text">OPENROUTER_API_KEY</span>
                <input
                  value={apiKey}
                  onChange={(event) => {
                    const next = event.target.value;
                    setApiKey(next);
                    if (validatedKey && next.trim() !== validatedKey) {
                      setValidatedKey("");
                      setModels([]);
                      setModel(defaultModel);
                      setQuery("");
                    }
                  }}
                  className="mt-2 h-11 w-full rounded-md border border-border bg-surface2 px-3 text-sm text-text outline-none placeholder:text-secondary focus:border-accent"
                  placeholder="sk-or-v1-..."
                  type="password"
                />
              </label>

              <div className="flex items-end gap-2">
                <button
                  className="inline-flex h-11 items-center gap-2 rounded-md border border-border bg-surface2 px-4 text-sm text-secondary hover:text-text disabled:opacity-50"
                  onClick={test}
                  disabled={validating || !canValidate}
                >
                  {validating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wifi className="h-4 w-4" />}
                  Validar conexao
                </button>
                <button
                  className="inline-flex h-11 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accentHover disabled:opacity-50"
                  onClick={save}
                  disabled={saving || !canSave}
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Salvar chave
                </button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <StepChip number="1" title="Cole a chave" active={Boolean(trimmedKey)} />
              <StepChip number="2" title="Valide a conexao" active={isValidatedForDraft} />
              <StepChip number="3" title="Escolha o modelo" active={Boolean(model)} />
            </div>

            <div className="rounded-md border border-border bg-bg/50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-text">Catalogo de modelos</div>
                  <div className="mt-1 text-xs text-tertiary">
                    {loadingStatus
                      ? "Carregando status..."
                      : catalogReady
                        ? `${models.length} modelos disponiveis nesta chave.`
                        : "Valide a chave para carregar o catalogo completo do OpenRouter."}
                  </div>
                </div>
                {loadingModels && <Loader2 className="h-4 w-4 animate-spin text-secondary" />}
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-[260px_1fr]">
                <label className="block">
                  <span className="text-xs font-medium text-tertiary">Buscar modelo</span>
                  <div className="relative mt-2">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      className="h-11 w-full rounded-md border border-border bg-surface2 pl-9 pr-3 text-sm text-text outline-none placeholder:text-secondary focus:border-accent disabled:opacity-50"
                      placeholder="Nome, id ou provider"
                      disabled={!catalogReady}
                    />
                  </div>
                </label>

                <div className="text-xs leading-5 text-tertiary">
                  Mostramos o catalogo oficial do OpenRouter com preco de input e output por 1M tokens. Se a lista ficar
                  longa, filtre por nome, id ou provider.
                </div>
              </div>

              <div className="mt-4 max-h-[28rem] overflow-y-auto rounded-md border border-border bg-surface1">
                {catalogReady ? (
                  filteredModels.length > 0 ? (
                    <div className="divide-y divide-border">
                      {filteredModels.map((item) => {
                        const selected = item.id === model;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setModel(item.id)}
                            className={`w-full px-4 py-3 text-left transition ${
                              selected ? "bg-accent/10" : "hover:bg-surface2"
                            }`}
                            aria-pressed={selected}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-text">{item.name}</div>
                                <div className="mt-1 truncate text-xs text-secondary">{item.id}</div>
                                {item.description && (
                                  <div className="mt-2 text-xs leading-5 text-tertiary">{item.description}</div>
                                )}
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-2 text-right">
                                <span className="rounded-full border border-border bg-bg px-2 py-1 text-[11px] text-secondary">
                                  in {formatPrice(item.price_input_per_million)}
                                </span>
                                <span className="rounded-full border border-border bg-bg px-2 py-1 text-[11px] text-secondary">
                                  out {formatPrice(item.price_output_per_million)}
                                </span>
                                {item.context_length ? (
                                  <span className="rounded-full border border-border bg-bg px-2 py-1 text-[11px] text-secondary">
                                    ctx {item.context_length.toLocaleString()}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid min-h-[14rem] place-items-center px-6 text-center text-sm text-secondary">
                      Nenhum modelo corresponde a essa busca.
                    </div>
                  )
                ) : (
                  <div className="grid min-h-[14rem] place-items-center px-6 text-center">
                    <div>
                      <div className="text-sm font-medium text-text">Catalogo bloqueado</div>
                      <div className="mt-2 max-w-sm text-sm leading-6 text-secondary">
                        Cole a chave e valide a conexao para liberar a lista completa de modelos.
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-tertiary">
                <span className="rounded-full border border-border bg-surface2 px-2 py-1">
                  Modelo selecionado: <span className="text-text">{model || "nenhum"}</span>
                </span>
                <span className="rounded-full border border-border bg-surface2 px-2 py-1">
                  Status: <span className="text-text">{status?.connection || "aguardando"}</span>
                </span>
                <span className="rounded-full border border-border bg-surface2 px-2 py-1">
                  Origem: <span className="text-text">{status?.source || "runtime local"}</span>
                </span>
              </div>
            </div>

            {message && <div className="rounded-md border border-border bg-surface2 px-3 py-2 text-sm text-secondary">{message}</div>}
          </div>
        </section>

        <section className="mt-6 rounded-md border border-border bg-surface1">
          <div className="flex items-center justify-between gap-3 border-b border-border p-5">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-md bg-surface2 text-accent">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-text">Evaluation logs</h2>
                <p className="mt-1 text-xs text-tertiary">Runs do harness, tools, erros e verificacao prontos para diagnostico.</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface2 px-3 text-xs text-secondary hover:text-text disabled:opacity-50"
                onClick={loadEvaluationLogs}
                disabled={loadingLogs}
              >
                {loadingLogs ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Atualizar
              </button>
              <button
                className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-3 text-xs font-medium text-white hover:bg-accentHover disabled:opacity-50"
                onClick={copyLogs}
                disabled={logs.length === 0}
              >
                <Copy className="h-3.5 w-3.5" />
                {selectedLog ? "Copiar JSON" : "Copiar para IA"}
              </button>
            </div>
          </div>

          <div className="grid gap-4 p-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="max-h-[34rem] overflow-y-auto rounded-md border border-border bg-bg/50">
              {logs.length > 0 ? (
                <div className="divide-y divide-border">
                  {logs.map((log) => (
                    <button
                      key={log.project_id + "-" + log.run_id}
                      type="button"
                      onClick={() => void selectEvaluationLog(log)}
                      className={"block w-full p-4 text-left transition hover:bg-surface2/70 " + (selectedLog?.project_id === log.project_id && selectedLog?.run_id === log.run_id ? "bg-accent/10" : "")}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-text">{log.request || "(sem request)"}</div>
                          <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-tertiary">
                            <span className="rounded-md bg-surface2 px-1.5 py-0.5 font-mono">{log.project_id}</span>
                            <span className="rounded-md bg-surface2 px-1.5 py-0.5 font-mono">{log.run_id}</span>
                            {log.model_used && <span className="rounded-md bg-surface2 px-1.5 py-0.5">{log.model_used}</span>}
                          </div>
                        </div>
                        <span className={`rounded-full px-2 py-1 text-[11px] font-medium ${log.success ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}>
                          {log.success ? "ok" : "falhou"}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1">
                        {(log.tools || []).slice(0, 12).map((tool, index) => (
                          <span key={`${log.run_id}-${tool}-${index}`} className="rounded-md bg-surface2 px-1.5 py-0.5 font-mono text-[10px] text-secondary">
                            {tool}
                          </span>
                        ))}
                      </div>
                      {log.verification_result?.summary && (
                        <div className="mt-3 text-xs leading-5 text-secondary">{log.verification_result.summary}</div>
                      )}
                      {log.errors?.length > 0 && (
                        <div className="mt-2 text-xs leading-5 text-danger">{log.errors.slice(0, 2).join(" | ")}</div>
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid min-h-[14rem] place-items-center px-6 text-center text-sm text-secondary">
                  Nenhum log salvo ainda.
                </div>
              )}
            </div>

            <div className="min-w-0">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-tertiary">
                <span>{selectedLog ? "JSON da execucao" : "Pacote para diagnostico"}</span>
                {selectedLog && <span className="truncate font-mono text-[10px] text-secondary">{selectedLog.run_id}</span>}
              </div>
              <textarea
                readOnly
                value={visibleLogText}
                className="h-[34rem] w-full resize-none rounded-md border border-border bg-control p-3 font-mono text-[11px] leading-5 text-secondary outline-none"
              />
              {copyStatus && <div className="mt-2 rounded-md border border-border bg-surface2 px-3 py-2 text-xs text-secondary">{copyStatus}</div>}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function formatPrice(value: number): string {
  if (!Number.isFinite(value)) return "$0.00";
  return `$${value.toFixed(2)}/M`;
}

function mergeSelectedModel(models: OpenRouterModel[], selectedModel: string): OpenRouterModel[] {
  const unique = new Map<string, OpenRouterModel>();
  for (const item of models) {
    if (item.id) unique.set(item.id, item);
  }

  if (selectedModel && !unique.has(selectedModel)) {
    unique.set(selectedModel, {
      id: selectedModel,
      name: selectedModel,
      price_input_per_million: 0,
      price_output_per_million: 0,
      context_length: null,
      description: "Modelo atualmente selecionado.",
    });
  }

  return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name));
}

type StatusTone = "ok" | "warn" | "bad" | "neutral";

function StatusItem({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof KeyRound;
  label: string;
  value: string;
  tone: StatusTone;
}) {
  const toneClass = {
    ok: "text-success",
    warn: "text-warning",
    bad: "text-danger",
    neutral: "text-secondary",
  }[tone];

  return (
    <div className="flex items-center gap-3">
      <div className="grid h-9 w-9 place-items-center rounded-md bg-surface2">
        <Icon className={`h-4 w-4 ${toneClass}`} />
      </div>
      <div className="min-w-0">
        <div className="text-xs text-tertiary">{label}</div>
        <div className="truncate text-sm font-medium text-text">{value}</div>
      </div>
    </div>
  );
}

function StepChip({
  number,
  title,
  active,
}: {
  number: string;
  title: string;
  active: boolean;
}) {
  return (
    <div className={`rounded-md border px-3 py-2 ${active ? "border-accent bg-accent/10" : "border-border bg-surface2"}`}>
      <div className="text-[11px] uppercase tracking-wide text-tertiary">Passo {number}</div>
      <div className="mt-1 text-sm font-medium text-text">{title}</div>
    </div>
  );
}
