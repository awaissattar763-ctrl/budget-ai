'use client'
import { useState, useRef } from 'react'

// ── helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)

const CATEGORIES = [
  { label: 'Food', icon: '🍔', color: '#FF6B6B' },
  { label: 'Transport', icon: '🚗', color: '#4ECDC4' },
  { label: 'Shopping', icon: '🛍️', color: '#FFE66D' },
  { label: 'Health', icon: '💊', color: '#A8E6CF' },
  { label: 'Entertainment', icon: '🎮', color: '#C3B1E1' },
  { label: 'Bills', icon: '📄', color: '#FFB347' },
  { label: 'Income', icon: '💰', color: '#98FB98' },
  { label: 'Other', icon: '📦', color: '#B0C4DE' },
]

const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.label, c]))

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function uid() {
  return Math.random().toString(36).slice(2, 9)
}

const SEED = [
  { id: uid(), desc: 'Grocery Store', amount: -120, category: 'Food', date: '2025-04-28' },
  { id: uid(), desc: 'Monthly Salary', amount: 3500, category: 'Income', date: '2025-04-25' },
  { id: uid(), desc: 'Netflix', amount: -15, category: 'Entertainment', date: '2025-04-22' },
  { id: uid(), desc: 'Uber', amount: -22, category: 'Transport', date: '2025-04-20' },
  { id: uid(), desc: 'Electric Bill', amount: -90, category: 'Bills', date: '2025-04-18' },
  { id: uid(), desc: 'Pharmacy', amount: -45, category: 'Health', date: '2025-04-15' },
  { id: uid(), desc: 'Amazon', amount: -80, category: 'Shopping', date: '2025-04-10' },
  { id: uid(), desc: 'Freelance', amount: 600, category: 'Income', date: '2025-04-08' },
]

// ── mini bar chart ────────────────────────────────────────────────────────────
function MiniBar({ data, color }) {
  const max = Math.max(...data, 1)
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 40 }}>
      {data.map((v, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            height: `${(v / max) * 100}%`,
            background: color,
            borderRadius: '3px 3px 0 0',
            minHeight: 2,
            opacity: i === data.length - 1 ? 1 : 0.45,
            transition: 'height 0.6s ease',
          }}
        />
      ))}
    </div>
  )
}

