import React, { useState } from 'react';
import { GamingListing, Order, PaymentMethod } from '../types/marketplace.ts';
import { MarketplaceStore } from '../services/marketplaceStore.ts';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Lock,
  CreditCard,
  QrCode,
  Building,
  Coins,
  ArrowRight,
  Copy,
  Check,
  AlertCircle,
  Clock,
  Phone,
  Mail,
  User,
} from 'lucide-react';

interface CheckoutModalProps {
  account: GamingListing | null;
  onClose: () => void;
  onOrderSuccess: (order: Order) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  account,
  onClose,
  onOrderSuccess,
}) => {
  if (!account) return null;

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerBgmiIgn, setCustomerBgmiIgn] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [agreedTerms, setAgreedTerms] = useState(true);

  // Card details state
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // Processing state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState(false);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim()) {
      setErrorMsg('Please enter your full name, email, and WhatsApp phone number.');
      return;
    }

    if (!customerEmail.includes('@') || customerEmail.length < 5) {
      setErrorMsg('Please provide a valid email address for receipt delivery.');
      return;
    }

    if (customerPhone.trim().length < 8) {
      setErrorMsg('Please enter a valid phone/WhatsApp number for handover coordination.');
      return;
    }

    if (!agreedTerms) {
      setErrorMsg('Please accept the Escrow Terms & Transfer Agreement to proceed.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Generate synthetic transaction reference
      const txnPrefix = paymentMethod.toUpperCase();
      const txnNumber = Math.floor(1000000000 + Math.random() * 9000000000);
      const transactionId = `${txnPrefix}-TXN-${txnNumber}`;

      const created = await MarketplaceStore.createOrder({
        listingId: account.id,
        accountTitle: account.title,
        game: account.game || 'bgmi',
        price: account.price,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        customerInGameIgn: customerBgmiIgn.trim() || 'Player_IGN',
        paymentMethod,
        paymentStatus: 'paid',
        orderStatus: 'payment_confirmed',
        transactionId,
        notes: 'Payment confirmed via simulated gateway. Escrow agent assigned for credentials handover.',
        sellerId: account.sellerId || 'seller-admin',
        sellerEmail: account.sellerEmail || 'himashudiwanbg@gmail.com',
        sellerName: account.sellerName || 'Verified Store',
      });

      setConfirmedOrder(created);
      onOrderSuccess(created);
    } catch (err) {
      console.error('Checkout error:', err);
      setErrorMsg('Could not process order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyOrderId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedOrderId(true);
    setTimeout(() => setCopiedOrderId(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-[#0d0f17] text-slate-100 shadow-2xl my-6 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#07080d] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-bold text-white tracking-wide">
              {confirmedOrder ? 'Order Confirmed' : 'Secure Escrow Checkout'}
            </span>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5 flex-1">
          {confirmedOrder ? (
            /* Order Success Receipt Screen */
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <CheckCircle2 className="h-10 w-10" />
              </div>

              <div>
                <h3 className="text-2xl font-black text-white">Payment Confirmed &amp; Order Placed!</h3>
                <p className="mt-1 text-xs text-slate-300">
                  Your funds are held safely in our Escrow Vault until you verify account login credentials.
                </p>
              </div>

              {/* Order ID Box */}
              <div className="rounded-xl border border-emerald-500/30 bg-[#080d12] p-4 text-left">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-400 font-mono">Order Tracking ID</div>
                    <div className="text-xl font-mono font-black text-emerald-400">{confirmedOrder.id}</div>
                  </div>
                  <button
                    onClick={() => handleCopyOrderId(confirmedOrder.id)}
                    className="flex items-center gap-1 rounded bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                  >
                    {copiedOrderId ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedOrderId ? 'Copied' : 'Copy ID'}</span>
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs border-t border-slate-800/80 pt-3">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Account Purchased</span>
                    <strong className="text-white truncate block">{confirmedOrder.accountTitle}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Amount Paid</span>
                    <strong className="text-emerald-400 font-mono text-sm">
                      ₹{confirmedOrder.price.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Buyer Name</span>
                    <span className="text-slate-200">{confirmedOrder.customerName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">WhatsApp Phone</span>
                    <span className="text-slate-200">{confirmedOrder.customerPhone}</span>
                  </div>
                </div>
              </div>

              {/* Next Steps for Handover */}
              <div className="rounded-xl border border-slate-800 bg-[#07090e] p-4 text-left space-y-2.5 text-xs">
                <h4 className="font-bold text-emerald-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Next Steps for Account Handover (15 Min Avg)</span>
                </h4>
                <ol className="list-decimal pl-4 space-y-1.5 text-slate-300">
                  <li>
                    Our verified middleman has reached out to <strong className="text-white">{confirmedOrder.customerPhone}</strong> and email.
                  </li>
                  <li>
                    You will receive live video proof of the previous owner unlinking Google Play / Twitter / Email.
                  </li>
                  <li>
                    You connect your own fresh email or phone number to the BGMI account.
                  </li>
                  <li>
                    Once you verify in-game skins and KD, you confirm delivery to release seller payment.
                  </li>
                </ol>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={onClose}
                  className="flex-1 rounded-xl bg-emerald-500 py-3 text-xs font-bold text-black hover:bg-emerald-400 transition-colors"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : (
            /* Checkout Form */
            <form onSubmit={handleSubmitOrder} className="space-y-5">
              {/* Item Summary Card */}
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#07090f] p-3.5">
                <div className="flex items-center gap-3 truncate">
                  <img
                    src={account.screenshots?.[0] || '/src/assets/images/glacier_m416_showcase_1796883012021.jpg'}
                    alt={account.title}
                    referrerPolicy="no-referrer"
                    className="h-12 w-14 rounded-lg object-cover border border-slate-800 shrink-0"
                  />
                  <div className="truncate">
                    <h4 className="text-xs font-bold text-white truncate">{account.title}</h4>
                    <span className="text-[11px] text-slate-400 font-mono">
                      ID: #{account.id} · {account.bgmi?.currentRank || account.freefire?.rank || account.valorant?.rank || 'Verified ID'}
                    </span>
                    <div className="text-[10px] text-emerald-400 font-medium">Sold by: {account.sellerName || 'Himanshu Prime Store'}</div>
                  </div>
                </div>

                <div className="text-right shrink-0 pl-3">
                  <div className="text-xs text-slate-400">Total Due</div>
                  <div className="text-lg font-mono font-black text-emerald-400">
                    ₹{account.price.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Error message */}
              {errorMsg && (
                <div className="rounded-lg bg-rose-950/40 border border-rose-500/40 p-3 text-xs text-rose-300 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Customer Contact Details */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Customer &amp; Handover Coordinates</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-400 font-medium mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 font-medium mb-1">WhatsApp / Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 font-medium mb-1">Email (For Invoice &amp; Receipt) *</label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="e.g. rahul.bgmi@gmail.com"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 font-medium mb-1">Your BGMI In-Game Name (IGN)</label>
                    <input
                      type="text"
                      value={customerBgmiIgn}
                      onChange={(e) => setCustomerBgmiIgn(e.target.value)}
                      placeholder="e.g. Soul_Viper (Optional)"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Methods */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Select Payment Gateway</span>
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      paymentMethod === 'upi'
                        ? 'border-emerald-500 bg-emerald-950/20 text-emerald-300'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    <QrCode className="h-5 w-5 mb-1" />
                    <span>UPI / QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      paymentMethod === 'card'
                        ? 'border-emerald-500 bg-emerald-950/20 text-emerald-300'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    <CreditCard className="h-5 w-5 mb-1" />
                    <span>Cards (RuPay/Visa)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('netbanking')}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      paymentMethod === 'netbanking'
                        ? 'border-emerald-500 bg-emerald-950/20 text-emerald-300'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Building className="h-5 w-5 mb-1" />
                    <span>Net Banking</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('crypto')}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      paymentMethod === 'crypto'
                        ? 'border-emerald-500 bg-emerald-950/20 text-emerald-300'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Coins className="h-5 w-5 mb-1" />
                    <span>USDT Crypto</span>
                  </button>
                </div>

                {/* Gateway Detail View */}
                {paymentMethod === 'upi' && (
                  <div className="rounded-xl border border-slate-800 bg-[#08090f] p-4 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Escrow UPI VPA:</span>
                      <span className="font-mono text-emerald-400 font-bold">bgmivault.escrow@icici</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Supported Apps:</span>
                      <span className="text-slate-200">Google Pay, PhonePe, Paytm, BHIM, Cred</span>
                    </div>
                    <p className="text-[11px] text-slate-500 pt-1">
                      Payment is verified instantly and locked in 3rd party escrow until account is transferred.
                    </p>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="rounded-xl border border-slate-800 bg-[#08090f] p-4 space-y-2.5 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Card Number</label>
                      <input
                        type="text"
                        placeholder="4532 •••• •••• 8910"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-slate-400 mb-1">Expiry (MM/YY)</label>
                        <input
                          type="text"
                          placeholder="08/28"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">CVV</label>
                        <input
                          type="password"
                          maxLength={4}
                          placeholder="•••"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'netbanking' && (
                  <div className="rounded-xl border border-slate-800 bg-[#08090f] p-4 text-xs space-y-2">
                    <span className="text-slate-400 block mb-1">Popular Banks:</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded border border-slate-800 p-2 text-center text-slate-200 bg-slate-900/60 font-medium">
                        HDFC Bank
                      </div>
                      <div className="rounded border border-slate-800 p-2 text-center text-slate-200 bg-slate-900/60 font-medium">
                        State Bank of India
                      </div>
                      <div className="rounded border border-slate-800 p-2 text-center text-slate-200 bg-slate-900/60 font-medium">
                        ICICI Bank
                      </div>
                      <div className="rounded border border-slate-800 p-2 text-center text-slate-200 bg-slate-900/60 font-medium">
                        Axis Bank
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'crypto' && (
                  <div className="rounded-xl border border-slate-800 bg-[#08090f] p-4 text-xs space-y-2 font-mono">
                    <div className="text-slate-400 text-[11px]">USDT (TRC-20 Network):</div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800 text-emerald-400 text-[11px] break-all">
                      TX7mK29FqQn9LzpV4W5yB8cD1eR0tA3sGh
                    </div>
                    <div className="text-slate-500 text-[10px]">
                      Equivalent: ${(account.price / 86).toFixed(2)} USDT
                    </div>
                  </div>
                )}
              </div>

              {/* Terms checkbox */}
              <div className="flex items-start gap-2 text-xs text-slate-400">
                <input
                  type="checkbox"
                  id="escrow-terms"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 rounded accent-emerald-500 cursor-pointer"
                />
                <label htmlFor="escrow-terms" className="cursor-pointer text-[11px] leading-relaxed">
                  I agree to the BGMI Marketplace Escrow Terms. Payment is held until I verify credentials on live video call.
                  No recovery credentials or passwords are ever exposed publicly.
                </label>
              </div>

              {/* Submit CTA */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-emerald-500 py-3.5 px-4 text-sm font-black text-black uppercase tracking-wider transition-all hover:bg-emerald-400 hover:shadow-[0_0_20px_rgba(16,185,129,0.4)] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Lock className="h-4 w-4" />
                  <span>{isSubmitting ? 'Securing Transaction...' : `Pay ₹${account.price.toLocaleString('en-IN')} & Secure Account`}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
