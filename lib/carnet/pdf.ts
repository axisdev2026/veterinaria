'use client';

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DewormingRecord, PetRecord, VaccineRecord } from '@/lib/operations/types';
import { formatDateShort, formatDateLong, speciesLabel, todayLocalISO } from '@/lib/operations/api';
import { formatPetAge } from '@/lib/pets/age';

interface CarnetPdfInput {
  pet: PetRecord;
  ownerName?: string | null;
  ownerPhone?: string | null;
  vaccines: VaccineRecord[];
  dewormings: DewormingRecord[];
}

interface DueInfo {
  label: string;
  color: [number, number, number];
}

function dueInfo(dateStr: string | null): DueInfo | null {
  if (!dateStr) return null;
  const today = todayLocalISO();
  if (dateStr < today) {
    return { label: `Vencida (${formatDateShort(dateStr)})`, color: [190, 18, 60] };
  }
  const diffDays = Math.round(
    (new Date(`${dateStr}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000
  );
  if (diffDays <= 14) {
    return { label: `Próxima (${formatDateShort(dateStr)})`, color: [180, 83, 9] };
  }
  return { label: formatDateShort(dateStr), color: [4, 120, 87] };
}

function safeFileName(name: string): string {
  return (name || 'mascota')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_ ]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

/**
 * Genera y descarga directamente el carnet de salud en PDF (sin diálogo de impresión).
 */
export function downloadPetCarnetPdf(input: CarnetPdfInput): void {
  const { pet, ownerName, ownerPhone, vaccines, dewormings } = input;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Encabezado con degradado azul -> verde
  const headerH = 86;
  const steps = 40;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const r = Math.round(14 + (34 - 14) * t);
    const g = Math.round(165 + (197 - 165) * t);
    const b = Math.round(233 + (94 - 233) * t);
    doc.setFillColor(r, g, b);
    doc.rect((pageWidth * i) / steps, 0, pageWidth / steps + 1, headerH, 'F');
  }
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('VETCARE · CARNET DE SALUD', 40, 30);
  doc.setFontSize(24);
  doc.text(pet.name || 'Mascota', 40, 58);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const ageText = pet.birth_date
    ? formatPetAge(pet.birth_date, pet.age)
    : pet.age
    ? `${pet.age} años`
    : null;
  const petMeta = [
    speciesLabel(pet.species),
    pet.breed || null,
    pet.weight ? `${pet.weight} kg` : null,
    pet.height_cm ? `${pet.height_cm} cm` : null,
    ageText,
  ]
    .filter(Boolean)
    .join(' · ');
  doc.text(petMeta || 'Sin datos adicionales', 40, 74);
  doc.setFontSize(9);
  doc.text(`Emitido: ${formatDateLong(todayLocalISO())}`, pageWidth - 40, 34, { align: 'right' });

  // Datos del dueño y notas clínicas
  let y = headerH + 28;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Datos generales', 40, y);
  y += 8;

  const infoLines: string[] = [
    `Dueño: ${ownerName || '—'}${ownerPhone ? ` · Tel. ${ownerPhone}` : ''}`,
  ];
  if (pet.birth_date) {
    infoLines.push(`Fecha de nacimiento: ${formatDateLong(pet.birth_date)}`);
  }
  if (pet.allergies && pet.allergies.length > 0) {
    infoLines.push(`Alergias: ${pet.allergies.join(', ')}`);
  }
  if (pet.medical_notes) {
    infoLines.push(`Notas médicas: ${pet.medical_notes}`);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  infoLines.forEach((line, idx) => {
    const isAlert = line.startsWith('Alergias:');
    doc.setTextColor(...(isAlert ? ([190, 18, 60] as [number, number, number]) : ([51, 65, 85] as [number, number, number])));
    const wrapped = doc.splitTextToSize(line, pageWidth - 80);
    doc.text(wrapped, 40, y + 14 + idx * 15);
  });
  y += 14 + infoLines.length * 15 + 8;

  const buildBody = (
    items: { main: string; notes: string[]; appliedAt: string; nextDue: string | null; vet: string | null }[]
  ) => {
    if (items.length === 0) return [];
    return items.map((item) => [
      item.main + (item.notes.length ? `\n${item.notes.join(' · ')}` : ''),
      formatDateShort(item.appliedAt),
      item.nextDue ? 'PENDING' : '—',
      item.vet || '—',
    ]);
  };

  const vaccineItems = vaccines.map((v) => ({
    main: v.name,
    notes: [v.notes].filter(Boolean) as string[],
    appliedAt: v.applied_at,
    nextDue: v.next_due_date,
    vet: v.vet_name ?? null,
  }));

  const dewormingItems = dewormings.map((d) => ({
    main: d.product_name,
    notes: [d.weight_kg ? `Peso: ${d.weight_kg} kg` : null, d.notes].filter(Boolean) as string[],
    appliedAt: d.applied_at,
    nextDue: d.next_due_date,
    vet: d.vet_name ?? null,
  }));

  const renderTable = (
    title: string,
    items: typeof vaccineItems,
    emptyText: string
  ) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(2, 132, 199);
    doc.text(title, 40, y);
    y += 8;

    const rows = buildBody(items);
    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['Nombre', 'Aplicación', 'Próxima dosis', 'Profesional']],
      body: rows.length > 0 ? rows : [[emptyText, '', '', '']],
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: 6,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.5,
        valign: 'top',
      },
      headStyles: {
        fillColor: [248, 250, 252],
        textColor: [100, 116, 139],
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 200, fontStyle: 'bold' },
        1: { cellWidth: 95 },
        2: { cellWidth: 125 },
        3: { cellWidth: 95 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && rows.length === 0) {
          data.cell.styles.textColor = [148, 163, 184];
          data.cell.styles.halign = 'center';
        } else if (data.section === 'body' && data.column.index === 2) {
          const source = items[data.row.index];
          const due = dueInfo(source?.nextDue ?? null);
          data.cell.text = [due ? due.label : '—'];
          if (due) {
            data.cell.styles.textColor = due.color;
            data.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });

    const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 40;
    y = finalY + 26;
  };

  renderTable(`Vacunas (${vaccines.length})`, vaccineItems, 'Sin vacunas registradas.');
  if (y > 700) {
    doc.addPage();
    y = 50;
  }
  renderTable(`Desparasitaciones (${dewormings.length})`, dewormingItems, 'Sin desparasitaciones registradas.');

  // Pie de página
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    doc.setDrawColor(226, 232, 240);
    doc.line(40, h - 44, pageWidth - 40, h - 44);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Documento informativo generado desde VetCare. Conserva este carnet para tus visitas.', 40, h - 28);
    doc.text(`Página ${i} de ${pageCount}`, pageWidth - 40, h - 28, { align: 'right' });
  }

  doc.save(`Carnet-${safeFileName(pet.name)}.pdf`);
}

/** Alias mantenido por compatibilidad. */
export const openPetCarnetPdf = downloadPetCarnetPdf;
