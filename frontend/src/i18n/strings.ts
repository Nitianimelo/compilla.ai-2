export type Lang = "pt" | "en";

const pt = {
  // Status
  status_thinking: "Pensando",
  status_working: "Trabalhando",
  status_done: "Pronto",
  status_error: "Erro",
  status_running: "Executando",
  status_completed: "Concluído",
  status_failed: "Falhou",
  status_cancelled: "Cancelado",
  status_stopping: "Parando",

  // Chat
  chat_input_placeholder: "Mensagem para o agente…",
  chat_empty_title: "Me diga o que você quer mudar.",
  chat_empty_hint: "Acompanhe o agente pensando, lendo e editando arquivos em tempo real.",
  chat_stop: "Parar execução",
  chat_send: "Enviar",
  chat_attach: "Anexar arquivos",
  chat_uploading: "Enviando arquivo…",
  chat_upload_failed: "Falha ao subir arquivo.",
  chat_stream_error: "A conexão com o agente caiu. O workspace continua aberto; envie de novo.",
  chat_cancelled: "Execução interrompida.",
  chat_files_changed: "{n} arquivo alterado",
  chat_files_changed_plural: "{n} arquivos alterados",
  chat_view_diff: "ver",
  chat_summary_done: "Pronto em {seconds}s",
  chat_summary_done_files: "Pronto em {seconds}s · {files}",

  // Tool actions (verb form)
  tool_read: "Lendo {file}",
  tool_write: "Escrevendo {file}",
  tool_edit: "Editando {file}",
  tool_delete: "Removendo {file}",
  tool_list: "Listando {target}",
  tool_search: "Procurando {query}",
  tool_grep: "Buscando no código",
  tool_bash: "Executando comando",
  tool_glob: "Encontrando arquivos",
  tool_webfetch: "Lendo {url}",
  tool_websearch: "Pesquisando: {query}",
  tool_unknown: "Ferramenta: {tool}",

  // Tool actions (past form)
  tool_read_done: "Leu {file}",
  tool_write_done: "Escreveu {file}",
  tool_edit_done: "Editou {file}",
  tool_delete_done: "Removeu {file}",
  tool_list_done: "Listou {target}",
  tool_search_done: "Buscou {query}",
  tool_grep_done: "Buscou no código",
  tool_bash_done: "Rodou comando",
  tool_glob_done: "Encontrou arquivos",
  tool_webfetch_done: "Leu {url}",
  tool_websearch_done: "Pesquisou: {query}",
  tool_unknown_done: "Ferramenta: {tool}",

  // Preview
  preview_tab: "Preview",
  files_tab: "Arquivos",
  preview_loading: "Carregando preview…",
  preview_failed_title: "Preview indisponível",
  preview_failed_hint: "O workspace continua ativo. Tente atualizar.",
  preview_refresh: "Atualizar preview",
  preview_open_new_tab: "Abrir em nova aba",
  preview_download: "Baixar arquivos",
  preview_updating: "Atualizando",
  preview_console_title: "Console",
  preview_console_empty: "Sem erros do preview.",
  preview_console_clear: "Limpar",

  // Files
  files_add: "Adicionar",
  files_add_title: "Adicionar arquivos ao projeto",
  files_add_empty_title: "Adicionar arquivos ao projeto",
  files_add_empty_hint: "PDFs, logos, imagens, documentos e referências para o agente usar.",
  files_root: "raiz",

  // Sidebar / nav
  nav_new: "Novo Projeto",
  nav_projects: "Meus projetos",
  nav_templates: "Templates",
  nav_settings: "Configurações",
  sidebar_collapse: "Recolher sidebar",
  sidebar_expand: "Expandir sidebar",

  // Editor
  editor_save: "Salvar",
  editor_close: "Fechar",
  editor_dirty: "Alterado",
  editor_clean: "Salvo",

  // Home / greeting
  home_title: "O que vamos construir?",
  home_hint: "Descreva sua ideia, correção ou melhoria. O agente abre o workspace e começa a trabalhar.",
  home_input_placeholder: "Peça para criar, alterar ou corrigir algo…",
  home_creating: "Criando workspace",
  home_send: "Enviar",
  home_error_default: "Erro ao criar projeto. Verifique se o backend está rodando.",
  home_default_project_name: "Novo projeto",

  // Projects list
  projects_title: "Meus projetos",
  projects_hint: "Abra um workspace existente e continue do ponto em que parou.",
  projects_new_button: "Novo Projeto",
  projects_empty: "Nenhum projeto recente.",

  // Templates
  templates_title: "Templates",
  templates_hint: "Escolha uma base e entre direto na tela de trabalho.",
  template_react_name: "React + Vite",
  template_react_desc: "Base principal para apps com preview rápido.",
  template_vue_name: "Vue + Vite",
  template_vue_desc: "Estrutura preparada para protótipos Vue.",
  template_html_name: "HTML simples",
  template_html_desc: "Arquivo estático para testes rápidos.",
};

