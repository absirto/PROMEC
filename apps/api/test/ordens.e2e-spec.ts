import { reais } from '@promec/motor';
import { api, base, bucha, cobrirRotas, db, del, outra, PREFIXO_BASE, preparar, token, tokenOrcamentista, tokenOutra, http, proximo } from './apoio';

describe('ordens de serviço e chão de fábrica', () => {
  preparar();

  let operacao: string;
  beforeAll(async () => {
    operacao = (await db.osOperacao.findFirstOrThrow({ where: { osId: base.ordens[41] } })).id;
  });

  const os = () => [base.ordens[41]];
  const op = () => [base.ordens[41], operacao];
  const custo = () => [base.ordens[41], `${base.ordens[41]}-custo-1`];
  const operacaoNova = () => ({ descricao: 'Rebarbar', centroId: base.centros.torno, setupOrcadoHoras: '0', cicloOrcadoHorasPorPeca: '0.1' });
  const rapida = () => ({
    clienteId: base.clientes.metalvale,
    titulo: 'Serviço rápido',
    segmento: 'USINAGEM',
    lote: 1,
    prazo: '2030-02-01',
    precoFinalLote: '100',
    operacoes: [operacaoNova()]
  });

  cobrirRotas([
    { rota: 'GET /ordens-servico' },
    { rota: 'POST /ordens-servico', corpo: rapida, invalido: { titulo: '', lote: 0 }, corpoAlheio: () => rapida() },
    { rota: 'GET /ordens-servico/:id', ids: os },
    { rota: 'PATCH /ordens-servico/:id', ids: os, corpo: () => ({ titulo: 'x' }), invalido: { prioridade: 'ONTEM' } },
    { rota: 'POST /ordens-servico/:id/liberar', ids: os },
    { rota: 'POST /ordens-servico/:id/operacoes', ids: os, corpo: operacaoNova, invalido: { descricao: '' } },
    { rota: 'PATCH /ordens-servico/:id/operacoes/:opId', ids: op, corpo: () => ({ descricao: 'x' }), invalido: { setupOrcadoHoras: '-1' } },
    { rota: 'DELETE /ordens-servico/:id/operacoes/:opId', ids: op },
    { rota: 'POST /ordens-servico/:id/operacoes/:opId/iniciar', ids: op, corpo: () => ({ colaboradorId: base.colaboradores.ricardo, tipo: 'PRODUCAO' }), invalido: { tipo: 'PAUSA' } },
    { rota: 'POST /ordens-servico/:id/operacoes/:opId/parar', ids: op, invalido: { quantidadeBoa: -1 } },
    { rota: 'POST /ordens-servico/:id/custos', ids: os, corpo: () => ({ descricao: 'Broca', categoria: 'ferramental' }), invalido: { categoria: 'sorte' } },
    { rota: 'PATCH /ordens-servico/:id/custos/:custoId', ids: custo, corpo: () => ({ real: '80' }), invalido: { real: 'caro' } },
    { rota: 'DELETE /ordens-servico/:id/custos/:custoId', ids: custo },
    { rota: 'POST /ordens-servico/:id/consumos', ids: os, corpo: () => ({ itemId: base.suprimentos.itens.oleo, quantidade: '1' }), invalido: { quantidade: 'um' } },
    { rota: 'DELETE /ordens-servico/:id/consumos/:movimentoId', ids: () => [base.ordens[41], `${PREFIXO_BASE}-mov-consumo-os41`] },
    { rota: 'POST /ordens-servico/:id/pausar', ids: os, corpo: () => ({ motivo: 'OUTRO' }), invalido: { motivo: 'CAFE' } },
    { rota: 'POST /ordens-servico/:id/retomar', ids: os },
    { rota: 'POST /ordens-servico/:id/inspecao', ids: os, corpo: () => ({ itens: [] }), invalido: { itens: 'ok' } },
    { rota: 'POST /ordens-servico/:id/entregar', ids: os, corpo: () => ({ recebidoPor: 'Carlos' }), invalido: { recebidoPor: '' } },
    { rota: 'POST /ordens-servico/:id/cancelar', ids: os, acesso: 'sensivel', corpo: () => ({ motivo: 'Teste' }), invalido: { motivo: '' } },
    { rota: 'POST /ordens-servico/:id/link-portal', ids: os },
    { rota: 'GET /ordens-servico/:id/laudo', ids: os },
    { rota: 'GET /apontamentos/abertos' },
    { rota: 'GET /operador/fila', lista: false }
  ]);

  describe('ordens de serviço', () => {
    const del = (t: string, url: string) => http().delete(`/api/v1${url}`).set('Authorization', `Bearer ${t}`);

    it('OS-2026-00041 da bucha projeta 4,35 h e margem perto de 11,3%', async () => {
      const r = await api(token).get(`/ordens-servico/${base.ordens[41]}`).expect(200);
      expect(r.body).toMatchObject({ numero: 'OS-2026-00041', status: 'EM_EXECUCAO', orcamento: { numero: 'ORC-2026-00121' } });
      expect(reais(r.body.resultado.horasProjetadas)).toBe('4.35');
      expect(Number(r.body.resultado.margemProjetada)).toBeCloseTo(0.113, 3);
      expect(r.body.operacoes[0]).toMatchObject({ colaboradorNome: 'Ricardo Lima', setupRealHoras: '3.4', producaoRealHoras: '0.38', quantidadeBoa: 4, setupConcluido: true });
      const lista = await api(token).get('/ordens-servico').expect(200);
      expect(lista.body.contagem).toMatchObject({ EM_EXECUCAO: 1, PAUSADA: 1, EM_FILA: 1, CONTROLE_QUALIDADE: 1, ENTREGUE: 1, ATRASADAS: 1 });
      const item = lista.body.itens.find((o: { id: string }) => o.id === base.ordens[41]);
      expect(item).toMatchObject({ centroAtual: 'Torno CNC de entrada', operadorAtual: 'Ricardo Lima', margemProjetada: r.body.resultado.margemProjetada });
    });

    it('fila do operador e apontamentos abertos', async () => {
      const fila = await api(token).get(`/operador/fila?colaboradorId=${base.colaboradores.ricardo}`).expect(200);
      expect(fila.body.itens[0].os.prioridade).toBe('URGENTE');
      const op41 = fila.body.itens.find((o: { os: { id: string } }) => o.os.id === base.ordens[41]);
      expect(op41.apontamentoAberto).toMatchObject({ tipo: 'PRODUCAO', fim: null });
      const abertos = await api(token).get(`/apontamentos/abertos?colaboradorId=${base.colaboradores.ricardo}`).expect(200);
      expect(abertos.body.total).toBe(1);
    });

    it('converte, executa com pausa, reprova com retrabalho, aprova e entrega', async () => {
      const orc = await api(token).post('/orcamentos', bucha()).expect(201);
      await api(token).post(`/orcamentos/${orc.body.id}/converter`).expect(409);
      await api(token).post(`/orcamentos/${orc.body.id}/enviar`).expect(200);
      await api(token).post(`/orcamentos/${orc.body.id}/aprovar`).expect(200);
      const os = await api(token).post(`/orcamentos/${orc.body.id}/converter`, { prazo: '2030-01-15' }).expect(201);
      expect(os.body).toMatchObject({ numero: proximo('OS', 41), status: 'EM_FILA', prazo: '2030-01-15' });
      expect(os.body.operacoes[0]).toMatchObject({ sequencia: 10, custoHora: '117.7777777778', setupOrcadoHoras: '3', cicloOrcadoHorasPorPeca: '0.1' });
      expect(os.body.custos[0]).toMatchObject({ categoria: 'material', orcado: '80', real: null });
      await api(token).get(`/orcamentos/${orc.body.id}`).expect((r) => expect(r.body.status).toBe('CONVERTIDO'));

      const id = os.body.id;
      const opId = os.body.operacoes[0].id;
      const ab = await api(token).post(`/ordens-servico/${id}/operacoes/${opId}/iniciar`, { colaboradorId: base.colaboradores.ricardo, tipo: 'SETUP' }).expect(409);
      expect(ab.body.codigo).toBe('APONTAMENTO_ABERTO');
      const nh = await api(token).post(`/ordens-servico/${id}/operacoes/${opId}/iniciar`, { colaboradorId: base.colaboradores.diego, tipo: 'SETUP' }).expect(422);
      expect(nh.body.codigo).toBe('NAO_HABILITADO');

      const marcos = await api(token).post('/colaboradores', { nome: 'Marcos Teixeira', salario: '4200', encargos: '2700' }).expect(201);
      const semHab = await api(token).patch(`/colaboradores/${marcos.body.id}`, { alocacoes: [{ centroId: base.centros.torno, alocacao: '1' }] }).expect(422);
      expect(semHab.body.codigo).toBe('SEM_HABILITACAO');
      await api(token).post('/rh/habilitacoes', { colaboradorId: marcos.body.id, centroId: base.centros.torno, descricao: 'Operação de torno CNC', emissao: '2026-01-05', validade: '2030-12-31' }).expect(201);
      await api(token).patch(`/colaboradores/${marcos.body.id}`, { alocacoes: [{ centroId: base.centros.torno, alocacao: '1' }] }).expect(200);
      const quem = { colaboradorId: marcos.body.id };
      const url = (acao: string) => `/ordens-servico/${id}/operacoes/${opId}/${acao}`;

      let r = await api(token).post(url('iniciar'), { ...quem, tipo: 'SETUP' }).expect(200);
      expect(r.body.status).toBe('EM_EXECUCAO');
      r = await api(token).post(url('parar'), { encerrarSetup: true }).expect(200);
      expect(r.body.operacoes[0]).toMatchObject({ setupConcluido: true, status: 'EM_ANDAMENTO' });
      expect(r.body.apontamentos[0].fim).not.toBeNull();

      await api(token).post(url('iniciar'), { ...quem, tipo: 'PRODUCAO' }).expect(200);
      r = await api(token).post(`/ordens-servico/${id}/pausar`, { motivo: 'FALTA_PECA', observacao: 'Barra em falta' }).expect(200);
      expect(r.body).toMatchObject({ status: 'PAUSADA', ocorrencias: [{ tipo: 'PAUSA', motivo: 'FALTA_PECA', fim: null }] });
      expect(r.body.apontamentos.every((a: { fim: string | null }) => a.fim)).toBe(true);
      await api(token).post(url('iniciar'), { ...quem, tipo: 'PRODUCAO' }).expect(409);
      r = await api(token).post(`/ordens-servico/${id}/retomar`).expect(200);
      expect(r.body.status).toBe('EM_EXECUCAO');
      expect(r.body.ocorrencias[0].horas).not.toBeNull();

      await api(token).post(url('iniciar'), { ...quem, tipo: 'PRODUCAO' }).expect(200);
      r = await api(token).post(url('parar'), { quantidadeBoa: 10, encerrarOperacao: true }).expect(200);
      expect(r.body).toMatchObject({ status: 'CONTROLE_QUALIDADE', operacoes: [{ status: 'CONCLUIDA', quantidadeBoa: 10 }] });

      const semObs = await api(token).post(`/ordens-servico/${id}/inspecao`, { aprovada: false, itens: [] }).expect(422);
      expect(semObs.body.codigo).toBe('OBSERVACAO_OBRIGATORIA');
      expect(r.body.planoInspecao).toMatchObject({ nome: 'Dimensional — bucha H7', versao: 2 });
      const furo = r.body.planoInspecao.itens.find((i: { descricao: string }) => i.descricao === 'Furo Ø20 H7');
      const semMedida = await api(token).post(`/ordens-servico/${id}/inspecao`, { itens: [{ planoItemId: furo.id, descricao: 'Furo Ø20 H7' }] }).expect(422);
      expect(semMedida.body.codigo).toBe('MEDICAO_OBRIGATORIA');
      r = await api(token)
        .post(`/ordens-servico/${id}/inspecao`, {
          inspetor: 'Marina Kowalski',
          observacao: 'Furo H7 acima da tolerância em 2 peças',
          centroRetrabalhoId: base.centros.torno,
          itens: [
            { planoItemId: furo.id, descricao: 'Furo Ø20 H7', medido: '20,030' },
            { descricao: 'Acabamento sem rebarba', conforme: true }
          ]
        })
        .expect(200);
      expect(r.body.status).toBe('EM_EXECUCAO');
      expect(r.body.inspecoes[0]).toMatchObject({ aprovada: false, inspetor: 'Marina Kowalski', itens: [{ conforme: false, minimo: '20', maximo: '20.021' }, { conforme: true }] });
      expect(r.body.ncs).toEqual([expect.objectContaining({ origem: 'PROCESSO', status: 'ABERTA' })]);
      const ncId = r.body.ncs[0].id;
      const retrabalho = r.body.operacoes.find((o: { retrabalho: boolean }) => o.retrabalho);
      expect(retrabalho).toMatchObject({ sequencia: 20, status: 'PENDENTE', centroId: base.centros.torno });

      const urlR = (acao: string) => `/ordens-servico/${id}/operacoes/${retrabalho.id}/${acao}`;
      await api(token).post(urlR('iniciar'), { ...quem, tipo: 'PRODUCAO' }).expect(200);
      r = await api(token).post(urlR('parar'), { quantidadeBoa: 2, encerrarOperacao: true }).expect(200);
      expect(r.body.status).toBe('CONTROLE_QUALIDADE');
      r = await api(token).post(`/ordens-servico/${id}/inspecao`, { aprovada: true, itens: [{ descricao: 'Furo Ø20 H7', conforme: true }] }).expect(200);
      expect(r.body.status).toBe('CONCLUIDA');
      const bloqueada = await api(token).post(`/ordens-servico/${id}/entregar`, { recebidoPor: 'Carlos' }).expect(409);
      expect(bloqueada.body.codigo).toBe('NC_ABERTA');
      const tratada = await api(token).patch(`/qualidade/ncs/${ncId}`, { causa: 'Alargador gasto', acaoCorretiva: 'Troca do alargador e conferência a cada 20 peças' }).expect(200);
      expect(tratada.body.status).toBe('EM_TRATAMENTO');
      r = await api(token).post(`/ordens-servico/${id}/entregar`, { recebidoPor: 'Carlos, compras da Metalúrgica Vale' }).expect(200);
      expect(r.body).toMatchObject({ status: 'ENTREGUE', recebidoPor: 'Carlos, compras da Metalúrgica Vale' });
      expect(r.body.custoRealFinal).toBe(r.body.resultado.custoReal);
      expect(r.body.desvioFinal).toBe(r.body.resultado.desvioCusto);
      expect(r.body.historico.map((h: { evento: string }) => h.evento)).toEqual([
        'criada', 'execucao_iniciada', 'pausada', 'retomada', 'operacoes_encerradas', 'inspecao_reprovada', 'operacoes_encerradas', 'inspecao_aprovada', 'entregue'
      ]);
      await api(token).patch(`/ordens-servico/${id}`, { titulo: 'Outro' }).expect(409);
    });

    it('serviço rápido acima do limite exige orçamento; abaixo nasce ABERTA', async () => {
      const corpo = {
        clienteId: base.clientes.metalvale,
        titulo: 'Recuperação de rosca do eixo',
        segmento: 'USINAGEM',
        lote: 1,
        prazo: '2030-02-01',
        objeto: { desenho: 'AVULSO', placa: 'ignorada?' },
        operacoes: [{ descricao: 'Recuperar rosca', centroId: base.centros.torno, setupOrcadoHoras: '0.5', cicloOrcadoHorasPorPeca: '1' }],
        custos: [{ descricao: 'Inserto', categoria: 'ferramental', orcado: '40' }]
      };
      const caro = await api(token).post('/ordens-servico', { ...corpo, precoFinalLote: '1500.01' }).expect(422);
      expect(caro.body.codigo).toBe('EXIGE_ORCAMENTO');
      const os = await api(token).post('/ordens-servico', { ...corpo, precoFinalLote: '420' }).expect(201);
      expect(os.body).toMatchObject({ status: 'ABERTA', orcamento: null, numero: proximo('OS', 41, 2) });
      expect(os.body.objeto).toMatchObject({ desenho: 'AVULSO', revisao: null });
      const ini = await api(token).post(`/ordens-servico/${os.body.id}/operacoes/${os.body.operacoes[0].id}/iniciar`, { colaboradorId: base.colaboradores.ricardo, tipo: 'SETUP' }).expect(409);
      expect(ini.body.codigo).toBe('STATUS_INVALIDO');
      await api(token).post(`/ordens-servico/${os.body.id}/liberar`).expect(200).expect((r) => expect(r.body.status).toBe('EM_FILA'));

      const patch = await api(token).patch(`/ordens-servico/${os.body.id}/operacoes/${os.body.operacoes[0].id}`, { setupOrcadoHoras: '0.75' }).expect(200);
      expect(patch.body.operacoes[0].setupOrcadoHoras).toBe('0.75');
      await api(tokenOrcamentista).post(`/ordens-servico/${os.body.id}/cancelar`, { motivo: 'Cliente desistiu' }).expect(403);
      const c = await api(token).post(`/ordens-servico/${os.body.id}/cancelar`, { motivo: 'Cliente desistiu' }).expect(200);
      expect(c.body).toMatchObject({ status: 'CANCELADA', motivoCancelamento: 'Cliente desistiu' });
    });

    it('exige justificativa para operação fora do orçado e custo acima de 20%', async () => {
      const id = base.ordens[41];
      const op = { descricao: 'Rebarbação manual', centroId: base.centros.torno, setupOrcadoHoras: '0', cicloOrcadoHorasPorPeca: '0.05' };
      const semJust = await api(token).post(`/ordens-servico/${id}/operacoes`, op).expect(422);
      expect(semJust.body.codigo).toBe('JUSTIFICATIVA_OBRIGATORIA');
      const comJust = await api(token).post(`/ordens-servico/${id}/operacoes`, { ...op, justificativa: 'Rebarba no furo cruzado' }).expect(201);
      const nova = comJust.body.operacoes.find((o: { descricao: string }) => o.descricao === 'Rebarbação manual');
      expect(nova).toMatchObject({ orcada: false, sequencia: 20 });
      await del(token, `/ordens-servico/${id}/operacoes/${nova.id}`).expect(200);

      const material = comJust.body.custos[0];
      const alto = await api(token).patch(`/ordens-servico/${id}/custos/${material.id}`, { real: '120' }).expect(422);
      expect(alto.body.codigo).toBe('JUSTIFICATIVA_OBRIGATORIA');
      await api(token).patch(`/ordens-servico/${id}/custos/${material.id}`, { real: '95' }).expect(200);
      await api(token).patch(`/ordens-servico/${id}/custos/${material.id}`, { real: '120', justificativa: 'Latão subiu 40% no fornecedor' }).expect(200);
      await api(token).post(`/ordens-servico/${id}/custos`, { descricao: 'Broca Ø19,8', categoria: 'ferramental', orcado: '0', real: '65' }).expect(422);
      const novo = await api(token).post(`/ordens-servico/${id}/custos`, { descricao: 'Broca Ø19,8', categoria: 'ferramental', orcado: '0', real: '65', justificativa: 'Broca quebrou' }).expect(201);
      const broca = novo.body.custos.find((c: { descricao: string }) => c.descricao === 'Broca Ø19,8');
      await del(token, `/ordens-servico/${id}/custos/${material.id}`).expect(409);
      await del(token, `/ordens-servico/${id}/custos/${broca.id}`).expect(200);
    });

    it('isola as OS entre empresas', async () => {
      await api(tokenOutra).get(`/ordens-servico/${base.ordens[41]}`).expect(404);
      await api(tokenOutra).post(`/ordens-servico/${base.ordens[41]}/pausar`, { motivo: 'OUTRO' }).expect(404);
      const lista = await api(tokenOutra).get('/ordens-servico').expect(200);
      expect(lista.body.itens.some((o: { id: string }) => o.id.startsWith('e2e-a-'))).toBe(false);
      const fila = await api(tokenOutra).get(`/operador/fila?colaboradorId=${base.colaboradores.ricardo}`).expect(404);
      expect(fila.body.codigo).toBe('NAO_ENCONTRADO');
      const abertos = await api(tokenOutra).get('/apontamentos/abertos').expect(200);
      expect(abertos.body.itens.some((a: { os: { id: string } }) => a.os.id.startsWith('e2e-a-'))).toBe(false);
    });

    it('não usa centro, colaborador nem item de outra empresa', async () => {
      const minha = outra.ordens[41];
      const roteiro = { descricao: 'Alheia', centroId: outra.centros.torno, setupOrcadoHoras: '0', cicloOrcadoHorasPorPeca: '0.1', justificativa: 'teste' };
      const corpo = { ...rapida(), clienteId: outra.clientes.metalvale };
      await api(tokenOutra).post('/ordens-servico', { ...corpo, operacoes: [{ ...roteiro, centroId: base.centros.torno }] }).expect(422);
      await api(tokenOutra).post('/ordens-servico', { ...corpo, operacoes: [{ ...roteiro, colaboradorId: base.colaboradores.ricardo }] }).expect(404);
      await api(tokenOutra).post(`/ordens-servico/${minha}/operacoes`, { ...roteiro, centroId: base.centros.torno }).expect(422);
      await api(tokenOutra).post(`/ordens-servico/${minha}/consumos`, { itemId: base.suprimentos.itens.oleo, quantidade: '1' }).expect(404);
    });

    it('não aceita operação, custo nem movimento de outra empresa numa OS própria', async () => {
      const minha = outra.ordens[41];
      await api(tokenOutra).patch(`/ordens-servico/${minha}/operacoes/${operacao}`, { descricao: 'x' }).expect(404);
      await api(tokenOutra).patch(`/ordens-servico/${minha}/custos/${base.ordens[41]}-custo-1`, { real: '1' }).expect(404);
      await del(tokenOutra, `/ordens-servico/${minha}/consumos/${PREFIXO_BASE}-mov-consumo-os41`).expect(404);
    });
  });
});
