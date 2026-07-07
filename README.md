# LLM Feedback com React e Langfuse

Aplicacao React para registrar like/dislike em traces de uma LLM usando Langfuse self-hosted em Docker.

## Subir tudo com Docker

```bash
cp .env.example .env
docker-compose up --build
```

URLs:

- App de feedback: http://localhost:8080
- Langfuse: http://localhost:3000
- MinIO: http://localhost:9090

Credenciais locais padrao do Langfuse:

- Email: `admin@example.com`
- Senha: `local-password-change-me`

O projeto inicial do Langfuse usa:

- Public key: `pk-lf-local-feedback`
- Secret key: `sk-lf-local-feedback`

## Como usar

1. Suba o stack com `docker-compose up --build`.
2. Abra o Langfuse e confirme que o projeto `LLM Feedback` foi criado.
3. Gere um trace na sua aplicacao de LLM usando as chaves acima.
4. Abra `http://localhost:8080`, informe o `Trace ID`, escolha Like ou Dislike e envie.

O app envia um score numerico para o endpoint `POST /api/public/scores` do Langfuse:

- Like: `1`
- Dislike: `0`
- Nome padrao do score: `user_feedback`

## Desenvolvimento local sem container do app

```bash
npm install
npm run server
npm run dev
```

Nesse modo, deixe o Langfuse rodando em `http://localhost:3000` e configure as variaveis:

```bash
LANGFUSE_BASE_URL=http://localhost:3000
LANGFUSE_PUBLIC_KEY=pk-lf-local-feedback
LANGFUSE_SECRET_KEY=sk-lf-local-feedback
```

## Producao

Troque todos os valores marcados no `.env.example`, especialmente `NEXTAUTH_SECRET`, `SALT`,
`ENCRYPTION_KEY`, senhas de infraestrutura e chaves do projeto Langfuse.
