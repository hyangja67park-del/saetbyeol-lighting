# 샛별조명 온라인 쇼룸

남양주 샛별전기조명의 웹사이트입니다. 공간별 조명 소개, 설치 전후 비교, 색온도 체험과 AI 조명 교체 미리보기를 제공합니다.

- 공개 주소: https://hyangja67park-del.github.io/saetbyeol-lighting/

## AI 조명 스튜디오 (온라인)

공개 주소에서는 서버 없이 브라우저에서 바로 AI 미리보기를 쓸 수 있습니다.

**조명 목록은 `샛별조명 상품 DB` 구글 시트와 연결되어 있습니다.** 시트에서 '주문 가능'이고 사진이 있는 상품만 카테고리별로 나오며, 시트를 읽지 못하면 예시 조명 4개가 대신 표시됩니다. 상품 사진은 `python3 tools/sync-product-photos.py`로 `saetbyeol-photos/db/`에 내려받아 쓴니다(자세한 내용은 [편집 안내](saetbyeol-assets/편집-안내.md)).

1. AI 조명 스튜디오의 **AI API 키 설정 (OpenAI · Gemini)** 칸에 키를 붙여넣고 **저장**을 누릅니다. `sk-`로 시작하는 OpenAI 키는 [OpenAI API 키 페이지](https://platform.openai.com/api-keys)에서, Gemini 키는 [구글 AI 스튜디오](https://aistudio.google.com/apikey)에서 발급합니다. 키 앞자리로 서비스를 알아서 구분합니다(OpenAI `sk-…`, Gemini `AIza…`).
2. 키는 그 브라우저의 `localStorage`에만 저장되고 쇼룸 서버로 전송되지 않습니다. **키 지우기**로 언제든 지울 수 있습니다. 이전 버전의 Gemini 전용 칸에 저장한 키도 그대로 이어서 씁니다. 휴대폰에서는 키 칸 아래 **클립보드에서 붙여넣기**·**키 보기** 버튼을 씁니다.
3. 공간 사진을 고르고 조명·색온도·설치 방향을 정한 뒤 **AI 조명 이미지 만들기**를 누릅니다. 사진 전송 동의 문구에는 지금 키에 해당하는 서비스(OpenAI 또는 Google Gemini) 이름이 표시됩니다.

> 이미지 생성은 두 서비스 모두 유료 사용이 필요합니다. OpenAI는 결제·크레딧이 없으면 `429` 오류가 나고, Gemini 무료 등급 키는 `429 (limit: 0)` 오류와 함께 유료 등급 안내가 표시됩니다.

## AI 조명 스튜디오 (집 PC에서 실행)

- `index.html`은 브라우저에서 바로 열어 화면을 확인할 수 있습니다. 파일로 열면 AI 기능은 꺼집니다.
- Windows에서 Node.js 24를 설치하고 `AI-초기화-후-실행.cmd`를 열면 로컬 서버(`showroom-server.cjs`, OpenAI 이미지 편집)로 실행됩니다. 처음에는 OpenAI API 키를 로컬 입력창에 넣고, 재사용 시 현재 Windows 계정에 암호화해 저장합니다.
- 로컬 주소는 `http://127.0.0.1:3387/#studio-form`입니다.

제품 정보 교체 방법과 AI 운영 설정은 [편집 안내](saetbyeol-assets/편집-안내.md)를 확인해 주세요.
