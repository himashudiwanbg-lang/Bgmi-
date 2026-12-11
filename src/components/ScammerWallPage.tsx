import React, { useState, useEffect } from 'react';
import { GameType, ScamReport, UserAccountProfile } from '../types/marketplace.ts';
import { SupabaseMarketplaceService } from '../services/supabaseMarketplace.ts';
import {
  AlertTriangle,
  ShieldAlert,
  Search,
  Filter,
  CheckCircle2,
  Copy,
  Clock,
  ExternalLink,
  PlusCircle,
  X,
  FileWarning,
  ShieldCheck,
  Phone,
  UserX,
  MessageSquare,
} from 'lucide-react';

interface ScammerWallPageProps {
  currentUser: UserAccountProfile;
  onNavigatePage: (page: string) => void;
  onNotification?: (msg: string) => void;
}

export const ScammerWallPage: React.FC<ScammerWallPageProps> = ({
  currentUser,
  onNavigatePage,
  onNotification,
}) => {
  const [reports, setReports] = useState<ScamReport[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGame, setSelectedGame] = useState<GameType | 'all'>('all');
  const [activeTab, setActiveTab] = useState<'verified' | 'all'>('verified');
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    SupabaseMarketplaceService.getScamReports().then(setReports).catch(() => {});
  }, []);

  // Form State for new scam report
  const [formData, setFormData] = useState({
    reportedUsername: '',
    reportedContact: '',
    game: 'bgmi' as GameType,
    description: '',
    evidenceDetails: '',
    screenshotUrl: '',
    reporterName: currentUser.name || '',
    reporterEmail: currentUser.email || '',
  });
  const [formSuccess, setFormSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Filtered reports
  const filteredReports = reports.filter((r) => {
    if (activeTab === 'verified' && r.status !== 'verified') return false;
    if (selectedGame !== 'all' && r.game !== selectedGame) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = r.reportedUsername.toLowerCase().includes(q);
      const matchContact = r.reportedContact.toLowerCase().includes(q);
      const matchDesc = r.description.toLowerCase().includes(q);
      const matchGame = r.game.toLowerCase().includes(q);
      if (!matchName && !matchContact && !matchDesc && !matchGame) return false;
    }
    return true;
  });

  const verifiedCount = reports.filter((r) => r.status === 'verified').length;
  const pendingCount = reports.filter((r) => r.status === 'pending_review').length;

  const handleCopyContact = (contact: string, id: string) => {
    navigator.clipboard.writeText(contact);
    setCopiedId(id);
    if (onNotification) {
      onNotification(`Copied blacklisted contact: ${contact}`);
    }
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formData.reportedUsername.trim() || !formData.reportedContact.trim() || !formData.description.trim()) {
      const msg = 'Please fill out all required fields.';
      setFormError(msg);
      if (onNotification) onNotification(msg);
      return;
    }

    let safeScreenshotUrls: string[] = [];
    if (formData.screenshotUrl.trim()) {
      try {
        const parsed = new URL(formData.screenshotUrl.trim());
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          setFormError('Screenshot proof link must start with https:// or http://.');
          return;
        }
        safeScreenshotUrls = [formData.screenshotUrl.trim()];
      } catch {
        setFormError('Please enter a valid https:// screenshot link or leave it blank.');
        return;
      }
    }

    try {
      await SupabaseMarketplaceService.submitScamReport({
        reportedUsername: formData.reportedUsername.trim(),
        reportedContact: formData.reportedContact.trim(),
        game: formData.game,
        description: formData.description.trim(),
        evidenceDetails: formData.evidenceDetails.trim() || 'Proof details submitted via community fraud desk',
        screenshotUrls: safeScreenshotUrls,
        reporterEmail: formData.reporterEmail || currentUser.email,
        reporterName: formData.reporterName || currentUser.name,
      });

      const refreshed = await SupabaseMarketplaceService.getScamReports();
      setReports(refreshed);
      setFormSuccess(true);
      if (onNotification) {
        onNotification('Scam report submitted successfully! Our fraud moderation team will review evidence.');
      }

      setTimeout(() => {
        setFormSuccess(false);
        setIsSubmitModalOpen(false);
        setFormData({
          reportedUsername: '',
          reportedContact: '',
          game: 'bgmi',
          description: '',
          evidenceDetails: '',
          screenshotUrl: '',
          reporterName: currentUser.name || '',
          reporterEmail: currentUser.email || '',
        });
      }, 2000);
    } catch (err: any) {
      const msg = err?.message || 'Unable to submit scam report.';
      setFormError(msg);
      if (onNotification) onNotification(msg);
    }
  };

  const gameLabels: Record<GameType, string> = {
    bgmi: 'BGMI',
    freefire: 'Free Fire MAX',
    valorant: 'Valorant',
    clashofclans: 'Clash of Clans',
    codm: 'COD Mobile',
    pubg: 'PUBG Mobile',
    other: 'Other Game',
  };

  return (
    <div className="min-h-screen bg-[#07080c] text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header Hero Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-rose-900/50 bg-gradient-to-r from-rose-950/40 via-[#0d0914] to-slate-950 p-6 sm:p-10 mb-8 shadow-2xl">
          <div className="absolute top-0 right-0 -mt-8 -mr-8 h-64 w-64 rounded-full bg-rose-600/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-950/60 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-rose-400 mb-3">
                <AlertTriangle className="h-4 w-4" />
                Community Safety & Fraud Blacklist
              </div>
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white uppercase">
                GAMING STORE <span className="text-rose-500">Scammer Wall</span>
              </h1>
              <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Official Indian gaming fraud registry. Search phone numbers, UPI IDs, Discord handles,
                and character IDs before trading. All verified reports are backed by transaction audit proof.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setIsSubmitModalOpen(true)}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-rose-900/30 hover:from-rose-500 hover:to-rose-600 transition-all cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" />
                Submit a Scam Report
              </button>
              <button
                onClick={() => onNavigatePage('how_it_works')}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                How Escrow Protects You
              </button>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-rose-900/30 pt-6">
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400 font-medium">Verified Blacklisted IDs</div>
              <div className="text-xl sm:text-2xl font-black text-rose-400 mt-1">{verifiedCount} Records</div>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400 font-medium">Under Investigation</div>
              <div className="text-xl sm:text-2xl font-black text-amber-400 mt-1">{pendingCount} Active</div>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400 font-medium">Platform Escrow Safety</div>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-1">100% Protected</div>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400 font-medium">Fraud Resolution Speed</div>
              <div className="text-xl sm:text-2xl font-black text-blue-400 mt-1">&lt; 2 Hours</div>
            </div>
          </div>
        </div>

        {/* Warning Banner */}
        <div className="mb-8 rounded-xl border border-amber-900/40 bg-amber-950/20 p-4 text-sm text-amber-200/90 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-amber-300">CRITICAL SAFETY RULE:</span> Never send direct UPI payments,
            passwords, or Google recovery OTPs via Telegram, WhatsApp, or Instagram DMs. Always conduct transactions
            exclusively through GAMING STORE Escrow Checkout and our built-in verified chat system.
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mb-6 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search blacklisted UPI, phone number (+91), Discord, IGN or suspect name..."
              className="w-full rounded-xl border border-slate-800 bg-[#0f1118] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Game Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
            <button
              onClick={() => setSelectedGame('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedGame === 'all'
                  ? 'bg-rose-600 text-white shadow'
                  : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              All Games
            </button>
            {(['bgmi', 'freefire', 'valorant', 'clashofclans', 'codm'] as GameType[]).map((game) => (
              <button
                key={game}
                onClick={() => setSelectedGame(game)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedGame === game
                    ? 'bg-rose-600 text-white shadow'
                    : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {gameLabels[game]}
              </button>
            ))}
          </div>

          {/* Tab Selector */}
          <div className="flex rounded-lg bg-slate-900 p-1 border border-slate-800">
            <button
              onClick={() => setActiveTab('verified')}
              className={`rounded-md px-3 py-1 text-xs font-bold transition-colors ${
                activeTab === 'verified'
                  ? 'bg-rose-950 text-rose-300 border border-rose-800/60'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Verified Blacklist ({verifiedCount})
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`rounded-md px-3 py-1 text-xs font-bold transition-colors ${
                activeTab === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Submissions ({reports.length})
            </button>
          </div>
        </div>

        {/* Reports List */}
        {filteredReports.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0f1118]/80 p-12 text-center">
            <ShieldCheck className="mx-auto h-12 w-12 text-emerald-400 mb-3" />
            <h3 className="text-lg font-bold text-white">No Scam Records Found</h3>
            <p className="mt-1 text-sm text-slate-400 max-w-md mx-auto">
              No reported scams match your current search query &quot;{searchQuery}&quot;. If you encountered a suspicious
              user or middleman impersonator, submit a report below.
            </p>
            <button
              onClick={() => setIsSubmitModalOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
            >
              <PlusCircle className="h-4 w-4" />
              Report New Fraud Entity
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredReports.map((report) => (
              <div
                key={report.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-rose-900/40 bg-gradient-to-b from-[#13101c] to-[#0a0812] p-6 shadow-xl hover:border-rose-700/60 transition-all"
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {report.status === 'verified' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-950/70 px-3 py-1 text-xs font-extrabold text-rose-300">
                          <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                          VERIFIED BLACKLISTED TRADER
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-950/70 px-3 py-1 text-xs font-bold text-amber-300">
                          <Clock className="h-3.5 w-3.5 text-amber-400" />
                          UNDER INVESTIGATION
                        </span>
                      )}
                      <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-xs font-bold text-slate-300 uppercase">
                        {gameLabels[report.game] || report.game}
                      </span>
                    </div>

                    <span className="text-[11px] text-slate-500">
                      {new Date(report.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  {/* Suspect Handle */}
                  <div className="mb-3">
                    <h3 className="text-lg font-black text-white group-hover:text-rose-400 transition-colors flex items-center gap-2">
                      <UserX className="h-5 w-5 text-rose-400 flex-shrink-0" />
                      {report.reportedUsername}
                    </h3>

                    {/* Contact details with Copy Button */}
                    <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-800 bg-[#07080c] px-3 py-2 text-xs">
                      <div className="flex items-center gap-2 text-rose-400 font-mono font-medium truncate">
                        <Phone className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="truncate">{report.reportedContact}</span>
                      </div>
                      <button
                        onClick={() => handleCopyContact(report.reportedContact, report.id)}
                        className="ml-2 flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                        title="Copy contact"
                      >
                        {copiedId === report.id ? (
                          <span className="flex items-center gap-1 text-emerald-400 text-[10px] font-bold">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Copied
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px]">
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </span>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Incident Description */}
                  <div className="mb-4">
                    <div className="text-xs font-semibold text-slate-400 mb-1">Modus Operandi / Scam Details:</div>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-[#0e0c16] rounded-xl p-3 border border-slate-800/80">
                      {report.description}
                    </p>
                  </div>

                  {/* Evidence Note */}
                  {report.evidenceDetails && (
                    <div className="mb-4 text-xs text-slate-400 flex items-start gap-1.5">
                      <FileWarning className="h-3.5 w-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                      <span>
                        <strong className="text-slate-300">Proof Provided:</strong> {report.evidenceDetails}
                      </span>
                    </div>
                  )}

                  {/* Admin Audit Notes */}
                  {report.adminReviewNotes && (
                    <div className="rounded-xl border border-emerald-900/40 bg-emerald-950/20 p-2.5 text-xs text-emerald-300 flex items-start gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="font-bold">Moderator Verdict:</span> {report.adminReviewNotes}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer attribution */}
                <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Reported by: {report.reporterName || 'Anonymous Gamer'}</span>
                  <span className="text-rose-400/80 font-mono font-semibold">ID: #{report.id}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Safety Tips Bottom Accordion */}
        <div className="mt-12 rounded-2xl border border-slate-800 bg-[#0d0f17] p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-4">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
            <h2 className="text-xl font-black text-white uppercase">How to Avoid Gaming Account Scams in India</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm text-slate-300">
            <div className="rounded-xl border border-slate-800 bg-[#07080c] p-4">
              <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold">
                  1
                </span>
                Never Pay Outside Escrow
              </h4>
              <p className="text-slate-400 leading-relaxed">
                Fraudulent sellers lure you to Telegram or WhatsApp offering discounts. Once you UPI money directly,
                they block you instantly. Always pay through GAMING STORE secured checkout.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#07080c] p-4">
              <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold">
                  2
                </span>
                Verify Complete Unlinks
              </h4>
              <p className="text-slate-400 leading-relaxed">
                Ensure BGMI 7-day email change or Google Play unlinking is completed in live middleman supervision
                before order release. Never accept accounts linked to secondary phone numbers.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#07080c] p-4">
              <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold">
                  3
                </span>
                Check Fake Middleman Groups
              </h4>
              <p className="text-slate-400 leading-relaxed">
                Scammers create clone Telegram channels with fake 50,000 subscribers. GAMING STORE does NOT operate
                anonymous middleman groups; all verified transfers happen inside this web application.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Submit Scam Report Modal */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-xl rounded-2xl border border-rose-900/60 bg-[#0e0c16] p-6 sm:p-8 shadow-2xl">
            <button
              onClick={() => setIsSubmitModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="rounded-xl bg-rose-600/20 p-2 text-rose-400">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-black text-white uppercase">Submit Fraud Alert</h3>
                <p className="text-xs text-slate-400">Help protect the Indian gaming community from scammers</p>
              </div>
            </div>

            {formSuccess ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400 mb-3 animate-bounce" />
                <h4 className="text-lg font-bold text-white">Report Submitted for Verification</h4>
                <p className="mt-1 text-xs text-slate-400 max-w-sm mx-auto">
                  Our anti-fraud team has received your submission. Once bank/chat proofs are audited, this record will
                  appear on the public blacklist.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReport} className="space-y-4">
                {formError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Suspect Handle / Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Scammer_Trader99 / IG: @fake_bgmi_store"
                      value={formData.reportedUsername}
                      onChange={(e) => setFormData({ ...formData, reportedUsername: e.target.value })}
                      className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Suspect Contact / Phone / UPI <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 9812345678 / user@okhdfcbank"
                      value={formData.reportedContact}
                      onChange={(e) => setFormData({ ...formData, reportedContact: e.target.value })}
                      className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Game Affected</label>
                    <select
                      value={formData.game}
                      onChange={(e) => setFormData({ ...formData, game: e.target.value as GameType })}
                      className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3.5 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
                    >
                      <option value="bgmi">BGMI (Battlegrounds Mobile)</option>
                      <option value="freefire">Free Fire MAX</option>
                      <option value="valorant">Valorant</option>
                      <option value="clashofclans">Clash of Clans</option>
                      <option value="codm">Call of Duty Mobile</option>
                      <option value="pubg">PUBG Mobile</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Screenshot / Proof URL</label>
                    <input
                      type="url"
                      placeholder="https://drive.google.com/... or imgur"
                      value={formData.screenshotUrl}
                      onChange={(e) => setFormData({ ...formData, screenshotUrl: e.target.value })}
                      className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Scam Modus Operandi & Details <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe how the fraud happened: Did they take advance UPI? Did they pull back account after 2 days? Include transaction references."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Evidence Summary</label>
                  <input
                    type="text"
                    placeholder="e.g. Bank UTR #901238, WhatsApp chats exported, email reset logs"
                    value={formData.evidenceDetails}
                    onChange={(e) => setFormData({ ...formData, evidenceDetails: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-[#07080c] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none"
                  />
                </div>

                <div className="rounded-xl border border-rose-900/40 bg-rose-950/30 p-3 text-xs text-rose-300">
                  ⚠️ <strong>Notice:</strong> False reports submitted to defame legitimate sellers violate our terms and
                  will lead to permanent platform banning of the reporter&apos;s credentials.
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsSubmitModalOpen(false)}
                    className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-500 shadow-lg shadow-rose-900/30 cursor-pointer"
                  >
                    Submit Report to Moderation
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
