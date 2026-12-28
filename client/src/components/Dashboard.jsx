import React, { useState, useEffect } from 'react';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function Dashboard({ username, onLogout })
console.log("Dashboard Username:", username); {
  const [medicines, setMedicines] = useState([]);
  const [accessAllowed, setAccessAllowed] = useState(true);
  const [showAds, setShowAds] = useState(false);
  const [loading, setLoading] = useState(true);
  const [trxId, setTrxId] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState('');
  const [trialInfo, setTrialInfo] = useState({ daysRemaining: 15, code: 'ACTIVE' });

  useEffect(() => {
    if (!username) {
      setLoading(false);
      return;
    }
    checkTrialStatusAndLoadData();
  }, [username]);

  const checkTrialStatusAndLoadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/trial-status/${encodeURIComponent(username)}`);
      if (res.ok) {
        const data = await res.json();
        setAccessAllowed(Boolean(data.accessAllowed));
        setShowAds(Boolean(data.showAds));
        if (data.trial) {
          setTrialInfo(data.trial);
        }
      }
    } catch (err) {
      console.error('Trial check error:', err);
    } finally {
      loadInventory();
    }
  };

  const loadInventory = () => {
    setMedicines([
      { id: 1, name: 'Paracetamol 500mg', category: 'Painkiller', expiry: '31-Dec-2027', price: 2.00, stock: 100 },
      { id: 2, name: 'Napa Extend 665mg', category: 'Painkiller', expiry: '15-Jun-2028', price: 3.00, stock: 144 },
      { id: 3, name: 'Ibuprofen 400mg', category: 'Painkiller', expiry: '20-May-2026', price: 5.00, stock: 81, expired: true },
      { id: 4, name: 'Omeprazole 20mg', category: 'Gastric', expiry: '31-Oct-2028', price: 4.00, stock: 200 },
      { id: 5, name: 'Amoxicillin 500mg', category: 'Antibiotic', expiry: '31-Oct-2026', price: 8.00, stock: 100, expired: true }
    ]);
    setLoading(false);
  };

  const handlePaymentVerification = async (e) => {
    e.preventDefault();
    if (!trxId.trim()) {
      setMessage('দয়া করে ট্রানজেকশন আইডি দিন।');
      return;
    }

    setVerifying(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/verify-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, trxId: trxId.trim(), method: 'bKash', amount: 2500 }),
      });

      const data = await response.json();
      if (response.ok && data?.ok) {
        setAccessAllowed(true);
        setShowAds(false);
        setTrialInfo(prev => ({ ...prev, daysRemaining: 999 }));
        setMessage('🎉 পেমেন্ট সফলভাবে ভেরিফাই হয়েছে!');
      } else {
        setMessage(data?.error || 'পেমেন্ট ভেরিফাই করা যায়নি।');
      }
    } catch (err) {
      setMessage('সার্ভারে সংযোগ করা যাচ্ছে না।');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return <div style={styles.centerMsg}>⏳ ড্যাশবোর্ড প্রস্তুত করা হচ্ছে...</div>;
  }

  return (
    <div style={styles.container}>
      {/* স্থায়ী ও দৃশ্যমান ট্রায়াল ব্যানার */}
      <div style={styles.persistentBanner}>
        ⚡ <strong>সিস্টেম নোটিস:</strong> আপনার ফ্রি ট্রায়াল পিরিয়ড সক্রিয় আছে। মেয়াদ শেষ হতে আর মাত্র <strong>{trialInfo.daysRemaining} দিন</strong> বাকি।
      </div>

      <div style={styles.header}>
        <button style={styles.menuBtn}>☰ মেনু</button>
        <h2 style={styles.title}>💊 safa Pharmacy</h2>
        <div style={styles.headerActions}>
          <span style={styles.userInfo}>👤 {username}</span>
          <button style={styles.billBtn}>🛒 বিল (0)</button>
          <button onClick={onLogout} style={styles.logoutBtn}>লগ আউট</button>
        </div>
      </div>

      {!accessAllowed && (
        <div style={styles.paywallBox}>
          <h2>⚠️ আপনার ফ্রি ট্রায়াল মেয়াদোত্তীর্ণ হয়েছে!</h2>
          <p>নিয়মিত ব্যবহারের জন্য প্রিমিয়াম মেম্বারশিপ ফি ২৫০০ টাকা পরিশোধ করুন।</p>
          <div style={styles.paymentDetails}>
            <p>📱 <strong>বিকাশ:</strong> 01700-000000</p>
          </div>
          <form onSubmit={handlePaymentVerification} style={styles.trxForm}>
            <input
              type="text"
              placeholder="ট্রানজেকশন আইডি (TrxID)..."
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              style={styles.trxInput}
              required
            />
            <button type="submit" style={styles.verifyBtn} disabled={verifying}>
              {verifying ? '⏳ যাচাই হচ্ছে...' : 'পেমেন্ট ভেরিফাই করুন'}
            </button>
          </form>
          {message && <p style={styles.messageBox}>{message}</p>}
        </div>
      )}

      <>
        <div style={styles.statsBar}>
          <div style={styles.statCard}>📦 মোট ড্রাগ: {medicines.length}</div>
          <div style={{...styles.statCard, borderColor: '#dd6b20'}}>⚠️ কম স্টক: 0</div>
          <div style={{...styles.statCard, borderColor: '#e53e3e'}}>⏳ মেয়াদোত্তীর্ণ: {medicines.filter(m => m.expired).length}</div>
        </div>

        <div style={styles.actionRow}>
          <button style={{...styles.actionBtn, backgroundColor: '#38a169'}}>➕ নতুন ওষুধ যোগ করুন</button>
          <button style={{...styles.actionBtn, backgroundColor: '#805ad5'}}>📷 বারকোড স্ক্যান করুন</button>
          <input type="text" placeholder="🔍 ওষুধের নাম লিখে সার্চ করুন" style={styles.searchBox} />
        </div>

        <table style={styles.table}>
          <thead>
            <tr style={styles.th}>
              <th>SL</th><th>NAME</th><th>CATEGORY</th><th>EXPIRY DATE</th><th>PRICE (BDT)</th><th>STOCK</th><th>SALE</th><th>ADJUST STOCK</th>
            </tr>
          </thead>
          <tbody>
            {medicines.map((med, index) => (
              <tr key={med.id} style={{...styles.tr, backgroundColor: med.expired ? '#fff5f5' : '#ffffff'}}>
                <td>{index + 1}</td>
                <td><strong>{med.name}</strong>{med.expired && <span style={styles.expiredBadge}> ⚠️ এক্সপায়ার্ড</span>}</td>
                <td>🏷️ {med.category}</td>
                <td>{med.expiry}</td>
                <td>৳ {med.price.toFixed(2)}</td>
                <td>{med.stock} পিস</td>
                <td><button style={styles.saleBtn}>+ বিল</button></td>
                <td>[-] [+]</td>
              </tr>
            ))}
          </tbody>
        </table>
      </>

      {showAds && (
        <div style={styles.adBanner}>
          <p>Sponsored Advertisement</p>
          <div style={styles.adPlaceholder}>বিজ্ঞাপন স্পেস</div>
        </div>
      )}
    </div>
  );
}

const styles = {
  persistentBanner: {
    backgroundColor: '#ebf8ff',
    color: '#2b6cb0',
    padding: '15px 20px',
    borderRadius: '8px',
    marginBottom: '20px',
    border: '2px solid #3182ce',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: '1.1rem',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
  },
  container: { fontFamily: '"Segoe UI", Roboto, sans-serif', padding: '20px', backgroundColor: '#f7fafc', minHeight: '100vh' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#3182ce', padding: '15px 20px', borderRadius: '8px', color: '#fff', marginBottom: '15px' },
  title: { margin: 0, fontSize: '1.5rem' },
  headerActions: { display: 'flex', alignItems: 'center', gap: '10px' },
  userInfo: { backgroundColor: 'rgba(255,255,255,0.2)', padding: '6px 12px', borderRadius: '4px', fontSize: '0.9rem', fontWeight: 'bold' },
  menuBtn: { padding: '8px 12px', cursor: 'pointer', borderRadius: '4px', border: 'none', fontWeight: 'bold' },
  billBtn: { padding: '8px 12px', backgroundColor: '#dd6b20', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' },
  logoutBtn: { padding: '8px 12px', backgroundColor: '#e53e3e', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' },
  paywallBox: { backgroundColor: '#fff5f5', border: '2px dashed #feb2b2', padding: '30px', borderRadius: '12px', textAlign: 'center', marginBottom: '30px' },
  paymentDetails: { backgroundColor: '#ffffff', padding: '15px', borderRadius: '8px', display: 'inline-block', textAlign: 'left', margin: '20px 0', border: '1px solid #e2e8f0' },
  trxForm: { display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '15px' },
  trxInput: { padding: '10px', width: '250px', borderRadius: '4px', border: '1px solid #cbd5e0' },
  verifyBtn: { padding: '10px 20px', backgroundColor: '#319795', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' },
  messageBox: { marginTop: '20px', fontWeight: '600', color: '#2b6cb0' },
  statsBar: { display: 'flex', gap: '20px', marginBottom: '20px' },
  statCard: { flex: 1, backgroundColor: '#fff', padding: '15px', borderRadius: '8px', borderLeft: '5px solid #3182ce', fontWeight: 'bold', textAlign: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' },
  actionRow: { display: 'flex', gap: '15px', marginBottom: '20px', alignItems: 'center' },
  actionBtn: { padding: '12px 20px', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' },
  searchBox: { padding: '12px', borderRadius: '6px', border: '1px solid #cbd5e0', flexGrow: 1 },
  table: { width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' },
  th: { backgroundColor: '#edf2f7', textAlign: 'left', padding: '12px', borderBottom: '2px solid #e2e8f0' },
  tr: { borderBottom: '1px solid #e2e8f0' },
  expiredBadge: { color: '#e53e3e', fontWeight: 'bold', fontSize: '0.85rem' },
  saleBtn: { backgroundColor: '#3182ce', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' },
  adBanner: { marginTop: '40px', textAlign: 'center', borderTop: '1px solid #cbd5e0', paddingTop: '20px' },
  adPlaceholder: { backgroundColor: '#e2e8f0', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#718096', borderRadius: '8px', marginTop: '10px' },
  centerMsg: { textAlign: 'center', marginTop: '50px', fontSize: '1.2rem', color: '#4a5568' }
};


