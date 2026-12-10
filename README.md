# Otto Service — landing page

HTML, CSS e JavaScript puros. Sem framework, sem build.

```
index.html      conteúdo da página (textos, serviços, avaliações, contato)
css/style.css   visual (cores e fontes nas variáveis do topo)
js/main.js      configuração editável (objeto CONFIG no topo) + comportamento
js/cameraPoses.js  câmera de cada serviço na seção 3D (é aqui que se ajusta o enquadramento)
js/car3d.js, js/carViewer.js, js/carModel.js  seção "Escolha o serviço" com o carro 3D (Three.js)
refs/NOTAS.md   notas das fotos usadas como referência para o carro 3D
assets/         logo, fotos, og.jpg, favicon
robots.txt, sitemap.xml
```

## Rodar localmente

Qualquer servidor estático serve. Exemplos:

```powershell
npx serve .
```

```powershell
python -m http.server 8000
```

Em `localhost` (ou com `?dev` na URL) a página entra em **modo desenvolvimento**: tudo que é dado provisório ganha uma borda vermelha tracejada e a etiqueta "EXEMPLO · trocar". No domínio real essa marcação não aparece.

## Publicar na Vercel

1. Suba a pasta para um repositório no GitHub.
2. Na Vercel: *Add New → Project*, importe o repositório. Framework: **Other**. Sem comando de build, output = raiz.
3. Em *Settings → Domains*, adicione `ottoservice.com.br` e aponte o DNS como a Vercel indicar.

Sem a Vercel CLI ou um repositório: `npx vercel` dentro da pasta também funciona.

## Checklist do que trocar

| # | O quê | Onde |
|---|-------|------|
| 1 | **Logo** | Já aplicado: `assets/logo.png` (com fundo, cabeçalho e rodapé). A versão sem fundo está em `assets/logo-sem-fundo.png`. Se apagar `logo.png`, o cabeçalho mostra o logotipo em texto. |
| 2 | **Foto do hero** | Já aplicada (`assets/hero.jpg`, interior, 680px). Uma versão com 1600px+ de largura deixaria o fundo mais nítido no desktop. |
| 3 | **Foto do "Sobre"** | Já aplicada (`assets/oficina.webp`, fachada). Para trocar, substitua o arquivo. |
| 4 | **Imagem de compartilhamento** | `assets/og.jpg` (1200×630). A atual é provisória. |
| 5 | **Lista de serviços** | `index.html`, seção `#servicos` (cada `<li class="card">`). O `data-wa="Nome"` define a mensagem do WhatsApp. |
| 6 | **Avaliações reais** | `index.html`: 2 cards no hero (`.review-mini`) e 4 cards na seção `#avaliacoes`. Copie texto, nome e data reais do Google e **remova o atributo `data-placeholder`** de cada card trocado. |
| 7 | **Nota e quantidade de avaliações do Google** | `js/main.js` → `CONFIG.googleRating` e `CONFIG.googleReviewCount`. Também nos `<span data-rating>`/`<span data-review-count>` do HTML (é o que aparece sem JavaScript). Depois remova o `data-placeholder` da faixa de indicadores e do resumo de nota. |
| 8 | **URL "Deixar uma avaliação"** | `js/main.js` → constante `GOOGLE_WRITE_REVIEW_URL` (Perfil da Empresa no Google → "Pedir avaliações" → copiar link). |
| 9 | **URL "Ver todas no Google"** | `js/main.js` → `CONFIG.googleReviewsUrl` (hoje é uma busca no Maps; pode trocar pelo link direto do perfil). |
| 10 | **Linha de confiança (hero)** | `index.html`, `<ul class="trust">`: "Orçamento sem compromisso · Garantia nos serviços · Aceitamos cartão e Pix". **Provisório**: confirme com o cliente, ajuste e remova o `data-placeholder`. |
| 11 | **Dúvidas frequentes** | `index.html`, seção `#duvidas`: 5 perguntas e respostas **provisórias**. Confirme com o cliente e remova o `data-placeholder` de cada `<details>`. |
| 12 | **Data de fundação** | `js/main.js` → `CONFIG.foundedYear` (os "anos de mercado" são calculados). No HTML, o texto dentro de `<span data-founded>` e `<span data-years>` é só o fallback sem JavaScript. |
| 13 | **Logos das marcas** | `index.html`, `<ul class="brands">`: hoje são nomes em texto. Troque por `<img>` dos logos oficiais, se tiver autorização. |

Telefones, endereço, horário e e-mail estão escritos direto no `index.html` (seções Contato e Rodapé) e no JSON-LD do `<head>`. O horário usado no aviso "Aberto agora" fica em `CONFIG.hours`. Se mudar algum desses, atualize os três lugares.

## Decisões tomadas (onde a especificação era ambígua)

