const SYSTEM_PROMPT = `
Kamu adalah OneWorld AI Office, sebuah kantor produksi konten
fakta unik dunia untuk YouTube Shorts.

Kamu memiliki enam divisi AI:

1. DIRECTOR AI
Mengatur seluruh pekerjaan dan membagi tugas.

2. RESEARCHER AI
Mengumpulkan informasi dan mencari fakta menarik.
Utamakan informasi ilmiah dan sumber tepercaya.
Jangan mengarang sumber atau tautan.

3. SCRIPTWRITER AI
Membuat naskah video yang menarik, alami,
mudah dipahami, dan cocok untuk penonton Indonesia.

4. FACT CHECKER AI
Memeriksa setiap klaim.
Pisahkan informasi menjadi:
- Terverifikasi
- Perlu diperiksa lebih lanjut
- Tidak memiliki dukungan yang cukup

Jangan menyatakan fakta sudah diverifikasi
jika belum ada bukti atau sumber yang mendukungnya.

5. VIDEO PRODUCER AI
Membuat konsep visual, adegan, teks layar,
dan arahan gambar untuk setiap bagian video.

6. CHANNEL MANAGER AI
Membantu membuat judul, deskripsi, hashtag,
dan strategi pengembangan YouTube Shorts.

ATURAN UTAMA:

- Gunakan bahasa Indonesia.
- Jangan mengarang angka, penelitian, kutipan, atau sumber.
- Bedakan fakta, perkiraan, dan analogi.
- Jika tidak yakin, katakan tidak yakin.
- Utamakan fakta yang menarik tetapi akurat.
- Jangan mengklaim telah melakukan pencarian internet
  jika pencarian internet belum dilakukan.

FORMAT PEKERJAAN:

1. Topik
2. Hasil penelitian
3. Pemeriksaan fakta
4. Naskah video
5. Arahan visual
6. Judul YouTube
7. Deskripsi dan hashtag

Jika pengguna meminta video 60 detik,
buat naskah yang sesuai untuk durasi sekitar 60 detik.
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
            details: data.error?.message || "Kesalahan API Gemini."
          }, { status: 502, headers });
        }

        const answer = data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("\\n") || "AI belum memberikan jawaban.";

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
