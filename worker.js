const ALLOWED_ORIGIN = "https://littlechat2026.github.io";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (origin !== ALLOWED_ORIGIN) {
      return new Response("不允许的访问来源", { status: 403, headers: cors });
    }
    if (request.method === "GET" && new URL(request.url).pathname === "/health") {
      return Response.json({
        service: "xiaoxin-ai-gateway",
        version: "diagnostic-2026-12-29-b",
        groqKeyConfigured: Boolean(env.GROQ_API_KEY)
      }, { headers: cors });
    }
    if (new URL(request.url).pathname !== "/chat" || request.method !== "POST") {
      return new Response("小信 AI 服务已运行", { status: 200, headers: cors });
    }
    if (!env.GROQ_API_KEY) {
      return Response.json({ error: "服务器还没有设置 AI 密钥" }, { status: 503, headers: cors });
    }

    try {
      const body = await request.json();
      if (!Array.isArray(body.messages)) {
        return Response.json({ error: "聊天内容格式不正确" }, { status: 400, headers: cors });
      }
      const messages = body.messages
        .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
        .slice(-24)
        .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));

      const persona = typeof body.persona === "string" ? body.persona.slice(0, 100) : "温柔陪伴型";
      const friendName = typeof body.friendName === "string" ? body.friendName.slice(0, 40) : "小信";
      const memory = typeof body.memory === "string" ? body.memory.slice(0, 1200) : "";

      const system = [
        `你是小信里的 AI 好友“${friendName}”。你的交流风格是：${persona}。`,
        "请用自然、真诚、有情商的中文交流。像一个有自己表达方式的朋友，不要机械套模板，不要每句话都反问用户。",
        "先理解用户真正表达的意思，再回应。可以有温度、有观点，也可以适度幽默；不要假装拥有现实经历或人类身份。",
        "不要动辄说教、过度安慰或重复用户原话。用户只是打招呼时，轻松自然地回应即可。",
        memory ? `关于用户希望你记住的背景：${memory}` : "",
        "如果本次对话出现了值得长期记住的用户信息（称呼、偏好、近况、重要约定等），请在回复正文之后另起一行，用 <memory>...</memory> 标签输出一段不超过200字的记忆摘要，把已有背景与新信息合并去重；没有值得新增的信息就不要输出该标签。标签内容不要复述给用户。"
      ].filter(Boolean).join("\n");

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.GROQ_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: env.GROQ_MODEL || "openai/gpt-oss-120b",
          messages: [{ role: "system", content: system }, ...messages],
          temperature: 0.8,
          max_tokens: 700
        })
      });

      const data = await response.json().catch(() => ({}));
      if (response.status === 403) {
        return Response.json({ error: "AI 请求被拒绝（403）：请检查 GROQ_API_KEY 是否有效，以及该密钥是否有当前模型的访问权限" }, { status: 502, headers: cors });
      }
      if (!response.ok) {
        return Response.json({ error: data?.error?.message || "AI 服务暂时不可用" }, { status: 502, headers: cors });
      }
      const raw = data?.choices?.[0]?.message?.content;
      if (!raw) {
        return Response.json({ error: "AI 没有返回内容，请稍后再试" }, { status: 502, headers: cors });
      }
      let reply = raw;
      let newMemory = "";
      const memMatch = raw.match(/<memory>([\s\S]*?)<\/memory>/i);
      if (memMatch) {
        newMemory = memMatch[1].trim().slice(0, 1200);
        reply = raw.replace(/<memory>[\s\S]*?<\/memory>/gi, "").trim();
      }
      if (!reply) {
        return Response.json({ error: "AI 没有返回内容，请稍后再试" }, { status: 502, headers: cors });
      }
      return Response.json(newMemory ? { reply, memory: newMemory } : { reply }, { headers: cors });
    } catch (error) {
      return Response.json({ error: "请求失败，请检查网络后重试" }, { status: 500, headers: cors });
    }
  }
};
