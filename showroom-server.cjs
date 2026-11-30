'use strict';

const http = require('node:http');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { readFile } = require('node:fs/promises');
const { products, tones } = require('./saetbyeol-assets/catalog-v1.js');

const page = 'index.html';
const maxPhotoBytes = 6 * 1024 * 1024;
const imageTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2'
};

function send(res, status, contentType, body) {
  if (res.destroyed) return;
  res.writeHead(status, {
    'Content-Type': contentType, 'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

function json(res, status, data) {
  send(res, status, 'application/json; charset=utf-8', JSON.stringify(data));
}

function replacementPrompt(product, tone, alignment, hasGuide) {
  let direction = 'Use the existing fixture’s ceiling mounting point when visible and fit the new fixture to the geometry of the room. Choose the orientation from the surrounding architecture and camera perspective.';
  if (alignment === 'table') {
    direction = hasGuide
      ? 'The THIRD image is a copy of the room annotated with a pink line along one long edge of the exact dining table to use. Place the fixture centered above that table. In three-dimensional space, its long axis must be parallel to the marked edge. Use the same vanishing direction after projecting the fixture onto the ceiling. Do not default to an image-horizontal axis or the angle in the product photo. The line is only a guide; never render the line, its endpoints, or any other marks in the output.'
      : 'Place the fixture centered over the dining table. Align its long axis with the table’s long edge in three-dimensional space and use the same vanishing direction in perspective.';
  }
  return [
    'Edit the FIRST image, a real room photo. The SECOND image is only the exact fixture reference.',
    'Completely remove the existing fixture being replaced, including its mounting plate, cords, shadows and old light spill. Restore the ceiling behind it.',
    'Install only one instance of the referenced fixture (' + product.name + '). Preserve shade count, shape, colors and materials. Fit it in three dimensions, at plausible scale, with all shades oriented as they would be when installed.',
    direction,
    'Use approximately ' + tone.id + ' K for the emitted light. Render believable shadows and illumination. Keep the exact camera crop and perspective, furniture, walls, ceiling, table and architectural features. Change only the replaced fixture and its light. No extra lamps, markings, text or collage.'
  ].join(' ');
}

function isJpeg(photo) {
  return photo.length >= 4 && photo.length <= maxPhotoBytes && photo[0] === 0xff && photo[1] === 0xd8
    && photo[2] === 0xff && photo.at(-2) === 0xff && photo.at(-1) === 0xd9;
}

function chatLink(value) {
  try {
    const url = new URL(value);
    const match = /^\/(_[A-Za-z0-9]+)(?:\/chat)?\/?$/.exec(url.pathname);
    if (url.origin === 'https://pf.kakao.com' && !url.username && !url.password && match) {
      return url.origin + '/' + match[1] + '/chat';
    }
  } catch { /* An unset channel leaves Kakao chat unavailable. */ }
  return '';
}

function createShowroomServer({
  apiKey = '', allowedOrigin, kakaoChannel = '', dailyLimit = 20, fetchImageEdit = fetch
} = {}) {
  let busy = false;
  let quotaDay = '';
  let requestsToday = 0;
  const kakaoChat = chatLink(kakaoChannel);

  async function editPhoto(req, res, url) {
    if (!apiKey) return json(res, 503, { error: 'AI 편집 서비스 연결을 준비 중입니다.' });
    if (!allowedOrigin || req.headers.origin !== allowedOrigin) {
      return json(res, 403, { error: '쇼룸 페이지를 열어 다시 요청해 주세요.' });
    }
    const contentType = req.headers['content-type'] || '';
    const guided = /^multipart\/form-data\s*;/i.test(contentType);
    if ((!guided && contentType !== 'image/jpeg') || req.headers['x-photo-consent'] !== 'yes') {
      return json(res, 400, { error: '사진을 선택하고 사진 전송에 동의해 주세요.' });
    }
    const length = Number(req.headers['content-length']);
    const limit = guided ? 2 * maxPhotoBytes + 4096 : maxPhotoBytes;
    if (!Number.isSafeInteger(length) || length < 4 || length > limit) {
      return json(res, 413, { error: '사진이 너무 크거나 올바르지 않아요. 다른 사진을 선택해 주세요.' });
    }
    const product = products.find(item => item.id === url.searchParams.get('product'));
    const tone = tones.find(item => item.id === url.searchParams.get('tone'));
    const alignment = url.searchParams.get('alignment');
    if (!product || !tone || !['auto', 'table'].includes(alignment) || (guided && alignment !== 'table')) {
      return json(res, 400, { error: '조명, 색온도, 설치 방향을 다시 선택해 주세요.' });
    }
    if (busy) return json(res, 429, { error: '다른 사진을 편집하고 있어요. 잠시 뒤 다시 시도해 주세요.' });
    const today = new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Seoul' }).format(new Date());
    if (today !== quotaDay) {
      quotaDay = today;
      requestsToday = 0;
    }
    if (requestsToday >= dailyLimit) {
      return json(res, 429, { error: '오늘 AI 편집 요청 한도에 도달했어요. 직접 배치 미리보기를 이용할 수 있어요.' });
    }
    const abandoned = new AbortController();
    const cancel = () => { if (!res.writableEnded) abandoned.abort(); };
    res.once('close', cancel);
    busy = true;
    try {
      const chunks = [];
      let received = 0;
      for await (const chunk of req) {
        received += chunk.length;
        if (received > length) throw new Error('Photo exceeds upload limit');
        chunks.push(chunk);
      }
      const body = Buffer.concat(chunks, received);
      let photo = body;
      let guide;
      if (guided) {
        const upload = await new Response(body, { headers:{ 'Content-Type':contentType } }).formData().catch(() => null);
        const roomImage = upload?.get('room');
        const guideImage = upload?.get('tableGuide');
        if (!(roomImage instanceof File) || !(guideImage instanceof File) || roomImage.type !== 'image/jpeg'
            || guideImage.type !== 'image/jpeg' || upload.getAll('room').length !== 1 || upload.getAll('tableGuide').length !== 1) {
          return json(res, 400, { error:'공간 사진과 식탁 기준선을 함께 보내 주세요.' });
        }
        photo = Buffer.from(await roomImage.arrayBuffer());
        guide = Buffer.from(await guideImage.arrayBuffer());
      }
      if (body.length !== length || !isJpeg(photo) || (guide && !isJpeg(guide))) {
        return json(res, 400, { error: 'JPG 사진을 읽을 수 없어요. 다른 사진을 선택해 주세요.' });
      }
      const reference = await readFile(path.join(__dirname, 'saetbyeol-photos', 'placement', product.id + '.webp'));
      if (abandoned.signal.aborted) return;
      const form = new FormData();
      form.set('model', 'gpt-image-2.6-flare');
      form.set('prompt', replacementPrompt(product, tone, alignment, Boolean(guide)));
      form.set('quality', 'medium');
      form.set('size', 'auto');
      form.set('output_format', 'jpeg');
      form.append('image[]', new Blob([photo], { type:'image/jpeg' }), 'room.jpg');
      form.append('image[]', new Blob([reference], { type:'image/webp' }), 'fixture.webp');
      if (guide) form.append('image[]', new Blob([guide], { type:'image/jpeg' }), 'table-guide.jpg');
      requestsToday++;
      const upstream = await fetchImageEdit('https://api.openai.com/v1/images/edits', {
        method:'POST', headers:{ Authorization:'Bearer ' + apiKey }, body:form,
        signal:AbortSignal.any([abandoned.signal, AbortSignal.timeout(180_000)])
      });
      if (!upstream.ok) {
        console.warn('OpenAI image edit status:', upstream.status);
        if (upstream.status === 401) {
          return json(res, 503, { error:'OpenAI가 이 API 키를 인증하지 못했어요. 이 PC에서 실행 중이면 실행 창을 닫고 AI-키-변경.cmd를 열어 키를 확인해 주세요.' });
        }
        if (upstream.status === 403 || upstream.status === 404) {
          return json(res, 503, { error:'이 OpenAI 프로젝트에서 이미지 편집을 사용할 수 없어요. 프로젝트의 모델 권한과 조직 인증을 확인해 주세요.' });
        }
        if (upstream.status === 429) {
          return json(res, 503, { error:'AI 편집 서비스의 사용량 또는 결제 한도를 확인해 주세요.' });
        }
        return json(res, 502, { error:'AI 편집을 완료하지 못했어요. 다른 사진으로 다시 시도해 주세요.' });
      }
      const result = (await upstream.json()).data?.[0]?.b64_json;
      if (!result) return json(res, 502, { error:'AI 편집 결과를 받지 못했어요. 잠시 뒤 다시 시도해 주세요.' });
      send(res, 200, 'image/jpeg', Buffer.from(result, 'base64'));
    } catch (error) {
      if (!abandoned.signal.aborted) {
        const timeout = error.name === 'TimeoutError';
        json(res, timeout ? 504 : 502, {
          error:timeout ? 'AI 편집에 시간이 오래 걸려 중단했어요. 잠시 뒤 다시 시도해 주세요.'
            : 'AI 편집 서비스에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.'
        });
      }
    } finally {
      res.off('close', cancel);
      busy = false;
    }
  }

  return http.createServer({ requestTimeout: 30_000 }, async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const pathname = decodeURIComponent(url.pathname);
      if (pathname === '/api/studio') {
        if (req.method === 'GET') return json(res, 200, { aiAvailable:Boolean(apiKey), tableGuide:true, kakaoChat });
        if (req.method === 'POST') return await editPhoto(req, res, url);
        return json(res, 405, { error:'지원하지 않는 요청입니다.' });
      }
      const resource = pathname === '/' || pathname === '/' + page
        ? page
        : /^\/(?:saetbyeol-assets|saetbyeol-photos)\/(?:[A-Za-z0-9_-]+\/)*[\w.-]+$/.test(pathname)
          ? pathname.slice(1) : '';
      const type = req.method === 'GET' && imageTypes[path.extname(resource)];
      if (!type) return json(res, 404, { error:'페이지를 찾을 수 없어요.' });
      const body = await readFile(path.join(__dirname, resource));
      send(res, 200, type, body);
    } catch {
      if (!res.headersSent) json(res, 404, { error:'페이지를 찾을 수 없어요.' });
    }
  });
}

if (require.main === module) {
  const localOnly = process.argv.includes('--local');
  const port = localOnly ? 3387 : Number(process.env.PORT || 3387);
  const host = localOnly ? '127.0.0.1' : process.env.SAETBYEOL_HOST || '127.0.0.1';
  const localOrigin = 'http://127.0.0.1:' + port;
  const allowedOrigin = new URL(localOnly ? localOrigin : process.env.SAETBYEOL_ORIGIN || localOrigin).origin;
  const dailyLimit = Number(process.env.SAETBYEOL_AI_DAILY_LIMIT || 20);
  if (!Number.isSafeInteger(dailyLimit) || dailyLimit < 1) throw new Error('AI 요청 한도는 1 이상의 정수여야 합니다.');
  const server = createShowroomServer({
    apiKey:process.env.OPENAI_API_KEY?.trim(), kakaoChannel:process.env.KAKAO_CHANNEL_URL, allowedOrigin, dailyLimit
  });
  server.on('error', error => {
    if (error.code !== 'EADDRINUSE') throw error;
    console.error('샛별조명 포트가 이미 사용 중입니다. 먼저 열어 둔 쇼룸 실행 창을 닫고 다시 시작해 주세요.');
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    const studioURL = allowedOrigin + '/#studio-form';
    console.log('샛별조명 AI 스튜디오 ' + studioURL);
    if (localOnly && process.argv.includes('--open') && process.platform === 'win32') {
      const options = {
        windowsHide: true,
        env: Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toUpperCase() !== 'OPENAI_API_KEY'))
      };
      execFile('rundll32.exe', ['url.dll,FileProtocolHandler', studioURL], options, error => {
        if (error) console.error('브라우저에서 위 주소를 직접 열어 주세요.');
      });
    }
  });
}

module.exports = { createShowroomServer };
