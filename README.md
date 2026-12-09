# 김영우 ♥ 박수영 모바일 청첩장

GitHub Pages(사이트 공개)와 Firebase(방명록 저장)로 움직이는 모바일 청첩장이에요.

| 파일 | 하는 일 |
| --- | --- |
| `index.html` | 청첩장 본문 (하객이 보는 페이지) |
| `admin.html` | 방명록 관리 페이지 (관리자만 삭제 가능) |
| `firebase-config.js` | Firebase 연결 정보 — **직접 채워야 해요** |
| `firestore.rules` | 방명록 보안 규칙 — Firebase 콘솔에 붙여넣어요 |
| `img/`, `audio/` | 사진과 배경음악 |
| `apps-script/` | 게스트 스냅 업로드 페이지 (구글 앱스 스크립트) — 8단계 |

전체 흐름: **Firebase 준비(1~4단계) → GitHub에 올리기(5단계) → 승인 도메인 추가(6단계) → 확인(7단계)**

---

## 1. Firebase 프로젝트 만들기

1. https://console.firebase.google.com 에 관리자 구글 계정(duddn2104@gmail.com)으로 로그인
2. **프로젝트 추가** → 이름 예: `wedding-youngwoo-suyoung`
3. Google 애널리틱스는 **사용 안 함**으로 두고 만들기
4. 요금제는 기본값인 **Spark(무료)** 그대로 두면 돼요. 결제 정보는 넣지 않아요.

## 2. 웹 앱 등록하고 설정값 복사

1. 프로젝트 홈에서 **`</>` (웹)** 아이콘 클릭
2. 앱 닉네임 예: `invitation` → **Firebase Hosting은 체크하지 않아요** → 앱 등록
3. 화면에 나오는 `const firebaseConfig = { ... }` 안의 값 6개를 복사해서
   `firebase-config.js`의 같은 이름 칸에 붙여넣어요.

```js
export const firebaseConfig = {
  apiKey: "AIza....",
  authDomain: "wedding-xxxx.firebaseapp.com",
  projectId: "wedding-xxxx",
  storageBucket: "wedding-xxxx.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
```

> apiKey가 공개돼도 괜찮아요. Firebase 웹 설정값은 원래 공개되는 값이고, 데이터는 3단계의 보안 규칙이 지켜요.

## 3. Firestore(방명록 저장소) 만들기 + 보안 규칙

1. 왼쪽 메뉴 **빌드 → Firestore Database → 데이터베이스 만들기**
2. 위치: **asia-northeast3 (서울)** — 한 번 정하면 못 바꿔요
3. **프로덕션 모드**로 시작
4. 만들어지면 위쪽 **규칙** 탭 → 내용을 전부 지우고 `firestore.rules` 파일 내용을 붙여넣기 → **게시**

신부 계정도 관리자로 넣고 싶으면 `firestore.rules`의 이메일 목록에 추가하고 다시 게시하면 돼요.

```
'duddn2104@gmail.com', '신부이메일@gmail.com'
```

## 4. 관리자 로그인(구글) 켜기

1. 왼쪽 메뉴 **빌드 → Authentication → 시작하기**
2. **로그인 방법** 탭 → **Google** → 사용 설정 → 지원 이메일 선택 → 저장

## 5. GitHub에 올리고 사이트 공개하기 (GitHub Pages)

커밋해 보신 것과 같은 방식이에요. 저장소에 파일을 올리면 GitHub이 그 파일을 웹사이트로 보여줘요.

1. GitHub에서 **New repository** → 이름 예: `wedding` → **Public** → Create
   (무료 계정의 GitHub Pages는 공개 저장소에서만 돼요. 저장소 안의 사진도 누구나 볼 수 있다는 점은 알아 두세요.)
2. **Add file → Upload files** → 이 폴더 안의 파일과 폴더(`index.html`, `admin.html`, `firebase-config.js`, `firestore.rules`, `img`, `audio`)를 통째로 끌어다 놓기 → **Commit changes**
   - git을 쓴다면: `git add . && git commit -m "청첩장" && git push`
3. 저장소 **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main` / `/(root)` → Save
4. 1~2분 뒤 주소가 생겨요: `https://아이디.github.io/wedding/`
5. `index.html`의 `CONFIG` 안 `url: ""`에 이 주소를 넣고 다시 커밋하면 "청첩장 주소 복사하기" 버튼이 이 주소를 복사해요.

## 6. 승인된 도메인 추가 (관리자 로그인용)

Firebase **Authentication → 설정 → 승인된 도메인 → 도메인 추가** → `아이디.github.io` 입력
(이걸 안 하면 admin.html에서 구글 로그인이 막혀요.)

## 7. 확인하기

1. `https://아이디.github.io/wedding/` 접속 → 방명록 **메세지 남기기**로 테스트 글 작성 → 목록에 바로 뜨는지 확인
2. `https://아이디.github.io/wedding/admin.html` 접속 → 구글 로그인 → 테스트 글 **삭제** → 청첩장에서도 사라지는지 확인
3. 관리자가 아닌 계정으로 로그인하면 삭제가 거절되는 것도 확인해 보세요.

---

## 알아 두면 좋은 것

