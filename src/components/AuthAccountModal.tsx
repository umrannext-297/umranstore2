import React, { useEffect, useState } from 'react';
import {
  X,
  User as UserIcon,
  ShieldCheck,
  Package,
  LogOut,
  Check,
  Lock,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase, type OrderRecord } from '../lib/supabase';
import type { ShippingOption } from '../data/catalogPrices';
import { CurrencyCode, formatPrice } from '../utils/currency';

export type AccountModalTab = 'profile' | 'orders' | 'admin';

interface AuthAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: AccountModalTab;
  currency: CurrencyCode;
  onShowToast?: (msg: string) => void;
  onOpenAdminConsole?: () => void;
}

interface SubscriberRecord {
  id: string;
  email: string;
  created_at: string;
}

const ORDER_STATUS_OPTIONS = [
  'pending-cod',
  'confirmed',
  'processing',
  'shipped',
  'completed',
  'cancelled',
] as const;

export const AuthAccountModal: React.FC<AuthAccountModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'profile',
  currency,
  onShowToast,
  onOpenAdminConsole,
}) => {
  const { user, session, profile, isAdmin, signIn, signInWithGoogle, signUp, signOut, saveProfile } =
    useAuth();

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [activeTab, setActiveTab] = useState<AccountModalTab>(initialTab);

  // Auth form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupAddress, setSignupAddress] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Profile form states
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');
  const [preferredShipping, setPreferredShipping] = useState<ShippingOption>('brunei-muara');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  // Orders & Admin states
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab === 'admin' && !isAdmin ? 'profile' : initialTab);
      setAuthError('');
      setAuthNotice('');
      setProfileMsg('');
    }
  }, [isOpen, initialTab, isAdmin]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setDefaultAddress(profile.default_address || '');
      setPreferredShipping(profile.preferred_shipping || 'brunei-muara');
    }
  }, [profile]);

  const loadMyOrders = async () => {
    if (!user) return;
    setOrdersLoading(true);
    try {
      const { data: ordersData } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const ordersList = (ordersData || []) as OrderRecord[];
      if (ordersList.length > 0) {
        const orderIds = ordersList.map((o) => o.order_id);
        const { data: itemsData } = await supabase
          .from('order_items')
          .select('*')
          .in('order_id', orderIds);

        const grouped: Record<string, OrderRecord['items']> = {};
        for (const item of itemsData || []) {
          const key = String(item.order_id);
          if (!grouped[key]) grouped[key] = [];
          grouped[key]!.push(item);
        }
        setMyOrders(
          ordersList.map((o) => ({
            ...o,
            items: grouped[o.order_id] || [],
          }))
        );
      } else {
        setMyOrders([]);
      }
    } finally {
      setOrdersLoading(false);
    }
  };

  const loadAdminData = async () => {
    if (!session?.access_token || !isAdmin) return;
    setAdminLoading(true);
    setAdminError('');
    try {
      const res = await fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = (await res.json()) as {
        orders?: OrderRecord[];
        subscribers?: SubscriberRecord[];
        error?: string;
      };
      if (!res.ok) {
        setAdminError(data.error || 'Gagal memuatkan data admin.');
      } else {
        setAdminOrders(data.orders || []);
        setSubscribers(data.subscribers || []);
      }
    } catch {
      setAdminError('Ralat rangkaian semasa memuatkan panel admin.');
    } finally {
      setAdminLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !user) return;
    if (activeTab === 'orders') {
      void loadMyOrders();
    } else if (activeTab === 'admin' && isAdmin) {
      void loadAdminData();
    }
  }, [isOpen, user, activeTab, isAdmin]);

  if (!isOpen) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    setAuthBusy(true);
    try {
      if (authMode === 'signin') {
        const res = await signIn(email, password);
        if (res.error) {
          setAuthError(res.error);
        } else {
          onShowToast?.('Berjaya log masuk ke UmranStore.');
          setPassword('');
        }
      } else {
        if (password.length < 6) {
          setAuthError('Kata laluan mestilah sekurang-kurangnya 6 aksara.');
          return;
        }
        const res = await signUp({
          email,
          password,
          fullName: signupName,
          phone: signupPhone,
          defaultAddress: signupAddress,
        });
        if (res.error) {
          setAuthError(res.error);
        } else if (res.needsEmailConfirmation) {
          setAuthNotice(
            'Akaun berjaya didaftarkan! Sila semak emel anda dan klik pautan pengesahan sebelum log masuk untuk checkout.'
          );
          setAuthMode('signin');
          setPassword('');
        } else {
          onShowToast?.('Akaun berjaya didaftarkan & log masuk!');
          setPassword('');
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg('');
    try {
      const res = await saveProfile({
        full_name: fullName,
        phone,
        default_address: defaultAddress,
        preferred_shipping: preferredShipping,
      });
      if (res.error) {
        setProfileMsg(`Ralat: ${res.error}`);
      } else {
        setProfileMsg('Profil berjaya disimpan ke Supabase.');
        onShowToast?.('Profil anda telah dikemas kini.');
      }
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAdminStatusChange = async (orderId: string, nextStatus: string) => {
    if (!session?.access_token) return;
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ orderId, status: nextStatus }),
      });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (res.ok && data.order) {
        setAdminOrders((prev) =>
          prev.map((o) => (o.order_id === orderId ? { ...o, status: data.order!.status } : o))
        );
        onShowToast?.(`Status ${orderId} dikemas kini ke ${nextStatus}.`);
      } else {
        setAdminError(data.error || 'Gagal mengemas kini status.');
      }
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181715]/65 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] bg-[#FAF9F6] border border-[#181715] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-[#181715]/15 flex items-center justify-between bg-[#F3EFEA]">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono-code text-[#4A3B32]/70 uppercase tracking-widest">
              <span>AKAUN PELANGGAN UMRANSTORE</span>
              <span aria-hidden="true">·</span>
              <span className="font-jp">アカウント</span>
            </div>
            <h2 className="text-lg font-black text-[#181715] uppercase tracking-tight flex items-center gap-2 mt-0.5">
              {user ? (
                <>
                  <span>{profile?.full_name || user.email}</span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono-code bg-[#F3E398] text-[#181715] border border-[#181715] px-2 py-0.5 uppercase">
                      <ShieldCheck className="w-3 h-3" />
                      Admin
                    </span>
                  )}
                </>
              ) : authMode === 'signin' ? (
                'Log Masuk Akaun'
              ) : (
                'Daftar Akaun Baru'
              )}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <button
                onClick={async () => {
                  await signOut();
                  onShowToast?.('Anda telah log keluar.');
                }}
                className="px-3 py-1.5 border border-[#181715]/25 text-[11px] font-mono-code font-bold uppercase text-[#181715] hover:bg-[#181715] hover:text-[#FAF9F6] transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Keluar</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 bg-[#181715] text-[#FAF9F6] flex items-center justify-center hover:bg-[#3B2F28] transition-colors cursor-pointer"
              aria-label="Tutup Modal Akaun"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs when signed in */}
        {user && (
          <div className="flex border-b border-[#181715]/15 bg-[#FAF9F6] text-xs font-mono-code">
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex-1 py-3 px-4 uppercase font-bold flex items-center justify-center gap-2 cursor-pointer border-r border-[#181715]/10 ${
                activeTab === 'profile'
                  ? 'bg-[#181715] text-[#FAF9F6]'
                  : 'text-[#4A3B32] hover:bg-[#F3EFEA]'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Profil Saya</span>
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`flex-1 py-3 px-4 uppercase font-bold flex items-center justify-center gap-2 cursor-pointer ${
                isAdmin ? 'border-r border-[#181715]/10' : ''
              } ${
                activeTab === 'orders'
                  ? 'bg-[#181715] text-[#FAF9F6]'
                  : 'text-[#4A3B32] hover:bg-[#F3EFEA]'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Pesanan Saya</span>
            </button>
            {isAdmin && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`flex-1 py-3 px-4 uppercase font-bold flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-[#181715] text-[#F3E398]'
                    : 'text-[#181715] bg-[#F3E398]/35 hover:bg-[#F3E398]/60'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Panel Admin</span>
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {!user ? (
            <div className="space-y-4">
              <button
                type="button"
                disabled={authBusy}
                onClick={async () => {
                  setAuthError('');
                  setAuthBusy(true);
                  const res = await signInWithGoogle();
                  setAuthBusy(false);
                  if (res.error) setAuthError(res.error);
                }}
                className="w-full py-3 px-4 bg-white border border-[#181715] text-[#181715] font-mono-code text-xs font-bold uppercase tracking-wider hover:bg-[#F3EFEA] transition-colors cursor-pointer flex items-center justify-center gap-2.5 disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                <span>Teruskan dengan Google (Gmail)</span>
              </button>

              <div className="flex items-center gap-3 text-[10px] font-mono-code text-[#4A3B32]/60 uppercase">
                <div className="h-px bg-[#181715]/15 flex-1" />
                <span>atau guna emel &amp; kata laluan</span>
                <div className="h-px bg-[#181715]/15 flex-1" />
              </div>

              <div className="flex border border-[#181715] bg-[#F3EFEA] text-xs font-mono-code">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signin');
                    setAuthError('');
                  }}
                  className={`flex-1 py-2.5 uppercase font-bold cursor-pointer ${
                    authMode === 'signin'
                      ? 'bg-[#181715] text-[#FAF9F6]'
                      : 'text-[#4A3B32] hover:text-[#181715]'
                  }`}
                >
                  Log Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthError('');
                  }}
                  className={`flex-1 py-2.5 uppercase font-bold cursor-pointer ${
                    authMode === 'signup'
                      ? 'bg-[#181715] text-[#FAF9F6]'
                      : 'text-[#4A3B32] hover:text-[#181715]'
                  }`}
                >
                  Daftar Baru
                </button>
              </div>

              {authNotice && (
                <div className="p-3 bg-[#8E977E]/20 border border-[#5F7161] text-[#2E3B30] text-xs font-mono-code flex items-start gap-2">
                  <Mail className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authNotice}</span>
                </div>
              )}

              {authError && (
                <div className="p-3 bg-red-50 border border-red-300 text-red-800 text-xs font-mono-code">
                  {authError}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs font-mono-code">
                <div>
                  <label className="block font-bold uppercase mb-1 text-[#181715]">Emel</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="cth. nama@emel.com"
                    className="w-full p-2.5 border border-[#181715]/25 bg-[#F3EFEA] focus:border-[#181715] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase mb-1 text-[#181715]">
                    Kata Laluan
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 aksara"
                    className="w-full p-2.5 border border-[#181715]/25 bg-[#F3EFEA] focus:border-[#181715] focus:outline-none"
                  />
                </div>

                {authMode === 'signup' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block font-bold uppercase mb-1 text-[#181715]">
                          Nama Penuh
                        </label>
                        <input
                          type="text"
                          required
                          value={signupName}
                          onChange={(e) => setSignupName(e.target.value)}
                          placeholder="cth. Dayang Nurin"
                          className="w-full p-2.5 border border-[#181715]/25 bg-[#F3EFEA] focus:border-[#181715] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold uppercase mb-1 text-[#181715]">
                          No. WhatsApp
                        </label>
                        <input
                          type="tel"
                          required
                          value={signupPhone}
                          onChange={(e) => setSignupPhone(e.target.value)}
                          placeholder="cth. +673 812 3456"
                          className="w-full p-2.5 border border-[#181715]/25 bg-[#F3EFEA] focus:border-[#181715] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold uppercase mb-1 text-[#181715]">
                        Alamat Penghantaran Lalai
                      </label>
                      <textarea
                        rows={2}
                        value={signupAddress}
                        onChange={(e) => setSignupAddress(e.target.value)}
                        placeholder="cth. No. 8, Spg 45, Kg Kiarong, BSB"
                        className="w-full p-2.5 border border-[#181715]/25 bg-[#F3EFEA] focus:border-[#181715] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 bg-[#181715] text-[#FAF9F6] font-bold uppercase tracking-wider hover:bg-[#3B2F28] transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {authBusy
                      ? 'Memproses...'
                      : authMode === 'signin'
                      ? 'Log Masuk Sekarang'
                      : 'Daftar & Simpan Profil'}
                  </span>
                </button>
              </form>
            </div>
          ) : activeTab === 'profile' ? (
            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs font-mono-code">
              <div className="p-3 bg-[#F3EFEA] border border-[#181715]/15 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase text-[#4A3B32]/70 block">Emel Akaun</span>
                  <strong className="text-[#181715]">{user.email}</strong>
                </div>
                <span className="px-2 py-0.5 bg-[#181715] text-[#FAF9F6] text-[10px] uppercase">
                  {isAdmin ? 'Admin' : 'Pelanggan'}
                </span>
              </div>

              <div>
                <label className="block font-bold uppercase mb-1 text-[#181715]">Nama Penuh</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama penerima untuk penghantaran"
                  className="w-full p-2.5 border border-[#181715]/25 bg-[#F3EFEA] focus:border-[#181715] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase mb-1 text-[#181715]">
                  Nombor WhatsApp
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+673 812 3456"
                  className="w-full p-2.5 border border-[#181715]/25 bg-[#F3EFEA] focus:border-[#181715] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase mb-1 text-[#181715]">
                  Kaedah Penghantaran Pilihan
                </label>
                <select
                  value={preferredShipping}
                  onChange={(e) => setPreferredShipping(e.target.value as ShippingOption)}
                  className="w-full p-2.5 border border-[#181715]/25 bg-[#F3EFEA] focus:border-[#181715] focus:outline-none"
                >
                  <option value="brunei-muara">Runner Brunei-Muara / Tutong</option>
                  <option value="belait-temburong">Courier Kuala Belait / Temburong</option>
                  <option value="warehouse-pickup">Self-Pickup Warehouse Beribi, BSB</option>
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase mb-1 text-[#181715]">
                  Alamat Penghantaran Tersimpan
                </label>
                <textarea
                  rows={3}
                  value={defaultAddress}
                  onChange={(e) => setDefaultAddress(e.target.value)}
                  placeholder="Alamat rumah atau pejabat untuk auto-isi semasa checkout"
                  className="w-full p-2.5 border border-[#181715]/25 bg-[#F3EFEA] focus:border-[#181715] focus:outline-none"
                />
              </div>

              {profileMsg && (
                <div
                  className={`p-2.5 border text-xs flex items-center gap-2 ${
                    profileMsg.startsWith('Ralat')
                      ? 'bg-red-50 border-red-300 text-red-800'
                      : 'bg-[#8E977E]/20 border-[#5F7161] text-[#2E3B30]'
                  }`}
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{profileMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={profileSaving}
                className="w-full py-3 bg-[#181715] text-[#FAF9F6] font-bold uppercase tracking-wider hover:bg-[#3B2F28] transition-colors cursor-pointer disabled:opacity-60"
              >
                {profileSaving ? 'Menyimpan...' : 'Simpan Profil Saya'}
              </button>
            </form>
          ) : activeTab === 'orders' ? (
            <div className="space-y-4 text-xs font-mono-code">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase text-[#181715]">
                  Sejarah Pesanan ({myOrders.length})
                </span>
                <button
                  onClick={() => void loadMyOrders()}
                  className="px-2.5 py-1 border border-[#181715]/25 hover:bg-[#F3EFEA] cursor-pointer flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Segar Semula</span>
                </button>
              </div>

              {ordersLoading ? (
                <div className="py-10 text-center text-[#4A3B32]">Memuatkan pesanan...</div>
              ) : myOrders.length === 0 ? (
                <div className="py-10 text-center bg-[#F3EFEA] border border-[#181715]/15 p-6 text-[#4A3B32]">
                  Belum ada pesanan direkodkan di bawah akaun anda.
                </div>
              ) : (
                <div className="space-y-3">
                  {myOrders.map((order) => (
                    <div
                      key={order.id}
                      className="p-4 bg-[#F3EFEA] border border-[#181715]/20 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181715]/10 pb-2">
                        <div>
                          <strong className="text-[#181715]">{order.order_id}</strong>
                          <span className="block text-[10px] text-[#4A3B32]/70">
                            {new Date(order.created_at).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-[#181715] text-[#F3E398] text-[10px] uppercase font-bold">
                            {order.status}
                          </span>
                          <span className="font-bold text-[#181715] tabular-nums">
                            {formatPrice(Number(order.total_bnd), currency)}
                          </span>
                        </div>
                      </div>
                      {order.items && order.items.length > 0 && (
                        <ul className="space-y-1 text-[11px] text-[#4A3B32]">
                          {order.items.map((item) => (
                            <li key={item.id} className="flex justify-between">
                              <span>
                                {item.quantity}x {item.product_name} ({item.size}, {item.color})
                              </span>
                              <span className="tabular-nums">
                                {formatPrice(
                                  Number(item.unit_price_bnd) * item.quantity,
                                  currency
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Admin Panel */
            <div className="space-y-5 text-xs font-mono-code">
              <div className="flex items-center justify-between">
                <div className="font-bold uppercase text-[#181715] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#4A3B32]" />
                  <span>Pengurusan Pesanan &amp; Pelanggan</span>
                </div>
                <div className="flex items-center gap-2">
                  {onOpenAdminConsole && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenAdminConsole();
                      }}
                      className="px-3 py-1 bg-[#181715] text-[#F3E398] font-bold uppercase cursor-pointer hover:bg-[#3B2F28]"
                    >
                      Konsol Admin Penuh →
                    </button>
                  )}
                  <button
                    onClick={() => void loadAdminData()}
                    className="px-2.5 py-1 border border-[#181715] bg-[#FAF9F6] hover:bg-[#F3EFEA] cursor-pointer flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Muat Semula</span>
                  </button>
                </div>
              </div>

              {adminError && (
                <div className="p-3 bg-red-50 border border-red-300 text-red-800">
                  {adminError}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-[#F3EFEA] border border-[#181715]/20">
                  <span className="text-[10px] uppercase text-[#4A3B32]/70 block">
                    Jumlah Pesanan
                  </span>
                  <strong className="text-lg text-[#181715] tabular-nums">
                    {adminOrders.length}
                  </strong>
                </div>
                <div className="p-3 bg-[#F3EFEA] border border-[#181715]/20">
                  <span className="text-[10px] uppercase text-[#4A3B32]/70 block">
                    Nilai Jualan (BND)
                  </span>
                  <strong className="text-lg text-[#181715] tabular-nums">
                    BND{' '}
                    {adminOrders
                      .reduce((sum, o) => sum + Number(o.total_bnd || 0), 0)
                      .toFixed(0)}
                  </strong>
                </div>
                <div className="p-3 bg-[#F3EFEA] border border-[#181715]/20">
                  <span className="text-[10px] uppercase text-[#4A3B32]/70 block">
                    Pelanggan Buletin
                  </span>
                  <strong className="text-lg text-[#181715] tabular-nums">
                    {subscribers.length}
                  </strong>
                </div>
              </div>

              {adminLoading ? (
                <div className="py-8 text-center text-[#4A3B32]">Memuatkan data admin...</div>
              ) : (
                <>
                  <div className="space-y-3">
                    <h4 className="font-bold uppercase text-[#181715]">Semua Pesanan</h4>
                    {adminOrders.length === 0 ? (
                      <div className="p-4 bg-[#F3EFEA] border border-[#181715]/15 text-[#4A3B32]">
                        Tiada pesanan lagi.
                      </div>
                    ) : (
                      adminOrders.map((order) => (
                        <div
                          key={order.id}
                          className="p-4 bg-[#F3EFEA] border border-[#181715]/20 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#181715]/10 pb-2">
                            <div>
                              <strong className="text-[#181715]">{order.order_id}</strong>
                              <span className="block text-[10px] text-[#4A3B32]/70">
                                {order.customer_name} · {order.customer_phone}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <select
                                value={order.status}
                                disabled={updatingOrderId === order.order_id}
                                onChange={(e) =>
                                  void handleAdminStatusChange(order.order_id, e.target.value)
                                }
                                className="p-1.5 bg-[#FAF9F6] border border-[#181715] text-[11px] uppercase font-bold cursor-pointer"
                              >
                                {ORDER_STATUS_OPTIONS.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                              <strong className="tabular-nums text-[#181715]">
                                BND {order.total_bnd}
                              </strong>
                            </div>
                          </div>
                          <div className="text-[11px] text-[#4A3B32]">
                            <span>Serahan: {order.shipping_option}</span>
                            {order.customer_address && (
                              <span className="block">Alamat: {order.customer_address}</span>
                            )}
                          </div>
                          {order.items && order.items.length > 0 && (
                            <ul className="text-[11px] text-[#181715]/85 space-y-0.5 pt-1 border-t border-[#181715]/10">
                              {order.items.map((item) => (
                                <li key={item.id}>
                                  • {item.quantity}x {item.product_name} ({item.size} / {item.color})
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="space-y-2 pt-2">
                    <h4 className="font-bold uppercase text-[#181715]">
                      Pelanggan VIP Drop Alerts ({subscribers.length})
                    </h4>
                    {subscribers.length === 0 ? (
                      <div className="p-3 bg-[#F3EFEA] border border-[#181715]/15 text-[#4A3B32]">
                        Tiada langganan emel lagi.
                      </div>
                    ) : (
                      <div className="p-3 bg-[#F3EFEA] border border-[#181715]/20 max-h-40 overflow-y-auto space-y-1">
                        {subscribers.map((sub) => (
                          <div key={sub.id} className="flex justify-between text-[11px]">
                            <span>{sub.email}</span>
                            <span className="text-[#4A3B32]/65">
                              {new Date(sub.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