const en: typeof pt = {
  // Status
  status_thinking: "Thinking",
  status_working: "Working",
  status_done: "Done",
  status_error: "Error",
  status_running: "Running",
  status_completed: "Completed",
  status_failed: "Failed",
  status_cancelled: "Cancelled",
  status_stopping: "Stopping",

  // Chat
  chat_input_placeholder: "Message the agent…",
  chat_empty_title: "Tell me what you want to change.",
  chat_empty_hint: "Watch the agent think, read, and edit files in real time.",
  chat_stop: "Stop execution",
  chat_send: "Send",
  chat_attach: "Attach files",
  chat_uploading: "Uploading file…",
  chat_upload_failed: "Failed to upload file.",
  chat_stream_error: "Lost connection to the agent. The workspace is still open; try again.",
  chat_cancelled: "Execution stopped.",
  chat_files_changed: "{n} file changed",
  chat_files_changed_plural: "{n} files changed",
  chat_view_diff: "view",
  chat_summary_done: "Done in {seconds}s",
  chat_summary_done_files: "Done in {seconds}s · {files}",

  // Tool actions
  tool_read: "Reading {file}",
  tool_write: "Writing {file}",
  tool_edit: "Editing {file}",
  tool_delete: "Deleting {file}",
  tool_list: "Listing {target}",
  tool_search: "Searching {query}",
  tool_grep: "Searching code",
  tool_bash: "Running command",
  tool_glob: "Finding files",
  tool_webfetch: "Fetching {url}",
  tool_websearch: "Searching: {query}",
  tool_unknown: "Tool: {tool}",

  tool_read_done: "Read {file}",
  tool_write_done: "Wrote {file}",
  tool_edit_done: "Edited {file}",
  tool_delete_done: "Deleted {file}",
  tool_list_done: "Listed {target}",
  tool_search_done: "Searched {query}",
  tool_grep_done: "Searched code",
  tool_bash_done: "Ran command",
  tool_glob_done: "Found files",
  tool_webfetch_done: "Fetched {url}",
  tool_websearch_done: "Searched: {query}",
  tool_unknown_done: "Tool: {tool}",

  // Preview
  preview_tab: "Preview",
  files_tab: "Files",
  preview_loading: "Loading preview…",
  preview_failed_title: "Preview unavailable",
  preview_failed_hint: "The workspace is still active. Try refreshing.",
  preview_refresh: "Refresh preview",
  preview_open_new_tab: "Open in new tab",
  preview_download: "Download files",
  preview_updating: "Updating",
  preview_console_title: "Console",
  preview_console_empty: "No preview errors.",
  preview_console_clear: "Clear",

  // Files
  files_add: "Add",
  files_add_title: "Add files to the project",
  files_add_empty_title: "Add files to the project",
  files_add_empty_hint: "PDFs, logos, images, documents and references for the agent.",
  files_root: "root",

  // Sidebar
  nav_new: "New Project",
  nav_projects: "My projects",
  nav_templates: "Templates",
  nav_settings: "Settings",
  sidebar_collapse: "Collapse sidebar",
  sidebar_expand: "Expand sidebar",

  // Editor
  editor_save: "Save",
  editor_close: "Close",
  editor_dirty: "Modified",
  editor_clean: "Saved",

  // Home / greeting
  home_title: "What are we building?",
  home_hint: "Describe your idea, fix or improvement. The agent opens the workspace and starts working.",
  home_input_placeholder: "Ask to create, change or fix something…",
  home_creating: "Creating workspace",
  home_send: "Send",
  home_error_default: "Failed to create project. Make sure the backend is running.",
  home_default_project_name: "New project",

  // Projects list
  projects_title: "My projects",
  projects_hint: "Open an existing workspace and pick up where you left off.",
  projects_new_button: "New Project",
  projects_empty: "No recent projects.",

  // Templates
  templates_title: "Templates",
  templates_hint: "Pick a starting point and jump straight into the workspace.",
  template_react_name: "React + Vite",
  template_react_desc: "Main starter for apps with fast preview.",
  template_vue_name: "Vue + Vite",
  template_vue_desc: "Vue prototyping setup.",
  template_html_name: "Plain HTML",
  template_html_desc: "Static file for quick tests.",
};

export const strings = { pt, en };
export type StringKey = keyof typeof pt;

export function format(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""));
}
