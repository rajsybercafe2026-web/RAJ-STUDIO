import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Link2, MessageCircle, QrCode, X } from 'lucide-react';
import type { StudioInfo } from '../types';
import { StudioLogo } from './StudioLogo';

interface ShareQrModalProps {
  isOpen: boolean;
  studioInfo: StudioInfo;
  onClose: () => void;
}

function getDefaultShareUrl(): string {
  if (typeof window === 'undefined') {
    return 'https://ais-pre-eod62wazfj4vtyvw2e6e32-344746913032.asia-northeast1.run.app';
  }
  const { origin, hostname, protocol } = window.location;
  if (hostname.startsWith('ais-dev-')) {
    return `${protocol}//${hostname.replace(/^ais-dev-/, 'ais-pre-')}`;
  }
  return origin;
}

export const ShareQrModal: React.FC<ShareQrModalProps> = ({ isOpen, studioInfo, onClose }) => {
  const [shareUrl, setShareUrl] = useState<string>(getDefaultShareUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setShareUrl(getDefaultShareUrl());
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !shareUrl.trim()) return;
    QRCode.toDataURL(shareUrl.trim(), {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: '#09090B', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [isOpen, shareUrl]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl.trim()).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handleDownloadPoster = async () => {
    if (!shareUrl.trim()) return;
    try {
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, shareUrl.trim(), {
        width: 440,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: { dark: '#09090B', light: '#FFFFFF' },
      });

      const poster = document.createElement('canvas');
      poster.width = 720;
      poster.height = 900;
      const ctx = poster.getContext('2d');
      if (!ctx) return;

      // Dark luxury backdrop
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, poster.width, poster.height);

      // Gold hairline frame
      ctx.strokeStyle = '#E5A93C';
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 28, poster.width - 56, poster.height - 56);

      // Studio Name
      ctx.fillStyle = '#E5A93C';
      ctx.font = '600 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SCAN TO EXPLORE PORTFOLIO & BOOK', poster.width / 2, 92);

      ctx.fillStyle = '#FAF9F6';
      ctx.font = '700 34px Georgia, serif';
      ctx.fillText(studioInfo.name, poster.width / 2, 142);

      ctx.fillStyle = '#D4D4D8';
      ctx.font = '500 20px sans-serif';
      ctx.fillText('Wedding Photography & 4K Videography · Starting ₹15,000', poster.width / 2, 182);

      // White card behind QR
      ctx.fillStyle = '#FFFFFF';
      const cardX = (poster.width - 480) / 2;
      const cardY = 225;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, 480, 480, 24);
      ctx.fill();

      ctx.drawImage(qrCanvas, (poster.width - 440) / 2, cardY + 20, 440, 440);

      // Footer Phone & Call to Action
      ctx.fillStyle = '#E5A93C';
      ctx.font = '700 28px monospace';
      ctx.fillText(`Call / WhatsApp: ${studioInfo.phone}`, poster.width / 2, 765);

      ctx.fillStyle = '#A1A1AA';
      ctx.font = '400 16px sans-serif';
      ctx.fillText(shareUrl.trim().slice(0, 68), poster.width / 2, 815);

      const link = document.createElement('a');
      link.download = 'raj-studio-website-qr.png';
      link.href = poster.toDataURL('image/png');
      link.click();
    } catch {
      // Fallback: download raw QR if canvas fails
      if (qrDataUrl) {
        const link = document.createElement('a');
        link.download = 'raj-studio-qr.png';
        link.href = qrDataUrl;
        link.click();
      }
    }
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Namaste! *${studioInfo.name}* ki official website dekhein — Village & Royal Wedding Photography packages ₹15,000 se ₹45,000 tak, Portfolio aur Online Booking ke saath:\n${shareUrl.trim()}\n\nCall / WhatsApp: ${studioInfo.phone}`
  )}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share Website Link and QR Code"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-lg bg-[#111114] border border-white/15 rounded-2xl p-6 sm:p-8 my-8 space-y-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Share QR dialog"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 text-[#FAF9F6] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="w-10 h-10 rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/40 flex items-center justify-center text-[#E5A93C] shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#E5A93C]">Shareable Website &amp; QR Poster</p>
            <h3 className="font-display text-2xl font-semibold text-[#FAF9F6]">
              Share {studioInfo.name}
            </h3>
          </div>
        </div>

        {/* Branded QR Preview Card */}
        <div className="p-6 rounded-2xl bg-[#09090B] border border-white/10 flex flex-col items-center text-center space-y-4">
          <StudioLogo compact />
          {qrDataUrl ? (
            <div className="p-3 rounded-2xl bg-white">
              <img
                src={qrDataUrl}
                alt={`QR Code for ${studioInfo.name} website`}
                className="w-52 h-52"
              />
            </div>
          ) : (
            <div className="w-52 h-52 rounded-2xl bg-white/5 flex items-center justify-center text-xs text-[#A1A1AA]">
              Generating QR...
            </div>
          )}
          <div>
            <p className="text-xs font-medium text-[#FAF9F6]">
              Scan to view Portfolio, Packages (₹15,000–₹45,000) &amp; Book
            </p>
            <p className="font-mono-tabular text-xs text-[#E5A93C] mt-1">{studioInfo.phone}</p>
          </div>
        </div>

        {/* Shareable URL Field */}
        <div className="space-y-2">
          <label htmlFor="share-url-input" className="block text-xs font-medium text-[#D4D4D8]">
            Website Link (Editable)
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Link2 className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="share-url-input"
                type="url"
                value={shareUrl}
                onChange={(e) => setShareUrl(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#09090B] border border-white/15 text-xs text-[#FAF9F6] font-mono-tabular focus:outline-none focus:border-[#E5A93C]"
              />
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-[#FAF9F6] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Download QR Poster + WhatsApp Share */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleDownloadPoster}
            className="py-3 px-4 rounded-xl bg-[#E5A93C] text-[#09090B] font-semibold text-xs hover:bg-[#F0BA52] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download QR Poster (PNG)
          </button>

          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-3 px-4 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 font-semibold text-xs hover:bg-emerald-600/30 transition-colors inline-flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            Share Link on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};
