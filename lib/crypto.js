import CryptoJS from 'crypto-js';

// 用密碼將物件加密成字串
export function encryptData(dataObject, masterPassword) {
  try {
    const jsonString = JSON.stringify(dataObject);
    const encrypted = CryptoJS.AES.encrypt(jsonString, masterPassword).toString();
    return encrypted;
  } catch (error) {
    console.error("Encryption failed:", error);
    return null;
  }
}

// 用密碼將字串解密回物件
export function decryptData(encryptedString, masterPassword) {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedString, masterPassword);
    const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
    
    if (!decryptedString) {
      throw new Error("Malforrmed or wrong password");
    }
    
    return JSON.parse(decryptedString);
  } catch (error) {
    // 密碼錯誤或資料損毀時會來到這裡
    return null;
  }
}

// 驗證密碼是否正確的輔助方法 (透過試著解密一個我們已知的測試 token，但這裡我們可以直接試著解密第一筆資料來驗證)
// 為了簡單起見，我們如果解出 null 就代表密碼錯誤
