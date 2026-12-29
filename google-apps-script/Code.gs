/**
 * 다이소 안전보건교육일지 - 구글시트/드라이브 연동용 Apps Script
 *
 * 설치 방법 (드라이브 폴더를 직접 만들 필요 없음 - 자동 생성됩니다)
 * 1) 저장용 구글시트를 새로 만듭니다 (아무 이름이나 가능).
 * 2) 상단 메뉴 [확장 프로그램] > [Apps Script] 클릭.
 * 3) 기본 생성된 코드를 모두 지우고 이 파일 내용을 전부 붙여넣습니다.
 * 4) 상단 [배포] > [새 배포] > 유형: 웹 앱
 *    - 실행할 사용자: 나
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 *    를 선택하고 배포합니다.
 * 5) 배포 후 나오는 "웹 앱 URL"을 복사해서, Next.js 프로젝트의 .env.local 파일에
 *    GOOGLE_SCRIPT_URL=복사한주소 로 넣어주세요.
 *
 * 첫 전송이 들어오면 "내 드라이브"(My Drive) 최상위에 ROOT_FOLDER_NAME 이름의
 * 폴더가 자동으로 만들어지고, 그 안에 월별/매장명별 하위 폴더가 자동 생성됩니다.
 */

const ROOT_FOLDER_NAME = '교육일지_첨부파일';
const SHEET_NAME = '교육일지';

function getRootStorageFolder() {
  const root = DriveApp.getRootFolder();
  const it = root.getFoldersByName(ROOT_FOLDER_NAME);
  return it.hasNext() ? it.next() : root.createFolder(ROOT_FOLDER_NAME);
}

function doPost(e) {
  try {
    const raw = e.postData.contents.replace(/^\uFEFF/, ''); // 일부 클라이언트가 보내는 BOM 제거
    const data = JSON.parse(raw);
    if (data.action === 'delete') {
      return respond(deleteRow(data.id));
    }
    return respond(createRow(data));
  } catch (err) {
    return respond({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  try {
    const action = (e.parameter && e.parameter.action) || 'list';
    if (action === 'get') {
      return respond({ ok: true, row: findRowObject(e.parameter.id) });
    }
    const rows = listRowObjects(e.parameter.yearMonth, e.parameter.storeName);
    return respond({ ok: true, rows: rows });
  } catch (err) {
    return respond({ ok: false, error: String(err) });
  }
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      'createdAt', 'id', 'storeName', 'eduDate', 'timeSlot',
      'attendeeCount', 'instructorName', 'signatureUrl', 'photoUrls', 'pdfUrl'
    ]);
  }
  // eduDate/timeSlot 컬럼이 구글시트에 의해 날짜/시간으로 자동 변환되는 것을 방지
  sheet.getRange('D2:E').setNumberFormat('@');
  return sheet;
}

function createRow(data) {
  const sheet = getSheet();
  const rootFolder = getRootStorageFolder();
  const monthFolder = getOrCreateFolder(rootFolder, data.eduDate.slice(0, 7));
  const storeFolder = getOrCreateFolder(monthFolder, data.storeName);

  let signatureUrl = '';
  if (data.supervisorSignatureBase64) {
    signatureUrl = uploadPublic(storeFolder, data.supervisorSignatureBase64, data.id + '_서명.png');
  }

  const photoUrls = [];
  (data.photos || []).forEach(function (p) {
    photoUrls.push(uploadPublic(storeFolder, p.base64, data.id + '_' + p.filename));
  });

  let pdfUrl = '';
  if (data.pdfBase64) {
    pdfUrl = uploadPublic(storeFolder, data.pdfBase64, data.id + '_교육일지.pdf');
  }

  const createdAt = data.createdAt || new Date().toISOString();
  sheet.appendRow([
    createdAt, data.id, data.storeName, data.eduDate, data.timeSlot,
    data.attendeeCount, data.instructorName, signatureUrl, photoUrls.join(','), pdfUrl
  ]);

  return {
    ok: true,
    row: {
      id: data.id,
      storeName: data.storeName,
      eduDate: data.eduDate,
      timeSlot: data.timeSlot,
      attendeeCount: data.attendeeCount,
      instructorName: data.instructorName,
      signatureUrl: signatureUrl,
      photoUrls: photoUrls,
      pdfUrl: pdfUrl,
      createdAt: createdAt
    }
  };
}

function deleteRow(id) {
  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][1]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { ok: true };
    }
  }
  return { ok: false, error: '해당 ID를 찾을 수 없습니다.' };
}

function listRowObjects(yearMonth, storeName) {
  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  const result = [];
  for (let i = 1; i < values.length; i++) {
    const r = rowToObject(values[i]);
    if (yearMonth && r.eduDate.slice(0, 7) !== yearMonth) continue;
    if (storeName && r.storeName.indexOf(storeName) === -1) continue;
    result.push(r);
  }
  return result;
}

function findRowObject(id) {
  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][1]) === String(id)) return rowToObject(values[i]);
  }
  return null;
}

function rowToObject(r) {
  return {
    createdAt: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
    id: String(r[1]),
    storeName: String(r[2]),
    eduDate: String(r[3]),
    timeSlot: String(r[4]),
    attendeeCount: Number(r[5]),
    instructorName: String(r[6]),
    signatureUrl: String(r[7]),
    photoUrls: r[8] ? String(r[8]).split(',').filter(Boolean) : [],
    pdfUrl: r[9] ? String(r[9]) : ''
  };
}

function getOrCreateFolder(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function uploadPublic(folder, dataUrl, filename) {
  const m = /^data:(.*?);base64,(.*)$/.exec(dataUrl);
  const mime = m ? m[1] : 'application/octet-stream';
  const base64 = m ? m[2] : dataUrl;
  const blob = Utilities.newBlob(Utilities.base64Decode(base64), mime, filename);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/uc?export=view&id=' + file.getId();
}

function respond(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
