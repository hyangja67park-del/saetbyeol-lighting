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
  const toneButtons = get('tone-buttons');
  toneStage.setAttribute('role', 'img');
  for (const tone of tones) {
    const button = make('button', 'tone-option');
    button.type = 'button';
    button.dataset.tone = tone.id;
    button.append(make('strong', '', tone.id + 'K'), make('small', '', tone.name));
    button.addEventListener('click', () => setTemperature(tone.id));
    toneButtons.append(button);
    const image = photo(sampleAfter, '');
    image.dataset.tone = tone.id;
    image.setAttribute('aria-hidden', 'true');
    toneStage.append(image);
  }
  function setTemperature(id) {
    const tone = toneById.get(id);
    toneStage.dataset.tone = id;
    toneStage.setAttribute('aria-label', '같은 식탁의 색온도 연출, ' + tone.name + ' ' + id + 'K');
    for (const button of toneButtons.children) button.setAttribute('aria-pressed', String(button.dataset.tone === id));
    for (const image of toneStage.children) image.dataset.active = String(image.dataset.tone === id);
    get('tone-description').textContent = tone.description;
  }
  setTemperature('2700');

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
    get('kakao-pending').hidden = true;
    get('inquiry-chat').href = address;
    get('inquiry-chat').textContent = '카카오톡 1:1 채팅 열기 ↗';
  }
  connectKakaoChat(kakaoChat);

  const collection = get('collection-grid');
  const collectionDialog = get('collection-dialog');
  const collectionDetail = get('collection-detail');
  const studioProduct = get('studio-product');
  const studioTone = get('studio-tone');
  studioProduct.append(...products.map(product => option(product.id, product.name)));
  studioTone.append(...tones.map(tone => option(tone.id, tone.id + 'K ' + tone.name.split(' ').at(-1))));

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
      studioProduct.value = product.id;
      showProduct();
      placementChanged();
    }));
    collectionDetail.replaceChildren(title, make('p', '', space.detail), figure, actions);
    collectionDialog.showModal();
  }

  function showProduct() {
    const product = productById.get(studioProduct.value);
    if (!product) return;
    const image = get('studio-product-image');
    image.src = product.photo;
    image.alt = product.caption;
    image.hidden = false;
    get('studio-product-caption').textContent = product.caption;
  }
  showProduct();

  const studioForm = get('studio-form');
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

  async function roomUpload(points) {
    await studioRoom.decode();
    const scale = Math.min(1, 1600 / Math.max(studioRoom.naturalWidth, studioRoom.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(studioRoom.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(studioRoom.naturalHeight * scale));
    const context = canvas.getContext('2d', { alpha:false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(studioRoom, 0, 0, canvas.width, canvas.height);
    const jpeg = () => new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('사진을 읽을 수 없어요.')), 'image/jpeg', .92);
    });
    const photo = await jpeg();
    if (!points.length) return photo;
    drawTableLine(canvas, points);
    const images = new FormData();
    images.append('room', photo, 'room.jpg');
    images.append('tableGuide', await jpeg(), 'table-guide.jpg');
    return images;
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
    if (!aiConsent.checked) {
      aiStatus.textContent = '사진 전송 안내를 확인하고 동의해 주세요.';
      aiConsent.focus();
      return;
    }
    const product = productById.get(studioProduct.value);
    const tone = toneById.get(studioTone.value);
    if (!product || !tone || aiRequest) return;
    const points = alignment === 'table' ? tablePoints : [];
    resetAIResult();
    const request = new AbortController();
    aiRequest = request;
    aiButton.disabled = true;
    aiStatus.textContent = '기존 조명을 지우고 선택한 조명을 설치하는 중이에요. 잠시 기다려 주세요.';
    let pending = '';
    try {
      const photo = await roomUpload(points);
      if (request.signal.aborted) return;
      const settings = new URLSearchParams({ product:product.id, tone:tone.id, alignment });
      const response = await fetch('/api/studio?' + settings, {
        method:'POST', headers:points.length ? { 'X-Photo-Consent':'yes' } : { 'Content-Type':'image/jpeg', 'X-Photo-Consent':'yes' },
        body:photo, signal:request.signal
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        throw new Error(failure?.error || 'AI 편집을 완료하지 못했어요.');
      }
      pending = URL.createObjectURL(await response.blob());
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
      if (aiRequest === request) {
        aiStatus.textContent = error instanceof TypeError || error instanceof DOMException
          ? 'AI 편집 결과를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'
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

  async function configureStudio() {
    const availability = get('ai-availability');
    const localHelp = get('ai-local-help');
    if (location.protocol === 'file:') {
      availability.textContent = 'AI 이미지를 만들려면 AI 스튜디오를 실행해 주세요.';
      localHelp.hidden = false;
      return;
    }
    const localServer = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
    try {
      const response = await fetch('/api/studio');
      if (!response.ok) throw new Error('Studio connection unavailable');
      const settings = await response.json();
      connectKakaoChat(settings.kakaoChat);
      if (settings.aiAvailable) {
        tableGuideSupported = settings.tableGuide === true;
        updateTableGuide();
        studioAI.hidden = false;
        availability.hidden = true;
        return;
      }
      availability.textContent = localServer
        ? 'AI 서버에 OpenAI API 키가 등록되지 않았어요. 실행 중인 서버를 닫고 아래 방법으로 다시 열어 주세요.'
        : '이 쇼룸에 AI 자동 교체 서비스가 아직 연결되지 않았어요.';
    } catch {
      availability.textContent = 'AI 서버에 연결할 수 없어요.';
    }
    localHelp.hidden = !localServer;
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
})();
