import { completarCnpj } from '../src/comum/documento';
import { api, base, cobrirRotas, db, del, outra, preparar, token, tokenOutra } from './apoio';

describe('clientes, colaboradores e centros de trabalho', () => {
  preparar();

  const ricardo = () => base.colaboradores.ricardo;
  const centro = () => ({ codigo: 'BANC-9', nome: 'Bancada de teste', tipo: 'bancada', horasExpediente: '220', eficiencia: '0.8' });
  const cliente = () => ({ tipo: 'PJ', nome: 'Cliente de Guarda Ltda.', documento: completarCnpj('661234560001') });

  cobrirRotas([
    { rota: 'GET /clientes' },
    { rota: 'POST /clientes', corpo: cliente, invalido: { tipo: 'XX', nome: '', documento: '1' } },
    { rota: 'GET /clientes/:id', ids: () => [base.clientes.metalvale] },
    { rota: 'PATCH /clientes/:id', ids: () => [base.clientes.metalvale], corpo: () => ({ observacoes: 'x' }), invalido: { status: 'SUMIDO' } },
    { rota: 'DELETE /clientes/:id', ids: () => [base.clientes.metalvale] },
    { rota: 'GET /colaboradores' },
    {
      rota: 'POST /colaboradores',
      corpo: () => ({ nome: 'Guarda' }),
      invalido: { nome: '' },
      corpoAlheio: () => ({ nome: 'Intruso', alocacoes: [{ centroId: base.centros.torno, alocacao: '0.5' }] }),
      alheio: 400
    },
    { rota: 'GET /colaboradores/:id', ids: () => [ricardo()] },
    { rota: 'PATCH /colaboradores/:id', ids: () => [ricardo()], corpo: () => ({ funcao: 'x' }), invalido: { vinculo: 'AVULSO' } },
    { rota: 'DELETE /colaboradores/:id', ids: () => [ricardo()] },
    { rota: 'GET /centros-trabalho' },
    { rota: 'GET /centros-trabalho/previa' },
    {
      rota: 'POST /centros-trabalho',
      corpo: centro,
      invalido: { nome: 'Sem código', tipo: 'foguete' },
      corpoAlheio: () => ({ ...centro(), operadores: [{ colaboradorId: ricardo(), alocacao: '0.5' }] }),
      alheio: 400
    },
    { rota: 'GET /centros-trabalho/:id', ids: () => [base.centros.torno] },
    { rota: 'PATCH /centros-trabalho/:id', ids: () => [base.centros.torno], corpo: () => ({ nome: 'x' }), invalido: { eficiencia: '2' } },
    { rota: 'DELETE /centros-trabalho/:id', ids: () => [base.centros.torno] }
  ]);

  describe('cadastros', () => {
    it('valida CNPJ e barra documento duplicado', async () => {
      const cliente = { tipo: 'PJ', nome: 'Cliente Novo Ltda.', documento: completarCnpj('551234560001') };
      await api(token).post('/clientes', { ...cliente, documento: '12345678000100' }).expect(400);
      await api(token).post('/clientes', cliente).expect(201);
      const dup = await api(token).post('/clientes', cliente).expect(409);
      expect(dup.body.codigo).toBe('DOCUMENTO_DUPLICADO');
      await api(tokenOutra).post('/clientes', cliente).expect(201);
    });

    it('colaborador traz custo mensal e custo-hora calculados', async () => {
      const r = await api(token).get('/colaboradores').expect(200);
      const ricardo = r.body.itens.find((c: { nome: string }) => c.nome === 'Ricardo Lima');
      expect(ricardo).toMatchObject({ custoMensal: '8200', custoHora: '37.2727272727', alocacoes: [{ alocacao: '1', centroNome: 'Torno CNC de entrada' }] });
    });

    it('rejeita alocação acima de 100%', async () => {
      const colaboradores = await api(token).get('/colaboradores').expect(200);
      const ricardo = colaboradores.body.itens.find((c: { nome: string }) => c.nome === 'Ricardo Lima');
      const r = await api(token).patch(`/centros-trabalho/${base.centros.fresa}`, { operadores: [{ colaboradorId: ricardo.id, alocacao: '0.5' }] }).expect(422);
      expect(r.body.codigo).toBe('ALOCACAO_EXCEDIDA');
    });

    it('validação responde 400 com detalhes por campo', async () => {
      const r = await api(token).post('/colaboradores', { nome: '', salario: 'abc' }).expect(400);
      expect(r.body.codigo).toBe('VALIDACAO');
      expect(r.body.detalhes.map((d: { campo: string }) => d.campo)).toEqual(expect.arrayContaining(['nome', 'salario']));
    });

    it('prévia dos centros calcula sem gravar', async () => {
      const r = await api(token).get('/centros-trabalho/previa?competencia=2026-10').expect(200);
      expect(r.body.centros.map((c: { id: string }) => c.id)).toContain(base.box3);
      const box = await api(token).get(`/centros-trabalho/${base.box3}`).expect(200);
      expect(box.body).toMatchObject({ custoHoraVigente: null, diasSemana: [1, 2, 3, 4, 5, 6], aviso: expect.stringContaining('próxima versão') });
    });
  });

  describe('clientes', () => {
    it('lista com busca, detalha, altera e inativa', async () => {
      const lista = await api(token).get('/clientes?q=Schroeder').expect(200);
      expect(lista.body.itens).toEqual([expect.objectContaining({ id: base.clientes.schroeder, status: 'ATIVO' })]);
      const novo = await api(token).post('/clientes', { tipo: 'PJ', nome: 'Cliente Passageiro Ltda.', documento: completarCnpj('771234560001') }).expect(201);
      expect((await api(token).get(`/clientes/${novo.body.id}`).expect(200)).body.nome).toBe('Cliente Passageiro Ltda.');
      expect((await api(token).patch(`/clientes/${novo.body.id}`, { cidade: 'Joinville' }).expect(200)).body.cidade).toBe('Joinville');
      await del(token, `/clientes/${novo.body.id}`).expect(200);
      expect((await api(token).get(`/clientes/${novo.body.id}`).expect(200)).body.status).toBe('INATIVO');
      await api(tokenOutra).get(`/clientes/${novo.body.id}`).expect(404);
    });
  });

  describe('colaboradores e centros', () => {
    it('cria, altera e inativa um colaborador', async () => {
      const c = await api(token).post('/colaboradores', { nome: 'Ajudante Geral', salario: '2000', encargos: '1000' }).expect(201);
      expect(c.body).toMatchObject({ custoMensal: '3000', ativo: true });
      expect((await api(token).patch(`/colaboradores/${c.body.id}`, { funcao: 'Ajudante' }).expect(200)).body.funcao).toBe('Ajudante');
      await del(token, `/colaboradores/${c.body.id}`).expect(200);
      expect((await api(token).get(`/colaboradores/${c.body.id}`).expect(200)).body.ativo).toBe(false);
    });

    it('cria, altera e desativa um centro de trabalho', async () => {
      const c = await api(token).post('/centros-trabalho', centro()).expect(201);
      expect(c.body).toMatchObject({ codigo: 'BANC-9', status: 'ativo' });
      expect((await api(token).patch(`/centros-trabalho/${c.body.id}`, { nome: 'Bancada de ajuste' }).expect(200)).body.nome).toBe('Bancada de ajuste');
      await del(token, `/centros-trabalho/${c.body.id}`).expect(200);
      expect((await api(token).get(`/centros-trabalho/${c.body.id}`).expect(200)).body.status).toBe('desativado');
      const lista = await api(token).get('/centros-trabalho').expect(200);
      expect(lista.body.itens.map((x: { id: string }) => x.id)).toContain(base.centros.torno);
    });

    it('não grava alocação com colaborador ou centro de outra empresa', async () => {
      const antes = await db.centroOperador.count({ where: { centroId: outra.centros.torno } });
      await api(tokenOutra).patch(`/centros-trabalho/${outra.centros.torno}`, { operadores: [{ colaboradorId: ricardo(), alocacao: '0.5' }] }).expect(400);
      await api(tokenOutra).patch(`/colaboradores/${outra.colaboradores.ricardo}`, { alocacoes: [{ centroId: base.centros.torno, alocacao: '1' }] }).expect(400);
      expect(await db.centroOperador.count({ where: { centroId: outra.centros.torno } })).toBe(antes);
    });
  });
});
