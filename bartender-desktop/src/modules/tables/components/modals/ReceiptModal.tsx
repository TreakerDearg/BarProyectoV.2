import { useEffect, useState } from "react";
import { CheckCircle2, Download, Printer, X } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { TableReceipt } from "../../types/table";
import { formatCurrency } from "../../utils/tableFormatters";

interface ReceiptModalProps {
  receipt: TableReceipt;
  onClose: () => void;
}

const METHOD_LABELS: Record<string, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
  card: "Tarjeta",
  split: "Cuenta dividida",
};

export default function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    setPdfError(null);
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      doc.setFillColor(18, 18, 22);
      doc.rect(0, 0, pageWidth, 38, "F");

      doc.setTextColor(240, 180, 41);
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("COMPROBANTE DE CONSUMO", pageWidth / 2, 18, { align: "center" });

      doc.setTextColor(212, 212, 216);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Comprobante ${receipt.receiptNumber}`, pageWidth / 2, 28, {
        align: "center",
      });

      doc.setTextColor(24, 24, 27);
      doc.setFontSize(10);
      doc.text(`Mesa: #${receipt.table.number}`, 20, 52);
      doc.text(
        `Fecha: ${new Date(receipt.issuedAt).toLocaleString("es-AR")}`,
        20,
        59
      );

      autoTable(doc, {
        startY: 68,
        head: [["Producto", "Cant.", "Unitario", "Subtotal"]],
        body: receipt.items.map((item) => [
          item.name,
          String(item.quantity),
          `$${item.price.toFixed(2)}`,
          `$${item.subtotal.toFixed(2)}`,
        ]),
        theme: "grid",
        headStyles: {
          fillColor: [240, 180, 41],
          textColor: [9, 9, 11],
          fontStyle: "bold",
        },
        margin: { left: 20, right: 20 },
      });

      const lastTableY =
        (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
          ?.finalY || 120;
      let y = lastTableY + 12;

      doc.setFontSize(10);
      doc.text("Subtotal:", 120, y);
      doc.text(`$${receipt.subtotal.toFixed(2)}`, 188, y, { align: "right" });

      if (receipt.discountTotal > 0) {
        y += 7;
        doc.setTextColor(5, 150, 105);
        doc.text("Descuentos:", 120, y);
        doc.text(`-$${receipt.discountTotal.toFixed(2)}`, 188, y, {
          align: "right",
        });
      }

      y += 9;
      doc.setTextColor(24, 24, 27);
      doc.setFontSize(13);
      doc.setFont("helvetica", "bold");
      doc.text("TOTAL:", 120, y);
      doc.text(`$${receipt.total.toFixed(2)}`, 188, y, { align: "right" });

      if (receipt.method === "cash" && receipt.change > 0) {
        y += 7;
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("Vuelto:", 120, y);
        doc.text(`$${receipt.change.toFixed(2)}`, 188, y, { align: "right" });
      }

      y += 14;
      doc.setFontSize(10);
      doc.text(
        `Medio de pago: ${METHOD_LABELS[receipt.method] || receipt.method}`,
        20,
        y
      );

      doc.setFontSize(8);
      doc.setTextColor(113, 113, 122);
      doc.text(
        `Procesado por: ${receipt.processedBy?.name || "Caja"}`,
        20,
        pageHeight - 16
      );

      doc.save(`recibo_${receipt.receiptNumber}.pdf`);
    } catch {
      setPdfError("No se pudo exportar el PDF en este momento.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Recibo ${receipt.receiptNumber}`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl"
      >
        <div className="border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-6 py-5 text-center">
          <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <h2 className="text-base font-bold text-[var(--dash-text)]">
            Comprobante de cobro
          </h2>
          <p className="mt-0.5 text-xs font-semibold text-[var(--dash-gold-text)] dash-tabular">
            {receipt.receiptNumber}
          </p>
        </div>

        <div className="p-6 space-y-4 text-sm">
          <div className="flex items-center justify-between border-b border-[var(--dash-border)] pb-3">
            <div>
              <p className="text-xs text-[var(--dash-text-muted)]">Mesa</p>
              <p className="text-base font-bold text-[var(--dash-text)] dash-tabular">
                #{String(receipt.table.number).padStart(2, "0")}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[var(--dash-text-muted)]">Fecha</p>
              <p className="text-xs font-medium text-[var(--dash-text-secondary)] dash-tabular">
                {new Date(receipt.issuedAt).toLocaleString("es-AR")}
              </p>
            </div>
          </div>

          <div className="max-h-44 space-y-2 overflow-y-auto dash-scrollbar">
            {receipt.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--dash-text)] truncate">{item.name}</p>
                  <p className="text-[var(--dash-text-muted)] dash-tabular">
                    {item.quantity}x · {formatCurrency(item.price)}
                  </p>
                </div>
                <span className="font-bold text-[var(--dash-text)] dash-tabular shrink-0">
                  {formatCurrency(item.subtotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-[var(--dash-border)] pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--dash-text-muted)]">Subtotal</span>
              <span className="font-semibold text-[var(--dash-text)] dash-tabular">
                {formatCurrency(receipt.subtotal)}
              </span>
            </div>
            {receipt.discountTotal > 0 && (
              <div className="flex justify-between text-[var(--dash-success-text)]">
                <span>Descuento</span>
                <span className="font-semibold dash-tabular">
                  -{formatCurrency(receipt.discountTotal)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold pt-1">
              <span className="text-[var(--dash-text)]">Total</span>
              <span className="text-[var(--dash-gold-text)] dash-tabular">
                {formatCurrency(receipt.total)}
              </span>
            </div>
            {receipt.method === "cash" && receipt.change > 0 && (
              <div className="flex justify-between text-[var(--dash-success-text)]">
                <span>Vuelto entregado</span>
                <span className="font-semibold dash-tabular">
                  {formatCurrency(receipt.change)}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3.5 py-2.5 text-xs">
            <span className="text-[var(--dash-text-muted)]">
              Medio: <strong className="text-[var(--dash-text)]">{METHOD_LABELS[receipt.method] || receipt.method}</strong>
            </span>
            <span className="text-[var(--dash-text-muted)]">
              Caja: <strong className="text-[var(--dash-text)]">{receipt.processedBy?.name || "Sistema"}</strong>
            </span>
          </div>

          {receipt.maintenanceUntil && (
            <p className="rounded-lg border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] px-3 py-2 text-center text-xs text-[var(--dash-warning-text)] dash-tabular">
              Mesa en limpieza hasta{" "}
              {new Date(receipt.maintenanceUntil).toLocaleTimeString("es-AR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          )}

          {pdfError && (
            <p className="rounded-lg border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3 py-2 text-xs text-[var(--dash-danger-text)]">
              {pdfError}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-6 py-4">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex flex-1 h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-semibold text-[var(--dash-text)] hover:border-[var(--dash-border-strong)]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Imprimir</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex flex-1 h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--dash-gold)] text-xs font-bold text-[#09090B] hover:brightness-105"
          >
            <Download className="h-3.5 w-3.5" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar recibo"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
