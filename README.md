# 오늘두 (Oneuldo)

**오늘도, 하나씩.**

| 항목 | 내용 |
|---|---|
| 서비스명 | 오늘두 |
| 영문명 | Oneuldo |
| GitHub Repository | [likevanilla/oneuldo](https://github.com/likevanilla/oneuldo) (public) |
| 프로젝트 디렉터리 | `oneuldo` (폴더명 변경 대기) |
| 패키지명 | `oneuldo` |
| 레퍼런스 | Todo Mate |
| 서비스 유형 | 개인 할 일 및 반복 일정 관리 |
| 핵심 가치 | 간결함, 꾸준함, 성취감 |

Todo Mate의 날짜별·카테고리별 관리 방식에서 착안한 개인용 TODO 웹앱입니다. React로 프론트엔드를 먼저 만들고, 이후 필요에 따라 백엔드를 검토합니다.

현재는 개발 환경을 준비하는 단계입니다. 화면은 기존 Vite 스타터이며, TODO 기능과 기본 화면은 다음 작업에서 구현합니다.

현재 로컬 경로는 `C:\project\MyTODO`입니다. Windows에서 폴더를 사용 중인 프로세스 때문에 이름 변경이 차단되었습니다. 해당 폴더를 사용하는 작업창과 터미널을 닫은 뒤, `C:\project`에서 아래 명령을 실행하고 변경된 폴더를 다시 엽니다.

```powershell
Rename-Item -LiteralPath 'C:\project\MyTODO' -NewName 'oneuldo'
```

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

## 기술 구성

JavaScript로 개발합니다. React 컴포넌트는 `.jsx`, 일반 모듈과 Vite 설정은 `.js`를 사용합니다. React, React DOM, Vite, ESLint와 React 관련 플러그인을 사용하며, 스타일은 기본 CSS, 패키지 매니저는 npm입니다.

2026-12-11 사용자 결정에 따라 JavaScript로 전환했습니다. TypeScript 설정과 `typecheck` 명령은 제거했으며, 추후 필요할 때 TypeScript 도입을 다시 검토합니다. 실제 설치 버전은 `package-lock.json`에 기록됩니다.

라우팅, 상태 관리, 날짜·캘린더, 테스트 프레임워크 등은 해당 기능을 구현할 때 도입 필요성을 검토합니다.

## 프로젝트 문서

- [PROJECT_PLAN.md](./PROJECT_PLAN.md): 요구사항, 우선순위, 개발 단계와 완료 기준
- [AGENT.md](./AGENT.md): 개발 원칙, 코드·검증·변경 관리 규칙
- [PROGRESS.md](./PROGRESS.md): 최신 작업 내용만 간단히 기록; 이전 내용과 검증 항목 없이 커밋마다 갱신
