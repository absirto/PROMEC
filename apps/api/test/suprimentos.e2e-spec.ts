import { completarCnpj } from '../src/comum/documento';
import { api, base, bucha, cobrirRotas, db, del, http, outra, PREFIXO_BASE, preparar, token, tokenOrcamentista, tokenOutra } from './apoio';

describe('itens, fornecedores, estoque e compras', () => {
  preparar();

  const sup = () => base.suprimentos;
  const item = () => [sup().itens.latao];
  const fornecedor = () => [sup().fornecedores.metais];
  const pedido = () => [sup().pedidos.aguardando];
  const itemNovo = () => ({ codigo: 'GUARDA-1', descricao: 'Item de guarda', tipo: 'INSUMO', unidadeCompra: 'un', unidadeConsumo: 'un' });
  const fornecedorNovo = () => ({ tipo: 'PJ', nome: 'Fornecedor de Guarda Ltda.', documento: completarCnpj('881234560001') });
  const linha = () => ({ itemId: sup().itens.oleo, quantidade: '1' });
  let cotacao: string;
  beforeAll(async () => {
    cotacao = (await db.cotacao.findFirstOrThrow({ where: { tenantId: base.tenantId } })).id;
  });
  const cot = () => [cotacao];

  cobrirRotas([
    { rota: 'GET /itens' },
    { rota: 'POST /itens', corpo: itemNovo, invalido: { codigo: '', tipo: 'OUTRO' } },
    { rota: 'GET /itens/:id', ids: item },
    { rota: 'PATCH /itens/:id', ids: item, corpo: () => ({ descricao: 'x' }), invalido: { rastreavel: 'sim' } },
    { rota: 'DELETE /itens/:id', ids: item },
    { rota: 'GET /fornecedores' },
    { rota: 'POST /fornecedores', corpo: fornecedorNovo, invalido: { tipo: 'XX' } },
    { rota: 'GET /fornecedores/:id', ids: fornecedor },
    { rota: 'PATCH /fornecedores/:id', ids: fornecedor, corpo: () => ({ cidade: 'x' }), invalido: { uf: 'SANTA' } },
    { rota: 'DELETE /fornecedores/:id', ids: fornecedor },
    { rota: 'GET /estoque/locais' },
    { rota: 'POST /estoque/locais', corpo: () => ({ nome: 'Guarda', tipo: 'PECAS' }), invalido: { nome: '', tipo: 'PORAO' } },
    { rota: 'PATCH /estoque/locais/:id', ids: () => [sup().locais.mp], corpo: () => ({ nome: 'x' }), invalido: { tipo: 'PORAO' } },
    { rota: 'GET /estoque/saldos' },
    { rota: 'GET /estoque/movimentos' },
    {
      rota: 'POST /estoque/movimentos',
      corpo: () => ({ tipo: 'PERDA', itemId: sup().itens.oleo, localId: sup().locais.almox, quantidade: '1', motivo: 'x' }),
      invalido: { tipo: 'SUMICO' },
      corpoAlheio: () => ({ tipo: 'PERDA', itemId: sup().itens.oleo, localId: sup().locais.almox, quantidade: '1', motivo: 'x' })
    },
    { rota: 'GET /estoque/lotes' },
    { rota: 'GET /estoque/consumo-centros' },
    { rota: 'GET /estoque/curva-abc' },
    {
      rota: 'POST /estoque/inventarios',
      corpo: () => ({ localId: sup().locais.almox, itens: [{ itemId: sup().itens.oleo, contado: '1' }] }),
      invalido: { itens: [{ contado: 'x' }] },
      corpoAlheio: () => ({ localId: sup().locais.almox, itens: [{ itemId: sup().itens.oleo, contado: '1' }] })
    },
    { rota: 'GET /compras/requisicoes' },
    { rota: 'POST /compras/requisicoes', corpo: () => ({ itens: [linha()] }), invalido: { itens: [] }, corpoAlheio: () => ({ itens: [linha()] }) },
    { rota: 'POST /compras/requisicoes/gerar-ponto-pedido' },
    { rota: 'GET /compras/cotacoes' },
    {
      rota: 'POST /compras/cotacoes',
      corpo: () => ({ requisicaoIds: [`${PREFIXO_BASE}-req-1`], fornecedorIds: [sup().fornecedores.metais] }),
      invalido: { requisicaoIds: [], fornecedorIds: 'todos' },
      corpoAlheio: () => ({ requisicaoIds: [`${PREFIXO_BASE}-req-1`], fornecedorIds: [sup().fornecedores.metais] })
    },
    { rota: 'GET /compras/cotacoes/:id', ids: cot },
    { rota: 'POST /compras/cotacoes/:id/respostas', ids: cot, corpo: () => ({ fornecedorId: sup().fornecedores.metais, itens: [{ itemId: sup().itens.aco1045, precoUnitario: '9' }], prazoDias: 2 }), invalido: { prazoDias: -1 } },
    { rota: 'POST /compras/cotacoes/:id/escolher', ids: cot, corpo: () => ({ fornecedorId: sup().fornecedores.metais }), invalido: { fornecedorId: '' } },
    { rota: 'GET /compras/pedidos' },
    {
      rota: 'POST /compras/pedidos',
      corpo: () => ({ fornecedorId: sup().fornecedores.metais, itens: [{ ...linha(), precoUnitario: '1' }] }),
      invalido: { fornecedorId: '', itens: [] },
      corpoAlheio: () => ({ fornecedorId: sup().fornecedores.metais, itens: [{ ...linha(), precoUnitario: '1' }] })
    },
    { rota: 'GET /compras/pedidos/:id', ids: pedido },
    { rota: 'POST /compras/pedidos/:id/aprovar', ids: pedido, acesso: 'sensivel' },
    { rota: 'POST /compras/pedidos/:id/cancelar', ids: pedido },
    {
      rota: 'POST /compras/pedidos/:id/recebimentos',
      ids: pedido,
      corpo: () => ({ localId: sup().locais.mp, itens: [{ itemId: sup().itens.aco1045, quantidade: '1', precoUnitario: '1' }] }),
      invalido: { localId: '', itens: [] }
    }
  ]);

  describe('itens, estoque e compras', () => {
    const del = (t: string, url: string) => http().delete(`/api/v1${url}`).set('Authorization', `Bearer ${t}`);
    const sup = () => base.suprimentos;
    let itemTeste: string;

    it('custo médio após dois recebimentos, conta a pagar e custo desatualizado no orçamento', async () => {
      const novo = { codigo: 'MP-TESTE-01', descricao: 'Tarugo de bronze TM23 Ø50', tipo: 'MATERIA_PRIMA', unidadeCompra: 'kg', unidadeConsumo: 'kg' };
      const item = await api(token).post('/itens', novo).expect(201);
      itemTeste = item.body.id;
      expect((await api(token).post('/itens', novo).expect(409)).body.codigo).toBe('CODIGO_DUPLICADO');
      expect((await api(token).post('/itens', { ...novo, codigo: 'X', unidadeCompra: 'barra' }).expect(422)).body.codigo).toBe('FATOR_OBRIGATORIO');

      const receber = async (preco: string) => {
        const p = await api(token).post('/compras/pedidos', { fornecedorId: sup().fornecedores.metais, itens: [{ itemId: itemTeste, quantidade: '10', precoUnitario: preco }] }).expect(201);
        expect(p.body.status).toBe('APROVADO');
        return api(token).post(`/compras/pedidos/${p.body.id}/recebimentos`, { localId: sup().locais.mp, notaFiscal: '9001', itens: [{ itemId: itemTeste, quantidade: '10', precoUnitario: preco }] }).expect(201);
      };
      const r1 = await receber('20');
      expect(r1.body).toMatchObject({ status: 'RECEBIDO', recebimentos: [{ divergencias: [], contaPagar: { valor: '200', categoria: 'materiaPrima' } }] });
      expect((await api(token).get(`/itens/${itemTeste}`).expect(200)).body).toMatchObject({ custoMedio: '20', saldo: { fisico: '10' } });

      const orc = await api(token)
        .post('/orcamentos', { ...bucha(), linhas: [{ tipo: 'material', descricao: 'Bronze', base: 'peca', quantidade: '0.5', custoUnitario: '20', itemId: itemTeste }] })
        .expect(201);
      expect(orc.body.custoDesatualizado).toBe(false);
      const r2 = await receber('26');
      expect(r2.body.recebimentos[0].alertas[0]).toContain('orçamento');
      expect((await api(token).get(`/itens/${itemTeste}`).expect(200)).body).toMatchObject({ custoMedio: '23', ultimoCusto: '26', saldo: { fisico: '20' } });
      expect((await api(token).get(`/orcamentos/${orc.body.id}`).expect(200)).body.custoDesatualizado).toBe(true);
      const mov = await api(token).get(`/estoque/movimentos?itemId=${itemTeste}`).expect(200);
      expect(mov.body.itens.map((m: { tipo: string; origem: { tipo: string } }) => [m.tipo, m.origem.tipo])).toEqual([
        ['ENTRADA_RECEBIMENTO', 'RECEBIMENTO'],
        ['ENTRADA_RECEBIMENTO', 'RECEBIMENTO']
      ]);
    });

    it('saída acima do disponível e item rastreável sem lote', async () => {
      const semSaldo = await api(token).post('/estoque/movimentos', { tipo: 'PERDA', itemId: itemTeste, localId: sup().locais.mp, quantidade: '999', motivo: 'Teste' }).expect(422);
      expect(semSaldo.body.codigo).toBe('SALDO_INSUFICIENTE');
      const semLote = await api(token).post('/estoque/movimentos', { tipo: 'PERDA', itemId: sup().itens.latao, localId: sup().locais.mp, quantidade: '1', motivo: 'Queda' }).expect(422);
      expect(semLote.body.codigo).toBe('LOTE_OBRIGATORIO');
      const centro = await api(token).post('/estoque/movimentos', { tipo: 'SAIDA_CENTRO', itemId: sup().itens.oleo, localId: sup().locais.almox, quantidade: '5', centroId: base.centros.torno }).expect(201);
      expect(centro.body).toMatchObject({ quantidade: '-5', origem: { tipo: 'CENTRO' } });
      const consumo = await api(token).get(`/estoque/consumo-centros`).expect(200);
      expect(consumo.body.find((c: { centroId: string }) => c.centroId === base.centros.torno)).toMatchObject({ consumido: '142.5', insumosCadastro: '700' });
    });

    it('reserva na conversão, consumo eleva o custo real, estorno e liberação no cancelamento', async () => {
      const antes = (await api(token).get(`/itens/${sup().itens.latao}`).expect(200)).body.saldo;
      const linhas = [
        { tipo: 'material', descricao: 'Barra de latão C360 Ø25', base: 'peca', quantidade: '0.19', custoUnitario: '42', itemId: sup().itens.latao },
        { tipo: 'operacao', descricao: 'Torneamento', centroId: base.centros.torno, cicloHorasPorPeca: '0.1', setupHorasPorLote: '3' }
      ];
      const orc = await api(token).post('/orcamentos', { ...bucha(), linhas }).expect(201);
      await api(token).post(`/orcamentos/${orc.body.id}/enviar`).expect(200);
      await api(token).post(`/orcamentos/${orc.body.id}/aprovar`).expect(200);
      const os = await api(token).post(`/orcamentos/${orc.body.id}/converter`, { prazo: '2030-02-01' }).expect(201);
      expect(os.body.reservas).toEqual([expect.objectContaining({ itemId: sup().itens.latao, pendente: '1.9', status: 'ATIVA' })]);
      expect(os.body.custos[0]).toMatchObject({ itemId: sup().itens.latao, orcado: '79.8', real: null });
      const reservado = (await api(token).get(`/itens/${sup().itens.latao}`).expect(200)).body.saldo.reservado;
      expect(Number(reservado) - Number(antes.reservado)).toBeCloseTo(1.9, 6);

      const id = os.body.id;
      const semLote = await api(token).post(`/ordens-servico/${id}/consumos`, { itemId: sup().itens.latao, quantidade: '1' }).expect(422);
      expect(semLote.body.codigo).toBe('LOTE_OBRIGATORIO');
      await api(token).post(`/ordens-servico/${id}/consumos`, { itemId: sup().itens.oleo, quantidade: '1' }).expect(422);
      const c = await api(token).post(`/ordens-servico/${id}/consumos`, { itemId: sup().itens.latao, quantidade: '1', loteId: sup().lotes.latao }).expect(201);
      expect(c.body.custos[0].real).toBe('42');
      expect(c.body.reservas[0].pendente).toBe('0.9');
      expect(Number(c.body.resultado.custoReal)).toBeGreaterThan(Number(os.body.resultado.custoReal));
      expect(c.body.consumos).toEqual([expect.objectContaining({ tipo: 'SAIDA_OS', quantidade: '-1', lote: expect.objectContaining({ codigo: '24-8812' }) })]);

      const rast = await api(token).get(`/qualidade/rastreabilidade?loteId=${sup().lotes.latao}`).expect(200);
      expect(rast.body).toMatchObject({ certificado: { corrida: '24-8812' }, fornecedor: { id: sup().fornecedores.metais } });
      expect(rast.body.ordens.map((o: { id: string }) => o.id)).toEqual(expect.arrayContaining([base.ordens[41], id]));
      const inverso = await api(token).get(`/qualidade/rastreabilidade?osId=${base.ordens[41]}`).expect(200);
      expect(inverso.body.lotes[0]).toMatchObject({ codigo: '24-8812', quantidade: '1.9047619048', certificado: { corrida: '24-8812' } });

      const e = await del(token, `/ordens-servico/${id}/consumos/${c.body.consumos[0].id}`).expect(200);
      expect(e.body.custos[0].real).toBeNull();
      expect(e.body.reservas[0].pendente).toBe('1.9');
      await del(token, `/ordens-servico/${id}/consumos/${c.body.consumos[0].id}`).expect(409);
      const cancelada = await api(token).post(`/ordens-servico/${id}/cancelar`, { motivo: 'Teste de reserva' }).expect(200);
      expect(cancelada.body.reservas[0].status).toBe('LIBERADA');
      expect((await api(token).get(`/itens/${sup().itens.latao}`).expect(200)).body.saldo).toEqual(antes);
    });

    it('ponto de pedido não duplica requisição aberta', async () => {
      await api(token).patch(`/itens/${sup().itens.filtro}`, { estoqueMinimo: '20', estoqueMaximo: '30' }).expect(200);
      const r = await api(token).post('/compras/requisicoes/gerar-ponto-pedido').expect(201);
      const itens = r.body.requisicoes.flatMap((q: { itens: { itemId: string; quantidade: string }[] }) => q.itens);
      expect(itens).toEqual([expect.objectContaining({ itemId: sup().itens.filtro, quantidade: '18' })]);
      expect(r.body.requisicoes[0].origem).toBe('PONTO_PEDIDO');
      const de_novo = await api(token).post('/compras/requisicoes/gerar-ponto-pedido').expect(201);
      expect(de_novo.body.total).toBe(0);
    });

    it('cotação compara fornecedores e escolher fora do 1º lugar exige justificativa', async () => {
      const req = (await api(token).get('/compras/requisicoes?status=ABERTA').expect(200)).body.itens.find((q: { itens: { itemId: string }[] }) => q.itens[0].itemId === sup().itens.filtro);
      const cot = await api(token).post('/compras/cotacoes', { requisicaoIds: [req.id], fornecedorIds: [sup().fornecedores.moto, sup().fornecedores.metais] }).expect(201);
      await api(token).post(`/compras/cotacoes/${cot.body.id}/respostas`, { fornecedorId: sup().fornecedores.acos, itens: [{ itemId: sup().itens.filtro, precoUnitario: '1' }], prazoDias: 1 }).expect(422);
      await api(token).post(`/compras/cotacoes/${cot.body.id}/respostas`, { fornecedorId: sup().fornecedores.moto, itens: [{ itemId: sup().itens.filtro, precoUnitario: '14.00' }], prazoDias: 2 }).expect(201);
      const c = await api(token)
        .post(`/compras/cotacoes/${cot.body.id}/respostas`, { fornecedorId: sup().fornecedores.metais, itens: [{ itemId: sup().itens.filtro, precoUnitario: '13.50' }], frete: '0', prazoDias: 10 })
        .expect(201);
      expect(c.body.comparativo[0].resultado).toHaveLength(2);
      expect(c.body.geral.map((g: { posicao: number }) => g.posicao).sort()).toEqual([1, 2]);
      const segundo = c.body.geral.find((g: { posicao: number }) => g.posicao === 2);
      const r = await api(token).post(`/compras/cotacoes/${cot.body.id}/escolher`, { fornecedorId: segundo.fornecedorId }).expect(422);
      expect(r.body.codigo).toBe('JUSTIFICATIVA_OBRIGATORIA');
      const pedido = await api(token).post(`/compras/cotacoes/${cot.body.id}/escolher`, { fornecedorId: segundo.fornecedorId, justificativa: 'Entrega junto com o pedido aberto' }).expect(201);
      expect(pedido.body).toMatchObject({ status: 'APROVADO', cotacaoId: cot.body.id, fornecedor: { id: segundo.fornecedorId } });
      expect((await api(token).get(`/compras/cotacoes/${cot.body.id}`).expect(200)).body.status).toBe('ENCERRADA');
    });

    it('pedido acima da alçada, aprovação e recebimento parcial com divergência', async () => {
      const p = await api(token).post('/compras/pedidos', { fornecedorId: sup().fornecedores.acos, itens: [{ itemId: sup().itens.aco1045, quantidade: '600', precoUnitario: '9.80' }] }).expect(201);
      expect(p.body).toMatchObject({ status: 'AGUARDANDO_APROVACAO', total: '5880' });
      const recebimento = { localId: sup().locais.mp, notaFiscal: '7711', itens: [{ itemId: sup().itens.aco1045, quantidade: '300', precoUnitario: '10.10', lote: { codigo: 'L-1045-1020', certificado: { numero: 'CQ-A1045-3402', corrida: 'A1045-3402', norma: 'SAE J403' } } }] };
      expect((await api(token).post(`/compras/pedidos/${p.body.id}/recebimentos`, recebimento).expect(409)).body.codigo).toBe('PEDIDO_NAO_APROVADO');
      await api(tokenOrcamentista).post(`/compras/pedidos/${p.body.id}/aprovar`).expect(403);
      await api(token).post(`/compras/pedidos/${p.body.id}/aprovar`).expect(200);
      const semCert = await api(token).post(`/compras/pedidos/${p.body.id}/recebimentos`, { ...recebimento, itens: [{ ...recebimento.itens[0], lote: undefined }] }).expect(422);
      expect(semCert.body.codigo).toBe('CERTIFICADO_OBRIGATORIO');
      const antes = (await api(token).get(`/fornecedores/${sup().fornecedores.acos}`).expect(200)).body;
      const r = await api(token).post(`/compras/pedidos/${p.body.id}/recebimentos`, recebimento).expect(201);
      expect(r.body.status).toBe('PARCIAL');
      expect(r.body.recebimentos[0].divergencias.map((d: { tipo: string }) => d.tipo).sort()).toEqual(['PRECO', 'QUANTIDADE']);
      expect(r.body.recebimentos[0].contaPagar).toMatchObject({ valor: '3030', categoria: 'materiaPrima', vencimento: expect.stringMatching(/^\d{4}-/) });
      const depois = (await api(token).get(`/fornecedores/${sup().fornecedores.acos}`).expect(200)).body;
      expect(depois.entregas).toBe(antes.entregas + 1);
      expect(Number(depois.avaliacao)).toBeLessThan(Number(antes.avaliacao));
      const lotes = await api(token).get(`/estoque/lotes?itemId=${sup().itens.aco1045}`).expect(200);
      expect(lotes.body.find((l: { codigo: string }) => l.codigo === 'L-1045-1020')).toMatchObject({ saldo: '300', certificado: { corrida: 'A1045-3402' } });
    });

    it('isola suprimentos e qualidade entre empresas', async () => {
      await api(tokenOutra).get(`/itens/${sup().itens.latao}`).expect(404);
      expect((await api(tokenOutra).get(`/estoque/lotes?itemId=${sup().itens.latao}`).expect(200)).body).toEqual([]);
      await api(tokenOutra).get(`/compras/pedidos/${sup().pedidos.aguardando}`).expect(404);
      await api(tokenOutra).post(`/ordens-servico/${base.ordens[41]}/consumos`, { itemId: sup().itens.latao, quantidade: '1' }).expect(404);
      await api(tokenOutra).get(`/qualidade/rastreabilidade?loteId=${sup().lotes.latao}`).expect(404);
      const ncs = await api(tokenOutra).get('/qualidade/ncs').expect(200);
      expect(ncs.body.itens.some((n: { id: string }) => n.id.startsWith('e2e-a-'))).toBe(false);
    });
  });

  describe('cadastros de suprimentos', () => {
    it('lista, altera e inativa item e fornecedor', async () => {
      const i = await api(token).post('/itens', itemNovo()).expect(201);
      expect((await api(token).get('/itens?q=GUARDA').expect(200)).body.itens.map((x: { id: string }) => x.id)).toContain(i.body.id);
      await del(token, `/itens/${i.body.id}`).expect(200);
      expect((await api(token).get(`/itens/${i.body.id}`).expect(200)).body.ativo).toBe(false);

      const f = await api(token).post('/fornecedores', fornecedorNovo()).expect(201);
      expect((await api(token).patch(`/fornecedores/${f.body.id}`, { cidade: 'Joinville' }).expect(200)).body.cidade).toBe('Joinville');
      expect((await api(token).get('/fornecedores?q=Guarda').expect(200)).body.itens).toHaveLength(1);
      await del(token, `/fornecedores/${f.body.id}`).expect(200);
      expect((await api(token).get(`/fornecedores/${f.body.id}`).expect(200)).body.status).toBe('INATIVO');
    });

    it('cria local, faz inventário e consulta saldos, curva ABC, cotações e pedidos', async () => {
      const local = await api(token).post('/estoque/locais', { nome: 'Armário', tipo: 'FERRAMENTARIA' }).expect(201);
      expect((await api(token).patch(`/estoque/locais/${local.body.id}`, { nome: 'Armário 2' }).expect(200)).body.nome).toBe('Armário 2');
      expect((await api(token).get('/estoque/locais').expect(200)).body.map((l: { id: string }) => l.id)).toContain(local.body.id);
      await api(token).post('/estoque/inventarios', { localId: local.body.id, itens: [{ itemId: sup().itens.oleo, contado: '3' }] }).expect(201);
      const saldos = await api(token).get(`/estoque/saldos?localId=${local.body.id}`).expect(200);
      expect(saldos.body.itens).toEqual([expect.objectContaining({ fisico: '3' })]);
      expect((await api(token).get('/estoque/curva-abc').expect(200)).body).toBeDefined();
      expect((await api(token).get('/compras/cotacoes').expect(200)).body).toBeDefined();
      expect((await api(token).get('/compras/pedidos?status=AGUARDANDO_APROVACAO').expect(200)).body.itens.map((p: { id: string }) => p.id)).toContain(sup().pedidos.aguardando);
    });

    it('cria requisição e cotação manualmente e cancela um pedido', async () => {
      const r = await api(token).post('/compras/requisicoes', { itens: [linha()] }).expect(201);
      const c = await api(token).post('/compras/cotacoes', { requisicaoIds: [r.body.id], fornecedorIds: [sup().fornecedores.metais] }).expect(201);
      expect(c.body.status).toBe('ABERTA');
      const p = await api(token).post('/compras/pedidos', { fornecedorId: sup().fornecedores.metais, itens: [{ ...linha(), precoUnitario: '10' }] }).expect(201);
      expect((await api(token).post(`/compras/pedidos/${p.body.id}/cancelar`).expect(200)).body.status).toBe('CANCELADO');
    });

    it('pedido com requisição de outra empresa não altera a requisição dela', async () => {
      const id = `${PREFIXO_BASE}-req-1`;
      const antes = await db.requisicao.findUniqueOrThrow({ where: { id } });
      const linhaMinha = { itemId: outra.suprimentos.itens.oleo, quantidade: '1', precoUnitario: '1' };
      await api(tokenOutra).post('/compras/pedidos', { fornecedorId: outra.suprimentos.fornecedores.metais, itens: [linhaMinha], requisicaoIds: [id] }).expect(201);
      expect(await db.requisicao.findUniqueOrThrow({ where: { id } })).toEqual(antes);
    });

    it('não usa registro de outra empresa em movimento, pedido, requisição ou item', async () => {
      const meu = { tipo: 'SAIDA_CENTRO', itemId: outra.suprimentos.itens.oleo, localId: outra.suprimentos.locais.almox, quantidade: '1' };
      await api(tokenOutra).post('/estoque/movimentos', { ...meu, centroId: base.centros.torno }).expect(404);
      await api(tokenOutra).post('/compras/requisicoes', { itens: [{ itemId: outra.suprimentos.itens.oleo, quantidade: '1' }], osId: base.ordens[41] }).expect(404);
      await api(tokenOutra).post('/itens', { ...itemNovo(), fornecedorPreferidoId: sup().fornecedores.metais }).expect(404);
    });
  });
});