- **무료 한도:** Spark 플랜은 Firestore 읽기 하루 5만 건, 쓰기 2만 건까지 무료예요. 넘으면 그날만 멈추고 요금은 나오지 않아요. 청첩장 방명록이면 넉넉해요.
- **글자 수:** 이름 20자, 메시지 300자까지. 같은 브라우저에서는 30초에 한 번만 남길 수 있어요.
- **수정:** 하객은 글을 고칠 수 없어요. 잘못 쓴 글은 관리자가 지워 주세요.
- **내 컴퓨터에서 미리 보기:** `index.html`을 더블클릭하면 방명록이 동작하지 않아요(모듈 스크립트 때문). 폴더에서 `python -m http.server`를 실행하고 `http://localhost:8000`으로 열면 돼요. 이때는 승인된 도메인에 `localhost`가 기본으로 들어 있어요.

---

## 8. 게스트 스냅 업로드 페이지 (구글 앱스 스크립트)

하객이 **로그인 없이** 사진·영상을 올리고, 다른 하객 사진도 모아 볼 수 있는 페이지예요.
파일은 구글 드라이브의 `결혼식 사진 업로드` 폴더에 쌓이고, 이름·전화번호는 **비공개 구글 시트**에 기록돼요.

| 파일 | 하는 일 |
| --- | --- |
| `apps-script/Code.gs` | 서버 코드 (업로드 받기, 기간 확인, 기록, 갤러리 목록) |
| `apps-script/Index.html` | 하객이 보는 업로드 페이지 |
| `apps-script/appsscript.json` | 권한·시간대 설정 |

### 8-1. 프로젝트 만들기
1. https://script.google.com 에 관리자 계정으로 로그인 → **새 프로젝트**
2. 프로젝트 이름: `결혼식 게스트 스냅`
3. 왼쪽 **⚙ 프로젝트 설정** → **"appsscript.json" 매니페스트 파일을 편집기에 표시** 체크
4. 편집기에서
   - `Code.gs` 내용을 지우고 → `apps-script/Code.gs` 내용 붙여넣기
   - `appsscript.json` 내용을 지우고 → `apps-script/appsscript.json` 내용 붙여넣기
   - **+ → HTML** → 이름을 `Index`로 → `apps-script/Index.html` 내용 붙여넣기
5. 💾 저장

### 8-2. 처음 한 번 권한 승인
1. 위쪽 함수 선택에서 `setup` 고르고 **▶ 실행**
2. "승인 필요" → 계정 선택 → **고급 → (안전하지 않은 페이지로) 이동** → 허용
   (내가 만든 스크립트라 구글 검토를 안 받아서 나오는 경고예요.)
3. 실행 로그에 "준비 완료! 기록 시트: …" 가 나오면 성공. 드라이브에 **`결혼식 게스트 스냅 기록 (비공개)`** 시트가 생겨요.

### 8-3. 웹 앱으로 배포
1. 오른쪽 위 **배포 → 새 배포** → 유형 ⚙ **웹 앱**
2. 다음 사용자 인증 정보로 실행: **나**
3. 액세스 권한이 있는 사용자: **모든 사용자**
4. **배포** → 나오는 **웹 앱 URL**(`https://script.google.com/macros/s/…/exec`) 복사
5. `index.html`의 `CONFIG` 안 `snap:` 값을 이 주소로 바꾸고 GitHub에 다시 커밋

### 8-4. 미리 시험하기
1. `Code.gs`의 `TEST_MODE: false` → `true` 로 바꾸고 저장
2. **배포 → 배포 관리 → ✏ 수정 → 버전: 새 버전 → 배포** (코드를 바꾸면 항상 이렇게 새 버전으로 배포해야 반영돼요. URL은 그대로예요.)
3. 웹 앱 주소에서 사진 1장, **긴 영상(100MB 이상) 1개**를 올려 보기 → 드라이브 폴더와 기록 시트, '다른 하객들이 올린 사진 보기' 확인
4. 시험이 끝나면 테스트 파일과 시트 행을 지우고, `TEST_MODE: false`로 돌린 뒤 다시 새 버전으로 배포

### 8-5. 폴더 공유 설정 되돌리기 (중요)
지금 폴더가 **링크가 있는 모든 사용자 → 편집자**라서 누구나 다른 사람 파일을 지울 수 있어요.
이제 업로드는 스크립트가 대신 하니까, 폴더 공유를 **제한됨**으로 바꿔 주세요.
(올라온 파일은 스크립트가 하나씩 '링크가 있는 사람은 보기'로 열어 두어서 갤러리에는 그대로 보여요.)

### 알아 두기
- **업로드 기간:** 2027년 2월 14일 12:30 ~ 2월 28일 23:59. `Code.gs`의 `START`, `END`에서 바꿀 수 있어요.
- **전화번호:** 기록 시트에만 저장되고 갤러리·파일 이름에는 들어가지 않아요. 경품 전달이 끝나면 시트의 전화번호 열을 지워 주세요.
- **파일 크기:** 파일 하나 최대 2GB. 8MB씩 나눠서 올라가요.
- **저장 공간:** 영우 님 구글 드라이브 용량(무료 15GB)을 써요. 영상이 많을 것 같으면 남은 용량을 확인해 두세요.
- **갤러리:** 페이지 주소를 아는 사람은 누구나 볼 수 있어요. 지우고 싶은 사진은 드라이브 폴더에서 삭제하면 1분 안에 갤러리에서도 사라져요.
