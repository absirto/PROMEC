import { reais } from '@promec/motor';
import { api, base, bucha, cobrirRotas, db, outra, preparar, sufixo, token, tokenOrcamentista, tokenOutra, proximo } from './apoio';

describe('orçamentos', () => {
  preparar();

  const id = () => [base.orcamentoBuchaId];

  cobrirRotas([
    { rota: 'GET /orcamentos' },
    { rota: 'POST /orcamentos/simular', corpo: bucha, invalido: { lote: 0, linhas: 'x' }, corpoAlheio: () => bucha(), alheio: 422 },
    { rota: 'POST /orcamentos', corpo: bucha, invalido: { ...{ titulo: '' }, lote: 1, linhas: [] }, corpoAlheio: () => bucha() },
    { rota: 'GET /orcamentos/:id', ids: id },
    { rota: 'PUT /orcamentos/:id', ids: id, corpo: bucha, invalido: { titulo: 'x' } },
    { rota: 'POST /orcamentos/:id/enviar', ids: id },
    { rota: 'POST /orcamentos/:id/liberar-margem', ids: id, acesso: 'sensivel', corpo: () => ({ justificativa: 'Justificativa de teste' }), invalido: { justificativa: 'x' } },
    { rota: 'POST /orcamentos/:id/negociar', ids: id },
    { rota: 'POST /orcamentos/:id/aprovar', ids: id },
    { rota: 'POST /orcamentos/:id/recusar', ids: id, corpo: () => ({ motivo: 'PRAZO' }), invalido: { motivo: 'PORQUE_SIM' } },
    { rota: 'POST /orcamentos/:id/atualizar-custos', ids: id },
    { rota: 'POST /orcamentos/:id/converter', ids: id, invalido: { prazo: 'amanhã' } },
    { rota: 'POST /orcamentos/:id/link-portal', ids: id }
  ]);

  describe('ciclo do orçamento', () => {
    it('simula a bucha sem gravar: custo 551,11 e preço 835,02', async () => {
      const antes = await db.orcamento.count({ where: { tenantId: base.tenantId } });
      const r = await api(token).post('/orcamentos/simular', bucha()).expect(200);
      expect(reais(r.body.custoLote)).toBe('551.11');
      expect(reais(r.body.precoFinalLote)).toBe('835.02');
      expect(await db.orcamento.count({ where: { tenantId: base.tenantId } })).toBe(antes);
    });

    it('o seed traz ORC-2026-00128 a R$ 793,27 com margem efetiva perto de 16,5%', async () => {
      const r = await api(token).get(`/orcamentos/${base.orcamentoBuchaId}`).expect(200);
      expect(r.body.numero).toBe('ORC-2026-00128');
      expect(reais(r.body.precoFinalLote)).toBe('793.27');
      expect(Number(r.body.margemEfetiva)).toBeCloseTo(0.165, 3);
      expect(r.body.tabelaMaisNova).toBe(false);
    });

    it('cria, barra o envio abaixo da margem mínima, libera como gestor e envia', async () => {
      const criado = await api(tokenOrcamentista).post('/orcamentos', { ...bucha(), desconto: '0.10' }).expect(201);
      expect(criado.body).toMatchObject({ status: 'RASCUNHO', versao: 1, numero: proximo('ORC', 128), exigeAprovacao: true });
      expect(criado.body.linhas[1].custoHora).toBe('117.7777777778');
      const id = criado.body.id;

      const barrado = await api(tokenOrcamentista).post(`/orcamentos/${id}/enviar`).expect(409);
      expect(barrado.body.codigo).toBe('MARGEM_ABAIXO_MINIMO');

      await api(tokenOrcamentista).post(`/orcamentos/${id}/liberar-margem`, { justificativa: 'Cliente estratégico' }).expect(403);
      await api(token).post(`/orcamentos/${id}/liberar-margem`, { justificativa: 'Cliente estratégico, lote piloto' }).expect(200);

      const enviado = await api(tokenOrcamentista).post(`/orcamentos/${id}/enviar`).expect(200);
      expect(enviado.body.status).toBe('ENVIADO');

      await api(token).put(`/orcamentos/${id}`, bucha()).expect(409);
      await api(token).post(`/orcamentos/${id}/negociar`).expect(200);
      const v2 = await api(token).put(`/orcamentos/${id}`, bucha()).expect(200);
      expect(v2.body).toMatchObject({ versao: 2, status: 'EM_NEGOCIACAO', exigeAprovacao: false });
      expect(reais(v2.body.precoFinalLote)).toBe('835.02');

      await api(token).post(`/orcamentos/${id}/enviar`).expect(200);
      const aprovado = await api(token).post(`/orcamentos/${id}/aprovar`).expect(200);
      expect(aprovado.body.status).toBe('APROVADO');
      expect(aprovado.body.historico.map((h: { versao: number }) => h.versao)).toEqual([1, 1, 1, 1, 2, 2, 2]);
      await api(token).put(`/orcamentos/${id}`, bucha()).expect(409);
    });

    it('lista com contagem por status', async () => {
      const r = await api(token).get('/orcamentos?status=RASCUNHO').expect(200);
      expect(r.body.itens.every((o: { status: string }) => o.status === 'RASCUNHO')).toBe(true);
      expect(r.body.contagem).toMatchObject({ ENVIADO: 1, EM_NEGOCIACAO: 1, RECUSADO: 1 });
    });

    it('orçamento de tabela anterior avisa tabelaMaisNova e atualiza custos em nova versão', async () => {
      const id = `e2e-a-${sufixo}-orcamento-126`;
      const antes = await api(token).get(`/orcamentos/${id}`).expect(200);
      expect(antes.body.tabelaMaisNova).toBe(true);
      const depois = await api(token).post(`/orcamentos/${id}/atualizar-custos`).expect(200);
      expect(depois.body).toMatchObject({ tabelaMaisNova: false, versao: antes.body.versao + 1 });
      expect(depois.body.tabelaCustos.id).toBe(base.tabelaVigenteId);
    });

    it('recusa registra o motivo', async () => {
      const o = await api(token).post('/orcamentos', bucha()).expect(201);
      await api(token).post(`/orcamentos/${o.body.id}/enviar`).expect(200);
      const r = await api(token).post(`/orcamentos/${o.body.id}/recusar`, { motivo: 'PRAZO', observacao: 'Precisava em uma semana' }).expect(200);
      expect(r.body.status).toBe('RECUSADO');
    });
  });

  describe('isolamento entre empresas', () => {
    it('outra empresa não enxerga o orçamento', async () => {
      const r = await api(tokenOutra).get(`/orcamentos/${base.orcamentoBuchaId}`).expect(404);
      expect(r.body.codigo).toBe('NAO_ENCONTRADO');
      await api(tokenOutra).post(`/orcamentos/${base.orcamentoBuchaId}/aprovar`).expect(404);
      const lista = await api(tokenOutra).get('/orcamentos?q=Teste A').expect(200);
      expect(lista.body.itens.some((o: { id: string }) => o.id.startsWith(`e2e-a-`))).toBe(false);
    });

    it('não usa cliente de outra empresa', async () => {
      await api(tokenOutra).post('/orcamentos', { ...bucha(), linhas: bucha().linhas.slice(0, 1) }).expect(404);
    });

    it('não usa centro, tabela de custos nem vendedor de outra empresa', async () => {
      const meu = { ...bucha(), clienteId: outra.clientes.metalvale };
      const meuTorno = { ...meu, linhas: [{ ...meu.linhas[1], centroId: outra.centros.torno }] };
      expect((await api(tokenOutra).post('/orcamentos/simular', meu).expect(422)).body.codigo).toBe('CENTRO_FORA_DA_TABELA');
      await api(tokenOutra).post('/orcamentos/simular', { ...meuTorno, tabelaCustosId: base.tabelaVigenteId }).expect(404);
      const vendedor = await db.usuario.findUniqueOrThrow({ where: { email: base.emails.orcamentista } });
      await api(tokenOutra).post('/orcamentos', { ...meuTorno, vendedorId: vendedor.id }).expect(404);
      await api(tokenOutra).put(`/orcamentos/${outra.tenantId.replace(/empresa$/, 'orcamento-127')}`, { ...meuTorno, clienteId: base.clientes.metalvale }).expect(404);
    });
  });
});
