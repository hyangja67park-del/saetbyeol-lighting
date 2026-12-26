(() => {
  'use strict';
  const { spaces, products, tones, kakaoChat, sampleBefore, sampleAfter } = window.SAETBYEOL;
  const get = id => document.getElementById(id);
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const spaceById = new Map(spaces.map(space => [space.id, space]));
  const productById = new Map(products.map(product => [product.id, product]));
  const toneById = new Map(tones.map(tone => [tone.id, tone]));

  function make(tag, name, content) {
    const node = document.createElement(tag);
    if (name) node.className = name;
    if (content) node.textContent = content;
    return node;
  }

  function photo(src, alt) {
    const image = make('img');
    image.src = src;
    image.alt = alt;
    image.loading = 'lazy';
    return image;
  }

  function option(value, text) {
    const element = make('option', '', text);
    element.value = value;
    return element;
  }

  const hero = document.querySelector('.hero');
  const heroMedia = get('hero-media');
  const shellMenu = document.querySelector('.mobile-menu');
  shellMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { shellMenu.open = false; }));
  let framePending = false;
  function updateParallax() {
    if (framePending || media.matches) return;
    framePending = true;
    requestAnimationFrame(() => {
      if (scrollY < hero.offsetHeight) heroMedia.style.setProperty('--parallax', Math.min(32, scrollY * .05) + 'px');
      framePending = false;
    });
  }
  addEventListener('scroll', updateParallax, { passive:true });
  media.addEventListener('change', () => {
    if (media.matches) heroMedia.style.removeProperty('--parallax');
    else updateParallax();
  });

  const comparison = get('comparison');
  const compareRange = get('compare-range');
  function updateComparison() {
    comparison.style.setProperty('--split', compareRange.value + '%');
    compareRange.setAttribute('aria-valuetext', '설치 전 ' + compareRange.value + '%, 설치 후 ' + (100 - Number(compareRange.value)) + '%');
  }
  compareRange.addEventListener('input', updateComparison);
  updateComparison();

  const toneStage = get('tone-stage');
  const toneInputs = [...document.querySelectorAll('.tone-input')];
  toneStage.setAttribute('role', 'img');
  function setTemperature(id) {
    const tone = toneById.get(id);
    if (!tone) return;
    toneStage.dataset.tone = id;
    toneStage.setAttribute('aria-label', '같은 식탁의 색온도 연출, ' + tone.name + ' ' + id + 'K');
  }
  for (const input of toneInputs) input.addEventListener('change', () => setTemperature(input.value));
  const checkedTone = document.querySelector('.tone-input:checked');
  setTemperature(checkedTone ? checkedTone.value : '2700');

  const inquirySpace = get('inquiry-space');
  const inquiryText = get('inquiry-text');
  const copyStatus = get('copy-status');
  inquirySpace.append(...spaces.map(space => option(space.id, space.name)), option('other', '그 외 공간'));
  let previousInquirySpace = inquirySpace.value;
  function inquiryLine(id) {
    const space = spaceById.get(id);
    return '안녕하세요, 샛별조명에 ' + (space ? space.name + ' ' : '') + '조명 설치를 문의합니다.';
  }
  inquiryText.value = inquiryLine(inquirySpace.value) + '\n설치 지역:\n기존 조명 크기:\n원하는 밝기나 분위기:';
  function setInquirySpace(id) {
    if (!id || id === previousInquirySpace) return;
    const oldLine = inquiryLine(previousInquirySpace);
    if (inquiryText.value.startsWith(oldLine)) {
      inquiryText.value = inquiryLine(id) + inquiryText.value.slice(oldLine.length);
    }
    inquirySpace.value = id;
    previousInquirySpace = id;
    copyStatus.textContent = '';
  }
  inquirySpace.addEventListener('change', () => setInquirySpace(inquirySpace.value));
  get('copy-inquiry').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(inquiryText.value);
      copyStatus.textContent = '문의 문구를 복사했어요. 상담 채팅에 붙여넣어 주세요.';
    } catch {
      inquiryText.focus();
      inquiryText.select();
      copyStatus.textContent = '문구를 선택했어요. 복사 메뉴 또는 Ctrl+C로 복사해 주세요.';
    }
  });
  function connectKakaoChat(address) {
    if (!address) return;
    const link = get('kakao-link');
    link.href = address;
    link.hidden = false;
    get('inquiry-chat').href = address;
    get('inquiry-chat').textContent = '카카오톡 1:1 채팅 열기 ↗';
  }
  connectKakaoChat(kakaoChat);

  const collection = get('collection-grid');
  const collectionDialog = get('collection-dialog');
  const collectionDetail = get('collection-detail');
  const studioProduct = get('studio-product');
  const studioTone = get('studio-tone');
  studioProduct.replaceChildren(...products.map(product => option(product.id, product.name)));
  studioTone.replaceChildren(...tones.map(tone => option(tone.id, tone.id + 'K ' + tone.name.split(' ').at(-1))));

  collection.replaceChildren();
  for (const space of spaces) {
    const article = make('article', 'collection-item reveal');
    const tile = make('button', 'collection-tile');
    tile.type = 'button';
    tile.dataset.space = space.id;
    tile.setAttribute('aria-haspopup', 'dialog');
    const image = make('span', 'collection-media');
    image.append(photo(space.image, space.alt));
    const title = make('span', 'collection-label');
    const titleEn = make('small', '', space.english);
    titleEn.lang = 'en';
    title.append(make('strong', '', space.name), titleEn);
    tile.append(image, title, make('span', 'collection-description', space.brief));
    tile.addEventListener('click', () => openCollection(space));
    article.append(tile);
    collection.append(article);
  }

  function dialogLink(title, destination, style, action) {
    const link = make('a', 'button ' + style, title);
    link.href = destination;
    link.addEventListener('click', () => {
      collectionDialog.close();
      action();
    });
    return link;
  }

  function openCollection(space) {
    const title = make('h3', '', space.name + ' 조명');
    title.id = 'collection-detail-title';
    const figure = make('figure');
    const product = productById.get(space.product);
    figure.append(
      photo(product?.photo ?? space.image, product?.caption ?? space.alt),
      make('figcaption', 'caption', product ? product.caption : '상업 공간 조명 연출 예시')
    );
    const actions = make('div', 'actions');
    actions.append(dialogLink('이 공간 견적 문의', '#estimate', 'primary', () => setInquirySpace(space.id)));
    if (product) actions.append(dialogLink('스튜디오에서 선택', '#preview', 'outline', () => {
      studioProduct.value = studioValueFor(product);
      showProduct();
    }));
    collectionDetail.replaceChildren(title, make('p', '', space.detail), figure, actions);
    collectionDialog.showModal();
  }

  function showProduct() {
    const product = productById.get(studioProduct.value);
    if (!product) return;
    const image = get('studio-product-image');
    image.onerror = null;
    image.src = product.photo;
    image.alt = product.caption;
    image.hidden = false;
    get('studio-product-caption').textContent = product.caption;
    if (product.fallback) {
      // 사이트에 내려둔 사진이 아직 없으면 드라이브 주소로 한 번 더 시도합니다.
      image.onerror = () => {
        image.onerror = null;
        if (image.src !== product.fallback) image.src = product.fallback;
      };
    }
  }
  showProduct();

  // ── 매장 상품 DB(구글 시트) 연동 ───────────────────────────────────────────
  // 시트의 '주문 가능 여부'가 '주문 가능'이고 사진 링크가 있는 상품만 조명 목록에 넣습니다.
  // 시트를 읽지 못하면 위의 정적 조명 4개가 그대로 남아 안전하게 동작합니다.
  const SHEET_CSV = 'https://docs.google.com/spreadsheets/d/1i9ecW1D6ht-b_rC_k9ra-49J0pqchs_AvTJ4K6mb7_8/gviz/tq?tqx=out:csv&sheet=' + encodeURIComponent('상품 DB');
  const PHOTO_MANIFEST = 'saetbyeol-assets/product-photos.json';
  const drivePhoto = id => 'https://lh3.googleusercontent.com/d/' + id + '=w1200';
  const productSource = get('product-source');
  const categoryOrder = ['펜던트', '천장등', '라인 조명', '샹들리에'];
  const categorySpace = { '펜던트':'dining', '천장등':'living', '라인 조명':'hall', '샹들리에':'commercial' };
  let liveProducts = [];

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const letter = text[i];
      if (quoted) {
        if (letter === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
        } else field += letter;
      } else if (letter === '"') quoted = true;
      else if (letter === ',') { row.push(field); field = ''; }
      else if (letter === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else if (letter !== '\r') field += letter;
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function driveFileId(value) {
    const text = String(value || '').trim();
    const match = /\/file\/d\/([A-Za-z0-9_-]{20,})/.exec(text)
      || /[?&]id=([A-Za-z0-9_-]{20,})/.exec(text)
      || /^([A-Za-z0-9_-]{25,})$/.exec(text);
    return match ? match[1] : '';
  }

  function sheetProductsFrom(text, photos) {
    const rows = parseCsv(text);
    const headerAt = rows.findIndex(row => row.some(cell => cell.replace(/\s+/g, '') === '상품번호'));
    if (headerAt < 0) return [];
    const header = rows[headerAt].map(cell => cell.replace(/\s+/g, '').toLowerCase());
    const column = (...names) => {
      for (const name of names) {
        const key = name.replace(/\s+/g, '').toLowerCase();
        const exact = header.findIndex(cell => cell === key);
        if (exact >= 0) return exact;
        // 머리글에 안내 문구가 붙어 있는 열(예: '카탈로그 후보 44개 판매가격')은 이름이 거의 같은 열만 인정합니다.
        let best = -1;
        header.forEach((cell, at) => {
          if (!cell.includes(key) || cell.length > key.length + 12) return;
          if (best < 0 || cell.length < header[best].length) best = at;
        });
        if (best >= 0) return best;
      }
      return -1;
    };
    const numberAt = column('상품번호');
    const nameAt = column('상품명');
    const categoryAt = column('카테고리');
    const priceAt = column('판매가격');
    const orderAt = column('주문가능여부');
    const photoPicks = [column('대표이미지링크'), column('실물원본url'), column('보조이미지링크'), column('공간연출이미지링크'), column('사진링크')]
      .filter(at => at >= 0);
    if (numberAt < 0 || nameAt < 0 || orderAt < 0 || !photoPicks.length) return [];
    const list = [];
    const seen = new Set();
    for (const row of rows.slice(headerAt + 1)) {
      if ((row[orderAt] || '').replace(/\s+/g, '') !== '주문가능') continue;
      const id = (row[numberAt] || '').replace(/\s+/g, '');
      const name = (row[nameAt] || '').trim();
      if (!id || !name || seen.has(id)) continue;
      let fileId = '';
      for (const at of photoPicks) { fileId = driveFileId(row[at]); if (fileId) break; }
      if (!fileId) continue;
      seen.add(id);
      const category = (row[categoryAt] || '').trim();
      const price = (row[priceAt] || '').replace(/\s+/g, '');
      const drive = drivePhoto(fileId);
      const local = photos[fileId] || '';
      const photo = local || drive;
      list.push({
        id, name, category, price, live:true, photo, reference:photo, fallback:local ? drive : '',
        space: categorySpace[category] || 'living',
        caption: [category, price].filter(Boolean).join(' · ') + ' · 주문 가능'
      });
    }
    return list;
  }

  function applySheetProducts(list) {
    liveProducts = list;
    const groups = new Map();
    for (const product of list) {
      productById.set(product.id, product);
      const key = product.category || '기타';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(product);
    }
    const rank = key => { const at = categoryOrder.indexOf(key); return at < 0 ? categoryOrder.length : at; };
    const nodes = [...groups.keys()]
      .sort((a, b) => rank(a) - rank(b))
      .map(key => {
        const group = document.createElement('optgroup');
        group.label = key;
        group.append(...groups.get(key).map(product => option(product.id, product.name)));
        return group;
      });
    studioProduct.replaceChildren(...nodes);
    showProduct();
    resetAIResult();
    if (productSource) productSource.textContent = '매장 상품 DB에서 주문 가능한 조명 ' + list.length + '개를 불러왔어요.';
  }

  function studioValueFor(product) {
    if (studioProduct.querySelector('option[value="' + product.id + '"]')) return product.id;
    const sameSpace = liveProducts.find(item => item.space === product.space);
    return sameSpace ? sameSpace.id : product.id;
  }

  async function loadSheetProducts() {
    if (!productSource) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const [csv, manifest] = await Promise.all([
        fetch(SHEET_CSV, { cache:'no-store', signal:controller.signal }).then(response => {
          if (!response.ok) throw new Error('sheet ' + response.status);
          return response.text();
        }),
        fetch(PHOTO_MANIFEST, { cache:'no-store' })
          .then(response => response.ok ? response.json() : {})
          .catch(() => ({}))
      ]);
      const list = sheetProductsFrom(csv, (manifest && manifest.photos) || {});
      if (!list.length) throw new Error('no products');
      applySheetProducts(list);
    } catch (error) {
      console.warn('[sheet] ' + (error && error.message || error));
      productSource.textContent = '매장 상품 목록을 불러오지 못해 예시 조명을 보여드려요.';
    } finally {
      clearTimeout(timer);
    }
  }
  loadSheetProducts();

  const studioForm = get('studio-form');
  // 휴대폰 하단 고정 메뉴가 AI 스튜디오 입력 칸을 덮지 않게, 스튜디오가 화면에 오면 메뉴를 감춥니다.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      for (const entry of entries) document.body.classList.toggle('in-studio', entry.isIntersecting);
    }, { rootMargin:'-10% 0px -10% 0px' }).observe(get('preview'));
  }
  const studioRoom = get('studio-room-image');
  const studioStage = get('studio-stage');
  const stageCaption = get('stage-caption');
  const studioStatus = get('studio-status');
  const clearPhoto = get('clear-photo');
  const uploaders = [get('room-upload'), get('room-camera')];
  const studioAI = get('studio-ai');
  const aiAlignment = get('ai-alignment');
  const tableGuide = get('ai-table-guide');
  const tablePicker = get('ai-table-picker');
  const tableCanvas = get('ai-table-canvas');
  const tableCursor = get('ai-table-cursor');
  const tableProgress = get('ai-table-progress');
  const tableReset = get('ai-table-reset');
  const tableJump = get('ai-table-jump');
  const aiConsent = get('ai-photo-consent');
  const aiStatus = get('ai-status');
  const aiButton = get('show-ai-result');
  const aiResult = get('ai-result');
  const aiPhoto = get('ai-result-photo');
  const aiSave = get('save-ai-result');
  const viewSwitch = get('studio-view-switch');
  const viewOriginal = get('view-original');
  const viewAI = get('view-ai');
  const keyBox = get('ai-key-box');
  const keyInput = get('ai-key-input');
  const keySave = get('ai-key-save');
  const keyClear = get('ai-key-clear');
  const keyPaste = get('ai-key-paste');
  const keyReveal = get('ai-key-reveal');
  const keyNote = get('ai-key-note');
  const keyHelp = get('ai-key-help');
  const keyToggle = get('ai-key-toggle');
  const consentText = get('ai-consent-text');
  let studioMode = 'none';
  let keyBoxOpen = false;
  let aiRequest = null;
  let aiResultURL = '';
  let tableGuideSupported = false;
  let tablePoints = [];
  let tablePointer = { x:.5, y:.7 };
  let currentURL = '';
  let exampleChosen = false;
  let fileRevision = 0;

  function showStudioView(showResult) {
    studioRoom.hidden = showResult;
    aiPhoto.hidden = !showResult;
    stageCaption.textContent = showResult ? 'AI 설치 예상 이미지' : currentURL ? '내 공간 사진' : '예시 공간';
    viewOriginal.setAttribute('aria-pressed', String(!showResult));
    viewAI.setAttribute('aria-pressed', String(showResult));
    updateTableGuide();
  }
  viewOriginal.addEventListener('click', () => showStudioView(false));
  viewAI.addEventListener('click', () => showStudioView(true));

  function resetAIResult() {
    aiRequest?.abort();
    aiRequest = null;
    aiButton.disabled = false;
    aiResult.hidden = true;
    viewSwitch.hidden = true;
    aiPhoto.removeAttribute('src');
    aiSave.removeAttribute('href');
    if (aiResultURL) URL.revokeObjectURL(aiResultURL);
    aiResultURL = '';
    aiStatus.textContent = '';
    showStudioView(false);
  }

  function removeCurrentURL() {
    if (currentURL) URL.revokeObjectURL(currentURL);
    currentURL = '';
  }
  function resetImageControls() {
    aiConsent.checked = false;
    clearPhoto.hidden = !currentURL && !exampleChosen;
    resetAIResult();
    clearTableGuide();
  }
  function useExample(selected) {
    fileRevision++;
    removeCurrentURL();
    exampleChosen = selected;
    for (const uploader of uploaders) uploader.value = '';
    studioRoom.src = sampleBefore;
    studioRoom.alt = '조명 교체 전 예시 식탁';
    resetImageControls();
    studioStatus.textContent = selected ? '예시 공간 사진을 선택했어요.' : '선택한 사진을 지웠어요.';
  }
  clearPhoto.addEventListener('click', () => useExample(false));
  get('use-example').addEventListener('click', () => useExample(true));

  function loadRoom(file) {
    if (!file) return;
    const revision = ++fileRevision;
    const accepted = /^(image\/(jpeg|png|webp|gif|avif|bmp|heic|heif))$/i.test(file.type) ||
      (!file.type && /\.(jpe?g|png|webp|gif|avif|bmp|heic|heif)$/i.test(file.name));
    if (!accepted || file.size > 20 * 1024 * 1024) {
      studioStatus.textContent = '20MB 이하의 사진을 골라주세요. JPG나 PNG를 권장합니다.';
      return;
    }
    const url = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => {
      if (revision !== fileRevision) { URL.revokeObjectURL(url); return; }
      removeCurrentURL();
      currentURL = url;
      exampleChosen = false;
      studioRoom.src = url;
      studioRoom.alt = '직접 선택한 공간 사진';
      resetImageControls();
      studioStatus.textContent = '사진을 불러왔어요.';
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
      if (revision === fileRevision) studioStatus.textContent = '이 사진을 열 수 없어요. JPG나 PNG로 다시 선택해 주세요.';
    };
    probe.src = url;
  }
  for (const uploader of uploaders) uploader.addEventListener('change', () => {
    loadRoom(uploader.files[0]);
    uploader.value = '';
  });
  studioProduct.addEventListener('change', () => { showProduct(); resetAIResult(); });
  studioTone.addEventListener('change', resetAIResult);
  studioRoom.addEventListener('load', updateTableGuide);
  new ResizeObserver(updateTableGuide).observe(studioStage);

  function drawTableLine(canvas, points) {
    const context = canvas.getContext('2d');
    const size = Math.max(3, Math.min(canvas.width, canvas.height) * .009);
    const positions = points.map(point => [point.x * canvas.width, point.y * canvas.height]);
    const trace = color => {
      context.strokeStyle = color;
      context.beginPath();
      context.moveTo(...positions[0]);
      context.lineTo(...positions[1]);
      context.stroke();
    };
    context.lineCap = 'round';
    if (positions.length === 2) {
      context.lineWidth = size * 1.65;
      trace('#321a2b');
      context.lineWidth = size;
      trace('#ff69d2');
    }
    for (const [x, y] of positions) {
      context.beginPath();
      context.arc(x, y, size, 0, Math.PI * 2);
      context.fillStyle = '#ff69d2';
      context.fill();
      context.lineWidth = size * .35;
      context.strokeStyle = '#321a2b';
      context.stroke();
    }
  }

  function updateTableGuide() {
    const tableMode = aiAlignment.value === 'table';
    tableJump.hidden = !tableMode || !tableGuideSupported || (!currentURL && !exampleChosen);
    tableGuide.hidden = !tableMode || studioRoom.hidden;
    const ready = !tableGuide.hidden && tableGuideSupported && (currentURL || exampleChosen)
      && studioRoom.complete && studioRoom.naturalWidth;
    tablePicker.hidden = !ready;
    tableReset.hidden = !ready || tablePoints.length === 0;
    if (tableGuide.hidden) return;
    if (!ready) {
      tableProgress.textContent = tableGuideSupported
        ? '사진을 선택하면 여기에서 기준선을 표시할 수 있어요.'
        : '식탁 기준선을 사용하려면 AI 실행 창을 닫고 다시 시작해 주세요.';
      return;
    }
    const aspect = studioRoom.naturalWidth / studioRoom.naturalHeight;
    const width = Math.min(studioRoom.clientWidth, studioRoom.clientHeight * aspect);
    const height = width / aspect;
    tablePicker.style.width = width + 'px';
    tablePicker.style.height = height + 'px';
    const density = Math.min(window.devicePixelRatio || 1, 2);
    tableCanvas.width = Math.max(1, Math.round(width * density));
    tableCanvas.height = Math.max(1, Math.round(height * density));
    drawTableLine(tableCanvas, tablePoints);
    tableCursor.style.left = (tablePointer.x * 100) + '%';
    tableCursor.style.top = (tablePointer.y * 100) + '%';
    tableProgress.textContent = ['긴 변의 한쪽 끝을 눌러주세요.', '같은 변의 반대쪽 끝을 눌러주세요.', '식탁 기준선을 표시했어요.'][tablePoints.length];
  }

  function clearTableGuide() {
    tablePoints = [];
    tablePointer = { x:.5, y:.7 };
    tableCanvas.width = tableCanvas.height = 1;
    updateTableGuide();
  }

  tablePicker.addEventListener('click', event => {
    const rect = tableCanvas.getBoundingClientRect();
    const point = event.detail ? { x:(event.clientX - rect.left) / rect.width, y:(event.clientY - rect.top) / rect.height } : tablePointer;
    if (point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) return;
    const first = tablePoints[0];
    if (tablePoints.length === 1 && Math.hypot(point.x - first.x, point.y - first.y) < .05) {
      tableProgress.textContent = '식탁 긴 변의 반대쪽 끝을 눌러주세요. 두 점이 너무 가까워요.';
      return;
    }
    tablePoints = tablePoints.length === 1 ? [first, point] : [point];
    resetAIResult();
    updateTableGuide();
  });
  tablePicker.addEventListener('keydown', event => {
    const direction = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] }[event.key];
    if (!direction) return;
    event.preventDefault();
    const step = event.shiftKey ? .05 : .02;
    tablePointer = {
      x:Math.max(0, Math.min(1, tablePointer.x + direction[0] * step)),
      y:Math.max(0, Math.min(1, tablePointer.y + direction[1] * step))
    };
    tableCursor.style.left = (tablePointer.x * 100) + '%';
    tableCursor.style.top = (tablePointer.y * 100) + '%';
  });
  tableReset.addEventListener('click', () => {
    resetAIResult();
    clearTableGuide();
    tablePicker.focus();
  });
  tableJump.addEventListener('click', () => {
    showStudioView(false);
    tablePicker.focus({ preventScroll:true });
    studioStage.scrollIntoView({ block:'center' });
  });
  aiAlignment.addEventListener('change', () => { resetAIResult(); updateTableGuide(); });
  aiConsent.addEventListener('change', () => { if (!aiConsent.checked) resetAIResult(); });

  function canvasToBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('사진을 읽을 수 없어요.')), 'image/jpeg', quality);
    });
  }

  async function captureRoom(points) {
    await studioRoom.decode();
    const scale = Math.min(1, 1600 / Math.max(studioRoom.naturalWidth, studioRoom.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(studioRoom.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(studioRoom.naturalHeight * scale));
    const context = canvas.getContext('2d', { alpha:false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(studioRoom, 0, 0, canvas.width, canvas.height);
    const photo = await canvasToBlob(canvas, .92);
    if (!points.length) return { photo, guide:null };
    drawTableLine(canvas, points);
    return { photo, guide:await canvasToBlob(canvas, .92) };
  }

  const AI_KEY_STORAGE = 'saetbyeol_ai_api_key';
  const LEGACY_GEMINI_KEY_STORAGE = 'saetbyeol_gemini_api_key';
  const geminiModels = ['gemini-3.1-flash-image', 'gemini-nano-banana-2.1', 'gemini-2.5-flash-image'];
  const openaiModels = ['gpt-image-2.6-flare', 'gpt-image-2.5-flare', 'gpt-image-2.6-sunburst', 'gpt-image-2.5-sunburst', 'gpt-image-1']; // 최신 모델 순차 시도
  const openaiEditsURL = 'https://api.openai.com/v1/images/edits';
  const referenceCache = new Map();
  let memoryKey = '';

  function readStored(name) {
    try { return (localStorage.getItem(name) || '').trim(); }
    catch { return ''; }
  }
  function keyProvider(key) {
    return /^sk-/.test(key) ? 'openai' : 'gemini';
  }
  function providerName(provider) {
    return provider === 'openai' ? 'OpenAI' : 'Google Gemini';
  }
  function storedKey() {
    const saved = readStored(AI_KEY_STORAGE);
    if (saved) return saved;
    const legacy = readStored(LEGACY_GEMINI_KEY_STORAGE);
    if (legacy) {
      saveKey(legacy);
      return legacy;
    }
    return memoryKey;
  }
  function saveKey(value) {
    memoryKey = value;
    try {
      if (value) localStorage.setItem(AI_KEY_STORAGE, value);
      else localStorage.removeItem(AI_KEY_STORAGE);
      localStorage.removeItem(LEGACY_GEMINI_KEY_STORAGE);
      return true;
    } catch { return false; }
  }
  function updateConsentText() {
    if (studioMode !== 'browser') {
      consentText.textContent = '사진을 OpenAI에 보내 조명을 교체하는 데 동의합니다.';
      return;
    }
    const key = storedKey();
    const provider = key ? keyProvider(key) : 'openai';
    consentText.textContent = '사진을 ' + providerName(provider) + '에 보내 조명을 교체하는 데 동의합니다.';
  }
  function refreshKeyUI() {
    const key = storedKey();
    if (keyInput.value !== key) keyInput.value = key;
    keyClear.hidden = !key;
    keyNote.dataset.saved = String(Boolean(key));
    if (!key) {
      keyNote.textContent = '키는 이 브라우저에만 저장되고 쇼룸 서버로 전송되지 않아요. OpenAI(sk-…) 또는 구글 AI 스튜디오의 Gemini 키를 붙여넣어 주세요.';
    } else if (!/^sk-/.test(key) && !/^AIza/.test(key)) {
      keyNote.textContent = '키 형식을 알아보지 못했어요. Gemini 키로 시도해요. OpenAI 키는 sk-로 시작합니다.';
    } else if (keyProvider(key) === 'openai') {
      keyNote.textContent = 'OpenAI 키가 이 브라우저에 저장되어 있어요. AI 조명 이미지 만들기를 누르면 OpenAI로 바로 생성해요.';
    } else {
      keyNote.textContent = 'Gemini 키가 이 브라우저에 저장되어 있어요. AI 조명 이미지 만들기를 누르면 Google Gemini로 바로 생성해요.';
    }
    keyHelp.hidden = Boolean(key) || studioMode !== 'browser' || !keyBoxOpen;
    updateConsentText();
  }
  function setKeyPanel(open) {
    keyBoxOpen = Boolean(open) && studioMode === 'browser';
    keyBox.hidden = !keyBoxOpen;
    keyToggle.hidden = studioMode !== 'browser';
    keyToggle.setAttribute('aria-expanded', String(keyBoxOpen));
    keyToggle.textContent = keyBoxOpen ? '매장용 설정 닫기' : '매장용 설정';
    refreshKeyUI();
  }
  keyToggle.addEventListener('click', () => setKeyPanel(!keyBoxOpen));
  keySave.addEventListener('click', () => {
    const value = keyInput.value.trim();
    if (!value) {
      aiStatus.textContent = 'AI API 키(OpenAI 또는 Gemini)를 입력해 주세요.';
      keyInput.focus();
      return;
    }
    saveKey(value);
    refreshKeyUI();
    aiStatus.textContent = keyProvider(value) === 'openai'
      ? 'OpenAI API 키를 저장했어요. 이제 AI 조명 이미지를 만들 수 있어요.'
      : 'Gemini API 키를 저장했어요. 이제 AI 조명 이미지를 만들 수 있어요.';
  });
  keyClear.addEventListener('click', () => {
    saveKey('');
    refreshKeyUI();
    resetAIResult();
    aiStatus.textContent = '저장된 API 키를 지웠어요.';
  });
  keyPaste.addEventListener('click', async () => {
    let text = '';
    try {
      text = (await navigator.clipboard.readText()).trim();
    } catch {
      keyInput.focus();
      aiStatus.textContent = '브라우저가 붙여넣기를 허용하지 않았어요. 키 칸을 길게 눌러 직접 붙여넣어 주세요.';
      return;
    }
    if (!text) {
      keyInput.focus();
      aiStatus.textContent = '클립보드에 복사된 내용이 없어요. 키를 복사한 뒤 다시 눌러 주세요.';
      return;
    }
    keyInput.value = text;
    keyInput.focus();
    aiStatus.textContent = (keyProvider(text) === 'openai' ? 'OpenAI 키를' : '키를')
      + ' 붙여넣었어요. 옆의 저장을 눌러 주세요.';
  });
  keyReveal.addEventListener('click', () => {
    const show = keyInput.type === 'password';
    keyInput.type = show ? 'text' : 'password';
    keyReveal.setAttribute('aria-pressed', String(show));
    keyReveal.textContent = show ? '키 가리기' : '키 보기';
  });
  keyInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); keySave.click(); }
  });

  function loadImage(src, remote) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';
      // 구글 드라이브 사진은 CORS 헤더가 열려 있어 anonymous로 받아야 캔버스에 그려 AI에 넘길 수 있습니다.
      if (remote) image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('제품 사진을 불러오지 못했어요.'));
      image.src = src;
    });
  }

  async function referenceJpeg(product) {
    if (referenceCache.has(product.id)) return referenceCache.get(product.id);
    const source = product.reference || ('saetbyeol-photos/placement/' + product.id + '.webp');
    const external = /^https?:/i.test(source);
    let image;
    try {
      image = await loadImage(source, external);
    } catch {
      throw new Error('선택한 조명 사진을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.');
    }
    const scale = Math.min(1, 720 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d', { alpha:false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    let blob;
    try {
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      blob = await canvasToBlob(canvas, .9);
    } catch {
      throw new Error('선택한 조명 사진을 AI에 보낼 수 없어요. 다른 조명으로 시도해 주세요.');
    }
    referenceCache.set(product.id, blob);
    return blob;
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = () => reject(new Error('사진을 읽을 수 없어요.'));
      reader.readAsDataURL(blob);
    });
  }

  function studioPrompt(product, tone, alignment, hasGuide) {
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
      'Use approximately ' + tone.id + ' K for the emitted light. Render believable shadows and illumination. Keep the exact camera crop and perspective, furniture, walls, ceiling, table and architectural features. Change only the replaced fixture and its light. No extra lamps, markings, text or collage. Return one edited photo.'
    ].join(' ');
  }

  function geminiErrorMessage(status, message) {
    const text = String(message || '');
    if (status === 400 && /API key not valid|invalid api key|API_KEY_INVALID/i.test(text)) {
      return 'Gemini API 키가 올바르지 않아요. 키를 다시 확인해 주세요.';
    }
    if (status === 400) return 'Gemini가 요청을 이해하지 못했어요. 사진을 바꿔 다시 시도해 주세요.';
    if (status === 401 || status === 403) {
      return '이 키로는 Gemini 이미지 기능을 쓸 수 없어요. 구글 AI 스튜디오에서 키와 API 사용 설정을 확인해 주세요.';
    }
    if (status === 429) {
      if (/limit:\s*0/.test(text)) {
        return 'Gemini 무료 등급에서는 이미지 생성이 지원되지 않아요. 구글 AI 스튜디오(ai.dev/rate-limit)에서 결제를 연결한 유료 등급 키를 넣어 주세요.';
      }
      return 'Gemini 사용량 한도에 걸렸어요. 잠시 뒤 다시 시도해 주세요.';
    }
    if (status === 404) return '이미지 생성 모델을 찾지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    if (status >= 500) return 'Gemini 서버가 잠시 응답하지 않아요. 잠시 뒤 다시 시도해 주세요.';
    return 'AI 조명 이미지를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.';
  }

  function openaiErrorMessage(status, code, message) {
    const text = String(code || '') + ' ' + String(message || '');
    if (status === 401) {
      return 'OpenAI가 이 API 키를 인증하지 못했어요. 키를 다시 확인하고 저장해 주세요.';
    }
    if (status === 403) {
      return '이 키로는 OpenAI 이미지 편집을 쓸 수 없어요. 프로젝트의 모델 권한과 조직 인증을 확인해 주세요.';
    }
    if (status === 404) {
      return 'OpenAI에서 이미지 편집 모델을 찾지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    }
    if (status === 429) {
      if (/quota|billing|credit|balance|insufficient|payment/i.test(text)) {
        return 'OpenAI 크레딧이 부족해요. OpenAI 결제·잔액(Billing)을 확인해 주세요.';
      }
      return 'OpenAI 요청 한도에 걸렸어요. 잠시 뒤 다시 시도해 주세요.';
    }
    if (status === 400) {
      if (/safety|moderation|policy|content/i.test(text)) {
        return '이 사진은 OpenAI 안전 정책상 편집할 수 없어요. 다른 사진으로 시도해 주세요.';
      }
      if (/image|format|size|mime/i.test(text)) {
        return 'OpenAI가 이 사진 형식을 받지 않았어요. JPG 사진으로 다시 시도해 주세요.';
      }
      return 'OpenAI가 요청을 처리하지 못했어요. 사진과 설정을 바꿔 다시 시도해 주세요.';
    }
    if (status >= 500) return 'OpenAI 서버가 잠시 응답하지 않아요. 잠시 뒤 다시 시도해 주세요.';
    return 'OpenAI로 AI 조명 이미지를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.';
  }

  function modelUnavailable(status, message) {
    return (status === 404 || status === 400) && /model/i.test(String(message || ''))
      && /(not|does not|unrecognized|unknown|invalid|no access)/i.test(String(message || ''));
  }

  async function openaiEdit({ photo, guide, product, tone, alignment, signal }) {
    const key = storedKey();
    if (!key) throw new Error('AI API 키를 먼저 저장해 주세요.');
    const reference = await referenceJpeg(product);
    let fallbackMessage = '';
    for (let index = 0; index < openaiModels.length; index++) {
      const form = new FormData();
      form.set('model', openaiModels[index]);
      form.set('prompt', studioPrompt(product, tone, alignment, Boolean(guide)));
      form.set('quality', 'medium');
      form.set('size', 'auto');
      form.set('output_format', 'jpeg');
      form.append('image[]', photo, 'room.jpg');
      form.append('image[]', reference, 'fixture.jpg');
      if (guide) form.append('image[]', guide, 'table-guide.jpg');
      let response;
      try {
        const timeout = typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(180_000) : null;
        response = await fetch(openaiEditsURL, {
          method:'POST', headers:{ Authorization:'Bearer ' + key }, body:form,
          signal:timeout && AbortSignal.any ? AbortSignal.any([signal, timeout]) : signal
        });
      } catch (error) {
        if (signal.aborted) throw error;
        throw new Error(error.name === 'TimeoutError'
          ? 'OpenAI 편집에 시간이 오래 걸려 중단했어요. 잠시 뒤 다시 시도해 주세요.'
          : 'OpenAI API에 연결하지 못했어요. 인터넷 연결과 API 키를 확인해 주세요.');
      }
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        fallbackMessage = openaiErrorMessage(response.status, data?.error?.code, data?.error?.message);
        if (modelUnavailable(response.status, data?.error?.message) && index < openaiModels.length - 1) continue;
        throw new Error(fallbackMessage);
      }
      const item = data?.data?.[0];
      if (item?.b64_json) {
        const binary = atob(item.b64_json);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return new Blob([bytes], { type:'image/jpeg' });
      }
      if (item?.url) {
        const image = await fetch(item.url).catch(() => null);
        if (image?.ok) return await image.blob();
        throw new Error('OpenAI가 만든 이미지를 내려받지 못했어요. 잠시 뒤 다시 시도해 주세요.');
      }
      throw new Error('OpenAI가 이미지를 보내주지 않았어요. 다른 사진으로 다시 시도해 주세요.');
    }
    throw new Error(fallbackMessage || 'OpenAI로 AI 조명 이미지를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }

  async function geminiEdit({ photo, guide, product, tone, alignment, signal }) {
    const key = storedKey();
    if (!key) throw new Error('Gemini API 키를 먼저 저장해 주세요.');
    const [roomData, referenceData, guideData] = await Promise.all([
      blobToBase64(photo),
      referenceJpeg(product).then(blobToBase64),
      guide ? blobToBase64(guide) : Promise.resolve('')
    ]);
    const parts = [
      { text:studioPrompt(product, tone, alignment, Boolean(guide)) },
      { inlineData:{ mimeType:'image/jpeg', data:roomData } },
      { inlineData:{ mimeType:'image/jpeg', data:referenceData } }
    ];
    if (guideData) parts.push({ inlineData:{ mimeType:'image/jpeg', data:guideData } });
    const body = JSON.stringify({
      contents:[{ role:'user', parts }],
      generationConfig:{ responseModalities:['TEXT', 'IMAGE'] }
    });
    let fallbackMessage = '';
    for (let index = 0; index < geminiModels.length; index++) {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + geminiModels[index] + ':generateContent?key=' + encodeURIComponent(key);
      let response;
      try {
        const timeout = typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(150_000) : null;
        response = await fetch(url, {
          method:'POST', headers:{ 'Content-Type':'application/json' }, body,
          signal:timeout && AbortSignal.any ? AbortSignal.any([signal, timeout]) : signal
        });
      } catch (error) {
        if (signal.aborted) throw error;
        throw new Error(error.name === 'TimeoutError'
          ? 'AI 생성에 시간이 오래 걸려 중단했어요. 잠시 뒤 다시 시도해 주세요.'
          : 'Gemini API에 연결하지 못했어요. 인터넷 연결과 API 키를 확인해 주세요.');
      }
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        fallbackMessage = geminiErrorMessage(response.status, data?.error?.message);
        if (response.status === 404 && index < geminiModels.length - 1) continue;
        throw new Error(fallbackMessage);
      }
      const candidate = data?.candidates?.[0];
      const imagePart = candidate?.content?.parts?.find(part => part.inlineData?.data || part.inline_data?.data);
      if (!imagePart) {
        if (candidate?.finishReason === 'SAFETY' || data?.promptFeedback?.blockReason) {
          throw new Error('이 사진은 안전 정책상 AI로 편집할 수 없어요. 다른 사진으로 시도해 주세요.');
        }
        throw new Error('AI가 이미지를 만들지 못했어요. 다른 사진으로 다시 시도해 주세요.');
      }
      const inline = imagePart.inlineData || imagePart.inline_data;
      const binary = atob(inline.data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return new Blob([bytes], { type:inline.mimeType || inline.mime_type || 'image/png' });
    }
    throw new Error(fallbackMessage || 'AI 조명 이미지를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  }

  studioForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (studioAI.hidden) return;
    if (!currentURL && !exampleChosen) {
      aiStatus.textContent = '공간 사진을 선택하거나 예시 사진을 사용해 주세요.';
      return;
    }
    const alignment = aiAlignment.value;
    if (alignment === 'table' && (!tableGuideSupported || tablePoints.length !== 2)) {
      aiStatus.textContent = tableGuideSupported
        ? '사진에서 식탁 긴 변의 양끝을 눌러 기준선을 표시해 주세요.'
        : 'AI 실행 창을 닫고 다시 시작하면 식탁 기준선을 사용할 수 있어요.';
      if (!tablePicker.hidden) tableJump.click();
      return;
    }
    if (studioMode === 'browser' && !storedKey()) {
      aiStatus.textContent = '이 기기에서는 AI 미리보기가 켜져 있지 않아요. 매장에서 무료로 체험해 보세요.';
      return;
    }
    if (!aiConsent.checked) {
      aiStatus.textContent = '사진 전송 안내를 확인하고 동의해 주세요.';
      aiConsent.focus();
      return;
    }
    const product = productById.get(studioProduct.value);
    const tone = toneById.get(studioTone.value);
    if (!product || !tone || aiRequest) return;
    // 매장 상품 DB에서 불러온 조명은 이 컴퓨터의 AI 서버가 사진을 갖고 있지 않아 브라우저 키로 만듭니다.
    const useServer = studioMode === 'server' && !product.live;
    if (!useServer && !storedKey()) {
      if (studioMode === 'server') {
        aiStatus.textContent = '이 조명은 매장 상품 DB에서 불러와 이 컴퓨터의 AI 서버가 사진을 알지 못해요. AI 키를 저장하면 브라우저에서 바로 만들 수 있어요.';
        keyBox.hidden = false;
        keyInput.focus();
      } else {
        aiStatus.textContent = '이 기기에서는 AI 미리보기가 켜져 있지 않아요. 매장에서 무료로 체험해 보세요.';
      }
      return;
    }
    const points = alignment === 'table' ? tablePoints : [];
    resetAIResult();
    const request = new AbortController();
    aiRequest = request;
    aiButton.disabled = true;
    aiStatus.textContent = '기존 조명을 지우고 선택한 조명을 설치하는 중이에요. 잠시 기다려 주세요.';
    let pending = '';
    try {
      const captured = await captureRoom(points);
      if (request.signal.aborted) return;
      let resultBlob;
      if (useServer) {
        const settings = new URLSearchParams({ product:product.id, tone:tone.id, alignment });
        let body;
        if (captured.guide) {
          body = new FormData();
          body.append('room', captured.photo, 'room.jpg');
          body.append('tableGuide', captured.guide, 'table-guide.jpg');
        } else {
          body = captured.photo;
        }
        const response = await fetch('/api/studio?' + settings, {
          method:'POST',
          headers:captured.guide ? { 'X-Photo-Consent':'yes' } : { 'Content-Type':'image/jpeg', 'X-Photo-Consent':'yes' },
          body, signal:request.signal
        });
        if (!response.ok) {
          const failure = await response.json().catch(() => null);
          throw new Error(failure?.error || 'AI 편집을 완료하지 못했어요.');
        }
        resultBlob = await response.blob();
      } else if (keyProvider(storedKey()) === 'openai') {
        resultBlob = await openaiEdit({
          photo:captured.photo, guide:captured.guide, product, tone, alignment, signal:request.signal
        });
      } else {
        resultBlob = await geminiEdit({
          photo:captured.photo, guide:captured.guide, product, tone, alignment, signal:request.signal
        });
      }
      if (request.signal.aborted) return;
      pending = URL.createObjectURL(resultBlob);
      const image = new Image();
      image.src = pending;
      await image.decode();
      if (aiRequest !== request) return;
      aiResultURL = pending;
      pending = '';
      aiPhoto.src = aiResultURL;
      aiSave.href = aiResultURL;
      get('ai-result-settings').textContent = product.name + ' · ' + tone.id + 'K · '
        + (alignment === 'table' ? '표시한 식탁 방향 기준' : '공간에 맞게 배치');
      aiResult.hidden = false;
      viewSwitch.hidden = false;
      showStudioView(true);
      aiStatus.textContent = '조명 교체 예상 이미지가 완성됐어요.';
      studioStage.scrollIntoView({ block:'nearest' });
    } catch (error) {
      console.error('[AI Studio Error]', error);
      if (aiRequest === request) {
        aiStatus.textContent = error instanceof TypeError || error instanceof DOMException
          ? 'AI 편집 결과를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요. (' + (error.message || error.name) + ')'
          : error.message;
      }
    } finally {
      if (pending) URL.revokeObjectURL(pending);
      if (aiRequest === request) {
        aiRequest = null;
        aiButton.disabled = false;
      }
    }
  });

  function enableStudio(mode) {
    studioMode = mode;
    studioAI.hidden = false;
    tableGuideSupported = true;
    if (mode === 'server') get('ai-availability').hidden = true;
    get('ai-local-help').hidden = true;
    setKeyPanel(false);
    updateConsentText();
    if (mode === 'browser') refreshKeyUI();
    updateTableGuide();
  }

  async function configureStudio() {
    const availability = get('ai-availability');
    const localHelp = get('ai-local-help');
    if (location.protocol === 'file:') {
      availability.textContent = 'AI 이미지를 만들려면 AI 스튜디오를 실행하거나 인터넷 주소로 쇼룸을 열어 주세요.';
      localHelp.hidden = false;
      return;
    }
    const localServer = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      let response;
      try {
        response = await fetch('/api/studio', { cache:'no-store', signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      if (!response.ok) throw new Error('Studio connection unavailable');
      const settings = await response.json();
      connectKakaoChat(settings.kakaoChat);
      if (settings.aiAvailable) {
        enableStudio('server');
        return;
      }
      availability.textContent = localServer
        ? 'AI 서버에 OpenAI API 키가 등록되지 않았어요. 실행 중인 서버를 닫고 아래 방법으로 다시 열어 주세요.'
        : '이 쇼룸에 AI 자동 교체 서비스가 아직 연결되지 않았어요.';
      localHelp.hidden = !localServer;
      return;
    } catch { /* Static hosting has no API; the browser key is used instead. */ }
    enableStudio('browser');
  }
  configureStudio();

  function includeStudioSelection() {
    const product = productById.get(studioProduct.value);
    const tone = toneById.get(studioTone.value);
    if (!product || !tone) return;
    setInquirySpace(product.space);
    const selection = '희망 조명: ' + product.name + '\n희망 색온도: ' + tone.id + 'K (' + tone.name + ')';
    const current = inquiryText.value;
    inquiryText.value = /^희망 조명:.*\n희망 색온도:.*$/m.test(current)
      ? current.replace(/^희망 조명:.*\n희망 색온도:.*$/m, selection)
      : current.trimEnd() + '\n' + selection;
  }
  get('ai-inquiry').addEventListener('click', includeStudioSelection);

  if ('IntersectionObserver' in window && !media.matches) {
    document.body.classList.add('has-reveal');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    }, { threshold:.08 });
    document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
  }

  // 링크나 즐겨찾기로 #주소를 열 때, 폰트와 사진이 늦게 자리를 잡아도 해당 섹션에 다시 맞춘다.
  if (location.hash.length > 1) {
    let hashTarget = null;
    try { hashTarget = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (error) { hashTarget = null; }
    if (hashTarget) {
      const alignHashTarget = () => {
        const root = document.documentElement;
        const previous = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, Math.max(0, hashTarget.getBoundingClientRect().top + window.scrollY - 19));
        root.style.scrollBehavior = previous;
      };
      window.addEventListener('load', () => { alignHashTarget(); setTimeout(alignHashTarget, 400); }, { once:true });
    }
  }
  window.__saetbyeolReady = true;
})();