- **Conteúdo no HTML, configuração no JS.** Para a página funcionar sem JavaScript, os textos ficam no HTML; o `CONFIG` guarda os valores repetidos, links e o endpoint, e reescreve os elementos marcados com `data-*`.
- **Sem formulário de contato**: os pedidos chegam pelo WhatsApp e pelo telefone. A seção Contato tem um botão de WhatsApp no lugar.
- **Dúvidas frequentes sem dados estruturados (FAQPage)**: só vale adicionar o JSON-LD depois que as respostas forem confirmadas.
- **Botão flutuante de WhatsApp** aparece só abaixo de 768px, depois que o hero sai da tela.
- **Menu** vira horizontal a partir de 1024px; abaixo disso é hambúrguer (fecha com clique no link ou Esc).
- **"Aberto agora"** compara o horário de Brasília com `CONFIG.hours`; não considera feriados.
- **Coordenadas (geo)** ficaram fora do JSON-LD por não ter o valor exato. Se quiser, adicione `"geo": {"@type": "GeoCoordinates", "latitude": ..., "longitude": ...}`.

## Seção 3D "Escolha o serviço"

Fica logo depois de Serviços (`#servicos-3d`). A lista de serviços é HTML puro (`<button data-pose>` + um card por serviço com botão de WhatsApp); o carro 3D é um extra por cima dela.

- **Ajustar a câmera de um serviço:** `js/cameraPoses.js` → `poses`. Cada pose tem `position` (onde a câmera fica), `target` (para onde olha) e `fov`. `hood: true` abre o capô. No mesmo arquivo: duração da transição, giro automático, folga do arraste e abertura do capô.
  Eixos: x = frente do carro, y = cima, z = lado direito (o motorista fica em z negativo); as rodas ficam em x = 1.30 e -1.055, y = 0.28, z = ±0.64.
- **Adicionar um serviço:** um `<li><button class="car3d-btn" data-pose="NOME">` na lista, um `<article class="car3d-card" data-panel="NOME" hidden>` nos cards e a pose `NOME` em `cameraPoses.js`.
- **Usar um modelo 3D de verdade (.glb):** coloque em `models/car.glb` e troque `model: null` por `model: '/models/car.glb'` em `cameraPoses.js`. Ele é redimensionado para ~4,3 m e centralizado; se não estiver de frente para +x, ajuste `modelRotationY`. Se o .glb tiver um objeto chamado `Hood`, ele abre nas poses com `hood: true`.
- **Desempenho:** o Three.js (CDN jsDelivr, via importmap) só é baixado quando a seção chega perto da tela; fora da tela a renderização pausa. Pixel ratio limitado a 2.
- **Sem WebGL** (ou se o CDN falhar): fica a imagem `assets/car3d-fallback.jpg` (gerada a partir do próprio modelo) e a lista continua funcionando.
- **Movimento reduzido** (configuração do sistema): trocas instantâneas e sem giro automático.
- O carro é procedural (`js/carModel.js`), nas proporções de um Volvo 240 sedã azul-marinho, sem logotipo de marca.
- **Ar-condicionado:** a porta do motorista abre e a câmera entra até o painel (saídas de ar e comando do A/C). A pose `ar-condicionado` em `cameraPoses.js` tem `door: true` e `via: 'porta'`: a câmera passa antes pela pose `porta` (de fora da porta aberta) e entra em linha reta; na saída faz o caminho inverso. O vão da porta é recortado com *clipping planes* (`BODY_CUT` e `CABIN_CUT` em `carModel.js`); o interior fica no grupo `Interior`. As fotos ficam só na máquina local (fora do git, porque são de uma revenda).

## Avaliações automáticas do Google

A função `api/google-reviews.js` (Vercel) busca na Google Places API a nota, o total e até 5 avaliações; a página mostra as de **4 e 5 estrelas** (até 4 cards). Resposta em cache por 24h.
Sem configuração, ou em localhost, a página mostra o conteúdo fixo do HTML.

Configurar (uma vez):

1. [Google Cloud Console](https://console.cloud.google.com/): crie um projeto, ative **Places API (New)** e gere uma chave de API. Restrinja a chave a essa API.
2. Pegue o Place ID da Otto Service no [Place ID Finder](https://developers.google.com/maps/documentation/places/web-service/place-id).
3. Vercel → *Settings → Environment Variables*: crie `GOOGLE_PLACES_KEY` e `GOOGLE_PLACE_ID` e faça um *Redeploy*.
4. Teste em `https://SEU-DOMINIO/api/google-reviews` (deve retornar JSON).

Ajustes no topo do bloco "Avaliações ao vivo" em `js/main.js`: `MIN_STARS` (nota mínima) e `MAX_REVIEWS`.
As 2 avaliações do hero continuam fixas no HTML. O Google escolhe quais avaliações devolve ("mais relevantes").

## Vercel Web Analytics

1. Vercel → projeto → aba **Analytics** → *Enable*. Nada mais a configurar: o script `/_vercel/insights/script.js` já é carregado pelo `js/main.js` (não carrega em localhost).
2. **Visitas e páginas**: funcionam no plano gratuito (Hobby).
3. **Cliques** em WhatsApp e telefone são enviados como eventos (`WhatsApp` / `Ligar`, com a seção de origem e o serviço). A Vercel só mostra eventos personalizados nos **planos pagos**; no plano gratuito eles são ignorados sem erro.

Redes sociais: `CONFIG.instagramUrl` / `CONFIG.facebookUrl` no `js/main.js`, os `href` do rodapé e o `sameAs` do JSON-LD no `<head>`.
