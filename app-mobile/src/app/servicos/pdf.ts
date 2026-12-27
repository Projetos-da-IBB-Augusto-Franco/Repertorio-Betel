import { Trecho } from './acordes';

// As fontes padrão do PDF não têm aspas curvas, travessão nem reticências
const limpar = (t: string) => t.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...');

export async function baixarPdf(arquivo: string, titulo: string, letra: string, cifra?: Trecho[][]) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  let y = 20;
  const descer = (mm: number) => { if ((y += mm) > 280) { doc.addPage(); y = 20; } };

  doc.setFont('helvetica', 'bold').setFontSize(16);
  for (const l of doc.splitTextToSize(limpar(titulo), 180)) {
    doc.text(l, 15, y).setLineWidth(0.5).line(15, y + 1.5, 15 + doc.getTextWidth(l), y + 1.5);
    descer(8);
  }
  descer(4);
  doc.setFontSize(12);

  if (!cifra) {
    doc.setFont('helvetica', 'bold');
    for (const l of doc.splitTextToSize(limpar(letra), 180)) { doc.text(l, 15, y); descer(6); }
  } else {
    for (const linha of cifra) {
      const temAcorde = linha.some((t) => t.acorde);
      let x = 15;
      if (temAcorde && y > 270) descer(20);
      for (const t of linha) {
        const texto = limpar(t.texto);
        doc.setFont('helvetica', 'normal');
        const largura = t.acorde ? doc.getTextWidth(t.acorde + ' ') : 0;
        doc.setFont('helvetica', 'bold');
        const passo = Math.max(largura, doc.getTextWidth(texto));
        if (x + passo > 195 && x > 15) { x = 15; descer(temAcorde ? 11 : 6); }
        if (t.acorde) doc.setFont('helvetica', 'normal').setTextColor(255, 0, 0).text(t.acorde, x, y);
        doc.setFont('helvetica', 'bold').setTextColor(0).text(texto, x, temAcorde ? y + 5 : y);
        x += passo;
      }
      descer(temAcorde ? 11 : 6);
    }
  }
  doc.save(arquivo);
}
