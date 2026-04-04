'use client';

import { useState, useEffect } from 'react';
import { Lock, Unlock, Plus, Copy, Eye, EyeOff, Trash2, Shield, ArrowLeft } from 'lucide-react';
import { encryptData, decryptData } from '@/lib/crypto';
import { fetchItems, addItem, deleteItem } from '@/lib/api';

const CATEGORIES = ['FB', 'IG', 'Threads(翠)', '銀行帳號', 'Gmail', '蝦皮', '自訂'];

export default function Home() {
  const [masterKey, setMasterKey] = useState('');
  const [isLocked, setIsLocked] = useState(true);
  const [keyInput, setKeyInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // 顯示哪幾筆的密碼 (儲存 id)
  const [revealedIds, setRevealedIds] = useState(new Set());

  // 新增表單狀態
  const [formData, setFormData] = useState({
    category: '',
    customCategory: '',
    account: '',
    password: '',
    note: ''
  });

  const generatePassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";
    let pwd = "";
    for (let i = 0; i < 16; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData(prev => ({ ...prev, password: pwd }));
  };

  const generateAccount = () => {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let acc = "user_";
    for (let i = 0; i < 8; i++) {
      acc += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData(prev => ({ ...prev, account: acc }));
  };

  // 嘗試解鎖
  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    
    setLoading(true);
    setErrorMsg('');
    
    try {
      const rawData = await fetchItems();
      // 如果完全沒資料，我們就直接當作這是他第一次設定的新密碼
      if (rawData.length === 0) {
        setMasterKey(keyInput);
        setIsLocked(false);
        setItems([]);
        return;
      }
      
      // 試著解密第一筆來驗證密碼
      const testItem = rawData[0];
      const decrypted = decryptData(testItem.encryptedData, keyInput);
      
      if (!decrypted || !decrypted.password) {
        throw new Error('主密碼錯誤！解密失敗。');
      }
      
      // 密碼正確，解密所有資料
      const decryptedItems = rawData.map(item => {
        const dec = decryptData(item.encryptedData, keyInput);
        return { ...item, data: dec };
      }).filter(item => item.data !== null);
      
      setItems(decryptedItems);
      setMasterKey(keyInput);
      setIsLocked(false);
      setKeyInput('');
    } catch (err) {
      setErrorMsg(err.message || '解密失敗，請檢查主密碼或連線。');
    } finally {
      setLoading(false);
    }
  };

  const handleLock = () => {
    setMasterKey('');
    setIsLocked(true);
    setItems([]);
    setRevealedIds(new Set());
    setShowAddForm(false);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const actualCategory = formData.category === '自訂' ? formData.customCategory : formData.category;
    
    const payload = {
      category: actualCategory,
      account: formData.account,
      password: formData.password,
      note: formData.note
    };
    
    const encryptedStr = encryptData(payload, masterKey);
    
    const res = await addItem(encryptedStr);
    if (res.success) {
      const newItem = {
        id: res.id,
        createdAt: new Date().toLocaleString(),
        encryptedData: encryptedStr,
        data: payload
      };
      setItems([newItem, ...items]);
      setShowAddForm(false);
      setFormData({ category: '', customCategory: '', account: '', password: '', note: '' });
    } else {
      alert('新增失敗: ' + (res.error || '不明錯誤'));
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!confirm('確定要刪除這筆紀錄嗎？不可還原。')) return;
    
    setLoading(true);
    const res = await deleteItem(id);
    if (res.success) {
      setItems(items.filter(item => item.id !== id));
    } else {
      alert('刪除失敗');
    }
    setLoading(false);
  };

  const toggleReveal = (id) => {
    const newRev = new Set(revealedIds);
    if (newRev.has(id)) newRev.delete(id);
    else newRev.add(id);
    setRevealedIds(newRev);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('已複製到剪貼簿！');
  };

  if (isLocked) {
    return (
      <div className="container">
        <div className="lock-screen card animate-fade-in">
          <div className="lock-icon">
            <Lock size={32} />
          </div>
          <h1 style={{ color: 'var(--text-primary)' }}>My Vault</h1>
          <p style={{color: 'var(--text-secondary)', marginBottom: '2rem'}}>
            所有的資料都在你的瀏覽器端加密，如果你忘記主密碼，資料將無法還原。
          </p>
          
          {errorMsg && <div className="text-error">{errorMsg}</div>}
          
          <form onSubmit={handleUnlock}>
            <div className="form-group">
              <input
                type="password"
                placeholder="請輸入主密碼"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                required
                autoFocus
                style={{ textAlign: 'center' }}
              />
            </div>
            <button type="submit" disabled={loading}>
              {loading ? '加解密中...' : '解鎖保險箱'} <Unlock size={18} />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="container animate-fade-in">
      <div className="dashboard-header">
        <div>
          <h1 style={{display:'flex', alignItems:'center', gap:'8px'}}>
            <Shield color="var(--accent-color)" /> My Vault
          </h1>
          <div style={{fontSize:'0.875rem', color:'var(--text-secondary)'}}>
            由客戶端 AES-256 加密保護
          </div>
        </div>
        <button className="secondary" style={{width: 'auto'}} onClick={handleLock}>上鎖 <Lock size={16}/></button>
      </div>

      {!showAddForm ? (
        <>
          <button onClick={() => setShowAddForm(true)} style={{marginBottom: '2rem', width:'auto', padding:'0.75rem 1.5rem'}}>
            <Plus size={20} /> 新增帳號密碼
          </button>

          {items.length === 0 ? (
            <div className="card" style={{textAlign: 'center', color: 'var(--text-secondary)'}}>
              目前沒有任何紀錄，點擊上方按鈕建立你的第一筆帳號。
            </div>
          ) : (
            <div className="item-list">
              {items.map(item => {
                const isRevealed = revealedIds.has(item.id);
                return (
                  <div key={item.id} className="item-card">
                    <div className="item-header">
                      <div>
                        <div className="item-category">{item.data.category}</div>
                        <h3 className="item-title">{item.data.account}</h3>
                      </div>
                      <div className="item-date">{item.createdAt}</div>
                    </div>
                    
                    <div className="item-details">
                      <div className="detail-row">
                        <div className="detail-label">密碼</div>
                        <div className="detail-value">
                          {isRevealed ? item.data.password : '••••••••••••'}
                        </div>
                        <div className="detail-actions">
                          <button className="icon-btn" onClick={() => toggleReveal(item.id)} title="切換顯示">
                            {isRevealed ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                          <button className="icon-btn" onClick={() => copyToClipboard(item.data.password)} title="複製密碼">
                            <Copy size={18} />
                          </button>
                        </div>
                      </div>
                      
                      {item.data.note && (
                        <div className="detail-row" style={{marginTop: '0.5rem', borderTop: '1px solid rgba(0,0,0,0.05)', paddingTop: '0.5rem'}}>
                          <div className="detail-label">備註</div>
                          <div className="detail-value" style={{color: 'var(--text-secondary)'}}>{item.data.note}</div>
                        </div>
                      )}
                    </div>
                    
                    <div style={{textAlign: 'right'}}>
                      <button className="secondary" style={{width: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)', border:'none'}} onClick={() => handleDelete(item.id)}>
                        <Trash2 size={14} style={{marginRight: '4px'}}/> 刪除
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="card">
          <div style={{display: 'flex', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem'}}>
            <button className="icon-btn" style={{padding: '0.5rem'}} onClick={() => setShowAddForm(false)}>
              <ArrowLeft size={20} />
            </button>
            <h2 style={{margin: 0}}>新增紀錄</h2>
          </div>
          
          <form onSubmit={handleAddSubmit}>
            <div className="form-group">
              <label>服務類別</label>
              <select 
                value={formData.category} 
                onChange={(e) => setFormData({...formData, category: e.target.value})}
                required
              >
                <option value="">請選擇</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            
            {formData.category === '自訂' && (
              <div className="form-group animate-fade-in">
                <label>自訂類別名稱</label>
                <input 
                  type="text" 
                  value={formData.customCategory}
                  onChange={(e) => setFormData({...formData, customCategory: e.target.value})}
                  required
                />
              </div>
            )}
            
            <div className="form-group">
              <div className="flex-between">
                <label>帳號 / 信箱 / 使用者名稱</label>
                <button type="button" className="text-btn" onClick={generateAccount}>隨機帳號</button>
              </div>
              <input 
                type="text" 
                value={formData.account}
                onChange={(e) => setFormData({...formData, account: e.target.value})}
                required
              />
            </div>
            
            <div className="form-group">
              <div className="flex-between">
                <label>密碼</label>
                <button type="button" className="text-btn" onClick={generatePassword}>產生強密碼</button>
              </div>
              <input 
                type="text" 
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
              />
            </div>
            
            <div className="form-group">
              <label>備註 (選填)</label>
              <textarea 
                value={formData.note}
                onChange={(e) => setFormData({...formData, note: e.target.value})}
                rows={3}
                placeholder="例如：提款卡密碼、申辦日期..."
              />
            </div>
            
            <button type="submit" disabled={loading} style={{ marginTop: '1rem' }}>
              {loading ? '加解密中...' : '加密並儲存'} <Shield size={18} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
