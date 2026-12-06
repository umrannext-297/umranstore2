import React, { useEffect, useState } from 'react';
import { Product } from '../data/products';
import { ProductImage } from './ProductImage';
import { CurrencyCode, formatPrice } from '../utils/currency';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Check,
  Tag,
  Lock,
  CreditCard,
  Globe,
  UserCheck,
  MessageCircle,
} from 'lucide-react';

export interface CartItem {
  id: string;
  product: Product;
  size: string;
  color: string;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onOpenAuth: () => void;
  currency: CurrencyCode;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOpenAuth,
  currency,
}) => {
  const { user, session, profile, refreshProfile } = useAuth();
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    discount: number;
    type: 'percent' | 'fixed';
  } | null>(null);
  const [voucherError, setVoucherError] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [gatewayStep, setGatewayStep] = useState<'form' | 'prototype-gateway' | 'success'>('form');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [shippingOption, setShippingOption] = useState<
    'brunei-muara' | 'belait-temburong' | 'warehouse-pickup'
  >('brunei-muara');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'wise' | 'cod'>('card');
  const [demoCardBrand, setDemoCardBrand] = useState<'Visa ···· 4242' | 'Mastercard ···· 8819'>(
    'Visa ···· 4242'
  );
  const [saveToProfile, setSaveToProfile] = useState(true);
  const [authGateNotice, setAuthGateNotice] = useState(false);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.full_name || '');
      setCustomerPhone((prev) => prev || profile.phone || '');
      setCustomerAddress((prev) => prev || profile.default_address || '');
      if (profile.preferred_shipping) {
        setShippingOption(profile.preferred_shipping);
      }
    }
  }, [profile]);

  useEffect(() => {
    if (user) {
      setAuthGateNotice(false);
    }
  }, [user]);

  if (!isOpen) return null;

  const subtotalBND = items.reduce((acc, item) => acc + item.product.price * item.quantity, 0);

  let discountBND = 0;
  if (appliedVoucher) {
    if (appliedVoucher.type === 'percent') {
      discountBND = Math.round(subtotalBND * (appliedVoucher.discount / 100));
    } else {
      discountBND = Math.min(subtotalBND, appliedVoucher.discount);
    }
  }

  const freeShippingThresholdBND = 50;
  const isFreeShipping =
    shippingOption === 'warehouse-pickup' ||
    (shippingOption === 'brunei-muara' && subtotalBND >= freeShippingThresholdBND);

  const shippingFeeBND = isFreeShipping
    ? 0
    : shippingOption === 'brunei-muara'
    ? 3
    : 5;

  const totalBND = Math.max(1, subtotalBND - discountBND + shippingFeeBND);

  const remainingForFreeShippingBND = Math.max(0, freeShippingThresholdBND - subtotalBND);
  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotalBND / freeShippingThresholdBND) * 100)
  );

  const handleApplyVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    setVoucherError('');
    const code = voucherCode.trim().toUpperCase();
    if (!code) return;

    const { data: promo } = await supabase
      .from('promos')
      .select('code, discount_type, discount_value, min_subtotal_bnd, is_active')
      .eq('code', code)
      .eq('is_active', true)
      .maybeSingle();

    if (promo) {
      if (subtotalBND < Number(promo.min_subtotal_bnd || 0)) {
        setVoucherError(
          `Minimum belanja BND ${promo.min_subtotal_bnd} diperlukan untuk kod "${promo.code}".`
        );
        return;
      }
      setAppliedVoucher({
        code: String(promo.code),
        discount: Number(promo.discount_value),
        type: promo.discount_type === 'percent' ? 'percent' : 'fixed',
      });
      setVoucherCode('');
      return;
    }

    if (code === 'GENZ10') {
      setAppliedVoucher({ code: 'GENZ10', discount: 10, type: 'percent' });
      setVoucherCode('');
    } else if (code === 'UMRANVIBES') {
      setAppliedVoucher({ code: 'UMRANVIBES', discount: 8, type: 'fixed' });
      setVoucherCode('');
    } else if (code === 'VIP5') {
      setAppliedVoucher({ code: 'VIP5', discount: 5, type: 'fixed' });
      setVoucherCode('');
    } else {
      setVoucherError('Kod tidak sah. Cuba guna kod "GENZ10", "UMRANVIBES", atau "VIP5".');
    }
  };

  const submitPrototypeCheckout = async () => {
    if (!user || !session?.access_token) {
      setFormError('Anda mesti log masuk atau daftar akaun sebelum menyelesaikan pesanan.');
      setAuthGateNotice(true);
      setIsCheckingOut(false);
      setGatewayStep('form');
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      const res = await fetch('/api/payments/prototype-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          items: items.map((item) => ({
            id: item.product.id,
            size: item.size,
            color: item.color,
            quantity: item.quantity,
          })),
          currency,
          shippingOption,
          gateway: paymentMethod,
          voucherCode: appliedVoucher?.code,
          saveToProfile,
          customer: {
            name: customerName.trim(),
            phone: customerPhone.trim(),
            address: customerAddress.trim(),
          },
        }),
      });

      const data = (await res.json()) as {
        confirmed?: boolean;
        quote?: { orderId: string };
        error?: string;
      };

      if (!res.ok || !data.confirmed) {
        setFormError(data.error || 'Gagal mengesahkan pesanan prototaip.');
        return;
      }

      if (saveToProfile) {
        await refreshProfile();
      }

      setConfirmedOrderId(data.quote?.orderId || 'UMR-BN');
      setGatewayStep('success');
    } catch {
      setFormError('Ralat sambungan pelayan. Sila cuba sebentar lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProceedToCheckout = () => {
    if (!user || !session?.access_token) {
      setAuthGateNotice(true);
      return;
    }
    setAuthGateNotice(false);
    setIsCheckingOut(true);
  };

  const handleFormContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const needsAddress = shippingOption !== 'warehouse-pickup';
    if (!customerName.trim() || !customerPhone.trim() || (needsAddress && !customerAddress.trim())) {
      setFormError('Sila lengkapkan nama, nombor WhatsApp, dan maklumat penghantaran.');
      return;
    }

    if (paymentMethod === 'cod') {
      await submitPrototypeCheckout();
    } else {
      setGatewayStep('prototype-gateway');
    }
  };

  const handleResetAndClose = () => {
    onClearCart();
    setGatewayStep('form');
    setIsCheckingOut(false);
    onClose();
  };

  const whatsappReceiptUrl = (() => {
    const itemLines = items
      .map(
        (i) =>
          `- ${i.quantity}x ${i.product.name} (${i.size}, ${i.color}) = BND ${i.product.price * i.quantity}`
      )
      .join('\n');
    const shippingLabel =
      shippingOption === 'warehouse-pickup'
        ? 'Self-Pickup Warehouse Beribi'
        : shippingOption === 'brunei-muara'
        ? 'Runner Brunei-Muara / Tutong'
        : 'Courier Belait / Temburong';
    const message = [
      `Assalamualaikum UmranStore, ini pengesahan pesanan saya:`,
      `Order ID: #${confirmedOrderId || 'UMR-BN'}`,
      `Nama: ${customerName}`,
      `No. WhatsApp: ${customerPhone}`,
      `Serahan: ${shippingLabel}`,
      customerAddress ? `Alamat: ${customerAddress}` : '',
      `Kaedah Bayaran: ${paymentMethod.toUpperCase()}`,
      '',
      `Item:`,
      itemLines,
      '',
      `Jumlah Bersih: ${formatPrice(totalBND, currency)} (BND ${totalBND})`,
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/6738956139?text=${encodeURIComponent(message)}`;
  })();

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-[#181715]/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF9F6] border-l border-[#181715] h-full flex flex-col justify-between shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-6 border-b border-[#181715]/15 flex items-center justify-between bg-[#FAF9F6]">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono-code text-[#4A3B32]/65 uppercase tracking-widest">
              <span>BEG BELANJA UMRANSTORE</span>
              <span aria-hidden="true">·</span>
              <span className="font-jp">買い物カゴ</span>
            </div>
            <h2 className="text-xl font-black text-[#181715] tracking-tight uppercase">
              {gatewayStep === 'success'
                ? 'Pesanan Disahkan'
                : gatewayStep === 'prototype-gateway'
                ? 'Gerbang Pembayaran (Prototaip)'
                : isCheckingOut
                ? 'Maklumat Penghantaran'
                : `Beg Anda (${items.length})`}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 bg-[#181715] text-[#FAF9F6] flex items-center justify-center hover:bg-[#3B2F28] transition-colors cursor-pointer border border-[#181715]"
            aria-label="Tutup Beg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        {!isCheckingOut && gatewayStep === 'form' && (
          <div className="px-6 py-3 bg-[#F3EFEA] border-b border-[#181715]/10 text-xs font-mono-code">
            {subtotalBND >= freeShippingThresholdBND ? (
              <div className="flex items-center gap-2 text-[#485E4B] font-bold">
                <Check className="w-4 h-4" />
                <span>Layak untuk Free Runner Delivery Brunei-Muara!</span>
              </div>
            ) : (
              <div>
                <div className="flex justify-between text-[#4A3B32] mb-1.5">
                  <span>
                    Tambah lagi{' '}
                    <strong className="text-[#181715]">
                      {formatPrice(remainingForFreeShippingBND, currency)}
                    </strong>{' '}
                    untuk Free Runner
                  </span>
                  <span className="tabular-nums">{freeShippingProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-[#181715]/10 overflow-hidden">
                  <div
                    className="h-full bg-[#4A3B32] transition-all duration-300"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {gatewayStep === 'success' ? (
            <div className="py-10 text-center space-y-4">
              <div className="w-16 h-16 bg-[#5F7161] text-[#FAF9F6] mx-auto flex items-center justify-center border border-[#181715]">
                <Check className="w-8 h-8" />
              </div>

              <div>
                <div className="text-xs font-mono-code text-[#4A3B32]/65 uppercase tracking-widest">
                  ORDER #{confirmedOrderId || 'UMR-BN'} · MOD PROTOTAIP
                </div>
                <h3 className="text-2xl font-black text-[#181715] uppercase mt-1">
                  Pesanan Telah Diterima!
                </h3>
              </div>

              <div className="bg-[#F3EFEA] border border-[#181715]/15 p-4 text-left text-xs font-mono-code space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#4A3B32]/70">Penerima:</span>
                  <span className="font-bold text-[#181715]">{customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A3B32]/70">WhatsApp:</span>
                  <span className="font-bold text-[#181715]">{customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A3B32]/70">Serahan:</span>
                  <span className="font-bold text-[#181715]">
                    {shippingOption === 'warehouse-pickup'
                      ? 'Self-Pickup Warehouse Beribi'
                      : shippingOption === 'brunei-muara'
                      ? 'Runner Brunei-Muara / Tutong'
                      : 'Courier Belait / Temburong'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A3B32]/70">Kaedah Bayaran:</span>
                  <span className="font-bold text-[#181715]">
                    {paymentMethod === 'card'
                      ? `Kad Kredit (${demoCardBrand})`
                      : paymentMethod === 'wise'
                      ? 'Wise Business (Prototaip)'
                      : 'COD (Bayar Tunai)'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#181715]/12 pt-2 text-sm font-bold tabular-nums">
                  <span>Jumlah Bersih:</span>
                  <span>{formatPrice(totalBND, currency)}</span>
                </div>
              </div>

              <p className="text-xs text-[#4A3B32]/85 max-w-xs mx-auto leading-relaxed">
                {shippingOption === 'warehouse-pickup'
                  ? 'Simulasi pesanan berjaya. Bungkusan disediakan di Warehouse Beribi, BSB untuk slot ambil sendiri.'
                  : 'Simulasi pesanan berjaya. Pesanan direkodkan untuk penghantaran runner dari warehouse kami di Brunei.'}
              </p>

              <a
                href={whatsappReceiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 bg-[#485E4B] text-[#FAF9F6] text-xs font-bold font-mono-code uppercase tracking-wider hover:bg-[#3A4D3D] transition-colors flex items-center justify-center gap-2 border border-[#181715]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Hantar Resit ke WhatsApp (+673 895 6139)</span>
              </a>

              <button
                onClick={handleResetAndClose}
                className="w-full py-3 bg-[#181715] text-[#FAF9F6] text-xs font-bold font-mono-code uppercase tracking-wider hover:bg-[#3B2F28] transition-colors cursor-pointer"
              >
                Selesai &amp; Sambung Shopping
              </button>
            </div>
          ) : gatewayStep === 'prototype-gateway' ? (
            /* Clean Prototype Payment Gateway Simulation Step */
            <div className="space-y-4 text-xs font-mono-code">
              <div className="p-4 bg-[#F3EFEA] border border-[#181715]/20 space-y-4">
                <div className="flex items-center justify-between border-b border-[#181715]/12 pb-3">
                  <div className="flex items-center gap-2 font-bold text-[#181715] uppercase">
                    {paymentMethod === 'card' ? (
                      <CreditCard className="w-4 h-4 text-[#4A3B32]" />
                    ) : (
                      <Globe className="w-4 h-4 text-[#4A3B32]" />
                    )}
                    <span>
                      {paymentMethod === 'card'
                        ? 'Kad Kredit / Debit'
                        : 'Wise Business Transfer'}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase text-[#4A3B32] bg-[#F3E398] px-2 py-0.5 border border-[#181715]/20">
                    Mod Prototaip
                  </span>
                </div>

                {paymentMethod === 'card' ? (
                  <div className="space-y-3">
                    <p className="text-[#4A3B32] leading-relaxed">
                      Pilih kad ujian prototaip di bawah untuk mensimulasikan pembayaran kad kredit tanpa caj sebenar.
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {(['Visa ···· 4242', 'Mastercard ···· 8819'] as const).map((cardLabel) => (
                        <button
                          key={cardLabel}
                          type="button"
                          onClick={() => setDemoCardBrand(cardLabel)}
                          className={`p-3 border text-left flex items-center justify-between cursor-pointer ${
                            demoCardBrand === cardLabel
                              ? 'border-[#181715] bg-[#181715] text-[#FAF9F6] font-bold'
                              : 'border-[#181715]/20 bg-[#FAF9F6] text-[#181715]'
                          }`}
                        >
                          <span>{cardLabel}</span>
                          <span className="text-[10px] opacity-75">Kad Ujian</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-[#4A3B32] leading-relaxed">
                      Ringkasan pindahan Wise Business dalam mod prototaip (tiada transaksi wang sebenar dibuat).
                    </p>
                    <div className="bg-[#FAF9F6] border border-[#181715]/15 p-3 space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[#4A3B32]/70">Penerima:</span>
                        <strong className="text-[#181715]">UmranStore Brunei</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#4A3B32]/70">Mata Wang Dipilih:</span>
                        <strong className="text-[#181715]">{currency}</strong>
                      </div>
                      <div className="flex justify-between border-t border-[#181715]/10 pt-1.5">
                        <span className="text-[#4A3B32]/70">Jumlah Pindahan:</span>
                        <strong className="text-[#181715] tabular-nums">
                          {formatPrice(totalBND, currency)}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[#181715]/12 flex items-center justify-between text-sm font-bold text-[#181715] tabular-nums">
                  <span>Jumlah Bayaran:</span>
                  <span>{formatPrice(totalBND, currency)}</span>
                </div>

                {formError && (
                  <div className="p-2.5 bg-red-50 border border-red-300 text-red-800 text-[11px]">
                    {formError}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGatewayStep('form');
                    setFormError('');
                  }}
                  className="w-1/3 py-3 border border-[#181715] text-[#181715] uppercase font-bold hover:bg-[#F3EFEA] cursor-pointer"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={submitPrototypeCheckout}
                  className="w-2/3 py-3 bg-[#181715] text-[#FAF9F6] hover:bg-[#3B2F28] uppercase font-bold border border-[#181715] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {isSubmitting ? 'Mengesahkan...' : 'Sahkan Bayaran (Prototaip)'}
                  </span>
                </button>
              </div>
            </div>
          ) : isCheckingOut ? (
            <form onSubmit={handleFormContinue} className="space-y-4 text-xs font-mono-code">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-300 text-red-800 text-xs">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-[#181715] font-bold uppercase mb-1">Nama Penuh</label>
                <input
                  type="text"
                  required
                  placeholder="cth. Dayang Nurin Aisyah"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full p-2.5 border border-[#181715]/20 focus:border-[#181715] focus:outline-none bg-[#F3EFEA]"
                />
              </div>

              <div>
                <label className="block text-[#181715] font-bold uppercase mb-1">
                  Nombor WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  placeholder="cth. +673 812 3456"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full p-2.5 border border-[#181715]/20 focus:border-[#181715] focus:outline-none bg-[#F3EFEA]"
                />
              </div>

              <div>
                <label className="block text-[#181715] font-bold uppercase mb-1">
                  Kaedah Penghantaran / Pickup
                </label>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setShippingOption('brunei-muara')}
                    className={`p-2.5 border text-left cursor-pointer flex items-center justify-between ${
                      shippingOption === 'brunei-muara'
                        ? 'border-[#181715] bg-[#181715] text-[#FAF9F6] font-bold'
                        : 'border-[#181715]/20 text-[#4A3B32]'
                    }`}
                  >
                    <span>Runner Brunei-Muara / Tutong</span>
                    <span className="text-[11px] tabular-nums">
                      {subtotalBND >= freeShippingThresholdBND ? 'FREE' : formatPrice(3, currency)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShippingOption('belait-temburong')}
                    className={`p-2.5 border text-left cursor-pointer flex items-center justify-between ${
                      shippingOption === 'belait-temburong'
                        ? 'border-[#181715] bg-[#181715] text-[#FAF9F6] font-bold'
                        : 'border-[#181715]/20 text-[#4A3B32]'
                    }`}
                  >
                    <span>Courier Kuala Belait / Temburong</span>
                    <span className="text-[11px] tabular-nums">{formatPrice(5, currency)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShippingOption('warehouse-pickup')}
                    className={`p-2.5 border text-left cursor-pointer flex items-center justify-between ${
                      shippingOption === 'warehouse-pickup'
                        ? 'border-[#181715] bg-[#181715] text-[#FAF9F6] font-bold'
                        : 'border-[#181715]/20 text-[#4A3B32]'
                    }`}
                  >
                    <span>Self-Pickup Warehouse Beribi, BSB</span>
                    <span className="text-[11px]">FREE</span>
                  </button>
                </div>
              </div>

              {shippingOption === 'warehouse-pickup' ? (
                <div className="p-3 bg-[#F3E398]/35 border border-[#181715]/15 text-[11px] text-[#181715] leading-relaxed">
                  <strong className="block mb-0.5">Lokasi Kaunter Warehouse:</strong>
                  Unit 12, Simpang 128, Kawasan Perindustrian Beribi, BSB BE1118. (Ambil parcel mengikut slot WhatsApp).
                </div>
              ) : (
                <div>
                  <label className="block text-[#181715] font-bold uppercase mb-1">
                    Alamat Penghantaran (Kampong / Simpang / Daerah)
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="cth. No. 8, Simpang 45, Kg Kiarong, BSB BE1318..."
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    className="w-full p-2.5 border border-[#181715]/20 focus:border-[#181715] focus:outline-none bg-[#F3EFEA]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[#181715] font-bold uppercase mb-1.5">
                  Kaedah Pembayaran (Prototaip)
                </label>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-2.5 border text-left cursor-pointer flex items-center justify-between ${
                      paymentMethod === 'card'
                        ? 'border-[#181715] bg-[#181715] text-[#FAF9F6] font-bold'
                        : 'border-[#181715]/20 text-[#4A3B32]'
                    }`}
                  >
                    <div>
                      <span>Kad Kredit / Debit</span>
                      <span className="block text-[10px] opacity-75">
                        Visa · Mastercard · Mod Prototaip
                      </span>
                    </div>
                    <span className="text-[10px] uppercase opacity-80">Demo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('wise')}
                    className={`p-2.5 border text-left cursor-pointer flex items-center justify-between ${
                      paymentMethod === 'wise'
                        ? 'border-[#181715] bg-[#181715] text-[#FAF9F6] font-bold'
                        : 'border-[#181715]/20 text-[#4A3B32]'
                    }`}
                  >
                    <div>
                      <span>Wise Business (Multi-Currency)</span>
                      <span className="block text-[10px] opacity-75">
                        BND · IDR · MYR · Mod Prototaip
                      </span>
                    </div>
                    <span className="text-[10px] uppercase opacity-80">Demo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`p-2.5 border text-left cursor-pointer flex items-center justify-between ${
                      paymentMethod === 'cod'
                        ? 'border-[#181715] bg-[#181715] text-[#FAF9F6] font-bold'
                        : 'border-[#181715]/20 text-[#4A3B32]'
                    }`}
                  >
                    <div>
                      <span>Cash on Delivery (Runner Brunei)</span>
                      <span className="block text-[10px] opacity-75">
                        Bayar tunai waktu runner sampai / pickup
                      </span>
                    </div>
                    <span className="text-[10px] uppercase opacity-80">Sedia</span>
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 p-2.5 bg-[#F3EFEA] border border-[#181715]/15 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveToProfile}
                  onChange={(e) => setSaveToProfile(e.target.checked)}
                  className="accent-[#181715]"
                />
                <span className="text-[11px] text-[#181715]">
                  Simpan maklumat penghantaran ini ke profil saya
                </span>
              </label>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsCheckingOut(false)}
                  className="w-1/3 py-3 border border-[#181715] text-[#181715] uppercase font-bold hover:bg-[#F3EFEA] transition-colors cursor-pointer"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-2/3 py-3 bg-[#181715] text-[#FAF9F6] uppercase font-bold hover:bg-[#3B2F28] transition-colors border border-[#181715] cursor-pointer tabular-nums disabled:opacity-60"
                >
                  {isSubmitting
                    ? 'Memproses...'
                    : `Teruskan (${formatPrice(totalBND, currency)})`}
                </button>
              </div>
            </form>
          ) : items.length === 0 ? (
            <div className="py-20 text-center">
              <div className="w-12 h-12 bg-[#F3EFEA] border border-[#181715]/20 mx-auto flex items-center justify-center text-[#4A3B32] mb-4 font-mono-code font-bold">
                0
              </div>
              <h3 className="text-base font-bold text-[#181715] uppercase">Beg Belanja Kosong</h3>
              <p className="text-xs text-[#4A3B32]/80 mt-1 max-w-xs mx-auto">
                Anda belum menambah pakaian ke dalam beg. Terokai koleksi modest Gen Z sekarang.
              </p>
              <button
                onClick={onClose}
                className="mt-6 px-6 py-2.5 bg-[#181715] text-[#FAF9F6] text-xs font-mono-code font-bold uppercase hover:bg-[#3B2F28] transition-colors cursor-pointer"
              >
                Mula Membeli
              </button>
            </div>
          ) : (
            items.map((item) => {
              const matchedHex =
                item.product.colors.find((c) => c.name === item.color)?.hex ||
                item.product.colors[0]?.hex ||
                '#F3E398';

              return (
                <div
                  key={item.id}
                  className="p-3 bg-[#F3EFEA]/70 border border-[#181715]/14 flex items-center gap-4 hover:border-[#4A3B32] transition-all"
                >
                  <div className="w-20 aspect-[4/3] border border-[#181715]/12 shrink-0 overflow-hidden">
                    <ProductImage product={item.product} colorHex={matchedHex} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-mono-code text-[#4A3B32]/60 uppercase">
                      {item.product.code}
                    </div>
                    <h4 className="text-xs font-bold text-[#181715] truncate">{item.product.name}</h4>
                    <div className="text-[11px] font-mono-code text-[#4A3B32]/80 mt-0.5">
                      Saiz: <strong className="text-[#181715]">{item.size}</strong> · {item.color}
                    </div>
                    <div className="text-xs font-mono-code font-bold text-[#181715] mt-1 tabular-nums">
                      {formatPrice(item.product.price, currency)}
                    </div>
                  </div>

                  <div className="flex flex-col items-end justify-between self-stretch shrink-0">
                    <button
                      onClick={() => onRemoveItem(item.id)}
                      className="text-[#4A3B32]/50 hover:text-red-700 transition-colors cursor-pointer p-1"
                      title="Buang dari beg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-center border border-[#181715]/20 bg-[#FAF9F6]">
                      <button
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        className="p-1 hover:bg-[#F3EFEA] transition-colors cursor-pointer"
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 text-xs font-mono-code font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        className="p-1 hover:bg-[#F3EFEA] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer Summary */}
        {!isCheckingOut && gatewayStep === 'form' && items.length > 0 && (
          <div className="p-6 border-t border-[#181715]/15 bg-[#FAF9F6] space-y-4">
            <div>
              {appliedVoucher ? (
                <div className="flex items-center justify-between p-2.5 bg-[#8E977E]/20 border border-[#5F7161]/40 text-xs font-mono-code text-[#2E3B30]">
                  <div className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    <span>
                      Kod "{appliedVoucher.code}" Digunakan (-{formatPrice(discountBND, currency)})
                    </span>
                  </div>
                  <button
                    onClick={() => setAppliedVoucher(null)}
                    className="text-xs underline hover:text-[#181715] cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyVoucher} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Kod Voucher (cth. GENZ10)"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs font-mono-code border border-[#181715]/20 uppercase focus:border-[#181715] focus:outline-none bg-[#F3EFEA]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#181715] text-[#FAF9F6] text-xs font-mono-code font-bold uppercase hover:bg-[#3B2F28] transition-colors cursor-pointer"
                  >
                    Guna
                  </button>
                </form>
              )}
              {voucherError && (
                <div className="text-[11px] font-mono-code text-red-700 mt-1">{voucherError}</div>
              )}
            </div>

            <div className="space-y-1.5 text-xs font-mono-code pt-2 border-t border-[#181715]/10">
              <div className="flex justify-between text-[#4A3B32] tabular-nums">
                <span>Jumlah Kasar:</span>
                <span>{formatPrice(subtotalBND, currency)}</span>
              </div>

              {discountBND > 0 && (
                <div className="flex justify-between text-[#485E4B] font-bold tabular-nums">
                  <span>Diskaun:</span>
                  <span>- {formatPrice(discountBND, currency)}</span>
                </div>
              )}

              <div className="flex justify-between text-[#4A3B32] tabular-nums">
                <span>Penghantaran:</span>
                <span>{shippingFeeBND === 0 ? 'FREE' : formatPrice(shippingFeeBND, currency)}</span>
              </div>

              <div className="flex justify-between text-base font-black text-[#181715] pt-2 border-t border-[#181715]/15 tabular-nums">
                <span>Jumlah Bayaran:</span>
                <span>{formatPrice(totalBND, currency)}</span>
              </div>
            </div>

            {authGateNotice && !user && (
              <div className="p-3 bg-[#F3E398]/45 border border-[#181715] text-xs font-mono-code space-y-2.5">
                <div className="flex items-start gap-2 text-[#181715]">
                  <UserCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block uppercase">Daftar / Log Masuk Diperlukan</strong>
                    <span className="text-[11px] text-[#4A3B32]">
                      Pengguna yang belum mendaftar tidak boleh menyelesaikan checkout. Sila log masuk atau daftar akaun terlebih dahulu.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="w-full py-2.5 bg-[#181715] text-[#FAF9F6] font-bold uppercase tracking-wider hover:bg-[#3B2F28] transition-colors cursor-pointer"
                >
                  Log Masuk / Daftar Sekarang
                </button>
              </div>
            )}

            <button
              onClick={handleProceedToCheckout}
              className="w-full py-3.5 px-4 bg-[#181715] text-[#FAF9F6] hover:bg-[#3B2F28] text-xs font-bold font-mono-code uppercase tracking-widest flex items-center justify-center gap-2 border border-[#181715] transition-all cursor-pointer active:scale-98"
            >
              <span>
                {user ? 'Teruskan Ke Pembayaran' : 'Log Masuk untuk Checkout'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="text-center text-[10px] font-mono-code text-[#4A3B32]/60 flex items-center justify-center gap-1.5">
              <Lock className="w-3 h-3" />
              <span>Kad Kredit · Wise Business · Runner COD (Prototaip)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
