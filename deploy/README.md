# Deploy VPS

Base de deploy para a plataforma de vibecoding.

## Requisitos

- VPS Ubuntu 24.04 ou similar
- Docker e Docker Compose
- Dominio apontando para o IP da VPS
- Portas 80 e 443 liberadas

## Subir

```bash
cd deploy
cp .env.example .env
nano .env
docker compose up -d --build
```

O Caddy emite HTTPS automaticamente para `APP_DOMAIN`.

## Servicos

- `proxy`: entrada publica HTTPS.
- `web`: frontend Vite buildado e servido por Nginx.
- `api`: backend da plataforma em Node/Express.
- `opencode`: servidor OpenCode privado, acessivel apenas pela rede Docker.

## Importante

Nesta primeira versao, o preview serve arquivos estaticos do workspace. Para uma plataforma multiusuario segura, o proximo passo e executar cada projeto em container proprio com limites de CPU, memoria, disco e rede.
