import React, { useState } from 'react';
import { Order } from '../types/marketplace.ts';
import { MarketplaceStore } from '../services/marketplaceStore.ts';
import {
  X,
  Search,
  Package,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
  Phone,
  MessageSquare,
} from 'lucide-react';

interface OrderTrackingModalProps {
  onClose: () => void;
  initialOrderId?: string;
}

export const OrderTrackingModal: React.FC<OrderTrackingModalProps> = ({
  onClose,
  initialOrderId = '',
}) => {
  const [searchId, setSearchId] = useState(initialOrderId);
  const [order, setOrder] = useState<Order | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchId.trim()) return;

    setLoading(true);
    setHasSearched(true);
    try {
      const res = await MarketplaceStore.getOrderById(searchId.trim());
      setOrder(res);
    } catch (err) {
      console.error('Order tracking error:', err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (initialOrderId) {
      handleSearch();
    }
  }, [initialOrderId]);

  const stages = [
    { key: 'placed', label: 'Order Placed', desc: 'Order logged & inventory reserved' },
    { key: 'payment_confirmed', label: 'Payment Confirmed', desc: 'Funds secured in Escrow Vault' },
    { key: 'transfer_in_progress', label: 'Escrow Handover', desc: 'Seller unlinking & video verification' },
    { key: 'completed', label: 'Handover Completed', desc: 'Account verified & transferred' },
  ];

  const getStageIndex = (status?: string) => {
    switch (status) {
      case 'verification_pending':
        return 0;
      case 'payment_confirmed':
        return 1;
      case 'transfer_in_progress':
        return 2;
      case 'completed':
        return 3;
      default:
        return 1;
    }
  };

  const currentStageIndex = getStageIndex(order?.orderStatus);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700 bg-[#0d0f17] text-slate-100 shadow-2xl my-6 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#07080d] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-bold text-white tracking-wide">Live Order &amp; Handover Tracker</span>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5 flex-1">
          {/* Search Bar */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Enter Order ID (e.g. ORD-98214)..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Track'}
            </button>
          </form>

          {/* Quick Demo Pill buttons */}
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Try sample order:</span>
            <button
              type="button"
              onClick={() => {
                setSearchId('ORD-98214');
                MarketplaceStore.getOrderById('ORD-98214').then((res) => {
                  setOrder(res);
                  setHasSearched(true);
                });
              }}
              className="font-mono text-emerald-400 underline hover:text-emerald-300"
            >
              ORD-98214
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => {
                setSearchId('ORD-98215');
                MarketplaceStore.getOrderById('ORD-98215').then((res) => {
                  setOrder(res);
                  setHasSearched(true);
                });
              }}
              className="font-mono text-emerald-400 underline hover:text-emerald-300"
            >
              ORD-98215
            </button>
          </div>

          {order ? (
            /* Order Tracking Result View */
            <div className="space-y-4">
              {/* Order Headline Box */}
              <div className="rounded-xl border border-slate-800 bg-[#08090f] p-4 text-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 font-mono uppercase">Order Reference</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg font-black text-white">{order.id}</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(order.id);
                          setCopiedId(true);
                          setTimeout(() => setCopiedId(false), 2000);
                        }}
                        className="text-slate-400 hover:text-white"
                        title="Copy Order ID"
                      >
                        {copiedId ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        order.orderStatus === 'completed'
                          ? 'bg-emerald-500 text-black'
                          : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      }`}
                    >
                      {order.orderStatus.replace('_', ' ')}
                    </span>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3">
                  <div>
                    <span className="text-slate-500 text-[11px] block">Account Title</span>
                    <strong className="text-white block truncate">{order.accountTitle}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px] block">Escrow Amount</span>
                    <strong className="text-emerald-400 font-mono text-sm block">
                      ₹{order.price.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px] block">Customer</span>
                    <span className="text-slate-300">{order.customerName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px] block">Transaction Ref</span>
                    <span className="text-slate-400 font-mono text-[10px] truncate block">
                      {order.transactionId}
                    </span>
                  </div>
                </div>
              </div>

              {/* Progress Milestones Timeline */}
              <div className="rounded-xl border border-slate-800 bg-[#07090f] p-4 text-xs space-y-3">
                <h4 className="font-bold text-slate-200 uppercase tracking-wider text-[11px]">
                  Fulfillment Timeline
                </h4>

                <div className="space-y-3 relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                  {stages.map((stage, idx) => {
                    const isPassed = idx <= currentStageIndex;
                    const isCurrent = idx === currentStageIndex;

                    return (
                      <div key={stage.key} className="relative">
                        <div
                          className={`absolute -left-6 top-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                            isPassed
                              ? 'bg-emerald-500 text-black'
                              : 'bg-slate-800 text-slate-500 border border-slate-700'
                          }`}
                        >
                          {isPassed ? '✓' : idx + 1}
                        </div>
                        <div className="flex items-center justify-between">
                          <span
                            className={`font-semibold ${
                              isCurrent ? 'text-emerald-400' : isPassed ? 'text-white' : 'text-slate-500'
                            }`}
                          >
                            {stage.label}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] text-emerald-400 font-mono">Current Status</span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">{stage.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Security Transfer Notice */}
              <div className="rounded-xl border border-emerald-950/40 bg-emerald-950/10 p-3.5 text-xs text-slate-300 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-emerald-400 text-[11px]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Escrow Handover Security Protocol Active</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  To protect your account from social engineering, passwords and recovery OTPs are never exchanged
                  in public chat. Our certified middleman will guide you step-by-step through Google Play/Twitter
                  re-linking.
                </p>
                <div className="pt-2 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Assigned Agent: <strong className="text-white">Officer Dev (V-74)</strong></span>
                  <span className="text-emerald-400 font-medium">WhatsApp Support Active</span>
                </div>
              </div>
            </div>
          ) : hasSearched ? (
            <div className="rounded-xl border border-slate-800 bg-[#08090f] p-8 text-center text-xs space-y-2">
              <AlertCircle className="mx-auto h-8 w-8 text-amber-400" />
              <h4 className="font-bold text-white text-sm">Order Not Found</h4>
              <p className="text-slate-400 max-w-xs mx-auto">
                No active order found with ID &quot;{searchId}&quot;. Please verify the Order ID from your receipt or email.
              </p>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 bg-[#07080d] px-5 py-3 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
