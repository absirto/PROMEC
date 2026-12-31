import { reais } from '@promec/motor';
import { api, base, cobrirRotas, db, del, http, PREFIXO_BASE, preparar, token, tokenOutra } from './apoio';

describe('custo fixo e tabelas de custos', () => {
  preparar();

  const lancamento = () => `${PREFIXO_BASE}-cf-2026-10-aluguel`;
  const novo = () => ({ competencia: '2028-01', categoria: 'outros', descricao: 'Guarda', valor: '10' });

  cobrirRotas([
    { rota: 'GET /custo-fixo/competencias' },
    { rota: 'GET /custo-fixo' },
    { rota: 'POST /custo-fixo', corpo: novo, invalido: { competencia: '2028-13', categoria: 'iate', valor: 'x' } },
    { rota: 'POST /custo-fixo/copiar', corpo: () => ({ de: '2026-10', para: '2028-02' }), invalido: { de: '10/2026', para: '2028-02' } },
    { rota: 'PATCH /custo-fixo/:id', ids: () => [lancamento()], corpo: () => ({ valor: '1' }), invalido: { valor: 'muito' } },
    { rota: 'DELETE /custo-fixo/:id', ids: () => [lancamento()] },
    { rota: 'GET /tabelas-custos' },
    { rota: 'GET /tabelas-custos/vigente' },
    { rota: 'GET /tabelas-custos/:id', ids: () => [base.tabelaVigenteId] },
    { rota: 'POST /tabelas-custos', corpo: () => ({ competencia: '2028-01' }), invalido: { competencia: '2028' } },
    { rota: 'POST /tabelas-custos/:id/recalcular', ids: () => [base.tabelaVigenteId] },
    { rota: 'POST /tabelas-custos/:id/publicar', ids: () => [base.tabelaVigenteId], acesso: 'sensivel' },
    { rota: 'DELETE /tabelas-custos/:id', ids: () => [base.tabelaVigenteId] }
  ]);

  describe('tabelas de custos', () => {
    it('vigente reproduz a planilha: 117,78 cheio, 44,44 rateio, 73,33 específico', async () => {
      const r = await api(token).get('/tabelas-custos/vigente').expect(200);
      expect(r.body.status).toBe('VIGENTE');
      expect(r.body.resultado.centros).toHaveLength(3);
      for (const c of r.body.resultado.centros) {
        expect(reais(c.cheioHora)).toBe('117.78');
        expect(reais(c.rateioHora)).toBe('44.44');
        expect(reais(c.especificoHora)).toBe('73.33');
      }
      expect(r.body.resultado.custoFixoTotal).toBe('22000');
      expect(r.body.comparativo).toHaveLength(3);
    });

    it('bloqueia a publicação com custo fixo zerado (409 BLOQUEIOS)', async () => {
      const rascunho = await api(token).post('/tabelas-custos', { competencia: '2027-01' }).expect(201);
      expect(rascunho.body.status).toBe('RASCUNHO');
      const r = await api(token).post(`/tabelas-custos/${rascunho.body.id}/publicar`).expect(409);
      expect(r.body.codigo).toBe('BLOQUEIOS');
      expect(r.body.detalhes.map((o: { codigo: string }) => o.codigo)).toContain('CUSTO_FIXO_ZERO');
      await api(token).get('/tabelas-custos/vigente').expect(200).expect((v) => expect(v.body.id).toBe(base.tabelaVigenteId));
      await http().delete(`/api/v1/tabelas-custos/${rascunho.body.id}`).set('Authorization', `Bearer ${token}`).expect(200);
    });

    it('alterar o custo fixo da competência vigente marca a tabela como desatualizada', async () => {
      await api(tokenOutra).post('/custo-fixo', { competencia: '2026-10', categoria: 'outros', descricao: 'Ajuste', valor: '100' }).expect(201);
      const r = await api(tokenOutra).get('/tabelas-custos/vigente').expect(200);
      expect(r.body.desatualizada).toBe(true);
      expect(r.body.resultado.custoFixoTotal).toBe('22000');
    });

    it('filtra a lista por status: só a vigente, sem os rascunhos', async () => {
      const rascunho = await api(token).post('/tabelas-custos', { competencia: '2028-04' }).expect(201);
      const todas = await api(token).get('/tabelas-custos').expect(200);
      expect(todas.body.map((t: { id: string }) => t.id)).toEqual(expect.arrayContaining([base.tabelaVigenteId, rascunho.body.id]));
      const vigentes = await api(token).get('/tabelas-custos?status=VIGENTE').expect(200);
      expect(vigentes.body.map((t: { id: string }) => t.id)).toEqual([base.tabelaVigenteId]);
      const rascunhos = await api(token).get('/tabelas-custos?status=RASCUNHO').expect(200);
      expect(rascunhos.body.map((t: { id: string }) => t.id)).toContain(rascunho.body.id);
      expect(rascunhos.body.every((t: { status: string }) => t.status === 'RASCUNHO')).toBe(true);
      // status que não existe não filtra nada
      expect((await api(token).get('/tabelas-custos?status=QUALQUER').expect(200)).body).toHaveLength(todas.body.length);
      await del(token, `/tabelas-custos/${rascunho.body.id}`).expect(200);
    });

    it('lista, detalha, recalcula e remove um rascunho', async () => {
      const lista = await api(token).get('/tabelas-custos').expect(200);
      expect(lista.body.map((t: { id: string }) => t.id)).toContain(base.tabelaVigenteId);
      expect((await api(token).get(`/tabelas-custos/${base.tabelaVigenteId}`).expect(200)).body.status).toBe('VIGENTE');
      const r = await api(token).post('/tabelas-custos', { competencia: '2028-03' }).expect(201);
      expect((await api(token).post(`/tabelas-custos/${r.body.id}/recalcular`).expect(200)).body.status).toBe('RASCUNHO');
      await api(tokenOutra).get(`/tabelas-custos/${r.body.id}`).expect(404);
      await del(token, `/tabelas-custos/${r.body.id}`).expect(200);
      await api(token).get(`/tabelas-custos/${r.body.id}`).expect(404);
    });
  });

  describe('publicação', () => {
    it('publica um rascunho sem bloqueios e encerra a vigente anterior', async () => {
      const anterior = (await api(tokenOutra).get('/tabelas-custos/vigente').expect(200)).body;
      const rascunho = await api(tokenOutra).post('/tabelas-custos', { competencia: anterior.competencia }).expect(201);
      const r = await api(tokenOutra).post(`/tabelas-custos/${rascunho.body.id}/publicar`).expect(200);
      expect(r.body.status).toBe('VIGENTE');
      expect((await api(tokenOutra).get(`/tabelas-custos/${anterior.id}`).expect(200)).body.status).toBe('ENCERRADA');
    });
  });

  describe('custo fixo', () => {
    it('lança, altera, copia e remove', async () => {
      const comp = await api(token).get('/custo-fixo?competencia=2026-10').expect(200);
      expect(comp.body).toMatchObject({ competencia: '2026-10', total: '22000' });
      const l = await api(token).post('/custo-fixo', novo()).expect(201);
      await api(token).patch(`/custo-fixo/${l.body.id}`, { valor: '25' }).expect(200);
      expect((await api(token).get('/custo-fixo?competencia=2028-01').expect(200)).body.total).toBe('25');
      await api(token).post('/custo-fixo/copiar', { de: '2028-01', para: '2028-04' }).expect(201);
      expect((await api(token).get('/custo-fixo?competencia=2028-04').expect(200)).body.total).toBe('25');
      expect((await api(token).get('/custo-fixo/competencias').expect(200)).body.map((c: { competencia: string }) => c.competencia)).toContain('2028-04');
      await del(token, `/custo-fixo/${l.body.id}`).expect(200);
      expect((await api(token).get('/custo-fixo?competencia=2028-01').expect(200)).body.total).toBe('0');
    });

    it('competência fora do formato na consulta responde 400', async () => {
      await api(token).get('/custo-fixo?competencia=10-2026').expect(400);
    });

    it('copiar na segunda empresa não traz lançamentos da primeira', async () => {
      await api(token).post('/custo-fixo', { competencia: '2028-09', categoria: 'outros', descricao: 'Só da primeira', valor: '5' }).expect(201);
      await api(tokenOutra).post('/custo-fixo/copiar', { de: '2028-09', para: '2028-10' });
      expect(await db.lancamentoCustoFixo.count({ where: { competencia: '2028-10', descricao: 'Só da primeira' } })).toBe(0);
    });
  });
});
