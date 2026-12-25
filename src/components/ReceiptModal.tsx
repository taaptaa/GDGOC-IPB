import React from 'react';
import { Printer } from 'lucide-react';
import type { Transaction } from '../types';
import { formatDateId, formatRp, formatTimeId } from '../lib/format';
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
  return (
    <SpringModal
      open={Boolean(tx)}
      onClose={onClose}
      title="Struk Pembayaran"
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
                {formatDateId(tx.date)} · {formatTimeId(tx.createdAtIso)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#111318]">{tx.receiptNo}</p>
            </div>

            <div className="border-b border-dashed border-[#9CA3AF] py-2.5 space-y-1 text-[#111318]">
              <div className="flex justify-between">
                <span>Pelanggan</span>
                <span className="font-semibold">{tx.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span>Layanan</span>
                <span>
                  {tx.orderType}
                  {tx.tableNo ? ` · Meja ${tx.tableNo}` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Kasir</span>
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
                    <p className="text-[11px] text-[#4B5563] pl-4">Catatan: {it.note}</p>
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
                  <span>Diskon</span>
                  <span className="tabular-nums">-{formatRp(tx.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-dashed border-[#9CA3AF] pt-1.5 text-sm font-bold">
                <span>Total</span>
                <span className="tabular-nums">{formatRp(tx.total)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span>Metode</span>
                <span>{tx.paymentMethod}</span>
              </div>
              {tx.paymentMethod === 'Tunai' ? (
                <>
                  <div className="flex justify-between">
                    <span>Uang diterima</span>
                    <span className="tabular-nums">{formatRp(tx.cashReceived ?? tx.total)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#047857]">
                    <span>Kembalian</span>
                    <span className="tabular-nums">{formatRp(tx.changeAmount ?? 0)}</span>
                  </div>
                </>
              ) : (
                tx.referenceNo && (
                  <div className="flex justify-between">
                    <span>Referensi</span>
                    <span>{tx.referenceNo}</span>
                  </div>
                )
              )}
            </div>

            <p className="mt-4 text-center text-[10px] text-[#4B5563]">
              Terima kasih telah berkunjung ke {businessName}.
            </p>
          </div>

          <div className="mt-4 flex gap-2.5 no-print">
            <SpringButton
              onClick={() => window.print()}
              className="btn-coral flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Cetak Struk
            </SpringButton>
            <SpringButton
              onClick={onClose}
              className="btn-glass rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
            >
              Tutup
            </SpringButton>
          </div>
        </div>
      )}
    </SpringModal>
  );
}
