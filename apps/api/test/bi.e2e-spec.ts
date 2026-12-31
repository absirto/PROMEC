import { api, base, cobrirRotas, db, outra, PREFIXO_BASE, preparar, token, tokenCarla, tokenComPermissoes, tokenOrcamentista, tokenOutra, tokenRicardo, tokenSemNada } from './apoio';

describe('painel e BI', () => {
  preparar();

  let os: string;
  beforeAll(async () => {
    await api(token).post('/bi/atualizar').expect(201);
    await api(tokenOutra).post('/bi/atualizar').expect(201);
    os = (await db.fatoOS.findFirstOrThrow({ where: { tenantId: base.tenantId } })).osId;
  });

  const paineis = ['gestao', 'orcamentos', 'producao', 'comercial', 'custos'];

  cobrirRotas([
    { rota: 'GET /painel' },
    { rota: 'POST /bi/atualizar', invalido: { desde: 'ontem' } },
    ...paineis.map((p) => ({ rota: `GET /bi/${p}` })),
    { rota: 'GET /bi/relatorio-mensal' },
    { rota: 'GET /bi/os/:id', ids: () => [os] }
  ]);

  it('painel resume a operação', async () => {
    const r = await api(token).get('/painel').expect(200);
    expect(r.body.usuario).toBe('Marina');
    expect(r.body.tabelaVigente.cheioMedio).toBe('117.78');
    expect(r.body.centros[0]).toMatchObject({ cheioHora: '117.78', precoHora: '178.45' });
    expect(r.body.ordens).toMatchObject({ emExecucao: 1, pausadas: 1, atrasadas: 1, emQualidade: 1 });
    expect(r.body.ordens.margemProjetadaMedia).toEqual(expect.any(String));
    expect(r.body.suprimentos).toMatchObject({ abaixoDoMinimo: expect.any(Number), valorEstoque: expect.any(String), pedidosAguardando: expect.any(Number) });
    expect(r.body.manutencao).toMatchObject({ preventivasProximas: expect.any(Number), ordensAbertas: expect.any(Number), centrosParados: expect.any(Number) });
    expect(r.body.rh).toMatchObject({ ausentesHoje: expect.any(Number), habilitacoesVencendo: expect.any(Number) });
    expect(r.body.financeiro).toMatchObject({ saldoContas: expect.any(String), receberVencido: expect.any(String), caixa30: expect.any(String), menorSaldo: expect.any(Object) });
    expect(r.body.financeiro.clientesBloqueados).toBeGreaterThanOrEqual(1);
    expect(r.body.qualidade).toMatchObject({ ncsAbertas: expect.any(Number), garantiasAbertas: expect.any(Number), custoNaoQualidadeMes: expect.any(String) });
  });

  describe('BI', () => {
    it('refaz os fatos sem duplicar', async () => {
      const a = await api(token).post('/bi/atualizar', { desde: '2026-05' }).expect(201);
      expect(a.body).toMatchObject({ fatos: { os: expect.any(Number), operacoes: expect.any(Number), centroMes: expect.any(Number), comercial: expect.any(Number) }, atualizadoEm: expect.any(String) });
      const b = await api(token).post('/bi/atualizar', { desde: '2026-05' }).expect(201);
      expect(b.body.fatos).toEqual(a.body.fatos);
    });

    it('gestão traz margem, DRE, ocupação e caixa', async () => {
      const r = await api(token).get('/bi/gestao').expect(200);
      expect(r.body).toMatchObject({ atualizadoEm: expect.any(String), margemRealSerie: expect.any(Array), dre: expect.any(Object), ocupacao: expect.any(Array), caixa: { saldo: expect.any(String) }, alertas: expect.any(Array) });
      expect(r.body.margemRealSerie).toHaveLength(6);
    });

    it('orçamentos traz desvio por orçamentista, centro e operação', async () => {
      const r = await api(token).get('/bi/orcamentos').expect(200);
      expect(r.body.porOrcamentista.length).toBeGreaterThan(0);
      expect(r.body).toMatchObject({ porCentro: expect.any(Array), porOperacao: expect.any(Array), piores: expect.any(Array), recalibracoes: expect.any(Array) });
    });

    it('produção, comercial e custos respondem no formato do contrato', async () => {
      expect((await api(token).get('/bi/producao').expect(200)).body).toMatchObject({ osPorStatus: expect.any(Object), atrasadas: 1, paradasPorMotivo: expect.any(Array), retrabalhoPorCentro: expect.any(Array), retrabalhoPorOperador: expect.any(Array), naoQualidadeSerie: expect.any(Array) });
      expect((await api(token).get('/bi/comercial').expect(200)).body).toMatchObject({ funil: expect.any(Array), conversaoPorFaixa: expect.any(Array), conversaoPorVendedor: expect.any(Array), motivosPerda: expect.any(Array), rentabilidadeClientes: expect.any(Array), rentabilidadeSegmento: expect.any(Array) });
      expect((await api(token).get('/bi/custos').expect(200)).body).toMatchObject({ centros: expect.any(Array), variacaoVersoes: expect.any(Array), abc: expect.any(Array), giro: expect.any(Array) });
    });

    it('detalha o fato de uma OS e não de outra empresa', async () => {
      const r = await api(token).get(`/bi/os/${os}`).expect(200);
      expect(r.body).toMatchObject({ osId: os, custoOrcado: expect.any(String), custoReal: expect.any(String), custoRealVigente: expect.any(String), atualizadoEm: expect.any(String) });
      await api(token).get(`/bi/os/${base.ordens[41]}`).expect(404).expect((x) => expect(x.body.codigo).toBe('BI_SEM_FATO'));
      await api(tokenOutra).get(`/bi/os/${os}`).expect(404);
    });

    it('relatório mensal traz os 10 indicadores e o texto', async () => {
      const r = await api(token).get('/bi/relatorio-mensal?competencia=2026-10').expect(200);
      expect(r.body).toMatchObject({ competencia: '2026-10', empresa: 'Usinagem Teste A', recalibracoesPendentes: expect.any(Array), texto: expect.stringContaining('Usinagem Teste A') });
      expect(r.body.indicadores).toHaveLength(10);
    });

    it.each([...paineis.map((p) => `/bi/${p}?de=2026-13`), '/bi/gestao?base=outra', '/bi/gestao?de=2026-10&ate=2026-01', '/bi/relatorio-mensal?competencia=outubro'])('filtro inválido: %s responde 400', async (url) => {
      await api(token).get(url).expect(400);
    });

    it('a base vigente e o segmento são aceitos como filtro', async () => {
      await api(token).get('/bi/gestao?base=vigente&segmento=USINAGEM&de=2026-09&ate=2026-10').expect(200);
    });

    it.each([...paineis.map((p) => `/bi/${p}`), '/bi/relatorio-mensal?competencia=2026-10'])('outra empresa não vê dados da primeira em %s', async (url) => {
      const r = await api(tokenOutra).get(url).expect(200);
      expect(JSON.stringify(r.body)).not.toContain(PREFIXO_BASE);
      expect(JSON.stringify(r.body)).not.toContain('Usinagem Teste A');
    });

    // O Orçamentista padrão tem custo.ver_custo_hora (precisa do custo-hora para orçar): vê a composição no BI.
    it('orçamentista vê o custo-hora no BI, porque o perfil padrão tem essa permissão', async () => {
      const r = await api(tokenOrcamentista).get('/bi/custos').expect(200);
      expect(r.body.centros.some((c: { composicaoHora: unknown }) => c.composicaoHora !== null)).toBe(true);
    });

    it('sem custo.ver_custo_hora o BI vem mascarado; produção e perfil vazio não entram', async () => {
      const soBi = await tokenComPermissoes('sobi', ['bi.visualizar']);
      const r = await api(soBi).get('/bi/custos').expect(200);
      expect(r.body.centros.every((c: { composicaoHora: unknown }) => c.composicaoHora === null)).toBe(true);
      await api(tokenCarla).get('/bi/gestao').expect(200);
      await api(tokenCarla).post('/bi/atualizar').expect(403);
      await api(tokenRicardo).get('/bi/gestao').expect(403);
      await api(tokenSemNada).get('/bi/gestao').expect(403);
    });
  });
});
