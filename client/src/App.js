import React, { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import Login from './Login';
import DemoPage from './DemoPage';

export default function App() {
  const [tenantId, setTenantId] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('demo') === 'true';
  });

  const [showAddForm, setShowAddForm] = useState(false);
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [currentView, setCurrentView] = useState('dashboard');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminInput, setAdminInput] = useState('');
  const [filterType, setFilterType] = useState('all');

  const [pharmacyName, setPharmacyName] = useState('Pharmacy Inventory');
  const [ownerName, setOwnerName] = useState('Admin');
  const [contactEmail, setContactEmail] = useState('admin@pharmacy.com');

  const [premiumForm, setPremiumForm] = useState({
    pharmacy: '',
    phone: '',
    email: '',
    plan: 'monthly',
    paymentMethod: 'bkash',
    transactionId: ''
  });

  const [showScanner, setShowScanner] = useState(false);
  const [scannedResult, setScannedResult] = useState('');

  const [cart, setCart] = useState([]);
  const [showCartModal, setShowCartModal] = useState(false);
  const [salesLogs, setSalesLogs] = useState([]);
  const [lastReceipt, setLastReceipt] = useState(null);

  const [medicines, setMedicines] = useState([
    { id: 1, name: 'Paracetamol 500mg', category: 'Painkiller', price: 2.00, stock: 100, expiry: '2027-12-31' },
    { id: 2, name: 'Napa Extend 665mg', category: 'Painkiller', price: 3.00, stock: 144, expiry: '2028-06-15' },
    { id: 3, name: 'Ibuprofen 400mg', category: 'Painkiller', price: 5.00, stock: 81, expiry: '2026-05-20' },
    { id: 4, name: 'Omeprazole 20mg', category: 'Gastric', price: 4.00, stock: 200, expiry: '2028-10-31' },
    { id: 5, name: 'Amoxicillin 500mg', category: 'Antibiotic', price: 8.00, stock: 100, expiry: '2026-10-31' }
  ]);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Painkiller');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('');
  const [newExpiry, setNewExpiry] = useState('');
  const [stockInputs, setStockInputs] = useState({});

  useEffect(() => {
    const savedTenantId = localStorage.getItem('tenantId');
    if (savedTenantId) setTenantId(savedTenantId);
    const savedPharmacyName = localStorage.getItem('pharmacyName');
    if (savedPharmacyName) setPharmacyName(savedPharmacyName);
  }, []);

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
      if (scanner) scanner.clear().catch(console.error);
    };
  }, [showScanner]);

  const handleBarcodeScan = (code) => {
    let matchedName = 'অজ্ঞাত ঔষধ';
    if (code.includes('Paracetamol') || code === '1') matchedName = 'Paracetamol 500mg';
    else if (code.includes('Napa') || code === '2') matchedName = 'Napa Extend 665mg';

    setMedicines(prev => prev.map(med => {
      if (med.name === matchedName || med.id.toString() === code) {
        return { ...med, stock: med.stock + 1 };
      }
      return med;
    }));
    setSalesLogs(prev => [
      { id: Date.now(), time: new Date().toLocaleTimeString(), total: 0, items: `BarCode Scan: Stock +1 (${matchedName})` },
      ...prev
    ]);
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
        return prevCart.map(item => item.id === med.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prevCart, { id: med.id, name: med.name, price: med.price, qty: 1, maxStock: med.stock }];
    });
  };

  const handleUpdateCartQty = (id, delta) => {
    setCart(prevCart =>
      prevCart.map(item => {
        if (item.id === id) {
          const nextQty = item.qty + delta;
          if (nextQty > item.maxStock) return item;
          return { ...item, qty: nextQty };
        }
        return item;
      }).filter(item => item.qty > 0)
    );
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

    const receiptData = {
      id: Date.now(),
      time: now,
      total: totalAmount,
      items: [...cart]
    };

    setSalesLogs(prev => [
      { id: receiptData.id, time: now, total: totalAmount, items: summaryItems },
      ...prev
    ]);
    
    setLastReceipt(receiptData);
    setCart([]);
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const handleFinishReceipt = () => {
    setLastReceipt(null);
    setShowCartModal(false);
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartTotalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const enterDemo = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('demo', 'true');
    window.history.replaceState({}, '', url);
    setIsDemoMode(true);
  };

  const exitDemo = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('demo');
    window.history.replaceState({}, '', url);
    setIsDemoMode(false);
  };

  const handleLoginSuccess = (id) => {
    setTenantId(id);
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('tenantId');
    setTenantId(null);
    setCurrentView('dashboard');
  };

  const handleAddMedicine = (e) => {
    e.preventDefault();
    if (!newName || !newPrice || !newStock || !newExpiry) return;
    const newMed = {
      id: Date.now(),
      name: newName,
      category: newCategory,
      price: parseFloat(newPrice),
      stock: parseInt(newStock, 10),
      expiry: newExpiry
    };
    setMedicines([...medicines, newMed]);
    setNewName(''); setNewPrice(''); setNewStock(''); setNewExpiry('');
    setShowAddForm(false);
  };

  const handleAdjustStock = (id, amount) => {
    setMedicines(medicines.map(med => {
      if (med.id === id) {
        const next = med.stock + amount;
        return { ...med, stock: next > 0 ? next : 0 };
      }
      return med;
    }));
  };

  const handleCustomStockUpdate = (id) => {
    const customValue = parseInt(stockInputs[id], 10);
    if (isNaN(customValue)) return;
    setMedicines(medicines.map(med => {
      if (med.id === id) {
        const updated = med.stock + customValue;
        return { ...med, stock: updated > 0 ? updated : 0 };
      }
      return med;
    }));
    setStockInputs(prev => ({ ...prev, [id]: '' }));
  };

  const filteredMedicines = medicines.filter(med => {
    const matchesSearch = med.name.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    if (filterType === 'lowStock') return med.stock < 50;
    if (filterType === 'expired') return new Date(med.expiry) < new Date();
    return true;
  });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    localStorage.setItem('pharmacyName', pharmacyName);
    alert('প্রোফাইল সেভ হয়েছে!');
  };

  const handlePremiumSubmit = (e) => {
    e.preventDefault();
    alert(`প্রিমিয়াম অনুরোধ রিসিভ হয়েছে (${premiumForm.pharmacy || 'Pharmacy'})। পেমেন্ট ভেরিফিকেশনের পর শীঘ্রই অ্যাক্সেস দেওয়া হবে।`);
    setCurrentView('dashboard');
  };

  if (isDemoMode) return <DemoPage onExitDemo={exitDemo} />;

  if (!tenantId && currentView === 'premium-reg') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: '#f4f6f9', padding: '20px' }}>
        <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '8px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', width: '100%', maxWidth: '450px' }}>
          <h2 style={{ marginTop: 0, textAlign: 'center' }}>প্রিমিয়াম ভার্সন রেজিস্ট্রেশন</h2>
          <form onSubmit={handlePremiumSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input
              type="text"
              placeholder="ফার্মেসির নাম*"
              value={premiumForm.pharmacy}
              onChange={e => setPremiumForm({ ...premiumForm, pharmacy: e.target.value })}
              style={styles.input}
              required
            />
            <input
              type="tel"
              placeholder="মোবাইল নম্বর*"
              value={premiumForm.phone}
              onChange={e => setPremiumForm({ ...premiumForm, phone: e.target.value })}
              style={styles.input}
              required
            />
            <input
              type="email"
              placeholder="ইমেইল (ঐচ্ছিক)"
              value={premiumForm.email}
              onChange={e => setPremiumForm({ ...premiumForm, email: e.target.value })}
              style={styles.input}
            />
            <select
              value={premiumForm.plan}
              onChange={e => setPremiumForm({ ...premiumForm, plan: e.target.value })}
              style={styles.input}
            >
              <option value="monthly">মাসিক প্যাকেজ - ২৫০০ টাকা</option>
              <option value="yearly">বাৎসরিক প্যাকেজ</option>
            </select>

            <div style={{ borderTop: '1px solid #ddd', paddingTop: '10px', marginTop: '5px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>পেমেন্ট মেথড সিলেক্ট করুন:</label>
              <select
                value={premiumForm.paymentMethod}
                onChange={e => setPremiumForm({ ...premiumForm, paymentMethod: e.target.value })}
                style={{ ...styles.input, marginBottom: '10px' }}
              >
                <option value="bkash">বিকাশ (bKash)</option>
                <option value="nagad">নগদ (Nagad)</option>
                <option value="rocket">রকেট (Rocket)</option>
              </select>

              <p style={{ margin: '0 0 10px 0', fontSize: '0.9rem', color: '#555' }}>
                মার্চেন্ট নম্বর: <strong>01700-000000</strong> (Send Money / Payment)
              </p>

              <input
                type="text"
                placeholder="ট্রানজেকশন আইডি (TrxID)*"
                value={premiumForm.transactionId}
                onChange={e => setPremiumForm({ ...premiumForm, transactionId: e.target.value })}
                style={styles.input}
                required
              />
            </div>

            <button type="submit" style={{ ...styles.submitBtn, marginTop: '10px' }}>আবেদন জমা দিন</button>
            <button
              type="button"
              onClick={() => setCurrentView('dashboard')}
              style={{ ...styles.submitBtn, backgroundColor: '#64748b' }}
            >
              লগইনে ফিরে যান
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!tenantId) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: '#f4f6f9', padding: '20px' }}>
        <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '8px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', width: '100%', maxWidth: '400px' }}>
          <Login
            onLoginSuccess={handleLoginSuccess}
            onOpenPremium={() => setCurrentView('premium-reg')}
            onEnterDemo={enterDemo}
          />
        </div>
      </div>
    );
  }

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

      <nav style={styles.navbar}>
        <div style={styles.navLeft}>
          <button style={styles.menuToggleBtn} onClick={() => setShowMenu(!showMenu)}>☰ মেনু</button>
          {showMenu && (
            <div style={styles.dropdownMenu}>
              <button style={{ ...styles.dropdownItem, ...styles.dashboardItem }} onClick={() => { setCurrentView('dashboard'); setShowMenu(false); }}>ড্যাশবোর্ড</button>
              <button style={{ ...styles.dropdownItem, ...styles.profileItem }} onClick={() => { setCurrentView('profile'); setShowMenu(false); }}>প্রোফাইল সেটিংস</button>
              <button style={{ ...styles.dropdownItem, ...styles.adminItem }} onClick={() => { setCurrentView('admin'); setShowMenu(false); }}>অ্যাডমিন লগ</button>
            </div>
          )}
        </div>
        <h1 style={styles.brand}>💊 {pharmacyName}</h1>
        <div style={styles.navRight}>
          <button onClick={() => setShowCartModal(true)} style={styles.cartBtn}>🛒 বিল ({totalCartItems})</button>
          <button onClick={handleLogout} style={styles.logoutBtn}>লগ আউট</button>
        </div>
      </nav>

      <main style={styles.mainLayout}>
        {currentView === 'dashboard' && (
          <>
            <div style={styles.stickyHeader}>
              <div style={styles.summaryBar}>
                <div style={{ ...styles.summaryCard, ...styles.cardTotal, borderColor: filterType === 'all' ? '#000' : 'transparent' }} onClick={() => setFilterType('all')}>📦 মোট ড্রাগ: {medicines.length}</div>
                <div style={{ ...styles.summaryCard, ...styles.cardLowStock, borderColor: filterType === 'lowStock' ? '#000' : 'transparent' }} onClick={() => setFilterType('lowStock')}>⚠️ কম স্টক: {medicines.filter(m => m.stock < 50).length}</div>
                <div style={{ ...styles.summaryCard, ...styles.cardExpired, borderColor: filterType === 'expired' ? '#000' : 'transparent' }} onClick={() => setFilterType('expired')}>⏳ মেয়াদোত্তীর্ণ: {medicines.filter(m => new Date(m.expiry) < new Date()).length}</div>
              </div>

              {filterType !== 'all' && (
                <div style={styles.filterNotice}>
                  <span>ফিল্টার করা হচ্ছে: {filterType === 'lowStock' ? 'কম স্টক' : 'মেয়াদোত্তীর্ণ'}</span>
                  <button style={styles.clearFilterBtn} onClick={() => setFilterType('all')}>✕ সকল ড্রাগ দেখুন</button>
                </div>
              )}

              <div style={styles.actionRow}>
                <button style={{ ...styles.actionBtn, backgroundColor: '#2e7d32' }} onClick={() => setShowAddForm(!showAddForm)}>
                  {showAddForm ? '❌ ফর্ম বন্ধ করুন' : '➕ নতুন ওষুধ যোগ করুন'}
                </button>
                <button style={{ ...styles.actionBtn, backgroundColor: '#9c27b0' }} onClick={() => setShowScanner(!showScanner)}>
                  📷 {showScanner ? 'স্ক্যানার বন্ধ করুন' : 'বারকোড স্ক্যান করুন'}
                </button>
                <button style={{ ...styles.actionBtn, backgroundColor: '#1976d2' }} onClick={() => { setShowSearchBar(!showSearchBar); if (showSearchBar) setSearchTerm(''); }}>
                  {showSearchBar ? '🔍 সার্চ বার লুকান' : '🔍 ওষুধের নাম লিখে সার্চ করুন'}
                </button>
              </div>

              {showScanner && (
                <div style={styles.scannerContainer}>
                  <div id="reader" style={{ width: '100%', maxWidth: '400px', margin: '0 auto' }}></div>
                  {scannedResult && <p>সর্বশেষ স্ক্যানকৃত কোড: {scannedResult}</p>}
                </div>
              )}

              {showAddForm && (
                <form style={styles.formContainer} onSubmit={handleAddMedicine}>
                  <h3 style={{ marginTop: 0 }}>নতুন ওষুধের তথ্য</h3>
                  <div style={styles.formGrid}>
                    <input type="text" placeholder="ওষুধের নাম লিখুন..." value={newName} onChange={e => setNewName(e.target.value)} style={styles.input} required />
                    <select value={newCategory} onChange={e => setNewCategory(e.target.value)} style={styles.input}>
                      <option>Painkiller</option><option>Gastric</option><option>Antibiotic</option><option>Diabetes</option><option>BP</option>
                    </select>
                    <input type="number" step="0.01" placeholder="মূল্য (BDT)" value={newPrice} onChange={e => setNewPrice(e.target.value)} style={styles.input} required />
                    <input type="number" placeholder="স্টক পরিমাণ" value={newStock} onChange={e => setNewStock(e.target.value)} style={styles.input} required />
                    <input type="date" value={newExpiry} onChange={e => setNewExpiry(e.target.value)} style={styles.input} required />
                  </div>
                  <div style={styles.submitContainer}><button type="submit" style={styles.submitBtn}>✨ ডাটাবেসে যুক্ত করুন</button></div>
                </form>
              )}

              {showSearchBar && (
                <div style={styles.searchBox}>
                  <div style={styles.searchInputWrapper}>
                    <input type="text" placeholder="নাম লিখে খুঁজুন..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={styles.searchInput} />
                    {searchTerm && <button style={styles.clearSearchInputBtn} onClick={() => setSearchTerm('')}>✕</button>}
                  </div>
                </div>
              )}
            </div>

            <div style={styles.scrollableTableArea}>
              <div style={styles.tableContainer}>
                <table style={styles.table}>
                  <thead>
                    <tr style={styles.tableHeader}>
                      <th style={{ width: '60px' }}>SL</th><th>NAME</th><th>CATEGORY</th><th>EXPIRY DATE</th><th>PRICE (BDT)</th><th>STOCK</th><th>SALE</th><th>ADJUST STOCK</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMedicines.map((med, index) => {
                      const isExpired = new Date(med.expiry) < new Date();
                      return (
                        <tr key={med.id} style={{ ...styles.tableRow, backgroundColor: isExpired ? '#ffebee' : (index % 2 === 0 ? '#ffffff' : '#f8fafc') }}>
                          <td style={{ ...styles.td, color: '#64748b', fontWeight: 'bold' }}>{index + 1}</td>
                          <td style={styles.td}><strong>{med.name}</strong></td>
                          <td style={styles.td}>🏷️ {med.category}</td>
                          <td style={styles.td}>{med.expiry}{isExpired && <span style={styles.expiredBadge}> ⚠️ এক্সপায়ার্ড</span>}</td>
                          <td style={{ ...styles.td }}>৳{med.price.toFixed(2)}</td>
                          <td style={styles.td}><strong>{med.stock} পিস</strong></td>
                          <td style={styles.td}>
                            <button style={{ ...styles.sellBtn, backgroundColor: med.stock > 0 ? '#0284c7' : '#94a3b8', cursor: med.stock > 0 ? 'pointer' : 'not-allowed' }} disabled={med.stock <= 0} onClick={() => handleAddToCart(med)}>+ বিল</button>
                          </td>
                          <td style={styles.td}>
                            <div style={styles.adjustControl}>
                              <button style={{ ...styles.stockBtn, backgroundColor: '#ef5350' }} onClick={() => handleAdjustStock(med.id, -1)}>-</button>
                              <button style={{ ...styles.stockBtn, backgroundColor: '#66bb6a' }} onClick={() => handleAdjustStock(med.id, 1)}>+</button>
                              <input type="number" placeholder="+/-" value={stockInputs[med.id] || ''} onChange={e => setStockInputs(prev => ({ ...prev, [med.id]: e.target.value }))} style={styles.customStockInput} />
                              {stockInputs[med.id] && <button style={styles.applyStockBtn} onClick={() => handleCustomStockUpdate(med.id)}>✓</button>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {currentView === 'profile' && (
          <div style={styles.coloredContainer}>
            <div style={styles.sheetModal}>
              <button style={styles.closeBtn} onClick={() => setCurrentView('dashboard')}>✕</button>
              <h2>প্রোফাইল সেটিংস</h2>
              <form style={styles.noShadowForm} onSubmit={handleSaveProfile}>
                <div>
                  <label style={styles.label}>ফার্মেসির নাম:</label>
                  <input type="text" value={pharmacyName} onChange={e => setPharmacyName(e.target.value)} style={styles.input} required />
                </div>
                <div>
                  <label style={styles.label}>মালিকের নাম:</label>
                  <input type="text" value={ownerName} onChange={e => setOwnerName(e.target.value)} style={styles.input} required />
                </div>
                <div>
                  <label style={styles.label}>কন্টাক্ট ইমেইল:</label>
                  <input type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} style={styles.input} required />
                </div>
                <div style={styles.submitContainer}><button type="submit" style={styles.submitBtn}>সেভ করুন</button></div>
              </form>
            </div>
          </div>
        )}

        {currentView === 'admin' && (
          <div style={styles.coloredContainer}>
            <div style={styles.sheetModal}>
              <button style={styles.closeBtn} onClick={() => setCurrentView('dashboard')}>✕</button>
              <h2>অ্যাডমিন লগ</h2>
              {!isAdminLoggedIn ? (
                <form style={styles.noShadowForm} onSubmit={e => { e.preventDefault(); if (adminInput) setIsAdminLoggedIn(true); }}>
                  <p>অ্যাডডমিন প্যানেলে প্রবেশ করতে আপনার রেজিস্টার্ড ফোন নম্বর বা জিমেইল প্রদান করুন:</p>
                  <input type="text" placeholder="ফোন নম্বর বা জিমেইল..." value={adminInput} onChange={e => setAdminInput(e.target.value)} style={{ ...styles.input, marginBottom: '15px' }} required />
                  <div style={styles.submitContainer}><button type="submit" style={styles.submitBtn}>লগইন</button></div>
                </form>
              ) : (
                <div style={styles.noShadowForm}>
                  <h3>স্বাগতম, অ্যাডমিন!</h3>
                  <ul style={{ textAlign: 'left', lineHeight: '2' }}>
                    {salesLogs.map(log => <li key={log.id}>[{log.time}] {log.items} {log.total > 0 ? `— মোট ৳${log.total.toFixed(2)}` : ''}</li>)}
                  </ul>
                  <button style={{ ...styles.submitBtn, backgroundColor: '#d32f2f' }} onClick={() => { setIsAdminLoggedIn(false); setAdminInput(''); }}>লগ আউট</button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {showCartModal && (
        <div style={styles.modalBackdrop} onClick={() => setShowCartModal(false)}>
          <div style={styles.sheetModal} onClick={e => e.stopPropagation()}>
            <button className="no-print" style={styles.closeBtn} onClick={() => setShowCartModal(false)}>✕</button>
            
            {lastReceipt ? (
              <div>
                <h2>🎉 বিল সফলভাবে সম্পন্ন হয়েছে!</h2>
                <div id="printable-receipt" style={{ textAlign: 'left', margin: '20px auto', maxWidth: '300px', border: '1px dashed #ccc', padding: '10px' }}>
                  <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                    <div style={{ fontSize: '16px', fontWeight: 'bold' }}>{pharmacyName}</div>
                    <div style={{ fontSize: '10px' }}>ক্যাশ মেমো • {lastReceipt.time}</div>
                  </div>
                  <table style={{ width: '100%', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #000' }}><th>ওষুধ</th><th>qty</th><th>মোট</th></tr>
                    </thead>
                    <tbody>
                      {lastReceipt.items.map(item => (
                        <tr key={item.id}>
                          <td>{item.name}</td>
                          <td>{item.qty}</td>
                          <td>৳{(item.price * item.qty).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{ fontSize: '14px', fontWeight: 'bold', marginTop: '10px', borderTop: '1px dashed #000', paddingTop: '5px', textAlign: 'right' }}>
                    সর্বমোট: ৳{lastReceipt.total.toFixed(2)}
                  </div>
                </div>
                <div className="no-print" style={{ display: 'flex', justifyContent: 'center', gap: '15px', marginTop: '20px' }}>
                  <button style={{ ...styles.submitBtn, backgroundColor: '#f59e0b' }} onClick={handlePrintReceipt}>🖨️ রিসিট প্রিন্ট করুন</button>
                  <button style={{ ...styles.submitBtn, backgroundColor: '#64748b' }} onClick={handleFinishReceipt}></button>
                </div>
              </div>
            ) : (
              <div>
                <div id="printable-check" style={{ display: 'none' }}></div>
                <h2 style={{ marginTop: 0 }}>🧾 বর্তমান বিল / কার্ট</h2>
                {cart.length === 0 ? <p style={{ color: '#64748b' }}>কার্টে কোনো ওষুধ যোগ করা হয়নি。</p> : (
                  <>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', marginBottom: '15px' }}>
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
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold', textAlign: 'right', borderTop: '1px solid #ccc', paddingTop: '10px' }}>
                      <span>সর্বমোট: ৳{cartTotalPrice.toFixed(2)}</span>
                    </div>
                  </>
                )}
                {cart.length > 0 && (
                  <div style={styles.submitContainer} className="no-print">
                    <button type="button" style={{ ...styles.submitBtn }} onClick={handleCheckout}>✅ বিল সম্পন্ন করুন (স্টক কমবে)</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { fontFamily: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif', height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#f4f6f9', margin: 0, padding: 0 },
  navbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 40px', backgroundColor: '#1976d2', color: '#fff', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', zIndex: 100 },
  navLeft: { width: '160px', position: 'relative' },
  brand: { margin: 0, fontSize: '2.5rem', fontWeight: '900', letterSpacing: '1.5px', textAlign: 'center', flexGrow: 1, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' },
  navRight: { width: '240px', display: 'flex', justifyContent: 'flex-end', gap: '10px' },
  cartBtn: { backgroundColor: '#0f172a', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' },
  logoutBtn: { backgroundColor: '#d32f2f', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' },
  menuToggleBtn: { backgroundColor: '#ffffff', border: '1px solid #ccc', color: '#333', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontSize: '1.1rem', fontWeight: 'bold' },
  dropdownMenu: { position: 'absolute', top: '100%', left: 0, backgroundColor: '#fff', color: '#333', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', marginTop: '8px', zIndex: 10, width: '180px' },
  dropdownItem: { display: 'block', width: '100%', padding: '14px 16px', border: 'none', backgroundColor: 'transparent', textAlign: 'left', cursor: 'pointer', fontSize: '1.1rem', fontWeight: '500', borderBottom: '1px solid #eee' },
  dashboardItem: { color: '#0d47a1', backgroundColor: '#e3f2fd' },
  profileItem: { color: '#1b5e20', backgroundColor: '#e8f5e9' },
  adminItem: { color: '#b71c1c', backgroundColor: '#ffebee' },

  mainLayout: { display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', maxWidth: '1200px', width: '100%', margin: '0 auto', boxSizing: 'border-box' },
  label: { display: 'block', textAlign: 'left', marginBottom: '8px', fontWeight: 'bold' },
  stickyHeader: { padding: '20px 20px 0 20px', zIndex: 10 },
  summaryBar: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '10px' },
  summaryCard: { padding: '20px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', textAlign: 'center', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', border: '3px solid transparent' },
  cardTotal: { backgroundColor: '#e3f2fd', color: '#0d47a1' },
  cardLowStock: { backgroundColor: '#fff3e0', color: '#e65100' },
  cardExpired: { backgroundColor: '#ffebee', color: '#b71c1c' },
  filterNotice: { backgroundColor: '#e2e8f0', padding: '10px 20px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', fontWeight: 'bold' },
  clearFilterBtn: { padding: '5px 10px', backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' },
  actionRow: { display: 'flex', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' },
  actionBtn: { flex: 1, minWidth: '180px', padding: '15px', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer' },
  scannerContainer: { backgroundColor: '#fff', padding: '20px', borderRadius: '8px', marginBottom: '20px', textAlign: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' },
  formContainer: { backgroundColor: '#fff', padding: '25px', borderRadius: '8px', marginBottom: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', maxWidth: '600px', margin: '0 auto 20px auto' },
  noShadowForm: { padding: '20px', maxWidth: '500px', margin: '0 auto' },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '15px', marginBottom: '15px' },
  input: { padding: '12px', border: '1px solid #ccc', borderRadius: '4px', fontSize: '1rem', boxSizing: 'border-box', width: '100%' },
  submitContainer: { display: 'flex', justifyContent: 'center', marginTop: '15px', flexWrap: 'wrap' },
  submitBtn: { padding: '12px 30px', backgroundColor: '#1b5e20', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer' },
  searchBox: { marginBottom: '20px' },
  searchInputWrapper: { position: 'relative', display: 'flex', alignItems: 'center' },
  searchInput: { width: '100%', padding: '15px', paddingRight: '40px', border: '1px solid #ccc', borderRadius: '8px', fontSize: '1.1rem', backgroundColor: '#fff' },
  clearSearchInputBtn: { position: 'absolute', right: '10px', background: 'none', border: 'none', fontSize: '1.5rem', color: '#94a3b8', cursor: 'pointer', padding: '0 5px' },

  scrollableTableArea: { flex: 1, overflowY: 'auto', padding: '0 20px 20px 20px' },
  tableContainer: { backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
  tableHeader: { backgroundColor: '#f8f9fa', position: 'sticky', top: 0, borderBottom: '2px solid #dee2e6' },
  td: { padding: '15px', borderBottom: '1px solid #eee' },
  tableRow: { transition: 'background-color 0.2s' },
  expiredBadge: { color: '#d32f2f', fontWeight: 'bold', fontSize: '0.9rem' },
  sellBtn: { padding: '6px 12px', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' },
  stockBtn: { padding: '6px 12px', margin: '0 2px', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' },
  adjustControl: { display: 'flex', alignItems: 'center', gap: '5px' },
  customStockInput: { width: '60px', padding: '5px', borderRadius: '4px', border: '1px solid #ccc', textAlign: 'center' },
  applyStockBtn: { padding: '5px 10px', backgroundColor: '#2e7d32', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' },

  coloredContainer: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(135deg, #e3f2fd 0%, #e8f5e9 50%, #ffebee 100%)' },
  modalBackdrop: { position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 200 },
  sheetModal: { backgroundColor: '#fff', padding: '30px', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', width: '100%', maxWidth: '600px', position: 'relative', textAlign: 'center', maxHeight: '85vh', overflowY: 'auto' },
  closeBtn: { position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', fontWeight: 'bold', color: '#64748b' }
};