// ============================================================
// 個人密碼庫 - Google Apps Script 後端（僅儲存強加密文字）
// 
// 使用方式：
// 1. 開啟 Google Sheets，建立新試算表，命名為「我的密碼庫」
// 2. 點選「擴充功能」 → 「Apps Script」
// 3. 貼入本程式碼，存檔。
// 4. 右上角「部署」 → 「新增部署作業」 → 類型選「網頁應用程式」
// 5. 權限設定：執行者選「我」，存取權限選「所有人」
// 6. 將產生的 Web App URL 複製到前端系統中。
// ============================================================

const SHEET_NAME = '密碼清單';

function initializeSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  
  // 初始化欄位：這裡不存明文，只存亂碼
  sheet.getRange(1, 1, 1, 3).setValues([['id', 'createdAt', 'encryptedData']]);
  const headerRange = sheet.getRange(1, 1, 1, 3);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#3b82f6');
  headerRange.setFontColor('#ffffff');
  
  sheet.setFrozenRows(1);
  SpreadsheetApp.getUi().alert('安全試算表初始化完成！');
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || '';
  if (action === 'getItems') {
    return jsonResponse(getAllItems());
  }
  return jsonResponse({ error: 'Unknown action' });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const action = body.action;
    
    if (action === 'addItem') {
      const result = addItem(body.encryptedData);
      return jsonResponse(result);
    }
    
    if (action === 'deleteItem') {
      const result = deleteItem(body.id);
      return jsonResponse(result);
    }
    
    return jsonResponse({ error: 'Unknown action' });
  } catch (err) {
    return jsonResponse({ error: err.message });
  }
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

// === 資料庫操作 ===

function getSheet() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
}

function getAllItems() {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];

  const items = [];
  for (let i = 1; i < data.length; i++) {
    items.push({
      id: Number(data[i][0]),
      createdAt: data[i][1],
      encryptedData: data[i][2]
    });
  }
  
  // 依時間新舊排序（新的在前）
  items.sort((a, b) => b.id - a.id);
  return items;
}

function addItem(encryptedData) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(5000);
    const sheet = getSheet();
    const data = sheet.getDataRange().getValues();
    
    // 產生新ID
    let maxId = 0;
    if (data.length > 1) {
      for (let i = 1; i < data.length; i++) {
        const id = Number(data[i][0]);
        if (id > maxId) maxId = id;
      }
    }
    const newId = maxId + 1;
    const now = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy/MM/dd HH:mm:ss");

    sheet.appendRow([newId, now, encryptedData]);
    SpreadsheetApp.flush();
    
    return { success: true, id: newId };
  } catch (err) {
    return { success: false, error: '資料存取失敗，請稍後再試。' };
  } finally {
    lock.releaseLock();
  }
}

function deleteItem(id) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(5000);
    const sheet = getSheet();
    const allData = sheet.getDataRange().getValues();
    
    for (let i = 1; i < allData.length; i++) {
      if (String(allData[i][0]) === String(id)) {
        sheet.deleteRow(i + 1);
        SpreadsheetApp.flush();
        return { success: true };
      }
    }
    return { success: false, error: '找不到指定的紀錄' };
  } catch (err) {
    return { success: false, error: '刪除失敗' };
  } finally {
    lock.releaseLock();
  }
}
