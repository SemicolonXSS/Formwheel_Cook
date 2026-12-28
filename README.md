# Formwheel_Cook

재료를 손질하고 섞고 가열해 음식을 완성하는 자유 요리 시뮬레이터.

- 실행: https://semicolonxss.github.io/Formwheel_Cook/
- 프로젝트 목록: https://semicolonxss.github.io/Formwheel/
- 진행 상태: https://semicolonxss.github.io/Formwheel_Check/

## 사용

브라우저에서 실행 링크를 여세요. 화면에 표시된 설명과 버튼으로 진행합니다. 온라인 기능은 Firebase 연결이 필요하며, 방 게임은 같은 코드로 참가합니다. 로컬 저장은 현재 브라우저에만 남습니다.

## 개발 및 검증

정적 HTML/JavaScript 프로젝트입니다. HTTP 서버로 제공하세요. Firebase 운영 설정·Rules는 이 저장소의 화면 파일만 배포해서 바뀌지 않습니다.

```sh
node scripts/check-syntax.cjs
```

첫 검사는 JavaScript 구문과 상대경로 파일 존재를 확인합니다. 모든 앱의 실제 멀티플레이와 운영 권한을 보증하는 검사는 아닙니다.

## 데이터 및 운영 보안

공통 안내: https://semicolonxss.github.io/Formwheel/privacy.html

닉네임·답안·점수·채팅 등이 서버에 저장될 수 있습니다. 새 보안 스키마와 서버 코드는 [Formwheel/firebase-security](https://github.com/SemicolonXSS/Formwheel/tree/main/firebase-security)에 준비했습니다. 현재 운영 적용 및 기존 경로 전환이 완료되었다고 가정하지 마세요. 계정/제공자 설정, 서버 보안 검증이 필요한 항목은 Check에서 별도로 남겨둡니다.

화면 마크업은 `index.html`, 앱별 스타일과 실행 코드는 `assets/`에 분리했습니다. 공통 UI는 Formwheel 저장소의 `shared/`를 사용합니다.

기존 최신 변경인 25종 재료, 재료 검색, 6단계 튜토리얼을 유지했습니다.

## 🎮 게임 가이드

**요리 시뮬레이션** — 재료와 조리 도구를 활용해 다양한 요리를 만드는 게임입니다.

### 플레이 방법

1. 튜토리얼 시작
2. 재료 검색 및 선택
3. 냄비·프라이팬 등의 도구 사용
4. 조리 결과 확인

### DINNER RUSH · 저녁 식당 대작전

[영업 모드](https://semicolonxss.github.io/Formwheel_Cook/index.html?mode=dinner-rush)에서는 세 가지 난이도(5/6/9개 주문)로 손님이 차례로 도착합니다. 주문의 재료를 선택하고 냄비·프라이팬·작업대에 각각 한 주문을 동시에 조리하세요. 표시된 목표 시간 ±1초에 제공하면 조리 만점입니다. 주문당 재료·도구·조리 품질 최대 70점, 제공 속도 최대 30점이며 마감 전 제공하지 못하면 0점입니다. 잠시 멈춤 및 다시 준비를 지원합니다. 최고 기록은 별도의 브라우저 로컬 키에만 저장하고 일반·랜덤 솔로·배틀의 점수와 도감은 변경하지 않습니다.

    node --test tests/dinner-rush.test.mjs tests/battle.test.cjs
    # Playwright와 Chromium 설치 후 (시스템 브라우저는 FORMWHEEL_CHROMIUM에 지정 가능)
    node tests/dinner-rush.browser.cjs

### 주요 기능

- 다양한 재료
- 재료 검색
- 조리 도구
- 튜토리얼
- 배틀 모드

> 구체적인 지원 모드와 버튼 이름은 배포 버전에 따라 달라질 수 있습니다.

<!-- FORMWHEEL-README-2026 -->
## 🎡 Formwheel 프로젝트 안내

**Formwheel Cook** — 요리 시뮬레이션 프로젝트.

- [프로젝트 열기](https://semicolonxss.github.io/Formwheel_Cook/) · [Hub](https://semicolonxss.github.io/Formwheel/)
- [개발 현황](https://semicolonxss.github.io/Formwheel_Check/) · [피드백](https://semicolonxss.github.io/Formwheel/feedback.html)

프로젝트별 기능과 로그인·동기화 지원 범위는 다를 수 있습니다. 오류를 제보할 때는 재현 단계와 기기·브라우저 정보를 남겨 주세요. 비밀번호와 인증 토큰은 공유하지 마세요.
