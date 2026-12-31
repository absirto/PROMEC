/** Saudação pela hora do aparelho. */
export const saudacaoAgora = (d = new Date()) => (d.getHours() < 12 ? 'Bom dia' : d.getHours() < 18 ? 'Boa tarde' : 'Boa noite');
