import PDFDocument from 'pdfkit';

export const generateDeliveryNotePdf = (note) => {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });

  doc.fontSize(20).text('ALBARAN', { align: 'center' });
  doc.moveDown();

  doc.fontSize(10);
  doc.text(`ID: ${note._id}`);
  doc.text(`Fecha de trabajo: ${note.workDate ? new Date(note.workDate).toLocaleDateString('es-ES') : '-'}`);
  doc.text(`Tipo: ${note.format}`);
  doc.moveDown();

  if (note.user) {
    doc.fontSize(12).text('Profesional', { underline: true });
    doc.fontSize(10).text(`${note.user.name || ''} ${note.user.lastName || ''}`.trim());
    if (note.user.email) doc.text(note.user.email);
    doc.moveDown();
  }

  if (note.client) {
    doc.fontSize(12).text('Cliente', { underline: true });
    doc.fontSize(10).text(note.client.name || '');
    if (note.client.cif) doc.text(`CIF: ${note.client.cif}`);
    doc.moveDown();
  }

  if (note.project) {
    doc.fontSize(12).text('Proyecto', { underline: true });
    doc.fontSize(10).text(note.project.name || '');
    if (note.project.projectCode) doc.text(`Codigo: ${note.project.projectCode}`);
    doc.moveDown();
  }

  doc.fontSize(12).text('Detalle', { underline: true });
  doc.fontSize(10);
  if (note.description) doc.text(note.description);

  if (note.format === 'material') {
    doc.text(`Material: ${note.material || '-'}`);
    doc.text(`Cantidad: ${note.quantity ?? '-'} ${note.unit || ''}`);
  } else {
    if (note.hours) doc.text(`Horas totales: ${note.hours}`);
    if (Array.isArray(note.workers) && note.workers.length) {
      doc.moveDown(0.5);
      doc.text('Trabajadores:');
      note.workers.forEach((w) => doc.text(`  - ${w.name}: ${w.hours}h`));
    }
  }

  doc.end();
  return doc;
};
