// 매장 정보와 이미지가 확정되면 이 파일의 항목을 교체하세요.
const saetbyeolCatalog = {
  kakaoChat: 'https://pf.kakao.com/_TxczeX/chat',
  sampleBefore: 'saetbyeol-photos/editorial/dining-before.jpg',
  sampleAfter: 'saetbyeol-photos/hero-dining.jpg',
  spaces: [
    { id:'living', name:'거실', english:'Living Room', image:'saetbyeol-photos/editorial/living.jpg', alt:'린넨 소파 옆 따뜻한 플로어 조명', brief:'하루 끝에 눈이 편안한 빛', detail:'거실에서는 앉아서 볼 때 눈부심이 적고 빛이 넓게 퍼지는지 살펴보세요. 읽는 자리나 쉬는 자리에는 보조등을 더하면 좋습니다.', product:'living-panel' },
    { id:'dining', name:'식탁', english:'Dining Room', image:'saetbyeol-photos/hero-dining.jpg', alt:'나무 식탁에 따뜻한 빛을 비추는 펜던트', brief:'함께하는 시간을 위한 빛', detail:'식탁의 크기와 앉았을 때의 시야를 함께 고려해 펜던트를 골라보세요. 주방 작업등과는 밝기를 다르게 계획할 수 있습니다.', product:'dining-pendant' },
    { id:'bed', name:'침실', english:'Bedroom', image:'saetbyeol-photos/editorial/bedroom.jpg', alt:'침대 옆 벽등이 켜진 따뜻한 침실', brief:'하루를 천천히 마무리하는 빛', detail:'쉬는 시간에는 부드러운 빛을, 책을 읽는 자리에는 손 닿는 곳을 집중적으로 밝히는 빛을 살펴보세요.', product:'bed-shade' },
    { id:'hall', name:'현관', english:'Entrance', image:'saetbyeol-photos/editorial/entrance.jpg', alt:'천장 매입등과 은은한 간접등이 있는 현관', brief:'집에 돌아오는 첫 순간의 빛', detail:'신발을 신는 자리와 이동 통로가 고르게 밝아지는지, 센서등이 필요한지 살펴보세요.', product:'hall-round' },
    { id:'commercial', name:'상업 공간', english:'Commercial', image:'saetbyeol-photos/editorial/commercial.jpg', alt:'월넛 카운터 위 펜던트가 켜진 카페 연출', brief:'오래 머무르고 싶은 공간의 빛', detail:'매장의 조명은 상품을 잘 보이게 하는 빛과 공간의 분위기를 만드는 빛을 함께 고려합니다. 공간 사진과 원하시는 분위기를 알려주세요.' }
  ],
  products: [
    { id:'dining-pendant', name:'컬러 펜던트', space:'dining', photo:'saetbyeol-photos/products/dining.jpg', caption:'가게에서 촬영한 세 가지 색의 펜던트 조명', placementSize:19 },
    { id:'living-panel', name:'사각 천장 조명', space:'living', photo:'saetbyeol-photos/products/living.jpg', caption:'가게에서 촬영한 원형·사각 천장 조명', placementSize:28 },
    { id:'bed-shade', name:'4등 갓 조명', space:'bed', photo:'saetbyeol-photos/products/bedroom.jpg', caption:'가게에서 촬영한 여러 색의 갓 조명', placementSize:40 },
    { id:'hall-round', name:'골드 링 조명', space:'hall', photo:'saetbyeol-photos/products/hallway.jpg', caption:'가게에서 촬영한 원형 링 조명', placementSize:24 }
  ],
  tones: [
    { id:'2700', name:'따뜻한 전구색', description:'노란 기가 도는 부드러운 빛. 식탁과 휴식 공간의 분위기를 따뜻하게 만듭니다.' },
    { id:'4000', name:'자연스러운 주백색', description:'따뜻함과 선명함 사이의 흰빛. 음식이나 재료의 색을 보기 편한 중간 톤입니다.' },
    { id:'6500', name:'선명한 주광색', description:'푸른 기가 살짝 도는 또렷한 흰빛. 밝은 인상을 원하는 공간에서 비교해 보세요.' }
  ]
};

if (typeof module === 'object' && module.exports) {
  module.exports = saetbyeolCatalog;
} else {
  window.SAETBYEOL = saetbyeolCatalog;
}
