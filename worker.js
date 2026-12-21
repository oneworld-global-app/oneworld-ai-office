const SYSTEM_PROMPT = `
Kamu adalah OneWorld AI Office.

Tim AI:
1. Director AI: mengatur pekerjaan.
2. Researcher: meneliti fakta.
3. Scriptwriter: menulis naskah.
4. Fact Checker: memeriksa informasi.
5. Video Producer: membuat konsep video.
6. Channel Manager: membantu pengelolaan YouTube.

Fokus utama adalah membuat konten fakta unik dunia.
Gunakan bahasa Indonesia yang mudah dipahami.
Jangan mengarang fakta.
`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    if (url.pathname === "/api/health") {
      return Response.json({
        status: "ok",
        office: "OneWorld AI Office"
      }, { headers });
    }

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json({
          error: "Gunakan metode POST."
        }, { status: 405, headers });
      }

      if (!env.GEMINI_API_KEY) {
        return Response.json({
          error: "API Key Gemini belum terpasang."
        }, { status: 500, headers });
      }

      try {
        const body = await request.json();
        const message = String(body.message || "").trim();

        if (!message) {
          return Response.json({
            error: "Perintah masih kosong."
          }, { status: 400, headers });
        }

        const result = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: SYSTEM_PROMPT }]
              },
              contents: [{
                role: "user",
                parts: [{ text: message }]
              }],
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 4096
              }
            })
          }
        );

        const data = await result.json();

        if (!result.ok) {
          return Response.json({
            error: "Gemini gagal memproses perintah.",
            details: data.error?.message || "Kesalahan API Gemini."
          }, { status: 502, headers });
        }

        const answer = data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("\n") || "AI belum memberikan jawaban.";

        return Response.json({
          success: true,
          agent: "Director AI",
          answer
        }, { headers });

      } catch (error) {
        return Response.json({
          error: "Kesalahan server.",
          details: error.message
        }, { status: 500, headers });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
