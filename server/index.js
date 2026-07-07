import "dotenv/config";
import cors from "cors";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();

const port = Number(process.env.PORT || 8080);
const langfuseBaseUrl = (process.env.LANGFUSE_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const publicKey = process.env.LANGFUSE_PUBLIC_KEY;
const secretKey = process.env.LANGFUSE_SECRET_KEY;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_request, response) => {
  response.json({
    ok: true,
    langfuseBaseUrl,
    hasCredentials: Boolean(publicKey && secretKey),
  });
});

app.post("/api/feedback", async (request, response) => {
  if (!publicKey || !secretKey) {
    response.status(500).json({
      message: "Configure LANGFUSE_PUBLIC_KEY e LANGFUSE_SECRET_KEY no ambiente do servidor.",
    });
    return;
  }

  const { traceId, observationId, scoreName, rating, comment, context } = request.body || {};

  if (!traceId || typeof traceId !== "string") {
    response.status(400).json({ message: "Informe um Trace ID valido." });
    return;
  }

  if (!["like", "dislike"].includes(rating)) {
    response.status(400).json({ message: "Escolha like ou dislike antes de enviar." });
    return;
  }

  const contextComment = buildComment(comment, context);
  const scorePayload = {
    traceId: traceId.trim(),
    name: typeof scoreName === "string" && scoreName.trim() ? scoreName.trim() : "user_feedback",
    value: rating === "like" ? 1 : 0,
    dataType: "NUMERIC",
  };

  if (typeof observationId === "string" && observationId.trim()) {
    scorePayload.observationId = observationId.trim();
  }

  if (contextComment) {
    scorePayload.comment = contextComment;
  }

  try {
    const langfuseResponse = await fetch(`${langfuseBaseUrl}/api/public/scores`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${publicKey}:${secretKey}`).toString("base64")}`,
      },
      body: JSON.stringify(scorePayload),
    });

    const responseText = await langfuseResponse.text();
    const data = parseJson(responseText);

    if (!langfuseResponse.ok) {
      response.status(langfuseResponse.status).json({
        message: data?.message || data?.error || responseText || "Erro retornado pelo Langfuse.",
      });
      return;
    }

    response.status(201).json({ score: data, sent: scorePayload });
  } catch (error) {
    response.status(502).json({
      message: `Nao foi possivel conectar ao Langfuse em ${langfuseBaseUrl}: ${error.message}`,
    });
  }
});

const distPath = path.join(__dirname, "..", "dist");
app.use(express.static(distPath));
app.get("*", (_request, response) => {
  response.sendFile(path.join(distPath, "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Feedback app running on http://localhost:${port}`);
});

function parseJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function buildComment(comment, context) {
  const parts = [];
  if (typeof comment === "string" && comment.trim()) {
    parts.push(comment.trim());
  }
  if (context?.prompt) {
    parts.push(`Prompt: ${context.prompt}`);
  }
  if (context?.response) {
    parts.push(`Resposta: ${context.response}`);
  }
  return parts.join("\n\n");
}
