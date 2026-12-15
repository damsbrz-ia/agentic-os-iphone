export type Server = {
  name: string;
  url: string;
  last?: string;
  error?: string;
  tools?: string[];
  features?: string[];
};
export function endpoint(raw: string) {
  const u = new URL(raw);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    raw.includes("?") ||
    raw.includes("#") ||
    !u.hostname.includes(".") ||
    /\.(local|internal|localhost|\d+)$/.test(u.hostname) ||
    u.hostname === "api.openai.com"
  )
    throw Error(
      "Utilise une adresse HTTPS publique sans identifiants ni paramètres.",
    );
  return u.href;
}
// Streamable HTTP, JSON response mode only. No account, sampling or tool execution.
export async function inspectServer(raw: string, signal: AbortSignal) {
  const url = endpoint(raw),
    version = "2025-06-18";
  let session = "",
    id = 0;
  async function rpc(method: string, params?: object, notify = false) {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (id) headers["MCP-Protocol-Version"] = version;
    if (session) headers["Mcp-Session-Id"] = session;
    const reply = await fetch(url, {
      headers,
      method: "POST",
      body: JSON.stringify({
        jsonrpc: "2.0",
        method,
        id: notify ? undefined : ++id,
        params,
      }),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
      signal,
    });
    if (!reply.ok)
      throw Error(
        "HTTP " + reply.status + " · vérifie la compatibilité ou les droits.",
      );
    if (notify) {
      if (reply.status !== 202) throw Error("Notification non acceptée.");
      return;
    }
    if (method === "initialize")
      session = reply.headers.get("Mcp-Session-Id") || "";
    if (
      !reply.headers.get("content-type")?.startsWith("application/json") ||
      !reply.body
    ) {
      await reply.body?.cancel();
      throw Error("Réponse JSON requise. Flux SSE non pris en charge.");
    }
    const reader = reply.body.getReader(),
      decoder = new TextDecoder();
    let text = "",
      size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if ((size += value.length) > 512000) {
        await reader.cancel();
        throw Error("Réponse trop volumineuse.");
      }
      text += decoder.decode(value, { stream: true });
    }
    let msg;
    try {
      msg = JSON.parse(text + decoder.decode());
    } catch {
      throw Error("JSON illisible.");
    }
    if (
      msg?.jsonrpc !== "2.0" ||
      msg.id !== id ||
      msg.error ||
      !msg.result ||
      typeof msg.result !== "object" ||
      Array.isArray(msg.result)
    )
      throw Error("Réponse MCP invalide ou refusée.");
    return msg.result;
  }
  const info = await rpc("initialize", {
    protocolVersion: version,
    capabilities: {},
    clientInfo: { name: "Agentic-iPhone", version: "1.0" },
  });
  if (
    info.protocolVersion !== version ||
    !info.serverInfo?.name ||
    !info.capabilities ||
    typeof info.capabilities !== "object"
  )
    throw Error("Version ou capacités MCP incompatibles.");
  await rpc("notifications/initialized", undefined, true);
  const tools: string[] = [];
  if (info.capabilities.tools) {
    let cursor: string | undefined;
    for (let page = 0; page < 5; page++) {
      const result = await rpc("tools/list", cursor ? { cursor } : {});
      if (!Array.isArray(result.tools)) throw Error("Catalogue invalide.");
      for (const t of result.tools) {
        if (
          typeof t?.name !== "string" ||
          !t.name ||
          t.name.length > 150 ||
          tools.length >= 250
        )
          throw Error("Catalogue invalide ou trop long.");
        tools.push(t.name);
      }
      cursor = result.nextCursor;
      if (cursor === undefined) break;
      if (typeof cursor !== "string" || !cursor || page === 4)
        throw Error("Pagination incompatible ou trop longue.");
    }
  }
  return {
    features: Object.keys(info.capabilities)
      .slice(0, 20)
      .map((k) => k.slice(0, 80)),
    tools,
    last: new Date().toISOString(),
    error: "",
  };
}
export function handoff(
  mode: "shortcut" | "vault",
  name: string,
  text: string,
) {
  if (!name.trim() || !text.trim() || text.length > 1200 || name.length > 100)
    throw Error("Vérifie le nom et le texte (1 à 1 200 caractères).");
  const target = encodeURIComponent(name.trim()),
    body = encodeURIComponent(text);
  return mode === "shortcut"
    ? "shortcuts://run-shortcut?name=" + target + "&input=text&text=" + body
    : "obsidian://new?vault=" +
        target +
        "&name=Agentic-" +
        crypto.randomUUID() +
        "&content=" +
        body;
}
export function readResponse(r: any) {
  if (
    r?.object !== "response" ||
    r.status !== "completed" ||
    !Array.isArray(r.output) ||
    typeof r.model !== "string"
  )
    throw Error("Réponse OpenAI complète requise.");
  const answer = r.output
    .filter(
      (o: any) =>
        o?.type === "message" &&
        o.role === "assistant" &&
        Array.isArray(o.content),
    )
    .flatMap((o: any) => o.content)
    .filter((c: any) => c?.type === "output_text" && typeof c.text === "string")
    .map((c: any) => c.text)
    .join("\n");
  if (!answer.trim()) throw Error("Aucun texte à importer.");
  return {
    answer,
    model: r.model,
    tokens:
      Number.isSafeInteger(r.usage?.total_tokens) && r.usage.total_tokens >= 0
        ? r.usage.total_tokens
        : undefined,
  };
}
