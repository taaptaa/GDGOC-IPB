import React from 'react';
import { Printer } from 'lucide-react';
import type { Transaction } from '../types';
import { formatRp } from '../lib/format';
import {
  formatDateByLang,
  formatTimeByLang,
  labelOrderType,
  labelPosPayment,
  useLanguage,
} from '../lib/i18n';
import { SpringButton, SpringModal } from './MotionPrimitives';

export function ReceiptModal({
  tx,
  businessName,
  onClose,
}: {
  tx: Transaction | null;
  businessName: string;
  onClose: () => void;
}) {
  const { lang, t } = useLanguage();
  return (
    <SpringModal
      open={Boolean(tx)}
      onClose={onClose}
      title={t('Struk Pembayaran', 'Payment Receipt')}
      subtitle={tx ? tx.receiptNo : ''}
      maxWidth="max-w-sm"
    >
      {tx && (
        <div>
          <div
            id="receipt-print-area"
            className="rounded-xl border border-dashed border-[#9CA3AF] bg-white p-4 font-mono-num text-xs text-[#111318] shadow-lg"
          >
            <div className="text-center border-b border-dashed border-[#9CA3AF] pb-3">
              <p className="font-display text-base font-extrabold text-[#111318]">{businessName}</p>
              <p className="mt-0.5 text-[11px] text-[#4B5563]">
                {formatDateByLang(tx.date, lang)} · {formatTimeByLang(tx.createdAtIso, lang)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#111318]">{tx.receiptNo}</p>
            </div>

            <div className="border-b border-dashed border-[#9CA3AF] py-2.5 space-y-1 text-[#111318]">
              <div className="flex justify-between">
                <span>{t('Pelanggan', 'Customer')}</span>
                <span className="font-semibold">{tx.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span>{t('Layanan', 'Service')}</span>
                <span>
                  {labelOrderType(tx.orderType, lang)}
                  {tx.tableNo ? ` · ${t('Meja', 'Table')} ${tx.tableNo}` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{t('Kasir', 'Cashier')}</span>
                <span>{tx.cashierName}</span>
              </div>
            </div>

            <div className="border-b border-dashed border-[#9CA3AF] py-2.5 space-y-2 text-[#111318]">
              {tx.items.map((it, i) => (
                <div key={`${it.menuId}-${i}`}>
                  <div className="flex justify-between gap-2 font-semibold">
                    <span>
                      {it.qty}x {it.name}
                    </span>
                    <span className="tabular-nums">{formatRp(it.unitPrice * it.qty)}</span>
                  </div>
                  {it.note && (
                    <p className="text-[11px] text-[#4B5563] pl-4">
                      {t('Catatan', 'Note')}: {it.note}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1.5 pt-2.5 text-[#111318]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRp(tx.subtotal)}</span>
              </div>
              {tx.discount > 0 && (
                <div className="flex justify-between text-[#B91C1C]">
                  <span>{t('Diskon', 'Discount')}</span>
                  <span className="tabular-nums">-{formatRp(tx.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-dashed border-[#9CA3AF] pt-1.5 text-sm font-bold">
                <span>Total</span>
                <span className="tabular-nums">{formatRp(tx.total)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span>{t('Metode', 'Method')}</span>
                <span>{labelPosPayment(tx.paymentMethod, lang)}</span>
              </div>
              {tx.paymentMethod === 'Tunai' ? (
                <>
                  <div className="flex justify-between">
                    <span>{t('Uang diterima', 'Cash received')}</span>
                    <span className="tabular-nums">{formatRp(tx.cashReceived ?? tx.total)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#047857]">
                    <span>{t('Kembalian', 'Change')}</span>
                    <span className="tabular-nums">{formatRp(tx.changeAmount ?? 0)}</span>
                  </div>
                </>
              ) : (
                tx.referenceNo && (
                  <div className="flex justify-between">
                    <span>{t('Referensi', 'Reference')}</span>
                    <span>{tx.referenceNo}</span>
                  </div>
                )
              )}
            </div>

            <p className="mt-4 text-center text-[10px] text-[#4B5563]">
              {t(
                `Terima kasih telah berkunjung ke ${businessName}.`,
                `Thank you for visiting ${businessName}.`
              )}
            </p>
          </div>

          <div className="mt-4 flex gap-2.5 no-print">
            <SpringButton
              onClick={() => window.print()}
              className="btn-coral flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              {t('Cetak Struk', 'Print Receipt')}
            </SpringButton>
            <SpringButton
              onClick={onClose}
              className="btn-glass rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer"
            >
              {t('Tutup', 'Close')}
            </SpringButton>
          </div>
        </div>
      )}
    </SpringModal>
  );
}
