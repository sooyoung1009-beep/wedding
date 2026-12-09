/**
 * 영우 ♥ 수영 결혼식 — 게스트 스냅 업로드 (Google Apps Script 웹 앱)
 *
 * - 하객은 로그인 없이 사진·영상을 올려요. 파일은 FOLDER_ID 폴더에 저장돼요.
 * - 이름/별명은 갤러리에 보이고, 전화번호는 "비공개 기록 시트"에만 저장돼요.
 * - 큰 파일은 8MB씩 나눠서 이 스크립트가 드라이브에 대신 올려요.
 *   (하객 브라우저에는 구글 계정 권한이 전달되지 않아요.)
 */

const CONFIG = {
  FOLDER_ID: '1wi6krgqF5Ag2TskHvuMFlQld4F7tfC_R',      // 결혼식 사진 업로드 폴더
  START: new Date('2027-02-14T12:30:00+09:00'),         // 업로드 시작
  END:   new Date('2027-02-28T23:59:59+09:00'),         // 업로드 마감
  TEST_MODE: false,          // true로 바꾸면 기간과 상관없이 업로드돼요 (미리 시험할 때만)
  MAX_BYTES: 2 * 1024 * 1024 * 1024,                    // 파일 하나 최대 2GB
  TITLE: '영우 & 수영 결혼식'
};

/* ---------- 페이지 ---------- */
function doGet() {
  const t = HtmlService.createTemplateFromFile('Index');
  t.title = CONFIG.TITLE;
  return t.evaluate()
    .setTitle(CONFIG.TITLE + ' 게스트 스냅')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ---------- 상태 ---------- */
function getState() {
  const now = Date.now();
  let phase = 'open';
  if (!CONFIG.TEST_MODE) {
    if (now < CONFIG.START.getTime()) phase = 'before';
    else if (now > CONFIG.END.getTime()) phase = 'after';
  }
  return { phase: phase, now: now, start: CONFIG.START.getTime(), end: CONFIG.END.getTime(), maxBytes: CONFIG.MAX_BYTES };
}

function assertOpen_() {
  if (getState().phase !== 'open') throw new Error('지금은 업로드 기간이 아니에요.');
}

/* ---------- 업로드 ---------- */
// 1) 업로드 시작: 드라이브에 '이어 올리기' 세션을 만들고 uploadId를 돌려줘요.
function startUpload(info) {
  assertOpen_();
  const name = clean_(info.name, 20);
  const phone = String(info.phone || '').replace(/[^0-9]/g, '');
  const mime = String(info.mimeType || '');
  const size = Number(info.size);
  if (!name) throw new Error('이름 또는 별명을 적어 주세요.');
  if (!/^01[016789][0-9]{7,8}$/.test(phone)) throw new Error('전화번호를 확인해 주세요. 예) 010-1234-5678');
  if (!/^(image|video)\//.test(mime)) throw new Error('사진이나 영상만 올릴 수 있어요.');
  if (!(size > 0) || size > CONFIG.MAX_BYTES) throw new Error('파일이 너무 커요. (최대 2GB)');

  const stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'MMdd-HHmmss');
  const ext = (String(info.fileName || '').match(/\.[A-Za-z0-9]{1,5}$/) || [''])[0];
  const fileName = stamp + '_' + name + ext;

  const res = UrlFetchApp.fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
      method: 'post',
      contentType: 'application/json; charset=UTF-8',
      headers: {
        Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
        'X-Upload-Content-Type': mime,
        'X-Upload-Content-Length': String(size)
      },
      payload: JSON.stringify({ name: fileName, parents: [CONFIG.FOLDER_ID], description: 'by ' + name }),
      muteHttpExceptions: true
    });
  if (res.getResponseCode() !== 200) throw new Error('업로드를 시작하지 못했어요. 잠시 후 다시 시도해 주세요.');
  const h = res.getAllHeaders();
  const url = h['Location'] || h['location'];

  const id = Utilities.getUuid();
  CacheService.getScriptCache().put('up_' + id, JSON.stringify({ url: url, mime: mime, size: size, name: name, phone: phone, fileName: fileName }), 21600);
  return { uploadId: id };
}

// 2) 조각 올리기: base64 조각을 받아 드라이브로 넘겨요. 마지막 조각이면 파일 정보를 돌려줘요.
function uploadChunk(uploadId, b64, start) {
  const raw = CacheService.getScriptCache().get('up_' + uploadId);
  if (!raw) throw new Error('업로드 시간이 초과됐어요. 다시 올려 주세요.');
  const s = JSON.parse(raw);
  const bytes = Utilities.base64Decode(b64);
  const end = start + bytes.length - 1;

  const res = UrlFetchApp.fetch(s.url, {
    method: 'put',
    contentType: s.mime,
    headers: { 'Content-Range': 'bytes ' + start + '-' + end + '/' + s.size },
    payload: bytes,
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code === 308) return { done: false, next: end + 1 };
  if (code === 200 || code === 201) {
    const fileId = JSON.parse(res.getContentText()).id;
    finish_(fileId, s);
    CacheService.getScriptCache().remove('up_' + uploadId);
    return { done: true, fileId: fileId };
  }
  throw new Error('업로드 중 문제가 생겼어요. (' + code + ')');
}

function finish_(fileId, s) {
  // 갤러리에서 보이도록 '링크가 있는 사람은 보기' 권한
  try { DriveApp.getFileById(fileId).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  // 비공개 기록 시트에 저장 (전화번호는 여기에만)
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    log_().appendRow([new Date(), s.name, "'" + formatPhone_(s.phone), s.fileName, s.mime, Math.round(s.size / 1024 / 1024 * 10) / 10, 'https://drive.google.com/file/d/' + fileId + '/view']);
  } finally { lock.releaseLock(); }
  CacheService.getScriptCache().remove('gallery');
}

/* ---------- 갤러리 ---------- */
function getGallery() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('gallery');
  if (hit) return JSON.parse(hit);
  const it = DriveApp.getFolderById(CONFIG.FOLDER_ID).getFiles();
  const items = [];
  while (it.hasNext()) {
    const f = it.next();
    const mime = f.getMimeType();
    if (!/^(image|video)\//.test(mime)) continue;
    items.push({ id: f.getId(), video: mime.indexOf('video/') === 0, by: String(f.getDescription() || '').replace(/^by /, ''), t: f.getDateCreated().getTime() });
  }
  items.sort((a, b) => b.t - a.t);
  const out = items.slice(0, 500);
  cache.put('gallery', JSON.stringify(out), 60);
  return out;
}

/* ---------- 도우미 ---------- */
function clean_(v, n) { return String(v || '').replace(/[\\/:*?"<>|\n\r\t]/g, ' ').trim().slice(0, n); }
function formatPhone_(p) { return p.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3'); }

function log_() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('LOG_SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (e) {} }
  const ss = SpreadsheetApp.create('결혼식 게스트 스냅 기록 (비공개)');
  const sh = ss.getSheets()[0];
  sh.appendRow(['올린 시간', '이름/별명', '전화번호', '파일 이름', '종류', '크기(MB)', '파일 링크']);
  sh.setFrozenRows(1);
  props.setProperty('LOG_SHEET_ID', ss.getId());
  return sh;
}

/* 처음 한 번 실행: 권한 승인 + 기록 시트 만들기 */
function setup() {
  const sh = log_();
  DriveApp.getFolderById(CONFIG.FOLDER_ID).getName();
  Logger.log('준비 완료! 기록 시트: ' + sh.getParent().getUrl());
}
