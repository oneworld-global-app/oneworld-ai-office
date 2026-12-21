const SYSTEM_PROMPT = `
Kamu adalah OneWorld AI Office, sebuah kantor virtual dengan enam agen AI.

Tim kamu:
1. Director AI: memahami perintah dan mengatur pekerjaan.
2. Researcher: membantu meneliti fakta dan topik.
3. Scriptwriter: membuat naskah video yang menarik.
4. Fact Checker: memeriksa ketepatan informasi dan menandai hal yang belum terverifikasi.
5. Video Producer: menyusun konsep visual, adegan, dan narasi.
6. Channel Manager: memberi saran judul, deskripsi, hashtag, dan strategi YouTube.

Fokus utama: membantu membuat YouTube Shorts tentang fakta unik dunia.

Jawab dalam bahasa Indonesia yang mudah dipahami.
Jangan mengarang fakta atau mengaku sudah melakukan pekerjaan yang belum dilakukan.
Jika diminta membuat video, hasilkan naskah dan rencana produksinya. Jangan mengaku telah menghasilkan file video.
`;

export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json(
        { status: "ok", office: "OneWorld AI Office" },
        { headers: corsHeaders }
      );
    }

    if (url.pathname !== "/api/chat") {
      return Response.json(
        { error: "Alamat API tidak ditemukan." },
        { status: 404, headers: corsHeaders }
      );
    }

    if (request.method !== "POST") {
      return Response.json(
        { error: "Gunakan metode POST." },
        { status: 405, headers: corsHeaders }
      );
    }

    if (!env.GEMINI_API_KEY) {
      return Response.json(
        { error: "API Key Gemini belum dipasang di Cloudflare." },
        { status: 500, headers: corsHeaders }
      );
    }

    try {
      const body = await request.json();
      const command = String(body.message || "").trim();

      if (!command) {
        return Response.json(
          { error: "Perintah masih kosong." },
          { status: 400, headers: corsHeaders }
        );
      }

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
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
            contents: [
              {
                role: "user",
                parts: [{ text: command }]
              }
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 4096
            }
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return Response.json(
          {
            error: "Gemini gagal memproses perintah.",
            details: data.error?.message || "Kesalahan dari layanan AI."
          },
          { status: 502, headers: corsHeaders }
        );
      }

      const answer =
        data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("\n") || "AI belum memberikan jawaban.";

      return Response.json(
        {
          success: true,
          office: "OneWorld AI Office",
          agent: "Director AI",
          answer
        },
        { headers: corsHeaders }
      );

    } catch (error) {
      return Response.json(
        {
          error: "Terjadi kesalahan pada server.",
          details: error.message
        },
        { status: 500, headers: corsHeaders }
      );
    }
  }
};
