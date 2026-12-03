// Função da Vercel: busca nota, total e avaliações da Otto Service na Google Places API (New).
// Variáveis de ambiente (Vercel > Settings > Environment Variables):
//   GOOGLE_PLACES_KEY  chave da API (Places API (New) ativada)
//   GOOGLE_PLACE_ID    Place ID da Otto Service
// A resposta fica em cache na CDN da Vercel por 24h, então o Google é consultado ~1x por dia.

module.exports = async (req, res) => {
  const key = process.env.GOOGLE_PLACES_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;
  if (!key || !placeId) {
    res.statusCode = 204; // não configurado: a página mantém o conteúdo fixo
    return res.end();
  }

  try {
    const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=pt-BR`, {
      headers: {
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews',
      },
    });
    if (!r.ok) throw new Error(`Places API ${r.status}`);
    const p = await r.json();

    const body = {
      rating: p.rating ?? null,
      count: p.userRatingCount ?? null,
      mapsUrl: p.googleMapsUri ?? null,
      writeReviewUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
      reviews: (p.reviews || []).map((v) => ({
        rating: v.rating,
        text: (v.text && v.text.text) || (v.originalText && v.originalText.text) || '',
        author: (v.authorAttribution && v.authorAttribution.displayName) || 'Cliente Google',
        authorUrl: (v.authorAttribution && v.authorAttribution.uri) || null,
        time: v.publishTime || null,
      })),
    };

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=86400');
    res.end(JSON.stringify(body));
  } catch (err) {
    console.error(err);
    res.statusCode = 502;
    res.end();
  }
};
