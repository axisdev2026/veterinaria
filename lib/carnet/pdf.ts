import type { DewormingRecord, PetRecord, VaccineRecord } from '@/lib/operations/types';
import { formatDateShort, formatDateLong, speciesLabel, todayLocalISO } from '@/lib/operations/api';

interface CarnetPdfInput {
  pet: PetRecord;
  ownerName?: string | null;
  ownerPhone?: string | null;
  vaccines: VaccineRecord[];
  dewormings: DewormingRecord[];
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function dueInfo(dateStr: string | null): { label: string; color: string } | null {
  if (!dateStr) return null;
  const today = todayLocalISO();
  if (dateStr < today) return { label: `Vencida (${formatDateShort(dateStr)})`, color: '#be123c' };
  const diffDays = Math.round(
    (new Date(`${dateStr}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000
  );
  if (diffDays <= 14) return { label: `Próxima (${formatDateShort(dateStr)})`, color: '#b45309' };
  return { label: formatDateShort(dateStr), color: '#047857' };
}

/**
 * Genera una vista imprimible del carnet y abre el diálogo del navegador
 * para guardarlo como PDF ("Guardar como PDF").
 */
export function openPetCarnetPdf(input: CarnetPdfInput): void {
  const { pet, ownerName, ownerPhone, vaccines, dewormings } = input;
  const win = window.open('', '_blank', 'width=920,height=1040');
  if (!win) {
    window.alert('Permite las ventanas emergentes para descargar el carnet en PDF.');
    return;
  }

  const petMeta = [
    speciesLabel(pet.species),
    pet.breed || null,
    pet.weight ? `${pet.weight} kg` : null,
    pet.age ? `${pet.age} años` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const vaccineRows = vaccines.length
    ? vaccines
        .map((v) => {
          const due = dueInfo(v.next_due_date);
          return `<tr>
            <td><strong>${esc(v.name)}</strong>${v.notes ? `<div class="note">${esc(v.notes)}</div>` : ''}</td>
            <td>${esc(formatDateShort(v.applied_at))}</td>
            <td>${due ? `<span style="color:${due.color};font-weight:700">${esc(due.label)}</span>` : '—'}</td>
            <td>${esc(v.vet_name ?? '—')}</td>
          </tr>`;
        })
        .join('')
    : `<tr><td colspan="4" class="empty">Sin vacunas registradas.</td></tr>`;

  const dewormingRows = dewormings.length
    ? dewormings
        .map((d) => {
          const due = dueInfo(d.next_due_date);
          return `<tr>
            <td><strong>${esc(d.product_name)}</strong>${d.weight_kg ? `<div class="note">Peso: ${esc(d.weight_kg)} kg</div>` : ''}${d.notes ? `<div class="note">${esc(d.notes)}</div>` : ''}</td>
            <td>${esc(formatDateShort(d.applied_at))}</td>
            <td>${due ? `<span style="color:${due.color};font-weight:700">${esc(due.label)}</span>` : '—'}</td>
            <td>${esc(d.vet_name ?? '—')}</td>
          </tr>`;
        })
        .join('')
    : `<tr><td colspan="4" class="empty">Sin desparasitaciones registradas.</td></tr>`;

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>Carnet-${esc(pet.name)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; background: #f1f5f9; }
  .sheet { max-width: 800px; margin: 24px auto; background: #fff; border-radius: 18px; overflow: hidden; box-shadow: 0 10px 40px rgba(15,23,42,.12); }
  .head { background: linear-gradient(135deg, #0ea5e9, #22c55e); color: #fff; padding: 26px 32px; display: flex; justify-content: space-between; gap: 16px; align-items: center; }
  .brand { font-size: 13px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; opacity: .9; }
  .head h1 { margin: 4px 0 0; font-size: 26px; }
  .head .sub { font-size: 12px; font-weight: 600; opacity: .9; margin-top: 4px; }
  .body { padding: 28px 32px 34px; }
  .pet { display: flex; gap: 20px; align-items: center; border: 2px solid #e2e8f0; border-radius: 16px; padding: 18px 20px; margin-bottom: 24px; }
  .avatar { width: 78px; height: 78px; border-radius: 18px; background: #e0f2fe; color: #0284c7; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 26px; flex-shrink: 0; overflow: hidden; }
  .avatar img { width: 100%; height: 100%; object-fit: cover; }
  .pet h2 { margin: 0 0 4px; font-size: 22px; }
  .pet p { margin: 2px 0; font-size: 12px; color: #475569; font-weight: 600; }
  h3 { font-size: 14px; text-transform: uppercase; letter-spacing: .06em; color: #0284c7; margin: 26px 0 10px; border-bottom: 2px solid #e0f2fe; padding-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: .06em; color: #64748b; padding: 8px 10px; background: #f8fafc; border-bottom: 2px solid #e2e8f0; }
  td { padding: 10px; border-bottom: 1px solid #eef2f7; vertical-align: top; color: #1e293b; }
  td .note { font-size: 10px; color: #64748b; font-weight: 500; margin-top: 3px; }
  td.empty { text-align: center; color: #94a3b8; font-weight: 600; padding: 18px; }
  .footer { margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 14px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; gap: 12px; }
  .actions { max-width: 800px; margin: 16px auto 0; display: flex; justify-content: flex-end; gap: 10px; }
  .btn { border: 0; cursor: pointer; background: #0284c7; color: #fff; font-weight: 800; font-size: 13px; padding: 10px 18px; border-radius: 12px; }
  .btn.ghost { background: #e2e8f0; color: #334155; }
  @media print {
    body { background: #fff; }
    .actions { display: none; }
    .sheet { margin: 0; box-shadow: none; border-radius: 0; max-width: none; }
    .head { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
  <div class="actions">
    <button class="btn ghost" onclick="window.close()">Cerrar</button>
    <button class="btn" onclick="window.print()">Guardar como PDF / Imprimir</button>
  </div>
  <div class="sheet">
    <div class="head">
      <div>
        <div class="brand">VetCare · Carnet de salud</div>
        <h1>${esc(pet.name)}</h1>
        <div class="sub">${esc(petMeta)}</div>
      </div>
      <div style="text-align:right;font-size:11px;font-weight:700;opacity:.95">
        Emitido<br/>${esc(formatDateLong(todayLocalISO()))}
      </div>
    </div>
    <div class="body">
      <div class="pet">
        <div class="avatar">${pet.photo_url ? `<img src="${esc(pet.photo_url)}" alt="${esc(pet.name)}" />` : esc((pet.name || '?').slice(0, 1).toUpperCase())}</div>
        <div>
          <h2>${esc(pet.name)}</h2>
          <p>Dueño: ${esc(ownerName || '—')}${ownerPhone ? ` · Tel. ${esc(ownerPhone)}` : ''}</p>
          ${pet.allergies && pet.allergies.length > 0 ? `<p style="color:#be123c">Alergias: ${esc(pet.allergies.join(', '))}</p>` : ''}
          ${pet.medical_notes ? `<p>Notas: ${esc(pet.medical_notes)}</p>` : ''}
        </div>
      </div>

      <h3>Vacunas (${vaccines.length})</h3>
      <table>
        <thead><tr><th>Vacuna</th><th>Aplicación</th><th>Próxima dosis</th><th>Veterinario</th></tr></thead>
        <tbody>${vaccineRows}</tbody>
      </table>

      <h3>Desparasitaciones (${dewormings.length})</h3>
      <table>
        <thead><tr><th>Producto</th><th>Aplicación</th><th>Próxima dosis</th><th>Veterinario</th></tr></thead>
        <tbody>${dewormingRows}</tbody>
      </table>

      <div class="footer">
        <span>Documento informativo generado desde VetCare.</span>
        <span>Conserva este carnet para tus visitas.</span>
      </div>
    </div>
  </div>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.focus(); window.print(); }, 350);
    });
  </script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
