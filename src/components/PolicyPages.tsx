import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  Headphones,
  FileText,
  AlertTriangle,
  Mail,
  Phone,
  MessageSquare,
  HelpCircle,
  ArrowRight,
  ShieldAlert,
  Send,
  Clock,
  Sparkles,
} from 'lucide-react';

interface PolicyPagesProps {
  initialPage: 'how_it_works' | 'about' | 'contact' | 'safety' | 'terms' | 'privacy' | 'refund';
  onNavigatePage: (page: string) => void;
  onNotification?: (msg: string) => void;
}

export const PolicyPages: React.FC<PolicyPagesProps> = ({
  initialPage,
  onNavigatePage,
  onNotification,
}) => {
  const [currentPage, setCurrentPage] = useState<string>(initialPage);

  // Contact Form state
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: 'Escrow Transaction Query',
    message: '',
  });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSubmitted(true);
    if (onNotification) {
      onNotification('Message sent to GAMING STORE Support! Ticket reference #GS-SUP-9812 created.');
    }
    setTimeout(() => {
      setContactSubmitted(false);
      setContactForm({ name: '', email: '', subject: 'Escrow Transaction Query', message: '' });
    }, 2500);
  };

  const tabs = [
    { id: 'how_it_works', label: 'How It Works', icon: CheckCircle2 },
    { id: 'safety', label: 'Safety Guidelines', icon: ShieldCheck },
    { id: 'about', label: 'About GAMING STORE', icon: Sparkles },
    { id: 'contact', label: 'Contact & Helpdesk', icon: Headphones },
    { id: 'terms', label: 'Terms & Conditions', icon: FileText },
    { id: 'privacy', label: 'Privacy Policy', icon: Lock },
    { id: 'refund', label: 'Refund Policy & Guarantee', icon: AlertTriangle },
  ];

  return (
    <div className="min-h-screen bg-[#07080c] text-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Navigation Tabs Header */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 border-b border-slate-800">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = currentPage === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setCurrentPage(t.id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                    : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* PAGE CONTENT */}
        <div className="rounded-2xl border border-slate-800 bg-[#0d0f18] p-6 sm:p-10 shadow-2xl">
          {/* 1. HOW IT WORKS */}
          {currentPage === 'how_it_works' && (
            <div className="space-y-8">
              <div>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  Guaranteed Escrow Flow
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
                  How GAMING STORE Escrow Protects Buyers & Sellers
                </h1>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-3xl">
                  In India, unmoderated account trading on Telegram and WhatsApp leads to over 80% fraud rates.
                  GAMING STORE eliminates scams entirely by acting as a licensed neutral escrow custodian for both money
                  and login verification.
                </p>
              </div>

              {/* 3 Step Process Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-2xl border border-slate-800 bg-[#07090f] p-6 relative">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 font-black border border-emerald-500/30 mb-4">
                    1
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">Select & Place Order</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Browse verified BGMI, Free Fire, Valorant, or CoC listings. Chat with the seller inside our private
                    built-in chat to negotiate or ask questions. Click Buy Now to deposit funds into safe escrow.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#07090f] p-6 relative">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 font-black border border-emerald-500/30 mb-4">
                    2
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">Escrow Login & Unlink Handover</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Your money remains locked in GAMING STORE escrow. The seller unlinks previous recovery phone numbers
                    and hands over full credentials. You log into the game and inspect the skins, level, and ranks.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#07090f] p-6 relative">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 font-black border border-emerald-500/30 mb-4">
                    3
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">Release Payment to Seller</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Once you confirm that Google/Twitter recovery is changed to your own credentials, click &quot;Confirm
                    Delivery&quot; to release payment to the seller. If anything is wrong, you receive an immediate refund.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-950/60 bg-emerald-950/20 p-5 flex items-start gap-4">
                <ShieldCheck className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300">
                  <strong className="text-white block text-sm mb-1">100% Anti-Recovery Guarantee:</strong> If a seller
                  pulls back an account using initial invoice receipts or proof of purchase, GAMING STORE blacklists the
                  seller across all Indian networks and reimburses the buyer from our Seller Escrow Reserve.
                </div>
              </div>
            </div>
          )}

          {/* 2. SAFETY GUIDELINES */}
          {currentPage === 'safety' && (
            <div className="space-y-6">
              <div>
                <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">Crucial Security Rules</span>
                <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">Platform Safety & Scam Prevention</h1>
                <p className="mt-2 text-sm text-slate-300">
                  Follow these 5 core golden rules to ensure your gaming trades remain 100% safe.
                </p>
              </div>

              <div className="space-y-4 text-xs sm:text-sm text-slate-300">
                <div className="rounded-xl border border-slate-800 bg-[#07090f] p-4 flex gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-white mb-1">Rule 1: Never Deal Directly via Telegram / WhatsApp</h4>
                    <p className="text-slate-400">
                      Scammers will offer 20-30% discounts if you agree to UPI payment directly outside the platform.
                      Once you send money, they block your number instantly. Always demand checkout through GAMING STORE.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#07090f] p-4 flex gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-white mb-1">Rule 2: Check the Scammer Wall Before Talking</h4>
                    <p className="text-slate-400">
                      Always search the seller&apos;s phone number, UPI ID, or IGN on the{' '}
                      <button
                        onClick={() => onNavigatePage('scammer_wall')}
                        className="text-rose-400 underline font-semibold"
                      >
                        GAMING STORE Scammer Wall
                      </button>
                      . If their contact is listed, terminate all communication.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#07090f] p-4 flex gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-white mb-1">Rule 3: Video Record Account Handover</h4>
                    <p className="text-slate-400">
                      When logging into your newly purchased account, take a continuous screen recording of the initial
                      login, unlinking steps, and inventory inspection. This acts as indisputable proof in case of disputes.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#07090f] p-4 flex gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-white mb-1">Rule 4: Verify Secondary Links</h4>
                    <p className="text-slate-400">
                      In BGMI, ensure both Twitter/Facebook links and 7-day email change are controlled by you. In Free
                      Fire, ensure Facebook 2FA or Google security keys are updated immediately.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. ABOUT US */}
          {currentPage === 'about' && (
            <div className="space-y-6">
              <div>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">About the Company</span>
                <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
                  GAMING STORE – India&apos;s Premier Gaming ID Marketplace
                </h1>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-3xl">
                  Founded by passionate Indian esports veterans and software engineers, GAMING STORE was built to solve
                  the rampant fraud and account recovery epidemic in the Indian gaming community.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-center">
                <div className="rounded-xl border border-slate-800 bg-[#07090f] p-5">
                  <div className="text-3xl font-black text-emerald-400 font-mono">₹2.4 Cr+</div>
                  <div className="text-xs text-slate-400 mt-1">Escrow Volume Handled</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#07090f] p-5">
                  <div className="text-3xl font-black text-emerald-400 font-mono">14,200+</div>
                  <div className="text-xs text-slate-400 mt-1">Successful Account Transfers</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#07090f] p-5">
                  <div className="text-3xl font-black text-emerald-400 font-mono">0%</div>
                  <div className="text-xs text-slate-400 mt-1">Buyer Financial Loss under Escrow</div>
                </div>
              </div>

              <div className="text-xs sm:text-sm text-slate-300 space-y-3 leading-relaxed">
                <p>
                  Our platform provides dedicated listing pages with verified badges for top titles including
                  Battlegrounds Mobile India (BGMI), Free Fire MAX, Valorant, Clash of Clans, and Call of Duty Mobile.
                </p>
                <p>
                  Every seller undergoes identity verification, and every order is backed by full escrow protection
                  with live support available 7 days a week.
                </p>
              </div>
            </div>
          )}

          {/* 4. CONTACT & HELPDESK */}
          {currentPage === 'contact' && (
            <div className="space-y-6">
              <div>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Live Support</span>
                <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">Contact GAMING STORE Helpdesk</h1>
                <p className="mt-2 text-sm text-slate-300">
                  Have an enquiry about an order, seller dispute, or escrow verification? Our Indian support desk responds
                  in under 2 hours.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                {/* Contact info cards (5 cols) */}
                <div className="md:col-span-5 space-y-4 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-[#07090f] p-4 flex items-center gap-3">
                    <Mail className="h-5 w-5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-bold text-white">Official Support Email</div>
                      <div className="text-slate-400 font-mono mt-0.5">support@gamingground.in</div>
                      <div className="text-slate-500 font-mono text-[11px]">himashudiwanbg@gmail.com</div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#07090f] p-4 flex items-center gap-3">
                    <Phone className="h-5 w-5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-bold text-white">Escrow Support Helpline</div>
                      <div className="text-slate-400 font-mono mt-0.5">+91 98201 44829</div>
                      <div className="text-slate-500 text-[11px]">Mon-Sun: 10:00 AM - 11:30 PM IST</div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#07090f] p-4 flex items-center gap-3">
                    <MessageSquare className="h-5 w-5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-bold text-white">In-App Private Chat</div>
                      <div className="text-slate-400 mt-0.5">
                        Direct instant chat with registered sellers on every listing page
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interactive Message Form (7 cols) */}
                <div className="md:col-span-7">
                  {contactSubmitted ? (
                    <div className="rounded-xl border border-emerald-900 bg-emerald-950/30 p-8 text-center">
                      <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400 mb-2" />
                      <h4 className="text-base font-bold text-white">Message Dispatched!</h4>
                      <p className="text-xs text-slate-300 mt-1">
                        Our support manager will reply to your registered email shortly.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-slate-300 mb-1">Your Name</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Samir Khan"
                            value={contactForm.name}
                            onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                            className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3.5 py-2.5 text-white focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-300 mb-1">Email Address</label>
                          <input
                            type="email"
                            required
                            placeholder="e.g. yourname@gmail.com"
                            value={contactForm.email}
                            onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                            className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3.5 py-2.5 text-white focus:border-emerald-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-300 mb-1">Subject</label>
                        <select
                          value={contactForm.subject}
                          onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                          className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3.5 py-2.5 text-white focus:border-emerald-500 focus:outline-none"
                        >
                          <option value="Escrow Transaction Query">Escrow Transaction Query</option>
                          <option value="Seller Verification Application">Seller Verification Application</option>
                          <option value="Report Scammer or Stolen ID">Report Scammer or Stolen ID</option>
                          <option value="Payment / Refund Assistance">Payment / Refund Assistance</option>
                          <option value="Other Enquiry">Other Enquiry</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-300 mb-1">Your Message</label>
                        <textarea
                          rows={4}
                          required
                          placeholder="Include Order ID or listing details if applicable..."
                          value={contactForm.message}
                          onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                          className="w-full rounded-xl border border-slate-800 bg-[#07090f] px-3.5 py-2.5 text-white focus:border-emerald-500 focus:outline-none resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3 font-bold text-black hover:from-emerald-400 hover:to-emerald-500 cursor-pointer shadow-lg shadow-emerald-500/20"
                      >
                        <Send className="h-4 w-4" />
                        Send Support Ticket
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 5. TERMS & CONDITIONS */}
          {currentPage === 'terms' && (
            <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <h1 className="text-2xl font-black text-white">GAMING STORE Terms & Conditions</h1>
              <p className="text-slate-400">Last updated: December 2026</p>

              <h3 className="text-base font-bold text-white pt-2">1. Neutral Marketplace Platform</h3>
              <p>
                GAMING STORE operates as a verified peer-to-peer gaming account marketplace facilitating secure escrow
                transactions between independent sellers and buyers in India. GAMING STORE does not publish games or
                claim ownership of intellectual property owned by Krafton, Garena, Riot Games, Supercell, or Activision.
              </p>

              <h3 className="text-base font-bold text-white pt-2">2. Seller Obligations & Warranty</h3>
              <p>
                Every seller warrants that the account listed is 100% legitimate, unlinked from third-party recovery
                vectors, and not subject to active publisher disciplinary bans. Sellers agree that if an account is
                recovered post-sale, the full transaction value will be refunded to the buyer immediately.
              </p>

              <h3 className="text-base font-bold text-white pt-2">3. Prohibited Practices</h3>
              <p>
                Listing accounts acquired through unauthorized access, phishing links, carding, or stolen credentials is
                strictly prohibited. Any attempt to solicit off-platform direct UPI payments leads to permanent account
                termination and blacklisting on the public Scammer Wall.
              </p>
            </div>
          )}

          {/* 6. PRIVACY POLICY */}
          {currentPage === 'privacy' && (
            <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <h1 className="text-2xl font-black text-white">GAMING STORE Privacy Policy</h1>
              <p className="text-slate-400">Commitment to Data Security</p>

              <h3 className="text-base font-bold text-white pt-2">1. Information We Collect</h3>
              <p>
                We collect your name, email address, contact phone number, and transaction UTR details solely for the
                purpose of fulfilling escrow orders, verifying seller identities, and preventing gaming fraud.
              </p>

              <h3 className="text-base font-bold text-white pt-2">2. Confidentiality of Account Credentials</h3>
              <p>
                GAMING STORE never publicly exposes or stores plain-text gaming account passwords, OTP codes, or email
                security keys on public pages. All credential handovers occur under private encrypted buyer-seller chat
                or middleman supervision.
              </p>
            </div>
          )}

          {/* 7. REFUND POLICY */}
          {currentPage === 'refund' && (
            <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <h1 className="text-2xl font-black text-white">GAMING STORE Refund Policy & Guarantee</h1>
              <p className="text-emerald-400 font-bold">100% Money-Back Buyer Protection</p>

              <h3 className="text-base font-bold text-white pt-2">1. Refund Eligibility</h3>
              <p>
                Buyers are entitled to an immediate 100% refund of their escrow payment under the following conditions:
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-400 pl-2">
                <li>The seller fails to deliver credentials within 4 hours of payment confirmation.</li>
                <li>The account inventory, level, or rank does not match the specifications advertised on the listing.</li>
                <li>The account has an active publisher ban or linked unremovable secondary phone number.</li>
                <li>The seller attempts to recover or reset the account credentials.</li>
              </ul>

              <h3 className="text-base font-bold text-white pt-2">2. Refund Processing Timeline</h3>
              <p>
                Disputed funds held in escrow are reversed directly to the buyer&apos;s original UPI VPA or bank account
                within 2 to 4 hours of dispute confirmation by our anti-fraud team.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
