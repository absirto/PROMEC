import { api, base, cobrirRotas, db, outra, preparar, token, tokenOutra, proximo } from './apoio';

describe('qualidade', () => {
  preparar();

  let plano: string;
  let nc: string;
  let garantia: string;
  beforeAll(async () => {
    const where = { tenantId: base.tenantId };
    plano = (await db.planoInspecao.findFirstOrThrow({ where })).planoId;
    nc = (await db.naoConformidade.findFirstOrThrow({ where })).id;
    garantia = (await db.garantia.findFirstOrThrow({ where })).id;
  });

  const planoNovo = () => ({ nome: 'Plano de guarda', segmento: 'CALDEIRARIA', itens: [{ descricao: 'Solda sem poro', tipo: 'SOLDA' }] });
  const ncNova = () => ({ origem: 'PROCESSO', descricao: 'Guarda' });

  cobrirRotas([
    { rota: 'GET /qualidade/planos' },
    { rota: 'POST /qualidade/planos', corpo: planoNovo, invalido: { nome: '', itens: [] } },
    { rota: 'GET /qualidade/planos/:id', ids: () => [plano] },
    { rota: 'PATCH /qualidade/planos/:id', ids: () => [plano], corpo: () => ({ nome: 'x' }), invalido: { segmento: 'PADARIA' } },
    { rota: 'GET /qualidade/ncs' },
    { rota: 'POST /qualidade/ncs', corpo: ncNova, invalido: { origem: 'AZAR', descricao: '' }, corpoAlheio: () => ({ ...ncNova(), osId: base.ordens[41] }) },
    { rota: 'GET /qualidade/ncs/:id', ids: () => [nc] },
    { rota: 'PATCH /qualidade/ncs/:id', ids: () => [nc], corpo: () => ({ causa: 'x' }), invalido: { prazo: 'logo' } },
    { rota: 'POST /qualidade/ncs/:id/encerrar', ids: () => [nc], corpo: () => ({ eficaz: true }), invalido: { eficaz: 'sim' } },
    { rota: 'GET /qualidade/rastreabilidade', lista: false },
    { rota: 'GET /qualidade/garantias' },
    { rota: 'POST /qualidade/garantias', corpo: () => ({ osId: base.ordens[37], relato: 'Guarda' }), invalido: { osId: '', relato: '' }, corpoAlheio: () => ({ osId: base.ordens[37], relato: 'Intruso' }) },
    { rota: 'POST /qualidade/garantias/:id/decidir', ids: () => [garantia], corpo: () => ({ procedente: false, analise: 'x' }), invalido: { procedente: 'não' } }
  ]);

  describe('garantia', () => {
    it('garantia fora do prazo e procedente abrindo OS sem cobrança', async () => {
      const fora = await api(token).post('/qualidade/garantias', { osId: base.ordens[41], relato: 'Folga' }).expect(422);
      expect(fora.body.codigo).toBe('FORA_DA_GARANTIA');
      const g = await api(token).post('/qualidade/garantias', { osId: base.ordens[37], relato: 'Dentes com desgaste prematuro' }).expect(201);
      expect(g.body).toMatchObject({ status: 'EM_ANALISE', numero: proximo('GAR', 1) });
      const d = await api(token).post(`/qualidade/garantias/${g.body.id}/decidir`, { procedente: true, analise: 'Têmpera por indução abaixo da dureza especificada' }).expect(200);
      expect(d.body.status).toBe('PROCEDENTE');
      const os = await api(token).get(`/ordens-servico/${d.body.osGarantia.id}`).expect(200);
      expect(os.body).toMatchObject({ status: 'EM_FILA', precoFinalLote: '0', garantiaDeId: base.ordens[37] });
      expect(os.body.operacoes.every((o: { retrabalho: boolean }) => o.retrabalho)).toBe(true);
      await api(token).post(`/qualidade/garantias/${g.body.id}/decidir`, { procedente: false, analise: 'x' }).expect(409);
      const laudo = await api(token).get(`/ordens-servico/${base.ordens[37]}/laudo`).expect(200);
      expect(laudo.body).toMatchObject({ cliente: { nome: 'Metalúrgica Vale do Itajaí Ltda.' }, garantia: { dias: 90 } });
    });
  });

  describe('planos, não conformidades e laudo', () => {
    it('cria, versiona e consulta um plano de inspeção', async () => {
      const p = await api(token).post('/qualidade/planos', planoNovo()).expect(201);
      expect(p.body).toMatchObject({ nome: 'Plano de guarda', versao: 1 });
      const v2 = await api(token).patch(`/qualidade/planos/${p.body.id}`, { nome: 'Plano revisado' }).expect(200);
      expect(v2.body).toMatchObject({ nome: 'Plano revisado', versao: 2 });
      expect((await api(token).get(`/qualidade/planos/${v2.body.id}`).expect(200)).body.versao).toBe(2);
      expect((await api(token).get('/qualidade/planos').expect(200)).body).toBeDefined();
      expect((await api(token).get('/qualidade/garantias').expect(200)).body).toBeDefined();
    });

    it('abre, trata e encerra uma não conformidade', async () => {
      const n = await api(token).post('/qualidade/ncs', { ...ncNova(), osId: base.ordens[41] }).expect(201);
      expect(n.body.status).toBe('ABERTA');
      expect((await api(token).get(`/qualidade/ncs/${n.body.id}`).expect(200)).body.id).toBe(n.body.id);
      expect((await api(token).patch(`/qualidade/ncs/${n.body.id}`, { causa: 'Ferramenta', acaoCorretiva: 'Trocar' }).expect(200)).body.status).toBe('EM_TRATAMENTO');
      expect((await api(token).post(`/qualidade/ncs/${n.body.id}/encerrar`, { eficaz: true }).expect(200)).body.status).toBe('ENCERRADA');
      expect((await api(token).get('/qualidade/ncs?status=ENCERRADA').expect(200)).body.itens.map((x: { id: string }) => x.id)).toContain(n.body.id);
    });

    it('rastreabilidade sem lote nem OS é recusada', async () => {
      const r = await api(token).get('/qualidade/rastreabilidade');
      expect([400, 422]).toContain(r.status);
    });

    it('não liga não conformidade a centro, lote, fornecedor ou colaborador de outra empresa', async () => {
      const antes = await db.naoConformidade.count({ where: { tenantId: outra.tenantId } });
      for (const ref of [{ centroId: base.centros.torno }, { loteId: base.suprimentos.lotes.latao }, { fornecedorId: base.suprimentos.fornecedores.metais }, { colaboradorId: base.colaboradores.ricardo }]) {
        await api(tokenOutra).post('/qualidade/ncs', { ...ncNova(), ...ref }).expect(404);
      }
      expect(await db.naoConformidade.count({ where: { tenantId: outra.tenantId } })).toBe(antes);
    });
  });
});
