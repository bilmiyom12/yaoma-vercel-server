export default async function handler(req, res) {
  // CORS ayarları (Tarayıcı güvenlik engellerini kökten çözer)
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  // Tarayıcının ön-kontrol (OPTIONS) isteklerini anında onayla
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Sadece POST isteklerini kabul et
  if (req.method !== 'POST') {
    return res.status(405).json({ message: { role: "assistant", content: "⚠️ Sadece POST kabul ediliyor kanka." }});
  }

  try {
    const { prompt, system_rules, provider, model, api_key } = req.body;

    // API Key girilmediyse uyar
    if (!api_key) {
      return res.status(400).json({ message: { role: "assistant", content: "⚠️ Hata: Sağ panelden API Anahtarını girmeyi unuttun kral!" }});
    }

    // Provider'a göre (OpenAI veya Groq) rotayı belirle
    const isOpenAI = provider === "openai";
    const fetchUrl = isOpenAI 
        ? "https://api.openai.com/v1/chat/completions" 
        : "https://api.groq.com/openai/v1/chat/completions";
    
    const selectedModel = model || (isOpenAI ? "gpt-4o" : "llama3-70b-8192");

    const payload = {
      model: selectedModel,
      messages: [
        { role: "system", content: system_rules || "Sen YAOMA 3.0 TITAN bulut işletim sistemisin." },
        { role: "user", content: prompt || "" }
      ],
      temperature: 0.7
    };

    // Bulut yapay zekasına isteği ateşle
    const response = await fetch(fetchUrl, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${api_key}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    // Başarılıysa cevabı bizim YAOMA arayüzüne gönder
    if (response.ok) {
      return res.status(200).json({ message: { role: "assistant", content: data.choices[0].message.content }});
    } else {
      return res.status(response.status).json({ message: { role: "assistant", content: `🔴 Bulut Sunucu Hatası: ${JSON.stringify(data)}` }});
    }

  } catch (error) {
    return res.status(500).json({ message: { role: "assistant", content: `❌ Çekirdek Hatası: ${error.message}` }});
  }
}
