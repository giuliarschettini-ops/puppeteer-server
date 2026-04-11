// v2 - com download de imagens
const express = require('express');
const puppeteer = require('puppeteer-core');

const app = express();
app.use(express.json({ limit: '50mb' }));

async function imageUrlToBase64(url) {
  console.log('Baixando imagem:', url);
  const response = await fetch(url, { 
    redirect: 'follow',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  console.log('Status da imagem:', response.status, response.url);
  if (!response.ok) {
    throw new Error(`Falha ao baixar imagem: ${response.status}`);
  }
  const buffer = await response.arrayBuffer();
  console.log('Tamanho da imagem:', buffer.byteLength, 'bytes');
  const contentType = response.headers.get('content-type') || 'image/jpeg';
  const base64 = Buffer.from(buffer).toString('base64');
  return `data:${contentType};base64,${base64}`;
}

app.post('/screenshot', async (req, res) => {
  let { html, foto_url, logo_url } = req.body;

  if (!html) {
    return res.status(400).json({ error: 'HTML não fornecido' });
  }

  try {
    if (foto_url) {
      const fotoBase64 = await imageUrlToBase64(foto_url);
      html = html.replace(foto_url, fotoBase64);
      console.log('Foto substituída com sucesso');
    }
    if (logo_url) {
      const logoBase64 = await imageUrlToBase64(logo_url);
      html = html.replace(logo_url, logoBase64);
      console.log('Logo substituída com sucesso');
    }
  } catch (err) {
    console.error('Erro ao baixar imagens:', err.message);
  }

  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: '/usr/bin/google-chrome-stable',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      headless: 'new'
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920 });
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const screenshot = await page.screenshot({
      type: 'png',
      fullPage: false
    });

    res.set('Content-Type', 'image/png');
    res.send(screenshot);

  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    if (browser) await browser.close();
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
