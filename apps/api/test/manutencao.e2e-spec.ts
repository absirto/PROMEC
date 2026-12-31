import { api, base, cobrirRotas, db, del, hoje, dia, outra, preparar, sufixo, token, tokenOutra, tokenRicardo, http, ano } from './apoio';

describe('manutenção de ativos', () => {
  preparar();

  const colab = (chave: string) => `e2e-a-${sufixo}-colab-${chave}`;
  const sup = () => base.suprimentos;
  const plano = () => [base.manutencao.planos.torno];
  const ordem = () => [base.manutencao.ordemCorretiva];
  const planoNovo = () => ({ centroId: base.centros.torno, nome: 'Guarda', tipo: 'CALENDARIO', intervaloDias: 30 });
  const ordemNova = () => ({ centroId: base.centros.torno, tipo: 'CORRETIVA', descricao: 'Guarda' });
  const quebra = () => ({ centroId: base.centros.torno, descricao: 'Guarda' });
  const aceite = () => ({ centros: [{ centroId: base.centros.cu, manutencao: '999' }] });

  cobrirRotas([
    { rota: 'GET /manutencao/planos' },
    { rota: 'POST /manutencao/planos', corpo: planoNovo, invalido: { tipo: 'LUA' }, corpoAlheio: planoNovo },
    { rota: 'PATCH /manutencao/planos/:id', ids: plano, corpo: () => ({ nome: 'x' }), invalido: { intervaloDias: 0 } },
    { rota: 'GET /manutencao/ordens' },
    { rota: 'POST /manutencao/ordens', corpo: ordemNova, invalido: { tipo: 'MAGIA' }, corpoAlheio: ordemNova },
    { rota: 'GET /manutencao/ordens/:id', ids: ordem },
    { rota: 'PATCH /manutencao/ordens/:id', ids: ordem, corpo: () => ({ descricao: 'x' }), invalido: { execucao: 'NENHUMA' } },
    { rota: 'POST /manutencao/ordens/:id/iniciar', ids: ordem },
    { rota: 'POST /manutencao/ordens/:id/concluir', ids: ordem, invalido: { checklist: [{ item: '' }] } },
    { rota: 'POST /manutencao/ordens/:id/cancelar', ids: ordem, corpo: () => ({ motivo: 'x' }), invalido: { motivo: '' } },
    { rota: 'POST /manutencao/ordens/:id/custos', ids: ordem, corpo: () => ({ tipo: 'TERCEIRO', valor: '1' }), invalido: { tipo: 'BRINDE' } },
    { rota: 'DELETE /manutencao/ordens/:id/custos/:custoId', ids: () => [base.manutencao.ordemCorretiva, 'qualquer'] },
    { rota: 'POST /manutencao/quebras', corpo: quebra, invalido: { centroId: '' }, corpoAlheio: quebra },
    { rota: 'GET /manutencao/indicadores' },
    { rota: 'GET /manutencao/proposta' },
    { rota: 'POST /manutencao/proposta/aceitar', corpo: aceite, invalido: { centros: [] }, corpoAlheio: aceite }
  ]);

  describe('manutenção', () => {
    it('preventiva por horas: situação, rotina sem duplicar e concluir zera o contador', async () => {
      const plano = await api(token)
        .post('/manutencao/planos', { centroId: base.centros.cu, nome: 'Preventiva 8 h de teste', tipo: 'HORAS', intervaloHoras: '8', duracaoHoras: '2', checklist: ['Limpar'], ultimaExecucao: dia(-60) })
        .expect(201);
      expect(plano.body).toMatchObject({ horasDesdeUltima: '7.5', situacao: { situacao: 'proxima', falta: '0.5' } });
      expect((await api(token).post('/financeiro/rotina').expect(200)).body.preventivas).toBeGreaterThanOrEqual(1);
      await api(token).post('/financeiro/rotina').expect(200);
      const abertas = (await api(token).get(`/manutencao/ordens?centroId=${base.centros.cu}&tipo=PREVENTIVA&status=ABERTA`).expect(200)).body.itens.filter((o: { planoId: string }) => o.planoId === plano.body.id);
      expect(abertas).toHaveLength(1);
      const om = abertas[0];
      expect(om).toMatchObject({ origem: 'PLANO', bloqueiaAgenda: true, numero: expect.stringMatching(new RegExp(`^OM-${ano}-`)) });
      expect(om.prevista > hoje && om.prevista <= dia(10)).toBe(true);
      const paradas = await api(token).get(`/centros-trabalho/${base.centros.cu}/paradas`).expect(200);
      expect(paradas.body.find((p: { ordemManutencaoId: string }) => p.ordemManutencaoId === om.id)).toMatchObject({ inicio: om.prevista });
      await api(token).post(`/manutencao/ordens/${om.id}/iniciar`).expect(200);
      const c = await api(token).post(`/manutencao/ordens/${om.id}/concluir`, { checklist: [{ item: 'Limpar', ok: true }], observacao: 'Ok' }).expect(200);
      expect(c.body.status).toBe('CONCLUIDA');
      const p2 = (await api(token).get(`/manutencao/planos?centroId=${base.centros.cu}`).expect(200)).body.itens.find((x: { id: string }) => x.id === plano.body.id);
      expect(p2).toMatchObject({ horasDesdeUltima: '0', ultimaExecucao: hoje, situacao: { situacao: 'ok' } });
    });

    it('quebra pausa a OS em execução e abre parada; concluir fecha com as horas paradas', async () => {
      const inicio = new Date(Date.now() - 2 * 3_600_000).toISOString();
      const q = await api(tokenOutra).post('/manutencao/quebras', { centroId: outra.centros.torno, descricao: 'Barramento travado', inicio }).expect(201);
      expect(q.body).toMatchObject({ tipo: 'CORRETIVA', status: 'EM_EXECUCAO', origem: 'QUEBRA', osAfetadas: [expect.objectContaining({ numero: 'OS-2026-00041' })] });
      const os = await api(tokenOutra).get(`/ordens-servico/${outra.ordens[41]}`).expect(200);
      expect(os.body.status).toBe('PAUSADA');
      expect(os.body.ocorrencias.at(-1)).toMatchObject({ tipo: 'PAUSA', motivo: 'QUEBRA', fim: null });
      const abertas = (await api(tokenOutra).get(`/centros-trabalho/${outra.centros.torno}/paradas`).expect(200)).body.filter((p: { ordemManutencaoId: string }) => p.ordemManutencaoId === q.body.id);
      expect(abertas).toEqual([expect.objectContaining({ fim: null })]);
      const fim = await api(tokenOutra).post(`/manutencao/ordens/${q.body.id}/concluir`, { checklist: [], observacao: 'Guia limpa e lubrificada' }).expect(200);
      expect(Number(fim.body.horasParado)).toBeGreaterThan(1.9);
      expect(Number(fim.body.horasParado)).toBeLessThan(2.2);
      const fechada = (await api(tokenOutra).get(`/centros-trabalho/${outra.centros.torno}/paradas`).expect(200)).body.find((p: { ordemManutencaoId: string }) => p.ordemManutencaoId === q.body.id);
      expect(fechada.fim).toBe(hoje);
    });

    it('custos: peça sai do estoque, mão de obra pelo custo do colaborador e terceiro vira título', async () => {
      const om = await api(token).post('/manutencao/ordens', { centroId: base.centros.fresa, tipo: 'CORRETIVA', descricao: 'Troca da correia do fuso' }).expect(201);
      const antes = (await api(token).get(`/itens/${sup().itens.oleo}`).expect(200)).body.saldo.fisico;
      let r = await api(token).post(`/manutencao/ordens/${om.body.id}/custos`, { tipo: 'PECA', itemId: sup().itens.oleo, quantidade: '2' }).expect(201);
      expect(r.body.custos[0]).toMatchObject({ tipo: 'PECA', valor: '57.00' });
      expect(Number((await api(token).get(`/itens/${sup().itens.oleo}`).expect(200)).body.saldo.fisico)).toBe(Number(antes) - 2);
      r = await api(token).post(`/manutencao/ordens/${om.body.id}/custos`, { tipo: 'MAO_DE_OBRA', colaboradorId: colab('diego'), horas: '4' }).expect(201);
      expect(r.body.custos[1]).toMatchObject({ valor: '149.09', horas: '4' });
      r = await api(token).post(`/manutencao/ordens/${om.body.id}/custos`, { tipo: 'TERCEIRO', fornecedorId: sup().fornecedores.metais, valor: '650', descricao: 'Usinagem da polia' }).expect(201);
      expect(r.body.custoTotal).toBe('856.09');
      const titulo = (await api(token).get(`/financeiro/titulos?tipo=PAGAR&q=${om.body.numero}`).expect(200)).body.itens;
      expect(titulo).toEqual([expect.objectContaining({ valor: '650.00', origem: expect.objectContaining({ tipo: 'MANUTENCAO' }), centroCusto: expect.objectContaining({ nome: 'Manutenção — Fresa CNC 01' }) })]);
      const hist = await api(token).get(`/centros-trabalho/${base.centros.fresa}/historico-custos?meses=1`).expect(200);
      expect(Number(hist.body.meses[0].manutencao)).toBeGreaterThanOrEqual(856.09);
      expect(hist.body.meses[0].insumos).toBe('0.00');
      const consumo = await api(token).get('/estoque/consumo-centros').expect(200);
      expect(Number(consumo.body.find((c: { centroId: string }) => c.centroId === base.centros.fresa).consumido)).toBe(0);
      await del(token, `/manutencao/ordens/${om.body.id}/custos/${r.body.custos[0].id}`).expect(200);
      expect(Number((await api(token).get(`/itens/${sup().itens.oleo}`).expect(200)).body.saldo.fisico)).toBe(Number(antes));
    });

    it('indicadores do torno: MTBF, MTTR e histórico de 6 meses', async () => {
      const r = await api(token).get(`/manutencao/indicadores?centroId=${base.centros.torno}&meses=6`).expect(200);
      const t = r.body.centros[0];
      expect(t.indicadores).toMatchObject({ quebras: 1, mttr: '6' });
      expect(Number(t.indicadores.mtbf)).toBeGreaterThan(0);
      expect(t.custoPorMes).toHaveLength(6);
      expect(t).toMatchObject({ cadastro: '700', media12: expect.any(String) });
      if (hoje.slice(0, 7) <= '2026-10') expect(t.media12).toBe(t.media6);
      const ausente = await api(token).post('/rh/ausencias', { colaboradorId: `e2e-a-${sufixo}-colab-diego`, tipo: 'FERIAS', inicio: '2032-02-02', fim: '2032-02-06' }).expect(201);
      const sobre = await api(token).post('/rh/ausencias', { colaboradorId: `e2e-a-${sufixo}-colab-diego`, tipo: 'FOLGA', inicio: '2032-02-05', fim: '2032-02-05' }).expect(409);
      expect(sobre.body.mensagem).toContain('(férias)');
      await http().delete(`/api/v1/rh/ausencias/${ausente.body.id}`).set('Authorization', `Bearer ${token}`).expect(200);
    });

    it('proposta ao Motor de Custos e aceite marcam a tabela desatualizada', async () => {
      const p = await api(tokenOutra).get('/manutencao/proposta?competencia=2026-10').expect(200);
      expect(p.body.centros.find((c: { centroId: string }) => c.centroId === outra.centros.torno)).toMatchObject({ manutencaoCadastro: '700', manutencaoProposta: '699.85', horasDisponiveisReais: '220' });
      await api(tokenRicardo).post('/manutencao/proposta/aceitar', { centros: [{ centroId: base.centros.cu, manutencao: '720' }] }).expect(403);
      const a = await api(tokenOutra).post('/manutencao/proposta/aceitar', { centros: [{ centroId: outra.centros.cu, manutencao: '720' }] }).expect(200);
      expect(a.body).toMatchObject({ tabelaDesatualizada: true, centros: [expect.objectContaining({ manutencaoCadastro: '720' })] });
      expect((await api(tokenOutra).get('/tabelas-custos/vigente').expect(200)).body.desatualizada).toBe(true);
    });

    it('isola manutenção e RH entre empresas', async () => {
      await api(tokenOutra).get(`/manutencao/ordens/${base.manutencao.ordemCorretiva}`).expect(404);
      await api(tokenOutra).post(`/manutencao/ordens/${base.manutencao.ordemCorretiva}/custos`, { tipo: 'TERCEIRO', valor: '1' }).expect(404);
      expect((await api(tokenOutra).get(`/manutencao/planos?centroId=${base.centros.torno}`).expect(200)).body.itens).toEqual([]);
      const aus = await api(tokenOutra).get('/rh/ausencias').expect(200);
      expect(aus.body.itens.some((a: { id: string }) => a.id.startsWith('e2e-a-'))).toBe(false);
      await api(tokenOutra).patch(`/rh/habilitacoes/e2e-a-${sufixo}-hab-ricardo-torno`, { validade: '2031-01-01' }).expect(404);
    });

    it('cria, edita e cancela uma ordem e edita um plano', async () => {
      const o = await api(token).post('/manutencao/ordens', { centroId: base.centros.cu, tipo: 'CORRETIVA', descricao: 'Vazamento' }).expect(201);
      await api(token).patch(`/manutencao/ordens/${o.body.id}`, { descricao: 'Vazamento de óleo' }).expect(200);
      expect((await api(token).get(`/manutencao/ordens/${o.body.id}`).expect(200)).body.descricao).toBe('Vazamento de óleo');
      expect((await api(token).post(`/manutencao/ordens/${o.body.id}/cancelar`, { motivo: 'Era condensação' }).expect(200)).body.status).toBe('CANCELADA');
      const p = await api(token).patch(`/manutencao/planos/${base.manutencao.planos.torno}`, { nome: 'Preventiva revisada' }).expect(200);
      expect(p.body.nome).toBe('Preventiva revisada');
    });

    it('propõe manutenção e horas por centro e aceita no cadastro', async () => {
      const p = await api(token).get('/manutencao/proposta?competencia=2026-12').expect(200);
      expect(p.body.competencia).toBe('2026-12');
      expect(p.body.centros.map((c: { centroId: string }) => c.centroId)).toEqual(expect.arrayContaining([base.centros.torno, base.centros.cu]));
      const r = await api(token).post('/manutencao/proposta/aceitar', { centros: [{ centroId: base.centros.cu, manutencao: '900' }] }).expect(200);
      expect(r.body).toMatchObject({ tabelaDesatualizada: true, centros: [{ centroId: base.centros.cu, manutencaoCadastro: '900' }] });
    });

    it('não remove custo de ordem de outra empresa', async () => {
      const custo = await db.custoManutencao.findFirstOrThrow({ where: { ordemId: base.manutencao.ordemCorretiva } });
      await del(tokenOutra, `/manutencao/ordens/${base.manutencao.ordemCorretiva}/custos/${custo.id}`).expect(404);
      expect(await db.custoManutencao.count({ where: { id: custo.id } })).toBe(1);
    });

    it('não usa fornecedor, plano, item ou colaborador de outra empresa', async () => {
      const minha = { centroId: outra.centros.cu, tipo: 'CORRETIVA', descricao: 'x' };
      await api(tokenOutra).post('/manutencao/ordens', { ...minha, fornecedorId: sup().fornecedores.metais, execucao: 'EXTERNA' }).expect(404);
      await api(tokenOutra).post('/manutencao/ordens', { ...minha, planoId: base.manutencao.planos.torno }).expect(404);
      const om = await api(tokenOutra).post('/manutencao/ordens', minha).expect(201);
      const url = `/manutencao/ordens/${om.body.id}/custos`;
      await api(tokenOutra).post(url, { tipo: 'PECA', itemId: sup().itens.oleo, quantidade: '1' }).expect(404);
      await api(tokenOutra).post(url, { tipo: 'MAO_DE_OBRA', colaboradorId: colab('diego'), horas: '1' }).expect(404);
      await api(tokenOutra).post(url, { tipo: 'TERCEIRO', fornecedorId: sup().fornecedores.metais, valor: '1' }).expect(404);
    });
  });
});
