'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

const POPUP_SESSION_KEY = 'pixelmart-promo-popup-seen';

const productCategories = ['Website Templates', 'UI Kits', 'Source Code', 'Creative Assets'];

export default function PromotionPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const closeTimeoutRef = useRef<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Show once per browser tab session.
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(POPUP_SESSION_KEY) === 'shown') {
        return;
      }
    } catch {
      // Continue when browser storage is unavailable.
    }

    const timer = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(POPUP_SESSION_KEY, 'shown');
      } catch {
        // Ignore unavailable browser storage.
      }

      setIsOpen(true);
    }, 1800);

    return () => window.clearTimeout(timer);
  }, []);

  // Smooth close animation.
  const closePopup = useCallback(() => {
    if (!isOpen || isClosing) return;

    setIsClosing(true);

    closeTimeoutRef.current = window.setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      closeTimeoutRef.current = null;
    }, 280);
  }, [isOpen, isClosing]);

  // Keyboard accessibility and background scroll lock.
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePopup();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closePopup]);

  // Clear pending close timer when unmounted.
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  return (
    <>
      <style jsx global>{`
        .pm-promo-overlay {
          position: fixed;
          inset: 0;
          z-index: 100;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(2, 8, 23, 0.76);
          backdrop-filter: blur(9px);
          -webkit-backdrop-filter: blur(9px);
          animation: pm-overlay-in 0.3s ease both;
        }

        .pm-promo-dialog {
          position: relative;
          display: grid;
          grid-template-columns: 0.91fr 1.09fr;
          width: min(920px, 100%);
          max-height: min(690px, calc(100vh - 40px));
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 27px;
          background: #101b32;
          box-shadow:
            0 30px 100px rgba(0, 0, 0, 0.42),
            0 0 70px rgba(45, 212, 191, 0.08);
          animation: pm-dialog-in 0.48s cubic-bezier(0.2, 0.8, 0.2, 1) both;
        }

        .pm-promo-visual {
          position: relative;
          display: flex;
          min-height: 520px;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
          padding: 32px;
          background:
            radial-gradient(ellipse at 15% 10%, rgba(45, 212, 191, 0.32), transparent 42%),
            radial-gradient(ellipse at 90% 85%, rgba(59, 130, 246, 0.28), transparent 42%),
            linear-gradient(145deg, #172f48 0%, #10223b 55%, #0d1a31 100%);
        }

        .pm-promo-visual::before {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
          background-size: 34px 34px;
          content: '';
          mask-image: linear-gradient(to bottom, black, transparent 95%);
          pointer-events: none;
        }

        .pm-visual-brand,
        .pm-visual-bottom {
          position: relative;
          z-index: 2;
        }

        .pm-visual-brand {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .pm-brand-mark {
          display: flex;
          width: 39px;
          height: 39px;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
          background: #2dd4bf;
          color: #101b32;
          font-size: 22px;
          font-weight: 900;
          box-shadow: 0 7px 24px rgba(45, 212, 191, 0.2);
        }

        .pm-brand-name {
          color: #fff;
          font-size: 17px;
          font-weight: 800;
          letter-spacing: -0.5px;
        }

        .pm-brand-name span {
          color: #2dd4bf;
        }

        .pm-visual-stage {
          position: relative;
          display: flex;
          min-height: 295px;
          align-items: center;
          justify-content: center;
        }

        .pm-orbit {
          position: absolute;
          width: 245px;
          height: 245px;
          border: 1px solid rgba(94, 234, 212, 0.17);
          border-radius: 50%;
        }

        .pm-orbit-two {
          width: 195px;
          height: 195px;
          border-style: dashed;
          border-color: rgba(255, 255, 255, 0.13);
        }

        .pm-product-window {
          position: relative;
          z-index: 2;
          width: 235px;
          padding: 13px;
          transform: rotate(-5deg);
          border: 1px solid rgba(255, 255, 255, 0.17);
          border-radius: 17px;
          background: rgba(20, 43, 68, 0.92);
          box-shadow: 0 24px 55px rgba(0, 0, 0, 0.3);
          backdrop-filter: blur(12px);
          animation: pm-window-float 5s ease-in-out infinite;
        }

        .pm-window-top {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-bottom: 12px;
        }

        .pm-window-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #648099;
        }

        .pm-window-label {
          margin-left: auto;
          color: #9eb3c7;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .pm-window-preview {
          display: grid;
          grid-template-columns: 1fr 0.85fr;
          gap: 8px;
          min-height: 112px;
        }

        .pm-preview-main {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
          padding: 12px 9px;
          border-radius: 10px;
          background: linear-gradient(145deg, #245b6b, #183b5c);
        }

        .pm-preview-kicker {
          color: #9af4e6;
          font-size: 7px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .pm-preview-title {
          max-width: 90px;
          color: white;
          font-size: 16px;
          font-weight: 850;
          line-height: 1.2;
        }

        .pm-preview-button {
          width: 55px;
          height: 15px;
          border-radius: 4px;
          background: #5eead4;
        }

        .pm-preview-side {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 8px;
          border-radius: 10px;
          background: #233c59;
        }

        .pm-preview-block {
          flex: 1;
          border-radius: 5px;
          background: linear-gradient(135deg, #356781, #31506b);
        }

        .pm-preview-block:nth-child(2) {
          background: linear-gradient(135deg, #4e6685, #273f5d);
        }

        .pm-preview-footer {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
          margin-top: 9px;
        }

        .pm-preview-footer span {
          height: 8px;
          border-radius: 4px;
          background: rgba(148, 190, 213, 0.18);
        }

        .pm-floating-card {
          position: absolute;
          z-index: 3;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 11px 13px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 13px;
          background: rgba(23, 48, 73, 0.9);
          box-shadow: 0 15px 35px rgba(0, 0, 0, 0.22);
          backdrop-filter: blur(12px);
          animation: pm-card-float 4s ease-in-out infinite;
        }

        .pm-floating-card-one {
          top: 40px;
          right: -5px;
        }

        .pm-floating-card-two {
          bottom: 26px;
          left: -5px;
          animation-delay: -2s;
        }

        .pm-floating-icon {
          display: flex;
          width: 30px;
          height: 30px;
          align-items: center;
          justify-content: center;
          border-radius: 9px;
          background: rgba(45, 212, 191, 0.13);
          color: #5eead4;
        }

        .pm-floating-text {
          color: #f8fafc;
          font-size: 10px;
          font-weight: 750;
        }

        .pm-floating-subtext {
          margin-top: 2px;
          color: #9bb0c5;
          font-size: 8px;
        }

        .pm-visual-bottom {
          color: #a8c0d2;
          font-size: 11px;
          letter-spacing: 0.2px;
        }

        .pm-visual-bottom strong {
          color: #5eead4;
        }

        .pm-promo-content {
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: center;
          overflow-y: auto;
          padding: 48px 43px;
        }

        .pm-promo-close {
          position: absolute;
          top: 20px;
          right: 20px;
          z-index: 5;
          display: flex;
          width: 36px;
          height: 36px;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(255, 255, 255, 0.11);
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.045);
          color: #cbd5e1;
          cursor: pointer;
          transition:
            color 0.2s ease,
            background 0.2s ease,
            transform 0.2s ease;
        }

        .pm-promo-close:hover {
          transform: rotate(90deg);
          background: rgba(255, 255, 255, 0.11);
          color: white;
        }

        .pm-promo-eyebrow {
          display: inline-flex;
          width: fit-content;
          align-items: center;
          gap: 8px;
          padding: 7px 11px;
          border: 1px solid rgba(45, 212, 191, 0.19);
          border-radius: 30px;
          background: rgba(45, 212, 191, 0.08);
          color: #6ee7d5;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .pm-eyebrow-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #2dd4bf;
          box-shadow: 0 0 12px rgba(45, 212, 191, 0.6);
        }

        .pm-promo-heading {
          margin-top: 25px;
          color: white;
          font-size: clamp(31px, 4vw, 43px);
          font-weight: 850;
          line-height: 1.12;
          letter-spacing: -1.9px;
        }

        .pm-promo-heading span {
          color: #5eead4;
        }

        .pm-promo-description {
          margin-top: 17px;
          color: #a8b7ca;
          font-size: 13px;
          line-height: 1.9;
        }

        .pm-category-list {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 9px;
          margin-top: 23px;
        }

        .pm-category-item {
          display: flex;
          min-height: 40px;
          align-items: center;
          gap: 8px;
          padding: 9px 10px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.035);
          color: #d8e3ed;
          font-size: 10px;
          font-weight: 600;
          transition:
            background 0.2s ease,
            border-color 0.2s ease,
            transform 0.2s ease;
        }

        .pm-category-item:hover {
          transform: translateY(-2px);
          border-color: rgba(45, 212, 191, 0.27);
          background: rgba(45, 212, 191, 0.07);
        }

        .pm-category-check {
          color: #5eead4;
          font-size: 13px;
        }

        .pm-promo-actions {
          display: flex;
          flex-direction: column;
          gap: 11px;
          margin-top: 27px;
        }

        .pm-promo-primary {
          display: flex;
          min-height: 49px;
          align-items: center;
          justify-content: center;
          gap: 10px;
          border: 1px solid #5eead4;
          border-radius: 12px;
          background: #2dd4bf;
          color: #102033;
          font-size: 13px;
          font-weight: 850;
          text-decoration: none;
          box-shadow: 0 9px 26px rgba(45, 212, 191, 0.12);
          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease,
            background 0.2s ease;
        }

        .pm-promo-primary:hover {
          transform: translateY(-2px);
          background: #5eead4;
          box-shadow: 0 12px 32px rgba(45, 212, 191, 0.22);
        }

        .pm-promo-arrow {
          display: inline-block;
          transition: transform 0.2s ease;
        }

        .pm-promo-primary:hover .pm-promo-arrow {
          transform: translateX(4px);
        }

        .pm-promo-secondary {
          align-self: center;
          padding: 8px 12px;
          border: 0;
          background: transparent;
          color: #94a3b8;
          font-size: 11px;
          font-weight: 650;
          cursor: pointer;
          transition: color 0.2s ease;
        }

        .pm-promo-secondary:hover {
          color: white;
        }

        .pm-promo-note {
          margin-top: 12px;
          color: #64748b;
          font-size: 10px;
          line-height: 1.6;
          text-align: center;
        }

        .pm-promo-overlay.is-closing {
          animation: pm-overlay-out 0.28s ease both;
        }

        .pm-promo-overlay.is-closing .pm-promo-dialog {
          animation: pm-dialog-out 0.28s ease both;
        }

        @keyframes pm-overlay-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes pm-overlay-out {
          from {
            opacity: 1;
          }
          to {
            opacity: 0;
          }
        }

        @keyframes pm-dialog-in {
          from {
            opacity: 0;
            transform: translateY(24px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes pm-dialog-out {
          from {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateY(14px) scale(0.97);
          }
        }

        @keyframes pm-window-float {
          0%,
          100% {
            transform: rotate(-5deg) translateY(0);
          }
          50% {
            transform: rotate(-3deg) translateY(-9px);
          }
        }

        @keyframes pm-card-float {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-8px);
          }
        }

        /* Mobile: landscape / horizontal popup */
        @media (max-width: 700px) {
          .pm-promo-overlay {
            padding: 12px;
          }

          .pm-promo-dialog {
            display: grid;
            grid-template-columns: minmax(82px, 0.72fr) minmax(0, 1.8fr);
            grid-template-rows: minmax(0, 1fr);
            width: min(520px, calc(100vw - 24px));
            height: min(290px, 70svh);
            min-height: 250px;
            max-height: calc(100svh - 24px);
            overflow: hidden;
            border-radius: 19px;
          }

          .pm-promo-visual {
            min-height: 0;
            padding: 13px 10px;
          }

          .pm-visual-brand {
            flex-direction: column;
            align-items: flex-start;
            gap: 6px;
          }

          .pm-brand-mark {
            width: 30px;
            height: 30px;
            border-radius: 9px;
            font-size: 17px;
          }

          .pm-brand-name {
            font-size: 11px;
            letter-spacing: -0.3px;
          }

          .pm-visual-stage {
            position: absolute;
            top: 53%;
            left: 50%;
            right: auto;
            bottom: auto;
            width: 205px;
            min-height: 145px;
            transform: translate(-50%, -50%) scale(0.39);
            transform-origin: center;
            pointer-events: none;
          }

          .pm-orbit {
            width: 180px;
            height: 180px;
          }

          .pm-orbit-two {
            width: 145px;
            height: 145px;
          }

          .pm-product-window {
            width: 205px;
            padding: 11px;
          }

          .pm-floating-card {
            display: none;
          }

          .pm-visual-bottom {
            display: none;
          }

          .pm-promo-content {
            min-width: 0;
            min-height: 0;
            overflow-x: hidden;
            overflow-y: auto;
            overscroll-behavior: contain;
            padding: 17px 17px 13px;
            scrollbar-width: thin;
            scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
          }

          .pm-promo-close {
            top: 8px;
            right: 8px;
            width: 28px;
            height: 28px;
          }

          .pm-promo-eyebrow {
            max-width: calc(100% - 32px);
            gap: 5px;
            padding: 5px 7px;
            font-size: 8px;
            letter-spacing: 0.5px;
          }

          .pm-eyebrow-dot {
            width: 6px;
            height: 6px;
            flex-shrink: 0;
          }

          .pm-promo-heading {
            margin-top: 10px;
            font-size: clamp(20px, 5.5vw, 27px);
            line-height: 1.12;
            letter-spacing: -0.9px;
          }

          .pm-promo-description {
            margin-top: 7px;
            font-size: 10px;
            line-height: 1.5;
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 3;
            overflow: hidden;
          }

          .pm-category-list {
            grid-template-columns: 1fr 1fr;
            gap: 5px;
            margin-top: 9px;
          }

          .pm-category-item {
            min-width: 0;
            min-height: 28px;
            gap: 5px;
            padding: 5px 6px;
            border-radius: 7px;
            font-size: 8px;
            line-height: 1.2;
          }

          .pm-category-check {
            font-size: 10px;
            flex-shrink: 0;
          }

          .pm-promo-actions {
            flex-direction: row;
            align-items: center;
            gap: 6px;
            margin-top: 12px;
          }

          .pm-promo-primary {
            flex: 1;
            min-width: 0;
            min-height: 36px;
            gap: 5px;
            border-radius: 9px;
            font-size: 10px;
            white-space: nowrap;
          }

          .pm-promo-secondary {
            align-self: auto;
            flex-shrink: 0;
            padding: 7px 6px;
            font-size: 9px;
            white-space: nowrap;
          }

          .pm-promo-note {
            display: none;
          }
        }

        /* Narrow phones */
        @media (max-width: 390px) {
          .pm-promo-overlay {
            padding: 9px;
          }

          .pm-promo-dialog {
            grid-template-columns: minmax(74px, 0.68fr) minmax(0, 1.85fr);
            width: calc(100vw - 18px);
            height: min(270px, 68svh);
            min-height: 240px;
            border-radius: 17px;
          }

          .pm-promo-visual {
            padding: 11px 8px;
          }

          .pm-visual-stage {
            transform: translate(-50%, -50%) scale(0.34);
          }

          .pm-promo-content {
            padding: 14px 12px 10px;
          }

          .pm-promo-heading {
            margin-top: 9px;
            font-size: clamp(19px, 6vw, 23px);
            letter-spacing: -0.7px;
          }

          .pm-promo-description {
            font-size: 9px;
            line-height: 1.45;
            -webkit-line-clamp: 3;
          }

          .pm-category-list {
            gap: 4px;
            margin-top: 8px;
          }

          .pm-category-item {
            min-height: 26px;
            gap: 4px;
            padding: 4px 5px;
            font-size: 7.5px;
          }

          .pm-promo-actions {
            gap: 4px;
            margin-top: 10px;
          }

          .pm-promo-primary {
            min-height: 34px;
            font-size: 9px;
          }

          .pm-promo-secondary {
            padding: 6px 4px;
            font-size: 8px;
          }
        }

        /* Landscape phones and short mobile screens */
        @media (max-width: 700px) and (max-height: 560px) {
          .pm-promo-dialog {
            height: min(270px, calc(100svh - 24px));
            min-height: 210px;
          }

          .pm-promo-content {
            padding-top: 11px;
            padding-bottom: 9px;
          }

          .pm-promo-heading {
            margin-top: 7px;
          }

          .pm-promo-description {
            margin-top: 5px;
            -webkit-line-clamp: 2;
          }

          .pm-category-list {
            margin-top: 6px;
          }

          .pm-promo-actions {
            margin-top: 8px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .pm-promo-overlay,
          .pm-promo-dialog,
          .pm-product-window,
          .pm-floating-card,
          .pm-category-item,
          .pm-promo-primary,
          .pm-promo-arrow,
          .pm-promo-close {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <div className={`pm-promo-overlay ${isClosing ? 'is-closing' : ''}`} onClick={closePopup}>
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="pm-promo-title"
          aria-describedby="pm-promo-description"
          className="pm-promo-dialog"
          onClick={event => event.stopPropagation()}
        >
          {/* LEFT: Creative visual panel */}
          <div className="pm-promo-visual">
            <div className="pm-visual-brand">
              <div className="pm-brand-mark">P</div>

              <div className="pm-brand-name">
                PixelMart<span>.</span>
              </div>
            </div>

            <div className="pm-visual-stage" aria-hidden="true">
              <div className="pm-orbit" />
              <div className="pm-orbit pm-orbit-two" />

              {/* Main product preview */}
              <div className="pm-product-window">
                <div className="pm-window-top">
                  <span className="pm-window-dot" />
                  <span className="pm-window-dot" />
                  <span className="pm-window-dot" />
                  <span className="pm-window-label">CREATIVE STUDIO</span>
                </div>

                <div className="pm-window-preview">
                  <div className="pm-preview-main">
                    <span className="pm-preview-kicker">YOUR NEXT IDEA</span>
                    <span className="pm-preview-title">MAKE IT HAPPEN.</span>
                    <span className="pm-preview-button" />
                  </div>

                  <div className="pm-preview-side">
                    <span className="pm-preview-block" />
                    <span className="pm-preview-block" />
                    <span className="pm-preview-block" />
                  </div>
                </div>

                <div className="pm-preview-footer">
                  <span />
                  <span />
                  <span />
                </div>
              </div>

              {/* Floating feature cards */}
              <div className="pm-floating-card pm-floating-card-one">
                <div className="pm-floating-icon">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="3" />
                    <path d="M3 9h18M9 21V9" />
                  </svg>
                </div>

                <div>
                  <div className="pm-floating-text">Creative Designs</div>
                  <div className="pm-floating-subtext">Made to inspire</div>
                </div>
              </div>

              <div className="pm-floating-card pm-floating-card-two">
                <div className="pm-floating-icon">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m8 17-5-5 5-5M16 7l5 5-5 5M14 4l-4 16" />
                  </svg>
                </div>

                <div>
                  <div className="pm-floating-text">Ready-to-use Assets</div>
                  <div className="pm-floating-subtext">Build with confidence</div>
                </div>
              </div>
            </div>

            <div className="pm-visual-bottom">
              <strong>Discover.</strong> Create. Build something great.
            </div>
          </div>

          {/* RIGHT: Main promotional message */}
          <div className="pm-promo-content">
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closePopup}
              aria-label="Close promotion"
              className="pm-promo-close"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m18 6-12 12M6 6l12 12" />
              </svg>
            </button>

            <div className="pm-promo-eyebrow">
              <span className="pm-eyebrow-dot" />
              WELCOME TO PIXELMART
            </div>

            <h2 id="pm-promo-title" className="pm-promo-heading">
              Your next big idea starts <span>here.</span>
            </h2>

            <p id="pm-promo-description" className="pm-promo-description">
              Discover quality digital products, creative resources and ready-to-use tools —
              everything you need to bring your ideas closer to reality.
            </p>

            <div className="pm-category-list">
              {productCategories.map(category => (
                <div key={category} className="pm-category-item">
                  <span className="pm-category-check">✓</span>
                  {category}
                </div>
              ))}
            </div>

            <div className="pm-promo-actions">
              <Link href="/products" onClick={closePopup} className="pm-promo-primary">
                Explore Products
                <span className="pm-promo-arrow" aria-hidden="true">
                  →
                </span>
              </Link>

              <button type="button" onClick={closePopup} className="pm-promo-secondary">
                Maybe later
              </button>
            </div>

            <p className="pm-promo-note">A marketplace built for creators. Made for discovery.</p>
          </div>
        </section>
      </div>
    </>
  );
}
