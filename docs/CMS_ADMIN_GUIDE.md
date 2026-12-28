# Decap CMS 관리자 안내

## 1. 접속과 로그인

운영 관리자 주소는 `https://altibaseunion.github.io/AltibaseUnion/admin/`입니다. GitHub 로그인을 누르고 저장소 쓰기 권한이 있는 GitHub 계정으로 승인합니다. 로그인 전에 아래 OAuth 설정을 완료해야 합니다.

## 2. 공지 작성

`공지사항` → `새 공지`에서 제목, 요약, 게시일, 영문 URL 이름, 태그를 입력합니다. 중요 공지는 `중요 공지`를 켭니다. 새 글은 `초안`이 기본값입니다. URL 이름은 `wage-agreement`처럼 영문 소문자·숫자·하이픈만 사용합니다. 저장 파일은 `YYYY-MM-DD-slug.md` 형식입니다.

## 3. 활동보고 작성

`월별 활동보고` → `새 활동보고`에서 활동 기간, 연도, 월을 함께 입력합니다. `URL 및 파일명`은 `2026-08`처럼 반드시 `YYYY-MM`으로 입력합니다. Decap의 날짜 template tag는 게시일을 기준으로 계산되어 별도 연·월 필드와 어긋날 수 있으므로 사용하지 않습니다.

## 4. 이미지와 첨부파일

대표 이미지와 본문 이미지는 각 컬렉션의 업로드 폴더에 저장됩니다. 공지는 `public/images/uploads/notices/`, 활동보고는 `public/images/uploads/activity-reports/`입니다. 공지 첨부파일은 표시 이름과 파일을 한 쌍으로 추가하며 `public/files/notices/`에 저장됩니다. 이미지 대체텍스트를 비우면 상세 페이지에서 글 제목을 사용합니다.

이미지를 등록한 뒤에는 저장소의 `public/images/` 아래에 파일이 생성되었는지 확인합니다. `content/notices/public/` 또는 `content/activities/public/` 아래에 저장된 이미지는 배포되지 않는 잘못된 위치입니다. `npm run check`와 `npm run build`는 본문·대표 이미지의 실제 파일 존재 여부와 잘못된 업로드 위치를 자동 검사합니다.

### 본문 확장 서식 사용

본문 편집기를 선택하면 기본 도구막대 위에 `확장 서식` 버튼들이 항상 표시됩니다. 작은 아이콘과 한글 이름으로 글자색, 형광펜, 밑줄, 가운데 정렬, 안내 박스, 표, 버튼 링크, 구분선, 접기/펼치기, 본문 이미지, 코드 블록을 바로 선택할 수 있습니다.

- 문장 서식은 먼저 문장을 선택하고 버튼을 누릅니다. 선택하지 않은 경우 적용할 문구를 입력하는 창이 열립니다.
- 글자색은 사전에 정한 8색, 형광펜은 3색만 사용할 수 있습니다.
- 안내 박스·표·버튼 링크 등은 버튼을 누른 뒤 표시되는 입력창을 작성합니다.
- 본문 이미지는 대체 문구를 반드시 입력합니다.
- 미리보기에서 결과를 확인한 다음 저장합니다.

## 5. 초안·검토·게시

1. 글의 `초안`을 켠 채 저장합니다.
2. `워크플로`에서 `초안` → `검토 준비`로 이동합니다.
3. 내용과 미리보기를 검토하고 실제 공개할 때 `초안`을 끕니다.
4. `게시`하면 Decap이 CMS 브랜치와 Pull Request를 squash merge하여 `main`에 반영합니다.
5. `main` push로 기존 GitHub Actions Pages 배포가 시작됩니다.

`draft: true`인 글은 production 목록·상세·홈 최근 소식에서 제외됩니다. 워크플로 상태와 frontmatter의 `초안`은 별도이므로 게시 전에 둘 다 확인하십시오.

## 6. 수정과 삭제

목록에서 기존 게시물을 열어 수정한 뒤 같은 검토·게시 절차를 사용합니다. 기존 글의 URL 이름은 외부 링크를 깨뜨릴 수 있으므로 변경하지 않습니다. 삭제도 Git 커밋으로 반영되며 게시 후 운영 URL에서 사라집니다. 삭제 전에 첨부파일을 다른 글에서 사용 중인지 확인하십시오. CMS에서 글을 삭제해도 공유 업로드 파일은 자동 정리되지 않을 수 있습니다.

## 7. 배포 확인

GitHub 저장소의 `Actions` → `Deploy Astro site to GitHub Pages`에서 build/deploy 성공을 확인한 다음 홈페이지, 공지 목록, 활동보고 목록과 해당 상세 URL을 확인합니다.

