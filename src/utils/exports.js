import { escapeCsvCell, formatMoney } from './format.js';
import { positiveAmount } from './finance.js';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTransactionsCSV(filename, transactions) {
  const headers = ['Date', 'Title', 'Type', 'Category', 'Payment Method', 'Amount', 'Description'];
  const rows = (transactions || []).map((t) => [
    t.date || '',
    t.title || '',
    t.type || '',
    t.category || '',
    t.paymentMethod || '',
    positiveAmount(t.amount),
    t.description || ''
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), filename);
}

export async function exportSummaryPDF({ title, subtitle, summary, categories, transactions, currency = 'INR', filename }) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pdfFmt = (val) => {
    const formatted = formatMoney(val, currency);
    // jsPDF default Helvetica does not include the rupee glyph cleanly; use INR prefix fallback
    return formatted.replace('₹', 'INR ').replace('€', 'EUR ');
  };

  let y = 52;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text('Finora — Personal Finance Report', 44, y);

  y += 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(22, 119, 255);
  doc.text(title, 44, y);

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`${subtitle} • Generated ${new Date().toLocaleDateString('en-IN')}`, 44, y);

  y += 26;
  doc.setDrawColor(226, 232, 240);
  doc.line(44, y, 551, y);

  y += 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Summary', 44, y);
  y += 18;

  const summaryRows = [
    ['Total Income', pdfFmt(summary.income)],
    ['Total Expenses', pdfFmt(summary.expenses)],
    ['Net Cashflow', pdfFmt(summary.net)],
    ['Savings Rate', `${Math.round(summary.savingsRate || 0)}%`],
    ['Total Savings (Goals)', pdfFmt(summary.totalSavings || 0)]
  ];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  summaryRows.forEach(([label, value]) => {
    doc.setTextColor(71, 85, 105);
    doc.text(label, 52, y);
    doc.setTextColor(15, 23, 42);
    doc.text(value, 320, y);
    y += 16;
  });

  const catEntries = Object.entries(categories || {}).sort((a, b) => b[1] - a[1]);
  if (catEntries.length) {
    y += 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Category Breakdown', 44, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    catEntries.forEach(([cat, amt]) => {
      if (y > 760) {
        doc.addPage();
        y = 48;
      }
      doc.setTextColor(71, 85, 105);
      doc.text(cat, 52, y);
      doc.setTextColor(15, 23, 42);
      doc.text(pdfFmt(amt), 320, y);
      y += 15;
    });
  }

  const txList = (transactions || []).slice(0, 40);
  if (txList.length) {
    y += 18;
    if (y > 720) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Transactions (${txList.length}${transactions.length > 40 ? ` of ${transactions.length}` : ''})`, 44, y);
    y += 16;
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('Date', 52, y);
    doc.text('Description', 118, y);
    doc.text('Category', 345, y);
    doc.text('Amount', 465, y);
    y += 6;
    doc.line(44, y, 551, y);
    y += 14;

    doc.setFont('helvetica', 'normal');
    txList.forEach((t) => {
      if (y > 770) {
        doc.addPage();
        y = 48;
      }
      doc.setTextColor(71, 85, 105);
      doc.text(String(t.date || ''), 52, y);
      doc.setTextColor(15, 23, 42);
      doc.text(String(t.title || '').slice(0, 38), 118, y);
      doc.setTextColor(71, 85, 105);
      doc.text(String(t.category || ''), 345, y);
      const amtStr = `${t.type === 'income' ? '+' : '-'}${pdfFmt(positiveAmount(t.amount))}`;
      doc.setTextColor(t.type === 'income' ? 16 : 15, t.type === 'income' ? 185 : 23, t.type === 'income' ? 129 : 42);
      doc.text(amtStr, 465, y);
      y += 14;
    });
  }

  doc.save(filename);
}

export function exportSvgAsPNG(svgElement, filename) {
  return new Promise((resolve, reject) => {
    if (!svgElement) {
      reject(new Error('No chart element available'));
      return;
    }
    const clone = svgElement.cloneNode(true);
    const width = Number(svgElement.getAttribute('viewBox')?.split(/\s+/)[2]) || 560;
    const height = Number(svgElement.getAttribute('viewBox')?.split(/\s+/)[3]) || 220;
    clone.setAttribute('width', width * 2);
    clone.setAttribute('height', height * 2);

    // Resolve CSS custom properties for standalone SVG export
    const styles = getComputedStyle(document.documentElement);
    let serialized = new XMLSerializer().serializeToString(clone);
    serialized = serialized.replace(/var\((--[a-zA-Z0-9-]+)\)/g, (_, name) => styles.getPropertyValue(name).trim() || '#64748B');

    const img = new Image();
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * 2;
      canvas.height = height * 2;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = styles.getPropertyValue('--bg-card').trim() || '#111C30';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          triggerDownload(pngBlob, filename);
          resolve();
        } else {
          reject(new Error('PNG conversion failed'));
        }
      }, 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to render chart image'));
    };
    img.src = url;
  });
}
