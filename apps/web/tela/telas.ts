import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Sessão e dados da empresa de teste, gravados pelo preparo. A pasta fica fora do git. */
export const PASTA_SESSAO = resolve(import.meta.dirname, '.sessao');
export const ARQ_SESSAO = resolve(PASTA_SESSAO, 'sessao.json');
export const ARQ_DADOS = resolve(PASTA_SESSAO, 'dados.json');
/** Sessão do administrador da empresa recém-cadastrada e vazia, gravada depois do primeiro acesso (vazia.setup.ts). */
export const ARQ_SESSAO_VAZIA = resolve(PASTA_SESSAO, 'vazia.json');

export interface Dados {
  email: string;
  senha: string;
  tabelaId: string;
  centroId: string;
  colaboradorId: string;
  clienteId: string;
  orcamentoId: string;
  osId: string;
  itemId: string;
  fornecedorId: string;
  cotacaoId: string;
  pedidoId: string;
  portalOrcamento: string;
  portalOs: string;
}

export const lerDados = (): Dados => JSON.parse(readFileSync(ARQ_DADOS, 'utf8')) as Dados;

export interface Tela {
  /** Nome curto, usado nas imagens (test-results/telas e docs/manual/img). */
  id: string;
  /** Arquivo da tela em apps/web/src/pages. */
  pagina: string;
  rota: (d: Dados) => string;
  /** Abre sem login. */
  publica?: boolean;
}

/** As 47 telas do ProMEC (48 endereços: contas a receber e a pagar são a mesma tela). */
export const TELAS: Tela[] = [
  { id: 'login', pagina: 'Login', rota: () => '/login', publica: true },
  { id: 'portal-orcamento', pagina: 'PortalOrcamento', rota: (d) => d.portalOrcamento, publica: true },
  { id: 'portal-os', pagina: 'PortalOS', rota: (d) => d.portalOs, publica: true },
  { id: 'painel', pagina: 'Painel', rota: () => '/' },
  { id: 'trocar-senha', pagina: 'TrocarSenha', rota: () => '/trocar-senha' },
  { id: 'nao-encontrado', pagina: 'NaoEncontrado', rota: () => '/esta-tela-nao-existe' },
  { id: 'orcamentos', pagina: 'OrcamentosLista', rota: () => '/orcamentos' },
  { id: 'orcamento-editor', pagina: 'OrcamentoEditor', rota: (d) => `/orcamentos/${d.orcamentoId}` },
  { id: 'crm', pagina: 'CRM', rota: () => '/crm' },
  { id: 'clientes', pagina: 'ClientesLista', rota: () => '/clientes' },
  { id: 'cliente-form', pagina: 'ClienteForm', rota: (d) => `/clientes/${d.clienteId}` },
  { id: 'ordens', pagina: 'OSLista', rota: () => '/ordens-servico' },
  { id: 'os-nova', pagina: 'OSNova', rota: () => '/ordens-servico/nova' },
  { id: 'os-detalhe', pagina: 'OSDetalhe', rota: (d) => `/ordens-servico/${d.osId}` },
  { id: 'laudo', pagina: 'Laudo', rota: (d) => `/ordens-servico/${d.osId}/laudo` },
  { id: 'operador', pagina: 'ModoOperador', rota: () => '/operador' },
  { id: 'planejamento', pagina: 'Planejamento', rota: () => '/planejamento' },
  { id: 'agenda', pagina: 'Agenda', rota: () => '/agenda' },
  { id: 'qualidade', pagina: 'Qualidade', rota: () => '/qualidade' },
  { id: 'tabelas-custos', pagina: 'TabelasCustos', rota: () => '/tabelas-custos' },
  { id: 'tabela-detalhe', pagina: 'TabelaDetalhe', rota: (d) => `/tabelas-custos/${d.tabelaId}` },
  { id: 'custo-fixo', pagina: 'CustoFixo', rota: () => '/custo-fixo' },
  { id: 'centros', pagina: 'CentrosLista', rota: () => '/centros-trabalho' },
  { id: 'centro-form', pagina: 'CentroForm', rota: (d) => `/centros-trabalho/${d.centroId}` },
  { id: 'colaboradores', pagina: 'ColaboradoresLista', rota: () => '/colaboradores' },
  { id: 'colaborador-form', pagina: 'ColaboradorForm', rota: (d) => `/colaboradores/${d.colaboradorId}` },
  { id: 'itens', pagina: 'ItensLista', rota: () => '/itens' },
  { id: 'item-form', pagina: 'ItemForm', rota: (d) => `/itens/${d.itemId}` },
  { id: 'fornecedores', pagina: 'FornecedoresLista', rota: () => '/fornecedores' },
  { id: 'fornecedor-form', pagina: 'FornecedorForm', rota: (d) => `/fornecedores/${d.fornecedorId}` },
  { id: 'estoque', pagina: 'Estoque', rota: () => '/estoque' },
  { id: 'compras', pagina: 'Compras', rota: () => '/compras' },
  { id: 'cotacao-detalhe', pagina: 'CotacaoDetalhe', rota: (d) => `/compras/cotacoes/${d.cotacaoId}` },
  { id: 'pedido-detalhe', pagina: 'PedidoDetalhe', rota: (d) => `/compras/pedidos/${d.pedidoId}` },
  { id: 'receber', pagina: 'Titulos', rota: () => '/financeiro/receber' },
  { id: 'pagar', pagina: 'Titulos', rota: () => '/financeiro/pagar' },
  { id: 'fluxo', pagina: 'FluxoCaixa', rota: () => '/financeiro/fluxo' },
  { id: 'dre', pagina: 'DRE', rota: () => '/financeiro/dre' },
  { id: 'comissoes', pagina: 'Comissoes', rota: () => '/financeiro/comissoes' },
  { id: 'recorrencias', pagina: 'Recorrencias', rota: () => '/financeiro/recorrencias' },
  { id: 'contas', pagina: 'ContasCentros', rota: () => '/financeiro/contas' },
  { id: 'manutencao', pagina: 'Manutencao', rota: () => '/manutencao' },
  { id: 'rh', pagina: 'RH', rota: () => '/rh' },
  { id: 'bi', pagina: 'BI', rota: () => '/bi' },
  { id: 'relatorio-mensal', pagina: 'RelatorioMensal', rota: () => '/bi/relatorio' },
  { id: 'usuarios', pagina: 'Usuarios', rota: () => '/configuracoes/usuarios' },
  { id: 'auditoria', pagina: 'Auditoria', rota: () => '/configuracoes/auditoria' },
  { id: 'parametros', pagina: 'Parametros', rota: () => '/configuracoes/parametros' }
];

export const SEM_SESSAO = { cookies: [], origins: [] };