## 8. GitHub OAuth App 설정

GitHub `Settings` → `Developer settings` → `OAuth Apps`에서 앱을 만듭니다.

- Homepage URL: `https://altibaseunion.github.io/AltibaseUnion/`
- Authorization callback URL: `https://YOUR_WORKER_DOMAIN/callback`

발급된 Client ID와 Client Secret은 저장소에 넣지 않습니다.

## 9. Cloudflare Worker 설정

`workers/cms-oauth/`는 홈페이지 빌드와 분리된 최소 OAuth proxy 예제입니다. Cloudflare 계정에서 별도로 배포합니다.

```bash
cd workers/cms-oauth
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler deploy
```

필요한 값은 `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `ALLOWED_ORIGIN`입니다. 운영 `ALLOWED_ORIGIN`은 `https://altibaseunion.github.io`입니다. 운영 OAuth Worker 주소는 `https://altibase-union-cms-oauth.altibaseunion.workers.dev`이며 `base_url` 끝에는 `/auth`를 붙이지 않습니다. 로컬 개발은 `.dev.vars.example`을 `.dev.vars`로 복사해 값을 채우며 `.dev.vars`는 Git에서 제외됩니다.

Decap GitHub backend가 요구하는 proxy 경로는 `/auth`와 `/callback`입니다. Worker는 OAuth secret을 Cloudflare secret으로만 읽고 저장소나 브라우저에 노출하지 않습니다.

## 10. 문제 해결

- 로그인 팝업이 멈춤: `base_url` placeholder 교체 여부, OAuth callback URL의 `/callback`, Worker secret과 `ALLOWED_ORIGIN`을 확인합니다.
- `Not Found` 또는 CORS 오류: Worker URL에 경로가 중복되지 않았는지, `auth_endpoint: auth`인지 확인합니다.
- 이미지가 깨짐: frontmatter URL이 `/AltibaseUnion/images/...`인지 확인합니다. `public_folder`에 base를 한 번만 포함합니다.
- 첨부파일이 열리지 않음: 파일이 `public/files/notices/`에 커밋됐고 URL이 `/AltibaseUnion/files/notices/...`인지 확인합니다.
- 게시했는데 글이 안 보임: `draft`가 `false`인지, GitHub Actions가 성공했는지 확인합니다.
- 배포 실패: Actions 빌드 로그와 frontmatter 필수 필드(요약, 날짜, slug, 활동보고 연·월)를 확인합니다.

로컬에서 CMS UI만 확인할 때는 `npx decap-server`와 `local_backend: true`를 별도 임시 설정으로 사용할 수 있지만 운영 `config.yml`에는 인증 우회 설정을 넣지 않습니다.

## 11. 초안과 게시 상태

콘텐츠 공개 여부는 Decap CMS의 편집 워크플로로 관리합니다. 별도의 `초안` 스위치는 관리자 화면에 표시하지 않습니다.

- `준비됨`과 `검토 준비` 상태의 콘텐츠는 CMS 작업 브랜치에만 저장되어 운영 홈페이지에 노출되지 않습니다.
- `게시`를 실행하면 CMS가 frontmatter의 `draft` 값을 자동으로 `false`로 바꾼 뒤 `main`에 반영합니다.
- 기존 콘텐츠에 `draft: true`가 남아 있더라도 다시 게시하면 자동으로 공개 상태로 정리됩니다.

## 외부 링크 공유

운영 PC에서 Start-Share.cmd를 실행합니다. 관리자 오른쪽 아래 **공유자료 관리**를 누르면 로컬 Publisher Lite가 열립니다. 초안 등록 → 미리보기 → 배포 포함 → Cloudflare에 전체 배포 → 링크 복사 순으로 진행합니다. 일반 게시글 첨부 기능을 사용하면 파일이 공개 Git 저장소에 올라가므로 주의하세요. [운영 가이드](SHARING.md)

### 이미지 삭제와 배포 상태

글에서 이미지를 교체하거나 제거한 뒤 배포 완료를 확인하고, 다른 글에서도 사용하지 않는 파일만 미디어에서 삭제합니다. 재게시 시 대표 이미지와 Markdown 이미지가 운영 브랜치 또는 초안 변경 내역에 있는지 검사합니다. GitHub 조회가 실패하면 직접 확인 후 진행할 수 있습니다.

관리자 오른쪽 아래에서 최근 배포 상태를 확인합니다. 일반적으로 2분마다, 게시 직후에는 약 10초마다 확인합니다. 실패 시 링크에서 실패한 단계를 확인하세요. 이미지 누락이면 표시된 경로에 원본을 다시 올리거나 해당 글의 경로를 수정합니다.
