// גשר בין עמוד המסלול לגיליון. מדביקים בגיליון: תוספים > Apps Script
const TAB = 'מסלול';

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  const sh = SpreadsheetApp.getActive().getSheetByName(TAB);
  if (!sh) return out_({ error: 'no tab' });
  return out_({ values: sh.getDataRange().getDisplayValues() });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const rows = JSON.parse(e.postData.contents).rows;
    const sh = SpreadsheetApp.getActive().getSheetByName(TAB);
    if (!sh) return out_({ error: 'no tab' });
    const last = Math.max(sh.getLastRow(), 1);
    if (last > 1) sh.getRange(2, 1, last - 1, 11).clearContent();
    if (rows.length) sh.getRange(2, 1, rows.length, 11).setValues(rows);
    return out_({ ok: true });
  } catch (err) {
    return out_({ error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
