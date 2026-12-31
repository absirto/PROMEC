import { CadastroRecusado, conferirNovaEmpresa, NovaEmpresa } from './empresa';

const dados = (troca: Partial<NovaEmpresa['administrador']> = {}, nome = 'Oficina Boa Vista'): NovaEmpresa => ({
  nome,
  administrador: { nome: 'Helena Prado', email: 'helena@boavista.com.br', senha: 'oito-ou+', ...troca }
});

describe('conferirNovaEmpresa', () => {
  it('tira os espaços dos nomes e deixa o e-mail como o login compara', () => {
    const r = conferirNovaEmpresa(dados({ nome: '  Helena Prado ', email: '  Helena@BoaVista.com.br ' }, '  Oficina Boa Vista '));
    expect(r).toEqual({ nome: 'Oficina Boa Vista', administrador: { nome: 'Helena Prado', email: 'helena@boavista.com.br', senha: 'oito-ou+' } });
  });

  it('não mexe na senha: espaço também conta', () => {
    expect(conferirNovaEmpresa(dados({ senha: ' com espaço ' })).administrador.senha).toBe(' com espaço ');
  });

  it.each([
    ['nome da empresa em branco', dados({}, '   '), 'Informe o nome da empresa.'],
    ['nome do administrador em branco', dados({ nome: '' }), 'Informe o nome do administrador.'],
    ['e-mail sem arroba', dados({ email: 'helena.boavista.com.br' }), 'Informe um e-mail válido para o administrador, como nome@empresa.com.br. Ele será o login.'],
    ['e-mail sem domínio completo', dados({ email: 'helena@boavista' }), 'Informe um e-mail válido para o administrador, como nome@empresa.com.br. Ele será o login.'],
    ['senha com 7 caracteres', dados({ senha: '1234567' }), 'A senha precisa ter 8 caracteres ou mais.']
  ])('recusa %s', (_, entrada, mensagem) => {
    expect(() => conferirNovaEmpresa(entrada)).toThrow(new CadastroRecusado(mensagem));
  });

  it('a mensagem de recusa nunca traz a senha', () => {
    const tentativas = [dados({ senha: 'curta-7' }), dados({ senha: 'segredo-longo-123', email: 'sem-arroba' }), dados({ senha: 'segredo-longo-123' }, '')];
    for (const t of tentativas) {
      expect(() => conferirNovaEmpresa(t)).toThrow(CadastroRecusado);
      try {
        conferirNovaEmpresa(t);
      } catch (e) {
        expect((e as Error).message).not.toContain(t.administrador.senha);
      }
    }
  });
});
