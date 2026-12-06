import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ReportPdfPayload {
  adminName: string;
  adminEmail: string;
  periodLabel: string;
  scopeLabel: string;
  metrics: {
    netRevenueBND: number;
    validatedCount: number;
    aovBND: number;
    totalUnitsSold: number;
    successRatePct: number;
    cancelledCount: number;
    pendingRevenueBND: number;
    pendingCount: number;
    totalDiscountBND: number;
    totalShippingBND: number;
  };
  categoryBreakdown: Array<{
    category: string;
    units: number;
    revenueBND: number;
    sharePct: number;
  }>;
  areaBreakdown: Array<{
    area: string;
    orderCount: number;
    revenueBND: number;
  }>;
  insight?: {
    summary_text: string;
    improvements_text: string;
    recommendations_text: string;
  } | null;
}

export function downloadSalesReportPdf(payload: ReportPdfPayload) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const nowStr = new Date().toLocaleString('ms-MY', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Top Header Banner (Dark Swiss Editorial style)
  doc.setFillColor(24, 23, 21); // #181715
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(250, 249, 246);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('UMRANSTORE BRUNEI', 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(243, 227, 152); // #F3E398
  doc.text('Laporan Jualan & Analisa Perniagaan Rasmi', 14, 19);

  doc.setTextColor(220, 215, 208);
  doc.setFontSize(8);
  doc.text(`Dimuat turun: ${nowStr}`, pageWidth - 14, 12, { align: 'right' });
  doc.text(`Oleh: ${payload.adminName} (${payload.adminEmail})`, pageWidth - 14, 18, {
    align: 'right',
  });

  // Period & Scope Summary Box
  doc.setFillColor(243, 239, 234); // #F3EFEA
  doc.setDrawColor(210, 200, 188);
  doc.roundedRect(14, 34, pageWidth - 28, 16, 2, 2, 'FD');

  doc.setTextColor(74, 59, 50);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('TEMPOH LAPORAN:', 18, 40);
  doc.text('SKOP STATUS:', pageWidth / 2 + 4, 40);

  doc.setTextColor(24, 23, 21);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(payload.periodLabel, 18, 46);
  doc.text(payload.scopeLabel, pageWidth / 2 + 4, 46);

  // Section 1: Ringkasan Kinerja Kewangan & Operasional
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(24, 23, 21);
  doc.text('1. RINGKASAN PRESTASI KEWANGAN & OPERASI', 14, 60);

  autoTable(doc, {
    startY: 63,
    head: [['Penunjuk Perniagaan', 'Nilai', 'Keterangan']],
    body: [
      [
        'Hasil Bersih (Disahkan)',
        `BND ${payload.metrics.netRevenueBND.toFixed(2)}`,
        `${payload.metrics.validatedCount} transaksi disahkan`,
      ],
      [
        'Purata Nilai Pesanan (AOV)',
        `BND ${payload.metrics.aovBND.toFixed(2)}`,
        `Jumlah ${payload.metrics.totalUnitsSold} unit item terjual`,
      ],
      [
        'Kadar Kejayaan Pembayaran',
        `${payload.metrics.successRatePct}%`,
        `${payload.metrics.cancelledCount} pesanan dibatalkan`,
      ],
      [
        'Potensi Hasil Tertunda (COD)',
        `BND ${payload.metrics.pendingRevenueBND.toFixed(2)}`,
        `${payload.metrics.pendingCount} pesanan menunggu bayaran / pengesahan`,
      ],
      [
        'Jumlah Diskaun Baucar & Penghantaran',
        `BND ${payload.metrics.totalDiscountBND.toFixed(2)}`,
        `Caj penghantaran direkod: BND ${payload.metrics.totalShippingBND.toFixed(2)}`,
      ],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [243, 239, 234],
      textColor: [74, 59, 50],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    styles: {
      fontSize: 8.5,
      textColor: [24, 23, 21],
      cellPadding: 3,
    },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // Section 2: Sumbangan Kategori & Kawasan Pembeli
  const afterTable1 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('2. SUMBANGAN KATEGORI & KAWASAN PENGHANTARAN', 14, afterTable1);

  autoTable(doc, {
    startY: afterTable1 + 3,
    head: [['Kategori', 'Unit Terjual', 'Jumlah Hasil (BND)', 'Sumbangan']],
    body: payload.categoryBreakdown.map((c) => [
      c.category,
      `${c.units} unit`,
      `BND ${c.revenueBND.toFixed(2)}`,
      `${c.sharePct}%`,
    ]),
    theme: 'striped',
    headStyles: {
      fillColor: [24, 23, 21],
      textColor: [250, 249, 246],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    styles: { fontSize: 8.5, cellPadding: 2.8 },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right', fontStyle: 'bold' },
      3: { halign: 'right' },
    },
  });

  const afterTable2 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  autoTable(doc, {
    startY: afterTable2,
    head: [['Kawasan / Kaedah Serahan', 'Bilangan Pesanan', 'Jumlah Nilai (BND)']],
    body: payload.areaBreakdown.map((a) => [
      a.area,
      `${a.orderCount} pesanan`,
      `BND ${a.revenueBND.toFixed(2)}`,
    ]),
    theme: 'striped',
    headStyles: {
      fillColor: [110, 77, 45],
      textColor: [250, 249, 246],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    styles: { fontSize: 8.5, cellPadding: 2.8 },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // Section 3: Insight & Strategi Perniagaan
  if (payload.insight) {
    let cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
    if (cursorY > 235) {
      doc.addPage();
      cursorY = 18;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(24, 23, 21);
    doc.text('3. INSIGHT & CADANGAN STRATEGI JUALAN', 14, cursorY);
    cursorY += 5;

    const blocks = [
      { title: 'KEADAAN KEDAI SEMASA', text: payload.insight.summary_text },
      { title: 'PERKARA YANG PERLU DITINGKATKAN', text: payload.insight.improvements_text },
      { title: 'CADANGAN STRATEGI JUALAN KE HADAPAN', text: payload.insight.recommendations_text },
    ];

    for (const block of blocks) {
      if (cursorY > 265) {
        doc.addPage();
        cursorY = 18;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(74, 59, 50);
      doc.text(block.title, 14, cursorY);
      cursorY += 4.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(24, 23, 21);
      const wrapped = doc.splitTextToSize(block.text, pageWidth - 28);
      doc.text(wrapped, 14, cursorY);
      cursorY += wrapped.length * 4.2 + 4;
    }
  }

  const slug = new Date().toISOString().slice(0, 10);
  doc.save(`UmranStore-Laporan-Jualan-${slug}.pdf`);
}
