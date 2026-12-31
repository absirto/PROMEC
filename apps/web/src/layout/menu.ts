import {
  ArrowDownLeft, ArrowUpRight, BarChart3, Boxes, Building2, CalendarClock, CalendarRange, Cpu, Database, FileText, Hammer, History, Landmark, Layers,
  LayoutDashboard, LineChart, Package, Percent, Receipt, Repeat, Ruler, Settings2, ShoppingCart, Target, Timer, Truck, UserCheck, Users, Wrench, type LucideIcon
} from 'lucide-react';
import { gravar, ler } from '../lib/storage';

export interface ItemMenu {
  rotulo: string;
  /** Nome curto, para a barra do celular. */
  curto?: string;
  icone: LucideIcon;
  to: string;
  /** Permissão que libera o item; várias separadas por barra valem como "qualquer uma". */
  perm: string;
}

export interface GrupoMenu {
  id: string;
  titulo: string;
  icone: LucideIcon;
  /** Grupo sempre à vista; os outros abrem e fecham. */
  fixo?: boolean;
  itens: ItemMenu[];
}

type Pode = (chave: string) => boolean;

export const GRUPOS: GrupoMenu[] = [
  { id: 'principal', titulo: 'Principal', icone: LayoutDashboard, fixo: true, itens: [{ rotulo: 'Painel', icone: LayoutDashboard, to: '/', perm: 'painel.visualizar' }] },
  {
    id: 'comercial', titulo: 'Comercial', icone: FileText, fixo: true,
    itens: [
      { rotulo: 'Orçamentos', icone: FileText, to: '/orcamentos', perm: 'orcamentos.visualizar' },
      { rotulo: 'Oportunidades', icone: Target, to: '/crm', perm: 'crm.visualizar' },
      { rotulo: 'Clientes', icone: Building2, to: '/clientes', perm: 'cadastros.visualizar' }
    ]
  },
  {
    id: 'operacao', titulo: 'Operação', icone: Wrench, fixo: true,
    itens: [
      { rotulo: 'Ordens de Serviço', curto: 'Ordens', icone: Wrench, to: '/ordens-servico', perm: 'os.visualizar' },
      { rotulo: 'Modo Operador', curto: 'Operador', icone: Timer, to: '/operador', perm: 'operador.visualizar' },
      { rotulo: 'Planejamento e Agenda', icone: CalendarRange, to: '/planejamento', perm: 'planejamento.visualizar' },
      { rotulo: 'Agenda da oficina', icone: CalendarClock, to: '/agenda', perm: 'agenda.visualizar' },
      { rotulo: 'Qualidade', icone: Ruler, to: '/qualidade', perm: 'qualidade.visualizar' }
    ]
  },
  {
    id: 'custos', titulo: 'Custos', icone: Layers,
    itens: [
      { rotulo: 'Tabela de Custos', icone: Layers, to: '/tabelas-custos', perm: 'custos.visualizar' },
      { rotulo: 'Custo fixo', icone: Receipt, to: '/custo-fixo', perm: 'custos.visualizar' }
    ]
  },
  {
    id: 'suprimentos', titulo: 'Suprimentos', icone: Package,
    itens: [
      { rotulo: 'Estoque', icone: Package, to: '/estoque', perm: 'estoque.visualizar' },
      { rotulo: 'Compras', icone: ShoppingCart, to: '/compras', perm: 'compras.visualizar' }
    ]
  },
  {
    id: 'financeiro', titulo: 'Financeiro', icone: Landmark,
    itens: [
      { rotulo: 'Contas a receber', icone: ArrowDownLeft, to: '/financeiro/receber', perm: 'financeiro.visualizar' },
      { rotulo: 'Contas a pagar', icone: ArrowUpRight, to: '/financeiro/pagar', perm: 'financeiro.visualizar' },
      { rotulo: 'Fluxo de caixa', icone: LineChart, to: '/financeiro/fluxo', perm: 'financeiro.visualizar' },
      { rotulo: 'Comissões', icone: Percent, to: '/financeiro/comissoes', perm: 'financeiro.visualizar' },
      { rotulo: 'DRE gerencial', icone: BarChart3, to: '/financeiro/dre', perm: 'financeiro.visualizar' },
      { rotulo: 'Recorrências', icone: Repeat, to: '/financeiro/recorrencias', perm: 'financeiro.visualizar' },
      { rotulo: 'Contas e centros de custo', icone: Landmark, to: '/financeiro/contas', perm: 'financeiro.visualizar' }
    ]
  },
  {
    id: 'ativos', titulo: 'Máquinas e pessoas', icone: Cpu,
    itens: [
      { rotulo: 'Centros de trabalho', icone: Cpu, to: '/centros-trabalho', perm: 'custos.visualizar' },
      { rotulo: 'Manutenção', icone: Hammer, to: '/manutencao', perm: 'manutencao.visualizar' },
      { rotulo: 'RH', icone: UserCheck, to: '/rh', perm: 'rh.visualizar' },
      { rotulo: 'Funcionários', icone: Users, to: '/colaboradores', perm: 'cadastros.visualizar' }
    ]
  },
  {
    id: 'cadastros', titulo: 'Cadastros', icone: Database,
    itens: [
      { rotulo: 'Fornecedores', icone: Truck, to: '/fornecedores', perm: 'cadastros.visualizar|compras.visualizar' },
      { rotulo: 'Itens', icone: Boxes, to: '/itens', perm: 'cadastros.visualizar|compras.visualizar|estoque.visualizar' }
    ]
  },
  {
    id: 'indicadores', titulo: 'Indicadores', icone: BarChart3,
    itens: [
      { rotulo: 'BI e Indicadores', icone: BarChart3, to: '/bi', perm: 'bi.visualizar' },
      { rotulo: 'Relatório mensal', icone: FileText, to: '/bi/relatorio', perm: 'bi.visualizar' }
    ]
  },
  {
    id: 'configuracoes', titulo: 'Configurações', icone: Settings2,
    itens: [
      { rotulo: 'Usuários e perfis', icone: Users, to: '/configuracoes/usuarios', perm: 'usuarios.visualizar' },
      { rotulo: 'Histórico de alterações', icone: History, to: '/configuracoes/auditoria', perm: 'configuracoes.visualizar|usuarios.visualizar' },
      { rotulo: 'Empresa e parâmetros', icone: Settings2, to: '/configuracoes/parametros', perm: 'configuracoes.visualizar' }
    ]
  }
];

