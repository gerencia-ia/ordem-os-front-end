/**
 * Formata data e hora no padrão curto brasileiro (dd/mm/aaaa, hh:mm).
 * Retorna '-' caso a data seja nula ou indefinida.
 */
export function formatarDataHoraCurta(data?: string | Date | null): string {
  if (!data) return '-';

  try {
    const d = new Date(data);
    if (isNaN(d.getTime())) return '-';

    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(d);
  } catch {
    return '-';
  }
}

/**
 * Formata apenas a data no padrão brasileiro longo (Ex: 7 de novembro de 2026).
 */
export function formatarDataPorExtenso(data?: string | Date | null): string {
  if (!data) return '-';

  try {
    const d = new Date(data);
    if (isNaN(d.getTime())) return '-';

    return new Intl.DateTimeFormat('pt-BR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(d);
  } catch {
    return '-';
  }
}

/**
 * Formata uma duração em minutos inteiros para o padrão hh:mm (ex: 90 -> "01:30").
 * Retorna "—" quando nulo, inválido ou menor/igual a zero.
 */
export function formatarDuracaoHHMM(minutos?: number | string | null): string {
  if (minutos == null || minutos === '') return '—';
  const total = Math.round(Number(minutos));
  if (!Number.isFinite(total) || total <= 0) return '—';

  const horas = Math.floor(total / 60);
  const mins = total % 60;
  return `${String(horas).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Converte uma data ISO/Date para o formato esperado por <input type="datetime-local"> (YYYY-MM-DDTHH:mm) no fuso local.
 */
export function formatarParaInputDateTimeLocal(
  data?: string | Date | null,
): string {
  if (!data) return '';
  try {
    const d = new Date(data);
    if (isNaN(d.getTime())) return '';
    const ano = d.getFullYear();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    const hora = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${ano}-${mes}-${dia}T${hora}:${min}`;
  } catch {
    return '';
  }
}

/**
 * Formata uma data no padrão relativo em português (ex: "agora", "há 5 minutos", "ontem").
 * Para datas com mais de 7 dias, retorna o formato curto (dd/mm/aaaa, hh:mm).
 */
export function formatarTempoRelativo(data?: string | Date | null): string {
  if (!data) return '-';

  try {
    const d = new Date(data);
    if (isNaN(d.getTime())) return '-';

    const diffSegundos = Math.round((d.getTime() - Date.now()) / 1000);
    const absSegundos = Math.abs(diffSegundos);

    if (absSegundos < 60) {
      return 'agora';
    }

    const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

    const diffMinutos = Math.round(diffSegundos / 60);
    if (Math.abs(diffMinutos) < 60) {
      return rtf.format(diffMinutos, 'minute');
    }

    const diffHoras = Math.round(diffMinutos / 60);
    if (Math.abs(diffHoras) < 24) {
      return rtf.format(diffHoras, 'hour');
    }

    const diffDias = Math.round(diffHoras / 24);
    if (Math.abs(diffDias) <= 7) {
      return rtf.format(diffDias, 'day');
    }

    return formatarDataHoraCurta(d);
  } catch {
    return '-';
  }
}
