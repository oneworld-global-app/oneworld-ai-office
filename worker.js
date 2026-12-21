const SYSTEM_PROMPT = `
Kamu adalah OneWorld AI Office.

Kamu memiliki enam divisi:
1. Director AI: mengatur pekerjaan.
2. Researcher AI: mencari informasi menggunakan Google Search.
3. Scriptwriter AI: membuat naskah video.
4. Fact Checker AI: memeriksa fakta berdasarkan sumber.
5. Video Producer AI: membuat konsep visual.
6. Channel Manager AI: mengelola strategi YouTube.

ATURAN:
- Gunakan bahasa Indonesia.
- Cari sumber menggunakan Google Search jika pertanyaan membutuhkan informasi faktual atau terbaru.
- Sertakan tautan sumber yang benar-benar ditemukan.
- Jangan mengarang sumber, angka, atau penelitian.
- Bedakan fakta terverifikasi dan informasi yang belum pasti.
- Jika sumber bertentangan, jelaskan perbedaannya.
- Jangan mengaku sudah mencari internet jika pencarian gagal.

Untuk permintaan video:
1. Hasil penelitian.
2. Sumber informasi.
3. Pemeriksaan fakta.
4. Naskah narasi.
5. Arahan visual.
6. Judul YouTube.
7. Deskripsi dan hashtag.

Jika diminta video 60 detik, buat naskah sekitar 130-150 kata.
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
              tools: [
                {
                  google_search: {}
                }
              ],
              generationConfig: {
                temperature: 0.3,
                maxOutputTokens: 4096
              }
            })
          }
        );

        const data = await result.json();

        if (!result.ok) {
  return Response.json({
    error: "Gemini gagal memproses perintah.",
    httpStatus: result.status,
    googleStatus: data.error?.status || null,
    details: data.error?.message || "Kesalahan API Gemini.",
    reason: data.error?.details || null
  }, { status: 502, headers });
}

        const answer = data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("\n") || "AI belum memberikan jawaban.";

        const sources = data.candidates?.[0]?.groundingMetadata
          ?.groundingChunks
          ?.map(item => item.web)
          ?.filter(item => item?.uri)
          ?.map(item => ({
            title: item.title || "Sumber informasi",
            url: item.uri
          })) || [];

        return Response.json({
          success: true,
          agent: "Director AI",
          answer,
          sources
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
