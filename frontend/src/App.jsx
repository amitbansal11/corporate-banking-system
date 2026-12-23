import React, { useEffect, useState } from 'react';
import { getAccounts, getTransfers, createTransfer, decideTransfer } from './api';

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
const tabs = ['Overview', 'Accounts', 'Transfers', 'Approvals'];

export default function App() {
  const [page, setPage] = useState('Overview');
  const [user, setUser] = useState('maker');
  const [accounts, setAccounts] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ fromAccountId: 'operating', toAccountId: 'payroll', amount: '', purpose: '' });

  async function refresh() {
    const [a, t] = await Promise.all([getAccounts(), getTransfers()]);
    setAccounts(a); setTransfers(t);
  }
  useEffect(() => { refresh().catch(e => setError(e.message)); }, []);
  async function run(action, success) {
    setBusy(true); setError(''); setNotice('');
    try { await action(); await refresh(); setNotice(success); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  const pending = transfers.filter(t => t.status === 'PENDING_APPROVAL');
  const balance = accounts.reduce((sum, a) => sum + a.balance, 0);
  const nameOf = id => accounts.find(a => a.id === id)?.name || id;

  async function submit(e) {
    e.preventDefault();
    await run(() => createTransfer({ ...form, amount: Number(form.amount), makerId: user }), 'Transfer submitted for approval.');
    setForm(f => ({ ...f, amount: '', purpose: '' }));
  }
  async function decision(id, action) {
    await run(() => decideTransfer(id, { checkerId: user, action }), `Transfer ${action.toLowerCase()}.`);
  }

  return <div className="shell">
    <header className="topbar"><div className="brand"><span className="leaf">◈</span><strong>LTM</strong><span className="muted">· Demo</span></div>
      <nav aria-label="Main navigation">{tabs.map(tab => <button type="button" key={tab} className={page === tab ? 'active' : ''} onClick={() => { setPage(tab); setError(''); setNotice(''); }}>{tab}</button>)}</nav>
      <label className="user">Demo role <select value={user} onChange={e => setUser(e.target.value)}><option value="maker">Maker User</option><option value="checker">Checker User</option></select></label>
    </header>
    <main>
      {error && <div className="alert error" role="alert">{error}</div>}
      {notice && <div className="alert success" role="status">{notice}</div>}
      {page === 'Overview' && <><h1>Treasury overview</h1><section className="hero"><div><span>Available balance</span><div className="heroValue">{money(balance)}</div></div><button className="creamButton" onClick={() => setPage('Transfers')}>New transfer →</button></section>
        <div className="overviewGrid"><section className="card"><h2>Cash position</h2><p className="muted">Illustrative trend · balances are demo data</p><div className="chart"><svg viewBox="0 0 600 190" preserveAspectRatio="none" role="img" aria-label="Illustrative cash position trend"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#b5e3cc" stopOpacity=".75"/><stop offset="1" stopColor="#b5e3cc" stopOpacity="0"/></linearGradient></defs><path d="M0 150 L70 132 L135 106 L200 115 L270 84 L335 99 L400 70 L470 82 L530 50 L600 25 L600 190 L0 190 Z" fill="url(#fill)"/><path d="M0 150 L70 132 L135 106 L200 115 L270 84 L335 99 L400 70 L470 82 L530 50 L600 25" fill="none" stroke="#13845b" strokeWidth="4"/></svg></div><div className="chartAxis"><span>Day 1</span><span>Day 15</span><span>Day 30</span></div></section>
        <div className="sideStats"><div className="statRow"><div className="mint"><span>Pending approvals</span><strong>{pending.length}</strong></div><div className="mint"><span>Transfers</span><strong>{transfers.length}</strong></div></div><section className="card"><h2>Recent activity</h2>{transfers.length ? transfers.slice(0, 3).map(t => <div className="activity" key={t.id}><div><strong>{t.reference}</strong><small>{nameOf(t.fromAccountId)} → {nameOf(t.toAccountId)}</small></div><div><strong>{money(t.amount)}</strong><small className="status">{t.status.replaceAll('_', ' ')}</small></div></div>) : <p>No transfers yet.</p>}</section></div></div></>}
      {page === 'Accounts' && <><h1>Corporate accounts</h1><section className="summary"><span>Total balance</span><strong>{money(balance)}</strong></section><section className="card tableWrap"><table><thead><tr><th>Account name</th><th>Account number</th><th>Currency</th><th>Available balance</th></tr></thead><tbody>{accounts.map(a => <tr key={a.id}><td>{a.name}</td><td>•• {a.lastFour}</td><td>INR</td><td>{money(a.balance)}</td></tr>)}</tbody></table></section></>}
      {page === 'Transfers' && <><h1>New fund transfer</h1><form className="card transferForm" onSubmit={submit}><label>From account<select value={form.fromAccountId} onChange={e => setForm({ ...form, fromAccountId: e.target.value })}>{accounts.map(a => <option key={a.id} value={a.id}>{a.name} (•• {a.lastFour}) · {money(a.balance)}</option>)}</select></label><label>To account<select value={form.toAccountId} onChange={e => setForm({ ...form, toAccountId: e.target.value })}>{accounts.map(a => <option key={a.id} value={a.id}>{a.name} (•• {a.lastFour})</option>)}</select></label><label>Amount (₹)<input type="number" min="0.01" step="0.01" required value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="10000"/></label><label>Purpose<input required maxLength="120" value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })} placeholder="Payroll funding"/></label><div className="formFooter"><button className="primary" disabled={busy || accounts.length < 2}>Submit for approval</button><span className="muted">A different user must approve this transfer.</span></div></form></>}
      {page === 'Approvals' && <><h1>Transfer approvals</h1><p className="muted">{pending.length} pending · Switch to Checker User to review maker submissions.</p><div className="approvalList">{pending.length === 0 ? <section className="card">No pending transfers.</section> : pending.map(t => <section className="card approval" key={t.id}><div className="approvalHead"><h2>{t.reference} · {money(t.amount)}</h2><span className="badge">Pending approval</span></div><div className="details"><div><span>From account</span><strong>{nameOf(t.fromAccountId)}</strong></div><div><span>To account</span><strong>{nameOf(t.toAccountId)}</strong></div><div><span>Purpose</span><strong>{t.purpose}</strong></div><div><span>Submitted by</span><strong>{t.makerId === 'maker' ? 'Maker User' : 'Checker User'}</strong></div></div><div className="actions"><button className="primary" disabled={busy || user === t.makerId} onClick={() => decision(t.id, 'APPROVE')}>Approve</button><button className="secondary" disabled={busy || user === t.makerId} onClick={() => decision(t.id, 'REJECT')}>Reject</button></div>{user === t.makerId && <small className="muted">You cannot approve your own transfer.</small>}</section>)}</div></>}
    </main><footer>Training environment · Simulated balances and payment decisions</footer>
  </div>;
}
