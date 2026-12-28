import React, { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';

const INITIAL_MEDICINES = [
  { id: 1, name: 'Paracetamol 500mg', category: 'Painkiller', price: 2.0, stock: 100, expiry: '31-Dec-2027' },
  { id: 2, name: 'Napa Extend 665mg', category: 'Painkiller', price: 3.0, stock: 144, expiry: '15-Jun-2028' },
  { id: 3, name: 'Ibuprofen 400mg', category: 'Painkiller', price: 5.0, stock: 81, expiry: '20-May-2026' },
  { id: 4, name: 'Omeprazole 20mg', category: 'Gastric', price: 4.0, stock: 200, expiry: '31-Oct-2028' },
  { id: 5, name: 'Amoxicillin 500mg', category: 'Antibiotic', price: 8.0, stock: 100, expiry: '31-Oct-2026' }
];

const MONTHS = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11
};

function parseExpiryDate(expiryStr) {
  if (!expiryStr) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(expiryStr)) {
    const [y, m, d] = expiryStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const match = expiryStr.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  if (match) {
    const day = Number(match[1]);
    const month = MONTHS[match[2]];
    const year = Number(match[3]);
    if (month !== undefined) return new Date(year, month, day);
  }
  const fallback = new Date(expiryStr);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export default function DemoPage({ onExitDemo }) {
  const [medicines, setMedicines] = useState(INITIAL_MEDICINES);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [activeTab, setActiveTab] = useState('inventory');
  const [showScanner, setShowScanner] = useState(false);
  const [scannedResult, setScannedResult] = useState('');

  const [cart, setCart] = useState([]);
  const [showCartModal, setShowCartModal] = useState(false);
  const [salesLogs, setSalesLogs] = useState([]);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Painkiller');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [expiry, setExpiry] = useState('');

  const [pharmacyName, setPharmacyName] = useState('ডেমো ফার্মা ইনভেন্টরি');
  const [adminLog, setAdminLog] = useState([
    { id: 'init-1', text: '[2026-12-24 10:00] ডেমো ইনভেন্টরি লোড হয়েছে।' },
    { id: 'init-2', text: '[2026-12-24 10:05] স্টকে পরিবর্তন আনা হয়েছে।' }
  ]);

  const appendAdminLog = (message) => {
    setAdminLog(prev => [
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text: `[${new Date().toLocaleTimeString()}] ${message}` },
      ...prev
    ]);
  };

  useEffect(() => {
    let scanner;
    if (showScanner) {
      scanner = new Html5QrcodeScanner('reader', { fps: 10, qrbox: 250 });
      scanner.render(
        (decodedText) => {
          setScannedResult(decodedText);
          handleBarcodeScan(decodedText);
          setShowScanner(false);
          scanner.clear().catch(console.error);
        },
        () => {}
      );
    }
    return () => {
      if (scanner) {
        scanner.clear().catch(console.error);
      }
    };
  }, [showScanner]);

  const handleBarcodeScan = (code) => {
    let matchedName = 'অজ্ঞাত ঔষধ';
    if (code.includes('Paracetamol') || code === '1') matchedName = 'Paracetamol 500mg';
    else if (code.includes('Napa') || code === '2') matchedName = 'Napa Extend 665mg';

    setMedicines(prev =>
      prev.map(med =>
        med.name === matchedName || med.id.toString() === code
          ? { ...med, stock: med.stock + 1 }
          : med
      )
    );
    appendAdminLog(`বারকোড স্ক্যান করে স্টক বাড়ানো হয়েছে: ${matchedName}`);
  };

  const handleAddToCart = (med) => {
    if (med.stock <= 0) {
      alert('এই ওষুধটি স্টকে নেই!');
      return;
    }

    setCart(prevCart => {
      const existing = prevCart.find(item => item.id === med.id);
      if (existing) {
        if (existing.qty >= med.stock) {
          alert('স্টকের চেয়ে বেশি পরিমাণ যোগ করা যাবে না!');
          return prevCart;
        }
        return prevCart.map(item =>
          item.id === med.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prevCart, { id: med.id, name: med.name, price: med.price, qty: 1, maxStock: med.stock }];
    });
  };

  const handleUpdateCartQty = (id, delta) => {
    setCart(prevCart =>
      prevCart
        .map(item => {
          if (item.id !== id) return item;
          const nextQty = item.qty + delta;
          if (nextQty > item.maxStock) return item;
          return { ...item, qty: nextQty };
        })
        .filter(item => item.qty > 0)
    );
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;

    setMedicines(prevMeds =>
      prevMeds.map(med => {
        const cartItem = cart.find(item => item.id === med.id);
        if (!cartItem) return med;
        const remainingStock = med.stock - cartItem.qty;
        return { ...med, stock: remainingStock > 0 ? remainingStock : 0 };
      })
    );

    const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const now = new Date().toLocaleString('en-GB', { hour12: false });
    const summaryItems = cart.map(i => `${i.name} (${i.qty})`).join(', ');

    setSalesLogs(prev => [
      { id: Date.now(), time: now, total: totalAmount, items: summaryItems },
      ...prev
    ]);

    alert(`ডেমো বিল সম্পন্ন হয়েছে! মোট বিল: ৳${totalAmount.toFixed(2)}`);
    setCart([]);
    setShowCartModal(false);
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartTotalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const handleAdd = (e) => {
    e.preventDefault();
    const parsedPrice = parseFloat(price);
    const parsedStock = parseInt(stock, 10);
    if (!name.trim() || Number.isNaN(parsedPrice) || Number.isNaN(parsedStock) || !expiry) return;

    const newMed = {
      id: Date.now(),
      name: name.trim(),
      category,
      price: parsedPrice,
      stock: parsedStock,
      expiry
    };

    setMedicines(prev => [...prev, newMed]);
    appendAdminLog(`নতুন ঔষধ যোগ করা হয়েছে: ${newMed.name}`);
    setName('');
    setPrice('');
    setStock('');
    setExpiry('');
    setShowAddForm(false);
  };

  const adjustStock = (id, amount) => {
    setMedicines(prev =>
      prev.map(med => {
        if (med.id !== id) return med;
        const next = med.stock + amount;
        return { ...med, stock: next > 0 ? next : 0 };
      })
    );
  };

  const nowDate = new Date();
  const filteredMedicines = medicines.filter(med => {
    const matchesSearch = med.name.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    if (filterType === 'lowStock') return med.stock < 50;
    if (filterType === 'expired') {
      const expDate = parseExpiryDate(med.expiry);
      return expDate ? expDate < nowDate : false;
    }
    return true;
  });

  return (
    <div style={styles.container}>
      <style>
        {`
          @media print {
            body * { visibility: hidden; }
            #printable-receipt, #printable-receipt * { visibility: visible; }
            #printable-receipt {
              position: fixed;
              left: 0;
              top: 0;
              width: 72mm;
              padding: 5px;
              background: #fff;
              font-family: monospace;
            }
            #printable-receipt h2 { font-size: 16px; margin: 5px 0; }
            #printable-receipt table { width: 100%; font-size: 12px; border-collapse: collapse; }
            #printable-receipt th, #printable-receipt td { padding: 4px; text-align: left; }
            #printable-receipt .total-section { font-size: 14px; font-weight: bold; margin-top: 10px; border-top: 1px dashed #000; padding-top: 5px; }
            .no-print { display: none !important; }
            .print-only { display: block !important; }
          }
        `}
      </style>

      <div style={styles.topBar}>
        <h2>🏢 ডেমো মোড (ফুল ফিচার প্রিভিউ)</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button style={{ ...styles.exitBtn, backgroundColor: '#0284c7' }} onClick={() => setShowCartModal(true)}>
            🛒 বিল ({totalCartItems})
          </button>
          <button style={styles.exitBtn} onClick={onExitDemo}>✕ মূল অ্যাপে ফিরুন</button>
        </div>
      </div>

      <div style={styles.noticeBanner}>
        <div style={styles.bannerBold}>
          ⚠️ এই ডেমো ভার্সনে আপনি রিয়েল-টাইম ঔষধের ইনভেন্টরি, বারকোড স্ক্যানার এবং বিলিং সিস্টেমের অভিজ্ঞতা পাবেন।
        </div>
      </div>

      <div style={styles.tabs}>
        <button
          style={{
            ...styles.tabBtn,
            backgroundColor: activeTab === 'inventory' ? '#1976d2' : '#e2e8f0',
            color: activeTab === 'inventory' ? '#fff' : '#000'
          }}
          onClick={() => setActiveTab('inventory')}
        >
          📦 ইনভেন্টরি ও ড্যাশবোর্ড
        </button>
        <button
          style={{
            ...styles.tabBtn,
            backgroundColor: activeTab === 'profile' ? '#2e7d32' : '#e2e8f0',
            color: activeTab === 'profile' ? '#fff' : '#000'
          }}
          onClick={() => setActiveTab('profile')}
        >
          ⚙️ প্রোফাইল সেটিংস
        </button>
        <button
          style={{
            ...styles.tabBtn,
            backgroundColor: activeTab === 'admin' ? '#d32f2f' : '#e2e8f0',
            color: activeTab === 'admin' ? '#fff' : '#000'
          }}
          onClick={() => setActiveTab('admin')}
        >
          🛡️ অ্যাডমিন লগ
        </button>
      </div>

      {activeTab === 'inventory' && (
        <div>
          <div style={styles.statsBar}>
            <div style={styles.statCard} onClick={() => setFilterType('all')}>
              📦 মোট ড্রাগ: {medicines.length}
            </div>
            <div style={styles.statCard} onClick={() => setFilterType('lowStock')}>
              ⚠️ কম স্টক: {medicines.filter(m => m.stock < 50).length}
            </div>
            <button style={styles.primaryBtn} onClick={() => setShowAddForm(!showAddForm)}>
              {showAddForm ? '✕ ফর্ম বন্ধ করুন' : '➕ নতুন ড্রাগ যোগ করুন'}
            </button>
            <button style={{ ...styles.primaryBtn, backgroundColor: '#9c27b0' }} onClick={() => setShowScanner(!showScanner)}>
              📷 {showScanner ? 'স্ক্যানার বন্ধ করুন' : 'বারকোড স্ক্যান করুন'}
            </button>
          </div>

          {showScanner && (
            <div style={styles.scannerContainer}>
              <div id="reader" style={{ width: '100%', maxWidth: '400px', margin: '0 auto' }}></div>
              {scannedResult && <p>সর্বশেষ স্ক্যানকৃত কোড: {scannedResult}</p>}
            </div>
          )}

          <div style={styles.searchFilterBar}>
            <input
              type="text"
              placeholder="🔍 ওষুধের নাম লিখে সার্চ করুন..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
            <select value={filterType} onChange={e => setFilterType(e.target.value)} style={styles.filterSelect}>
              <option value="all">সকল ড্রাগ</option>
              <option value="lowStock">কম স্টক (&lt;50)</option>
              <option value="expired">মেয়াদোত্তীর্ণ</option>
            </select>
          </div>

          {showAddForm && (
            <form onSubmit={handleAdd} style={styles.formContainer}>
              <h3>নতুন ঔষধের তথ্য (ডেমো)</h3>
              <div style={styles.formGrid}>
                <input type="text" placeholder="ওষুধের নাম" value={name} onChange={e => setName(e.target.value)} required style={styles.input} />
                <select value={category} onChange={e => setCategory(e.target.value)} style={styles.input}>
                  <option>Painkiller</option>
                  <option>Gastric</option>
                  <option>Antibiotic</option>
                </select>
                <input type="number" step="0.01" placeholder="মূল্য (BDT)" value={price} onChange={e => setPrice(e.target.value)} required style={styles.input} />
                <input type="number" placeholder="স্টক পরিমাণ" value={stock} onChange={e => setStock(e.target.value)} required style={styles.input} />
                <input type="date" value={expiry} onChange={e => setExpiry(e.target.value)} required style={styles.input} />
              </div>
              <button type="submit" style={styles.submitBtn}>✨ ডাটাবেসে যুক্ত করুন</button>
            </form>
          )}

          <table style={styles.table}>
            <thead>
              <tr style={styles.headerRow}>
                <th>SL</th>
                <th>NAME</th>
                <th>CATEGORY</th>
                <th>PRICE</th>
                <th>STOCK</th>
                <th>SALE</th>
                <th>ADJUST STOCK</th>
              </tr>
            </thead>
            <tbody>
              {filteredMedicines.map((med, index) => (
                <tr key={med.id} style={{ ...styles.row, backgroundColor: med.stock < 50 ? '#fff3e0' : '#fff' }}>
                  <td>{index + 1}</td>
                  <td><strong>{med.name}</strong></td>
                  <td>🏷️ {med.category}</td>
                  <td>৳{med.price.toFixed(2)}</td>
                  <td><strong>{med.stock} পিস</strong></td>
                  <td>
                    <button
                      style={{
                        ...styles.sellBtn,
                        backgroundColor: med.stock > 0 ? '#0284c7' : '#94a3b8',
                        cursor: med.stock > 0 ? 'pointer' : 'not-allowed'
                      }}
                      disabled={med.stock <= 0}
                      onClick={() => handleAddToCart(med)}
                    >
                      + বিল
                    </button>
                  </td>
                  <td>
                    <button style={{ ...styles.stockBtn, backgroundColor: '#ef5350' }} onClick={() => adjustStock(med.id, -1)}>-</button>
                    <button style={{ ...styles.stockBtn, backgroundColor: '#66bb6a' }} onClick={() => adjustStock(med.id, 1)}>+</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'profile' && (
        <div style={styles.tabContent}>
          <h3>ফার্মেসির প্রোফাইল সেটিংস</h3>
          <div style={styles.formGrid}>
            <div>
              <label>ফার্মেসির নাম:</label>
              <input type="text" value={pharmacyName} onChange={e => setPharmacyName(e.target.value)} style={styles.input} />
            </div>
          </div>
          <button style={styles.submitBtn} onClick={() => alert('ডেমো প্রোফাইল আপডেট হয়েছে!')}>
            পরিবর্তন সংরক্ষণ করুন
          </button>
        </div>
      )}

      {activeTab === 'admin' && (
        <div style={styles.tabContent}>
          <h3>🛡️ সিস্টেম অ্যাডমিন অ্যাক্টিভিটি লগ</h3>
          <ul style={{ textAlign: 'left', backgroundColor: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #ccc', lineHeight: '2' }}>
            {adminLog.map(entry => <li key={entry.id}>{entry.text}</li>)}
            {salesLogs.map(log => (
              <li key={log.id}>
                [{log.time}] ডেমো বিক্রি সম্পন্ন: {log.items} — মোট ৳{log.total.toFixed(2)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {showCartModal && (
        <div style={styles.modalBackdrop} onClick={() => setShowCartModal(false)}>
          <div style={styles.sheetModal} onClick={(e) => e.stopPropagation()}>
            <button style={styles.closeBtn} className="no-print" onClick={() => setShowCartModal(false)}>✕</button>

            <div id="printable-receipt">
              <div
                className="print-only"
                style={{ display: 'none', textAlign: 'center', marginBottom: '8px', borderBottom: '1px dashed #000', paddingBottom: '4px' }}
              >
                <div style={{ fontSize: '14px', fontWeight: 'bold' }}>{pharmacyName}</div>
                <div style={{ fontSize: '10px' }}>ক্যাশ মেমো • {new Date().toLocaleString('en-GB')}</div>
              </div>

              <h2 style={{ marginTop: 0 }}>🧾 ডেমো বিল / কার্ট</h2>

              {cart.length === 0 ? (
                <p style={{ color: '#64748b' }}>কার্টে কোনো ওষুধ যোগ করা হয়নি।</p>
              ) : (
                <div>
                  <table>
                    <thead>
                      <tr><th>ওষুধ</th><th>দর</th><th>qty</th><th>মোট</th></tr>
                    </thead>
                    <tbody>
                      {cart.map(item => (
                        <tr key={item.id}>
                          <td><strong>{item.name}</strong></td>
                          <td>৳{item.price.toFixed(2)}</td>
                          <td>
                            <div style={styles.adjustControl}>
                              <button className="no-print" style={{ ...styles.stockBtn, backgroundColor: '#ef5350' }} onClick={() => handleUpdateCartQty(item.id, -1)}>-</button>
                              <span style={{ padding: '0 4px', fontWeight: 'bold' }}>{item.qty}</span>
                              <button className="no-print" style={{ ...styles.stockBtn, backgroundColor: '#66bb6a' }} onClick={() => handleUpdateCartQty(item.id, 1)}>+</button>
                            </div>
                          </td>
                          <td>৳{(item.price * item.qty).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="total-section">
                    <span>সর্বমোট: ৳{cartTotalPrice.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div style={styles.submitContainer} className="no-print">
                <button
                  type="button"
                  style={{ ...styles.submitBtn, backgroundColor: '#f59e0b', marginRight: '10px' }}
                  onClick={handlePrintReceipt}
                >
                  🖨️ প্রিন্ট রিসিট
                </button>
                <button type="button" style={styles.submitBtn} onClick={handleCheckout}>
                  ✅ বিল সম্পন্ন করুন (স্টক কমবে)
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { padding: '20px', fontFamily: 'Segoe UI, sans-serif', backgroundColor: '#f4f6f9', minHeight: '100%' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1976d2', color: '#fff', padding: '15px 20px', borderRadius: '8px' },
  exitBtn: { backgroundColor: '#d32f2f', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' },
  noticeBanner: { backgroundColor: '#e8f5e9', border: '1px solid #c8e6c9', color: '#2e7d32', padding: '15px', borderRadius: '8px', margin: '20px 0', textAlign: 'center', fontWeight: '500', lineHeight: '1.6' },
  bannerBold: { fontWeight: 'bold' },
  tabs: { display: 'flex', gap: '10px', marginBottom: '20px' },
  tabBtn: { padding: '12px 20px', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' },
  statsBar: { display: 'flex', gap: '20px', marginBottom: '20px', alignItems: 'center', flexWrap: 'wrap' },
  statCard: { backgroundColor: '#fff', padding: '15px 25px', borderRadius: '8px', fontWeight: 'bold', color: '#1976d2', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', cursor: 'pointer' },
  primaryBtn: { backgroundColor: '#2e7d32', color: '#fff', border: 'none', padding: '15px 25px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
  scannerContainer: { backgroundColor: '#fff', padding: '20px', borderRadius: '8px', marginBottom: '20px', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' },
  searchFilterBar: { display: 'flex', gap: '15px', marginBottom: '20px' },
  searchInput: { flex: 2, padding: '12px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '1rem' },
  filterSelect: { flex: 1, padding: '12px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '1rem' },
  formContainer: { backgroundColor: '#fff', padding: '20px', borderRadius: '8px', marginBottom: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', marginBottom: '15px' },
  input: { padding: '10px', border: '1px solid #ccc', borderRadius: '4px', width: '100%', boxSizing: 'border-box' },
  submitBtn: { padding: '10px 20px', backgroundColor: '#1976d2', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' },
  submitContainer: { display: 'flex', justifyContent: 'center', marginTop: '15px', flexWrap: 'wrap' },
  table: { width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' },
  headerRow: { backgroundColor: '#f8f9fa', textAlign: 'left', borderBottom: '2px solid #dee2e6' },
  row: { borderBottom: '1px solid #eee' },
  stockBtn: { margin: '0 5px', padding: '6px 14px', cursor: 'pointer', border: 'none', borderRadius: '4px', color: '#fff', fontWeight: 'bold' },
  sellBtn: { padding: '6px 12px', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold' },
  adjustControl: { display: 'flex', alignItems: 'center', gap: '5px' },
  tabContent: { backgroundColor: '#fff', padding: '25px', borderRadius: '8px', textAlign: 'center' },
  modalBackdrop: { position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 200 },
  sheetModal: { backgroundColor: '#fff', padding: '30px', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', width: '100%', maxWidth: '600px', position: 'relative', textAlign: 'center', maxHeight: '85vh', overflowY: 'auto' },
  closeBtn: { position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', fontWeight: 'bold', color: '#64748b' }
};