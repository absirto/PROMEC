import { api, base, cobrirRotas, db, del, dia, outra, preparar, sufixo, token, tokenCarla, tokenOrcamentista, tokenOutra, tokenRicardo, http } from './apoio';

describe('RH operacional', () => {
  preparar();

  const colab = (chave: string) => `e2e-a-${sufixo}-colab-${chave}`;
  const habilitacao = () => [`e2e-a-${sufixo}-hab-ricardo-torno`];
  let ausencia: string;
  beforeAll(async () => {
    ausencia = (await db.ausencia.findFirstOrThrow({ where: { tenantId: base.tenantId } })).id;
  });
  const ausenciaNova = () => ({ colaboradorId: colab('diego'), tipo: 'FOLGA', inicio: '2033-01-03', fim: '2033-01-03' });
  const habNova = () => ({ colaboradorId: colab('diego'), centroId: base.centros.cu, descricao: 'Guarda', emissao: '2026-01-05', validade: '2030-12-31' });

  cobrirRotas([
    { rota: 'GET /rh/ausencias' },
    { rota: 'POST /rh/ausencias', corpo: ausenciaNova, invalido: { tipo: 'SUMIDO' }, corpoAlheio: ausenciaNova },
    { rota: 'PATCH /rh/ausencias/:id', ids: () => [ausencia], corpo: () => ({ observacao: 'x' }), invalido: { inicio: 'logo' } },
    { rota: 'DELETE /rh/ausencias/:id', ids: () => [ausencia] },
    { rota: 'GET /rh/habilitacoes/matriz' },
    { rota: 'GET /rh/habilitacoes' },
    { rota: 'POST /rh/habilitacoes', corpo: habNova, invalido: { validade: 'sempre' }, corpoAlheio: habNova },
    { rota: 'PATCH /rh/habilitacoes/:id', ids: habilitacao, corpo: () => ({ descricao: 'x' }), invalido: { validade: 'sempre' } },
    { rota: 'DELETE /rh/habilitacoes/:id', ids: habilitacao },
    { rota: 'GET /rh/disponibilidade' },
    { rota: 'GET /rh/produtividade' }
  ]);

  describe('RH operacional', () => {
    const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    const dia = (n: number) => new Date(Date.parse(`${hoje}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
    const del = (t: string, url: string) => http().delete(`/api/v1${url}`).set('Authorization', `Bearer ${t}`);

    it('férias derrubam a capacidade do centro e o apontamento recusa o operador ausente', async () => {
      const antes = await api(token).get('/planejamento').expect(200);
      const op40 = antes.body.ordens.find((o: { id: string }) => o.id === base.ordens[40]).operacoes[0];
      const operadores = (await api(token).get(`/centros-trabalho/${base.centros.torno}`).expect(200)).body.operadores.map((o: { colaboradorId: string }) => o.colaboradorId);
      expect(operadores).toContain(colab('ricardo'));
      const ausencias = [];
      for (const colaboradorId of operadores) ausencias.push((await api(token).post('/rh/ausencias', { colaboradorId, tipo: 'FERIAS', inicio: dia(0), fim: dia(3) }).expect(201)).body.id);
      const depois = await api(token).get('/planejamento').expect(200);
      const torno = depois.body.centros.find((c: { id: string }) => c.id === base.centros.torno);
      for (const d of torno.dias.filter((x: { data: string }) => x.data <= dia(3))) expect(d.capacidade).toBe('0');
      const novo = depois.body.ordens.find((o: { id: string }) => o.id === base.ordens[40]).operacoes[0];
      expect(novo.inicio > dia(3)).toBe(true);
      expect(novo.inicio >= op40.inicio).toBe(true);
      const os41 = await api(token).get(`/ordens-servico/${base.ordens[41]}`).expect(200);
      const r = await api(token).post(`/ordens-servico/${base.ordens[41]}/operacoes/${os41.body.operacoes[0].id}/iniciar`, { colaboradorId: colab('ricardo'), tipo: 'PRODUCAO' }).expect(422);
      expect(r.body.codigo).toBe('COLABORADOR_AUSENTE');
      for (const id of ausencias) await del(token, `/rh/ausencias/${id}`).expect(200);
    });

    it('ausência sobreposta, mecânico ausente ou com habilitação vencida, alocação sem habilitação', async () => {
      const a = await api(token).post('/rh/ausencias', { colaboradorId: colab('diego'), tipo: 'FOLGA', inicio: '2031-01-13', fim: '2031-01-15' }).expect(201);
      expect((await api(token).post('/rh/ausencias', { colaboradorId: colab('diego'), tipo: 'FALTA', inicio: '2031-01-14', fim: '2031-01-16' }).expect(409)).body.codigo).toBe('AUSENCIA_SOBREPOSTA');
      await del(token, `/rh/ausencias/${a.body.id}`).expect(200);

      const agenda = (inicio: string) => ({ clienteId: base.clientes.metalvale, servico: 'Revisão', centroId: base.box3, colaboradorId: base.jonas, inicio, duracaoHoras: '1' });
      const aus = await api(token).post('/agendamentos', agenda(`${base.manutencao.treinamentoJonas}T09:00`)).expect(422);
      expect(aus.body.codigo).toBe('COLABORADOR_AUSENTE');

      const sem = await api(token).patch(`/colaboradores/${colab('marcelo')}`, { alocacoes: [{ centroId: base.centros.fresa, alocacao: '0.5' }] }).expect(422);
      expect(sem.body.codigo).toBe('SEM_HABILITACAO');

      const habs = (await api(token).get('/rh/habilitacoes').expect(200)).body.itens;
      const jonasBox = habs.find((h: { colaboradorId: string; centroId: string }) => h.colaboradorId === base.jonas && h.centroId === base.box3);
      await api(token).patch(`/rh/habilitacoes/${jonasBox.id}`, { validade: dia(-1) }).expect(200);
      expect((await api(token).post('/agendamentos', agenda('2030-02-05T09:00')).expect(422)).body.codigo).toBe('HABILITACAO_VENCIDA');
      await api(token).patch(`/rh/habilitacoes/${jonasBox.id}`, { validade: '2030-12-31' }).expect(200);

      const vencendo = (await api(token).get('/rh/habilitacoes?vencendo=30').expect(200)).body.itens;
      expect(vencendo.some((h: { descricao: string; situacao: string }) => h.descricao === 'Certificação NR-12' && h.situacao === 'vencendo')).toBe(true);
      const matriz = await api(token).get('/rh/habilitacoes/matriz').expect(200);
      expect(matriz.body.celulas.find((c: { colaboradorId: string }) => c.colaboradorId === colab('marcelo'))).toMatchObject({ alocacao: null, habilitacao: { situacao: 'vencida' } });
    });

    it('disponibilidade de novembro desconta as férias do Anderson', async () => {
      const r = await api(token).get('/rh/disponibilidade?competencia=2026-11').expect(200);
      expect(r.body.colaboradores.find((c: { colaborador: { id: string } }) => c.colaborador.id === colab('anderson'))).toMatchObject({ diasUteis: 19, diasAusente: 5, horasDisponiveis: '162.1052631579' });
      expect(r.body.centros.find((c: { centroId: string }) => c.centroId === base.centros.cu)).toMatchObject({ horasExpedienteCadastro: '220', horasDisponiveisReais: '162.1052631579' });
      expect(r.body.centros.find((c: { centroId: string }) => c.centroId === base.centros.fresa).horasDisponiveisReais).toBe('220');
    });

    it('produtividade abaixo da eficiência pede recalibração e avisa custos', async () => {
      const r = await api(token).get('/rh/produtividade?meses=3').expect(200);
      expect(r.body.centros.find((c: { centro: { id: string } }) => c.centro.id === base.centros.torno)).toMatchObject({ recalibrar: true, eficienciaTabela: '0.75' });
      const notas = await api(token).get('/notificacoes?naoLidas=true').expect(200);
      expect(notas.body.itens.some((n: { titulo: string }) => n.titulo === 'Recalibrar a eficiência do Torno CNC de entrada')).toBe(true);
    });

    it('salário só aparece com rh.ver_salario', async () => {
      const semSalario = await api(tokenRicardo).get('/colaboradores').expect(200);
      const r = semSalario.body.itens.find((c: { id: string }) => c.id === colab('ricardo'));
      expect(semSalario.body.mascarado).toBe(true);
      expect(r).toMatchObject({ salario: null, encargos: null, custoMensal: null, custoHora: null, nome: 'Ricardo Lima' });
      const comSalario = (await api(tokenCarla).get('/colaboradores').expect(200)).body.itens.find((c: { id: string }) => c.id === colab('ricardo'));
      expect(comSalario).toMatchObject({ salario: '5000', custoMensal: '8200', custoHora: '37.2727272727' });

      const proibido = await api(tokenOrcamentista).post('/colaboradores', { nome: 'Temporário', salario: '9999' }).expect(403);
      expect(proibido.body).toMatchObject({ codigo: 'SEM_PERMISSAO', detalhes: { permissao: 'rh.ver_salario', campos: ['salario'] } });
      const semSalarioNovo = await api(tokenOrcamentista).post('/colaboradores', { nome: 'Temporário', funcao: 'Ajudante' }).expect(201);
      expect(semSalarioNovo.body).toMatchObject({ nome: 'Temporário', salario: null, mascarado: true });
      await api(tokenOrcamentista).patch(`/colaboradores/${colab('ricardo')}`, { salario: '1', encargos: '1', beneficios: '1', funcao: 'Operador de torno CNC sênior' }).expect(200);
      const intacto = await api(token).get(`/colaboradores/${colab('ricardo')}`).expect(200);
      expect(intacto.body).toMatchObject({ salario: '5000', encargos: '3200', beneficios: '0', funcao: 'Operador de torno CNC sênior' });
      await api(token).patch(`/colaboradores/${colab('ricardo')}`, { funcao: 'Operador de torno CNC' }).expect(200);
    });

    it('lista, altera e remove ausência e habilitação', async () => {
      const a = await api(token).post('/rh/ausencias', ausenciaNova()).expect(201);
      expect((await api(token).patch(`/rh/ausencias/${a.body.id}`, { observacao: 'Consulta' }).expect(200)).body.observacao).toBe('Consulta');
      expect((await api(token).get(`/rh/ausencias?colaboradorId=${colab('diego')}`).expect(200)).body.itens.map((x: { id: string }) => x.id)).toContain(a.body.id);
      await del(token, `/rh/ausencias/${a.body.id}`).expect(200);
      const h = await api(token).post('/rh/habilitacoes', habNova()).expect(201);
      await del(token, `/rh/habilitacoes/${h.body.id}`).expect(200);
      await api(token).patch(`/rh/habilitacoes/${h.body.id}`, { descricao: 'x' }).expect(404);
    });

    it('não registra ausência nem habilitação com centro de outra empresa', async () => {
      await api(tokenOutra).post('/rh/habilitacoes', { ...habNova(), colaboradorId: outra.colaboradores.diego, centroId: base.centros.cu }).expect(404);
      await api(tokenOutra).post('/rh/habilitacoes', { ...habNova(), centroId: outra.centros.cu }).expect(404);
    });
  });
});
