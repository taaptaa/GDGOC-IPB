import React, { useState } from 'react';
import { ArrowRight, Check, Coffee, Eye, EyeOff, Leaf, LockKeyhole, Megaphone, Package, ShoppingBag, UserRoundCog } from 'lucide-react';
import { authenticate, DEMO_USERS, ROLE_CONFIG } from './roles';
import './login.css';

const ICONS = { owner: UserRoundCog, cashier: ShoppingBag, logistics: Package, marketing: Megaphone };

export default function Login({ onLogin }) {
  const [role, setRole] = useState('owner');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const demo = DEMO_USERS.find(user => user.role === role);
  function choose(next) { setRole(next); setEmail(''); setPassword(''); setError(''); }
  function submit(event) {
    event.preventDefault();
    const user = authenticate(role, email, password);
    if (!user) { setError('Peran, email, atau kata sandi tidak sesuai. Periksa akun demo yang dipilih.'); return; }
    setError(''); onLogin(user);
  }
  return <main className="login-shell">
    <section className="login-aside" aria-label="Tentang Laris"><a className="login-brand" href="#login"><span><Leaf size={27}/></span>laris.</a><div className="login-aside-copy"><span className="login-kicker"><Coffee size={17}/>Ruang usaha F&B</span><h1>Setiap peran punya ruang untuk bekerja lebih baik.</h1><p>Kelola pesanan, persediaan, dan pertumbuhan usaha dalam satu tempat yang nyaman dipakai bersama tim.</p></div><div className="login-principle"><Check size={19}/><span>Keputusan pembelian stok dan kampanye tetap di tangan tim yang berwenang.</span></div></section>
    <section className="login-main"><div className="login-card"><span className="login-welcome">Selamat datang kembali</span><h2>Masuk ke ruang kerja</h2><p>Pilih peran yang sesuai dengan pekerjaan Anda, lalu masuk menggunakan akun yang ditugaskan.</p>
      <form onSubmit={submit}><fieldset className="role-options"><legend>Pilih peran</legend>{Object.entries(ROLE_CONFIG).map(([id, config]) => { const Icon = ICONS[id]; return <label key={id} className={'role-option ' + (role === id ? 'selected' : '')}><input type="radio" name="role" value={id} checked={role === id} onChange={() => choose(id)}/><span className="role-icon"><Icon size={21}/></span><span className="role-copy"><strong>{config.label}</strong><small>{config.description}</small></span><span className="role-check" aria-hidden="true">{role === id && <Check size={15}/>}</span></label>; })}</fieldset>
        <div className="login-fields"><label>Email<input type="email" name="email" autoComplete="username" value={email} onChange={e => { setEmail(e.target.value); setError(''); }} placeholder="nama@usaha.com" required/></label><label>Kata sandi<span className="password-input"><input type={visible ? 'text' : 'password'} name="password" autoComplete="current-password" value={password} onChange={e => { setPassword(e.target.value); setError(''); }} placeholder="Masukkan kata sandi" required/><button type="button" aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span></label></div>
        {error && <p className="login-error" role="alert">{error}</p>}
        <button className="login-submit" type="submit"><LockKeyhole size={18}/>Masuk sebagai {ROLE_CONFIG[role].label}<ArrowRight size={18}/></button>
      </form><div className="demo-credentials"><div><strong>Coba akun demo {ROLE_CONFIG[role].label}</strong><p>{demo.email} · {demo.password}</p></div><button type="button" onClick={() => { setEmail(demo.email); setPassword(demo.password); setError(''); }}>Isi akun demo</button></div><p className="login-footnote">Prototype lokal. Akun demo ini terbuka dan tidak menyimpan data di server.</p></div></section>
  </main>;
}
