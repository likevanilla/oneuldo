# 오늘두 (Oneuldo)

**오늘도, 하나씩.**

| 항목 | 내용 |
|---|---|
| 서비스명 | 오늘두 |
| 영문명 | Oneuldo |
| GitHub Repository | [likevanilla/oneuldo](https://github.com/likevanilla/oneuldo) (public) |
| 프로젝트 디렉터리 | `oneuldo` |
| 패키지명 | `oneuldo` |
| 레퍼런스 | Todo Mate |
| 서비스 유형 | 개인 할 일 및 반복 일정 관리 |
| 핵심 가치 | 간결함, 꾸준함, 성취감 |

Todo Mate의 날짜별·카테고리별 관리 방식에서 착안한 개인용 TODO 웹앱입니다. React로 프론트엔드를 먼저 만들고, 이후 필요에 따라 백엔드를 검토합니다.

Phase 1의 기본 화면에서 월간 달력과 카테고리별 할 일 목록을 샘플 데이터로 확인할 수 있습니다. 입력 폼으로 추가한 할 일은 새로고침할 때 초기화됩니다.

## 개발 환경

- Node.js: 20.x는 20.19 이상, 22.x는 22.13 이상, 또는 24 이상
- npm과 `package-lock.json` 사용
- 초기 설정 확인 환경: Node.js 20.20.2, npm 10.8.2

## 설치와 실행

프로젝트 폴더에서 잠금 파일에 기록된 의존성을 설치합니다.

```sh
npm ci
npm run dev
```

개발 서버가 출력하는 로컬 주소로 접속합니다. 기본 주소는 `http://localhost:5173`이며, 사용 중이면 다른 포트가 선택됩니다.

| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run lint` | ESLint 검사, 경고가 있어도 실패 처리 |
| `npm run build` | `dist/`에 배포용 파일 생성 |
| `npm run preview` | 생성된 빌드 결과를 로컬에서 확인 |

변경 후에는 다음 명령으로 확인합니다.

```sh
npm run lint
npm run build
npm run preview
```

`preview`는 먼저 `build`를 실행해야 합니다. 최신 작업 내용은 [PROGRESS.md](./PROGRESS.md)에 간단히 기록하며, 업데이트할 때 이전 내용을 교체합니다.

### 기본 화면 확인

1. 달력에서 날짜를 선택해 목록과 완료 개수가 바뀌는지 확인합니다. 이전 달과 다음 달을 둘러본 뒤 `오늘`을 누르면 현재 날짜로 돌아옵니다.
2. 원하는 날짜에서 제목과 카테고리를 입력하고 `추가`를 누릅니다. 선택한 날짜의 카테고리 목록에 표시되는지 확인합니다. 공백만 입력했을 때는 제목 입력 안내가 표시됩니다.
3. 좁은 화면과 넓은 화면에서 달력과 목록이 각각 상하, 좌우로 배치되는지 확인합니다. `Tab`과 `Enter`로 달력 버튼과 입력 폼을 조작할 수 있습니다.

## 기술 구성

JavaScript로 개발합니다. React 컴포넌트는 `.jsx`, 일반 모듈과 Vite 설정은 `.js`를 사용합니다. React, React DOM, Vite, ESLint와 React 관련 플러그인을 사용하며, 스타일은 기본 CSS, 패키지 매니저는 npm입니다.

2026-12-11 사용자 결정에 따라 JavaScript로 전환했습니다. TypeScript 설정과 `typecheck` 명령은 제거했으며, 추후 필요할 때 TypeScript 도입을 다시 검토합니다. 실제 설치 버전은 `package-lock.json`에 기록됩니다.

라우팅, 상태 관리, 날짜·캘린더, 테스트 프레임워크 등은 해당 기능을 구현할 때 도입 필요성을 검토합니다.

## 프로젝트 문서

- [PROJECT_PLAN.md](./PROJECT_PLAN.md): 요구사항, 우선순위, 개발 단계와 완료 기준
- [AGENT.md](./AGENT.md): 개발 원칙, 코드·검증·변경 관리 규칙
- [PROGRESS.md](./PROGRESS.md): 최신 작업 내용만 간단히 기록; 이전 내용과 검증 항목 없이 커밋마다 갱신
