// 您部署後的 Google Apps Script 的網址
// ※ 請將此處替換為你實際的 URL，或使用環境變數
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://script.google.com/macros/s/YOUR_URL_HERE/exec';

// 取得所有加密資料
export async function fetchItems() {
  if (!API_URL || API_URL.includes('YOUR_URL_HERE')) {
    return []; // 如果還沒設定網址，先回傳空陣列以免壞掉
  }
  
  try {
    const res = await fetch(`${API_URL}?action=getItems`, { cache: 'no-store' });
    const data = await res.json();
    return data;
  } catch (err) {
    console.error('Fetch error:', err);
    return [];
  }
}

// 新增加密資料
export async function addItem(encryptedData) {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8', 
        // 註：Google Apps Script POST 建議用 text/plain
      },
      body: JSON.stringify({
        action: 'addItem',
        encryptedData: encryptedData 
      }),
    });
    return await res.json();
  } catch (err) {
    console.error('Add error:', err);
    return { success: false, error: err.message };
  }
}

// 刪除資料
export async function deleteItem(id) {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'deleteItem',
        id: id
      }),
    });
    return await res.json();
  } catch (err) {
    console.error('Delete error:', err);
    return { success: false, error: err.message };
  }
}