const ve = (i: ItemMenu, pode: Pode) => i.perm.split('|').some(pode);

/** Grupos e itens que o perfil pode abrir. Grupo sem nenhum item liberado some. */
export function gruposVisiveis(pode: Pode): GrupoMenu[] {
  return GRUPOS.map((g) => ({ ...g, itens: g.itens.filter((i) => ve(i, pode)) })).filter((g) => g.itens.length > 0);
}

const casa = (to: string, caminho: string) => (to === '/' ? caminho === '/' : caminho === to || caminho.startsWith(`${to}/`));

/** Item do menu que corresponde à rota. Entre vários, vale o endereço mais específico. */
export function itemDaRota(caminho: string): ItemMenu | null {
  let achado: ItemMenu | null = null;
  for (const g of GRUPOS) for (const i of g.itens) if (casa(i.to, caminho) && (!achado || i.to.length > achado.to.length)) achado = i;
  return achado;
}

export function grupoDaRota(caminho: string): string | null {
  const item = itemDaRota(caminho);
  return item ? GRUPOS.find((g) => g.itens.includes(item))!.id : null;
}

const CHAVE = 'promec.menu.abertos';

export function lerAbertos(): string[] {
  try {
    const v: unknown = JSON.parse(ler(CHAVE) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const gravarAbertos = (ids: string[]) => gravar(CHAVE, JSON.stringify(ids));

export const alternar = (abertos: string[], id: string) => (abertos.includes(id) ? abertos.filter((x) => x !== id) : [...abertos, id]);

const ATALHOS = ['/', '/orcamentos', '/ordens-servico', '/operador'];

/** Atalhos da barra do celular: até quatro, nesta ordem, só os que o perfil pode abrir. */
export function atalhosCelular(pode: Pode): ItemMenu[] {
  const todos = GRUPOS.flatMap((g) => g.itens);
  return ATALHOS.map((to) => todos.find((i) => i.to === to)!).filter((i) => ve(i, pode));
}
