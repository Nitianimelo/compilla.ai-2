# Compilla.ai Back 2

Plataforma de vibecoding com frontend customizado, API propria e OpenCode como motor de agente.

## Rodar Local

Instale as dependencias da raiz e do frontend, se ainda nao estiverem instaladas:

```powershell
npm.cmd install
npm.cmd --prefix frontend install
```

Suba em 3 terminais:

```powershell
npm.cmd run opencode:serve
```

```powershell
npm.cmd run dev:api
```

```powershell
npm.cmd run dev:web
```

URLs:

```text
Frontend: http://localhost:5173
API:      http://localhost:8000
OpenCode: http://127.0.0.1:4096
```

Se o Vite falhar no Windows com `spawn EPERM`, rode somente `opencode:serve` e `dev:api`. A API tambem serve `frontend/dist` quando essa pasta existe, entao a plataforma abre em:

```text
http://localhost:8000
```

## OpenRouter

No frontend, abra Settings e configure `OPENROUTER_API_KEY` e o modelo padrao. A API tambem aceita variaveis de ambiente:

```powershell
$env:OPENROUTER_API_KEY="sk-or-v1-..."
$env:OPENROUTER_DEFAULT_MODEL="anthropic/claude-sonnet-4.5"
```

O backend salva a chave em `.data/db.json` durante desenvolvimento local. Essa pasta esta no `.gitignore`.

## Estrutura

```text
frontend/       Frontend real da plataforma: chat, preview, editor e settings.
apps/api/       Gateway backend para projetos, arquivos, OpenRouter e OpenCode SDK.
packages/shared Tipos compartilhados.
deploy/         Docker Compose + Caddy para VPS.
opencode.json   Configuracao local do OpenCode.
```

## Verificacao

```powershell
npm.cmd run typecheck
npm.cmd run build --workspace @compilla/api
```

Neste Windows, o build do frontend pode falhar com `spawn EPERM` no `esbuild` mesmo com typecheck OK. Isso e bloqueio local de execucao de binario nativo pelo Node. Em Linux/Docker/VPS o build deve rodar normalmente.

## Deploy VPS

Na VPS:

```bash
cd deploy
cp .env.example .env
nano .env
docker compose up -d --build
```

Veja detalhes em `deploy/README.md`.

## Estado Atual

Funcional agora:

```text
Criar projeto
Listar projetos
Listar/ler/salvar arquivos
Upload de arquivos
Preview estatico por workspace
Settings OpenRouter
Chat via OpenCode SDK quando opencode:serve estiver rodando
Base Docker para VPS
```

Proximo hardening antes de produto publico:

```text
Auth de usuarios
Containers isolados por workspace
Preview com dev server real por projeto
Fila/worker para comandos longos
Postgres/Redis
Limites de CPU, memoria, disco e rede
Logs e auditoria
```