// ── donut chart ───────────────────────────────────────────────────────────────
function Donut({ slices, size = 120 }) {
  const r = 40, cx = 60, cy = 60, stroke = 16
  const circ = 2 * Math.PI * r
  let offset = 0
  const total = slices.reduce((a, s) => a + s.value, 0) || 1
  return (
    <svg width={size} height={size} viewBox="0 0 120 120">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
      {slices.map((s, i) => {
        const dash = (s.value / total) * circ
        const gap = circ - dash
        const el = (
          <circle
            key={i}
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={s.color}
            strokeWidth={stroke}
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={-offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.8s ease' }}
          />
        )
        offset += dash
        return el
      })}
    </svg>
  )
}

// ── main component ────────────────────────────────────────────────────────────
export default function BudgetTracker() {
  const [txns, setTxns] = useState(SEED)
  const [form, setForm] = useState({
    desc: '', amount: '', category: 'Food',
    date: new Date().toISOString().split('T')[0], type: 'expense',
  })
  const [insight, setInsight] = useState('')
  const [insightLoading, setInsightLoading] = useState(false)
  const [budget, setBudget] = useState(2000)
  const [editBudget, setEditBudget] = useState(false)
  const [tab, setTab] = useState('dashboard')
  const [filter, setFilter] = useState('All')
  const [toast, setToast] = useState(null)
  const budgetRef = useRef()

  const income = txns.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0)
  const expenses = txns.filter((t) => t.amount < 0).reduce((a, t) => a + Math.abs(t.amount), 0)
  const balance = income - expenses
  const budgetUsed = Math.min((expenses / budget) * 100, 100)

  const monthlyData = Array.from({ length: 6 }, (_, i) => {
    const d = new Date()
    d.setMonth(d.getMonth() - (5 - i))
    const m = d.getMonth(), y = d.getFullYear()
    return txns
      .filter((t) => {
        const td = new Date(t.date)
        return td.getMonth() === m && td.getFullYear() === y && t.amount < 0
      })
      .reduce((a, t) => a + Math.abs(t.amount), 0)
  })

  const catSpend = CATEGORIES.filter((c) => c.label !== 'Income').map((c) => ({
    label: c.label,
    color: c.color,
    value: txns
      .filter((t) => t.category === c.label && t.amount < 0)
      .reduce((a, t) => a + Math.abs(t.amount), 0),
  })).filter((s) => s.value > 0)

  const filtered = filter === 'All' ? txns : txns.filter((t) => t.category === filter)
  const sorted = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date))

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2800)
  }

  function addTxn(e) {
    e.preventDefault()
    if (!form.desc || !form.amount) return
    const amt = parseFloat(form.amount) * (form.type === 'expense' ? -1 : 1)
    setTxns((prev) => [{ ...form, id: uid(), amount: amt }, ...prev])
    setForm({ ...form, desc: '', amount: '' })
    showToast('Transaction added!')
  }

  function deleteTxn(id) {
    setTxns((prev) => prev.filter((t) => t.id !== id))
    showToast('Deleted', 'error')
  }

  async function getInsight() {
    setInsightLoading(true)
    setInsight('')
    try {
      const res = await fetch('/api/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactions: txns, budget }),
      })
      const data = await res.json()
      setInsight(data.insight || data.error || 'No insight returned.')
    } catch {
      setInsight('⚠️ Could not connect to AI. Please check your API key in Vercel environment variables.')
    }
    setInsightLoading(false)
  }

  // ── styles ──────────────────────────────────────────────────────────────────
  const S = {
    root: {
      minHeight: '100vh',
      background: '#0A0C10',
      color: '#E8EAF0',
      fontFamily: "'Sora', 'DM Sans', sans-serif",
      paddingBottom: 60,
    },
    header: {
      background: 'linear-gradient(135deg, #0D1117 0%, #161B26 100%)',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
      padding: '20px 24px 0',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    },
    logo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 },
    logoIcon: {
      width: 36, height: 36,
      background: 'linear-gradient(135deg, #00F5A0, #00D9F5)',
      borderRadius: 10,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 18,
    },
    logoText: { fontSize: 18, fontWeight: 700, letterSpacing: '-0.5px', color: '#fff' },
    tabs: { display: 'flex', gap: 4 },
    tab: (active) => ({
      padding: '8px 16px',
      borderRadius: '8px 8px 0 0',
      border: 'none',
      cursor: 'pointer',
      fontSize: 13,
      fontWeight: 600,
      transition: 'all 0.2s',
      background: active ? 'rgba(0,245,160,0.12)' : 'transparent',
      color: active ? '#00F5A0' : 'rgba(255,255,255,0.45)',
      borderBottom: active ? '2px solid #00F5A0' : '2px solid transparent',
      fontFamily: 'inherit',
    }),
    wrap: { maxWidth: 900, margin: '0 auto', padding: '24px 16px' },
    grid3: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 },
    card: {
      background: 'linear-gradient(145deg, #161B26, #1C2333)',
      borderRadius: 16,
      padding: '20px',
      border: '1px solid rgba(255,255,255,0.07)',
      boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
    },
    cardLabel: {
      fontSize: 11, fontWeight: 600, letterSpacing: 1.5,
      color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', marginBottom: 6,
    },
    cardValue: (color) => ({ fontSize: 26, fontWeight: 800, color: color || '#fff', letterSpacing: '-1px' }),
    row2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 },
    formCard: {
      background: 'linear-gradient(145deg, #161B26, #1C2333)',
      borderRadius: 16,
      padding: 20,
      border: '1px solid rgba(255,255,255,0.07)',
      marginBottom: 24,
    },
    input: {
      width: '100%',
      background: 'rgba(255,255,255,0.05)',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: 10,
      padding: '10px 14px',
      color: '#fff',
      fontSize: 14,
      outline: 'none',
      boxSizing: 'border-box',
      fontFamily: 'inherit',
    },
    select: {
      width: '100%',
      background: '#1C2333',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: 10,
      padding: '10px 14px',
      color: '#fff',
      fontSize: 14,
      outline: 'none',
      fontFamily: 'inherit',
    },
    btn: (color) => ({
      background: color || 'linear-gradient(135deg, #00F5A0, #00D9F5)',
      border: 'none',
      borderRadius: 10,
      padding: '11px 20px',
      color: color ? '#fff' : '#0A0C10',
      fontWeight: 700,
      fontSize: 14,
      cursor: 'pointer',
      fontFamily: 'inherit',
      letterSpacing: '-0.2px',
    }),
    typeToggle: { display: 'flex', gap: 8, marginBottom: 16 },
    typeBtn: (active, color) => ({
      flex: 1,
      padding: '9px',
      borderRadius: 10,
      border: `2px solid ${active ? color : 'rgba(255,255,255,0.1)'}`,
      background: active ? `${color}22` : 'transparent',
      color: active ? color : 'rgba(255,255,255,0.4)',
      fontWeight: 700,
      fontSize: 13,
      cursor: 'pointer',
      fontFamily: 'inherit',
      transition: 'all 0.2s',
    }),
    txnItem: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '14px 0',
      borderBottom: '1px solid rgba(255,255,255,0.05)',
    },
    txnIcon: (color) => ({
      width: 40, height: 40, borderRadius: 12,
      background: `${color}22`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 18, flexShrink: 0,
    }),
    bar: { height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginTop: 8 },
    barFill: (pct) => ({
      height: '100%',
      width: `${pct}%`,
      borderRadius: 99,
      background: pct > 85
        ? 'linear-gradient(90deg,#FF6B6B,#FF8E53)'
        : 'linear-gradient(90deg,#00F5A0,#00D9F5)',
      transition: 'width 1s ease',
    }),
    insightBox: {
      background: 'linear-gradient(135deg, rgba(0,245,160,0.08), rgba(0,217,245,0.08))',
      border: '1px solid rgba(0,245,160,0.2)',
      borderRadius: 14,
      padding: 18,
      fontSize: 13.5,
      lineHeight: 1.75,
      whiteSpace: 'pre-wrap',
      minHeight: 80,
      color: 'rgba(255,255,255,0.85)',
    },
    toast: (type) => ({
      position: 'fixed',
      bottom: 24,
      left: '50%',
      transform: 'translateX(-50%)',
      background: type === 'error' ? '#FF6B6B' : '#00F5A0',
      color: type === 'error' ? '#fff' : '#0A0C10',
      borderRadius: 10,
      padding: '10px 22px',
      fontWeight: 700,
      fontSize: 14,
      zIndex: 999,
      boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
    }),
  }

  return (
    <div style={S.root}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; }
        input::placeholder { color: rgba(255,255,255,0.25); }
        select option { background: #1C2333; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius:99px; }
        @media (max-width: 600px) {
          .grid3 { grid-template-columns: 1fr !important; }
          .row2 { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Header */}
      <div style={S.header}>
        <div style={S.logo}>
          <div style={S.logoIcon}>💹</div>
          <span style={S.logoText}>BudgetAI</span>
          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>
            {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
        </div>
        <div style={S.tabs}>
          {[
            { key: 'dashboard', label: '📊 Dashboard' },
            { key: 'transactions', label: '📋 Transactions' },
            { key: 'insights', label: '🤖 AI Insights' },
          ].map((t) => (
            <button key={t.key} style={S.tab(tab === t.key)} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div style={S.wrap}>

        {/* ── DASHBOARD ── */}
        {tab === 'dashboard' && (
          <>
            <div style={{ ...S.grid3 }} className="grid3">
              {[
                { label: 'Total Balance', value: fmt(balance), color: balance >= 0 ? '#00F5A0' : '#FF6B6B' },
                { label: 'Total Income', value: fmt(income), color: '#98FB98' },
                { label: 'Total Expenses', value: fmt(expenses), color: '#FF6B6B' },
              ].map((s) => (
                <div key={s.label} style={S.card}>
                  <div style={S.cardLabel}>{s.label}</div>
                  <div style={S.cardValue(s.color)}>{s.value}</div>
                </div>
              ))}
            </div>

            <div style={{ ...S.row2 }} className="row2">
              {/* Budget Card */}
              <div style={S.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div style={S.cardLabel}>Monthly Budget</div>
                  <button
                    style={{ background: 'none', border: 'none', color: '#00F5A0', cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: 'inherit' }}
                    onClick={() => setEditBudget(!editBudget)}
                  >
                    {editBudget ? 'Save' : 'Edit'}
                  </button>
                </div>
                {editBudget ? (
                  <input
                    ref={budgetRef}
                    type="number"
                    defaultValue={budget}
                    style={{ ...S.input, fontSize: 22, fontWeight: 800, marginBottom: 12 }}
                    onBlur={(e) => { setBudget(parseFloat(e.target.value) || budget); setEditBudget(false) }}
                    autoFocus
                  />
                ) : (
                  <div style={S.cardValue('#fff')}>{fmt(budget)}</div>
                )}
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: 4 }}>
                    <span>Spent: {fmt(expenses)}</span>
                    <span>{budgetUsed.toFixed(0)}%</span>
                  </div>
                  <div style={S.bar}><div style={S.barFill(budgetUsed)} /></div>
                </div>
                <div style={{ marginTop: 16 }}>
                  <div style={S.cardLabel}>Last 6 Months Spend</div>
                  <MiniBar data={monthlyData} color="#00F5A0" />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'rgba(255,255,255,0.25)', marginTop: 4 }}>
                    {Array.from({ length: 6 }, (_, i) => {
                      const d = new Date()
                      d.setMonth(d.getMonth() - (5 - i))
                      return MONTHS[d.getMonth()]
                    }).map((m) => <span key={m}>{m}</span>)}
                  </div>
                </div>
              </div>

              {/* Donut */}
              <div style={S.card}>
                <div style={S.cardLabel}>Spending by Category</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8 }}>
                  <Donut slices={catSpend} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {catSpend.slice(0, 5).map((s) => (
                      <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', flex: 1 }}>{s.label}</span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>{fmt(s.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Transactions */}
            <div style={S.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={S.cardLabel}>Recent Transactions</div>
                <button style={{ ...S.btn(), padding: '6px 14px', fontSize: 12 }} onClick={() => setTab('transactions')}>
                  View All
                </button>
              </div>
              {txns.slice(0, 5).map((t) => {
                const cat = CAT_MAP[t.category] || CAT_MAP['Other']
                return (
                  <div key={t.id} style={S.txnItem}>
                    <div style={S.txnIcon(cat.color)}>{cat.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{t.desc}</div>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>{t.category} · {t.date}</div>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: t.amount > 0 ? '#98FB98' : '#FF6B6B' }}>
                      {t.amount > 0 ? '+' : ''}{fmt(t.amount)}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* ── TRANSACTIONS ── */}
        {tab === 'transactions' && (
          <>
            <div style={S.formCard}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>➕ Add Transaction</div>
              <div style={S.typeToggle}>
                {['expense', 'income'].map((t) => (
                  <button
                    key={t}
                    style={S.typeBtn(form.type === t, t === 'income' ? '#98FB98' : '#FF6B6B')}
                    onClick={() => setForm({ ...form, type: t, category: t === 'income' ? 'Income' : 'Food' })}
                  >
                    {t === 'income' ? '💰 Income' : '💸 Expense'}
                  </button>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                <input
                  placeholder="Description"
                  value={form.desc}
                  onChange={(e) => setForm({ ...form, desc: e.target.value })}
                  style={S.input}
                />
                <input
                  placeholder="Amount"
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  style={S.input}
                />
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  style={S.select}
                >
                  {(form.type === 'income'
                    ? [{ label: 'Income', icon: '💰' }]
                    : CATEGORIES.filter((c) => c.label !== 'Income')
                  ).map((c) => (
                    <option key={c.label} value={c.label}>{c.icon} {c.label}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  style={S.input}
                />
              </div>
              <button style={S.btn()} onClick={addTxn}>Add Transaction</button>
            </div>

            {/* Filter chips */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              {['All', ...CATEGORIES.map((c) => c.label)].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    padding: '6px 14px', borderRadius: 99, border: 'none', cursor: 'pointer',
                    fontSize: 12, fontWeight: 600,
                    background: filter === f ? '#00F5A0' : 'rgba(255,255,255,0.07)',
                    color: filter === f ? '#0A0C10' : 'rgba(255,255,255,0.5)',
                    fontFamily: 'inherit', transition: 'all 0.2s',
                  }}
                >
                  {f}
                </button>
              ))}
            </div>

            <div style={S.card}>
              {sorted.length === 0 && (
                <div style={{ color: 'rgba(255,255,255,0.3)', textAlign: 'center', padding: 32 }}>
                  No transactions found.
                </div>
              )}
              {sorted.map((t) => {
                const cat = CAT_MAP[t.category] || CAT_MAP['Other']
                return (
                  <div key={t.id} style={S.txnItem}>
                    <div style={S.txnIcon(cat.color)}>{cat.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{t.desc}</div>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>{t.category} · {t.date}</div>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: t.amount > 0 ? '#98FB98' : '#FF6B6B', marginRight: 12 }}>
                      {t.amount > 0 ? '+' : ''}{fmt(t.amount)}
                    </div>
                    <button
                      onClick={() => deleteTxn(t.id)}
                      style={{ background: 'rgba(255,107,107,0.15)', border: 'none', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', color: '#FF6B6B', fontSize: 14 }}
                    >
                      ✕
                    </button>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* ── AI INSIGHTS ── */}
        {tab === 'insights' && (
          <>
            <div style={{ ...S.card, marginBottom: 24 }}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>🤖 AI Financial Advisor</div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', marginBottom: 18 }}>
                Claude AI will analyze your {txns.length} transactions and give personalized advice.
              </div>
              <button style={{ ...S.btn(), marginBottom: 18 }} onClick={getInsight} disabled={insightLoading}>
                {insightLoading ? '⏳ Analyzing...' : '✨ Get AI Insights'}
              </button>
              <div style={S.insightBox}>
                {insightLoading && <span style={{ color: 'rgba(255,255,255,0.4)' }}>Thinking...</span>}
                {!insightLoading && !insight && (
                  <span style={{ color: 'rgba(255,255,255,0.25)' }}>
                    Click "Get AI Insights" to analyze your spending patterns.
                  </span>
                )}
                {insight}
              </div>
            </div>

            <div style={{ ...S.grid3 }} className="grid3">
              <div style={S.card}>
                <div style={S.cardLabel}>Savings Rate</div>
                <div style={S.cardValue(income > 0 && balance / income > 0.2 ? '#00F5A0' : '#FF6B6B')}>
                  {income > 0 ? ((balance / income) * 100).toFixed(1) : 0}%
                </div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginTop: 4 }}>
                  {income > 0 && balance / income > 0.2 ? '✅ Healthy' : '⚠️ Below 20%'}
                </div>
              </div>
              <div style={S.card}>
                <div style={S.cardLabel}>Avg Daily Spend</div>
                <div style={S.cardValue('#FFE66D')}>{fmt(expenses / 30)}</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginTop: 4 }}>Per day this month</div>
              </div>
              <div style={S.card}>
                <div style={S.cardLabel}>Top Category</div>
                <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                  {[...catSpend].sort((a, b) => b.value - a.value)[0]?.label || '—'}
                </div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', marginTop: 4 }}>
                  {fmt([...catSpend].sort((a, b) => b.value - a.value)[0]?.value || 0)} spent
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Toast */}
      {toast && <div style={S.toast(toast.type)}>{toast.msg}</div>}
    </div>
  )
}
