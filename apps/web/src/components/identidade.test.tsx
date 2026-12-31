import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button, IconButton } from './Button';
import { HeroBand, HeroKpi } from './HeroBand';
import { Aviso, Carregando, EmptyState, ErroEstado } from './EmptyState';
import { CompositionBar, COR_ORCAMENTO, fatias } from './CompositionBar';

afterEach(cleanup);

/** Regras da identidade que valem para toda tela, conferidas nos componentes comuns (docs/design/IDENTIDADE.md). */
describe('botões', () => {
  it('o principal é laranja com texto preto; os outros não usam laranja', () => {
    render(
      <>
        <Button variante="primario">Salvar</Button>
        <Button>Voltar</Button>
        <Button variante="terciario">Agora não</Button>
        <Button variante="perigo">Excluir</Button>
      </>
    );
    const principal = screen.getByRole('button', { name: 'Salvar' });
    expect(principal.className).toContain('bg-primary-fill');
    expect(principal.className).toContain('text-primary-on');
    for (const nome of ['Voltar', 'Agora não', 'Excluir']) expect(screen.getByRole('button', { name: nome }).className).not.toContain('bg-primary');
  });

  it('o botão de vidro antigo vira o de contorno', () => {
    render(
      <>
        <Button variante="vidro">Antigo</Button>
        <Button variante="secundario">Novo</Button>
      </>
    );
    expect(screen.getByRole('button', { name: 'Antigo' }).className).toBe(screen.getByRole('button', { name: 'Novo' }).className);
  });

  it('carregando, não aceita outro toque', () => {
    render(<Button carregando>Salvando</Button>);
    const b = screen.getByRole('button', { name: 'Salvando' }) as HTMLButtonElement;
    expect(b.disabled).toBe(true);
    expect(b.getAttribute('aria-busy')).toBe('true');
  });

  it('com destino, é uma ligação de verdade', () => {
    render(<MemoryRouter><Button to="/orcamentos/novo" icone={Plus}>Novo orçamento</Button></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Novo orçamento' }).getAttribute('href')).toBe('/orcamentos/novo');
  });

  it('o de ícone tem nome para leitor de tela e 44 px', () => {
    render(<IconButton icone={Plus} rotulo="Adicionar linha" />);
    expect(screen.getByRole('button', { name: 'Adicionar linha' }).className).toContain('size-11');
  });
});

describe('cabeçalho de página', () => {
  it('tem um só título de página, com o resumo e as ações', () => {
    render(
      <HeroBand sobretitulo="Comercial" titulo="Orçamentos" texto="Cada preço com a conta aberta." acoes={<Button variante="primario">Novo orçamento</Button>}>
        <HeroKpi rotulo="Em aberto" valor="R$ 10,00" sub="3 orçamentos" destaque />
        <HeroKpi rotulo="Aprovado no mês" valor="R$ 5,00" />
      </HeroBand>
    );
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Orçamentos');
    expect(screen.getByText('Cada preço com a conta aberta.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Novo orçamento' })).toBeTruthy();
  });

  it('só o indicador de destaque usa o cartão preto com número laranja', () => {
    render(
      <>
        <HeroKpi rotulo="Em aberto" valor="R$ 10,00" destaque />
        <HeroKpi rotulo="Aprovado" valor="R$ 5,00" />
      </>
    );
    expect(screen.getByText('R$ 10,00').className).toContain('text-kpi-num');
    expect(screen.getByText('R$ 5,00').className).not.toContain('text-kpi-num');
    expect(screen.getByText('Em aberto').parentElement!.className).toContain('bg-kpi');
    expect(screen.getByText('Aprovado').parentElement!.className).toContain('bg-surface-1');
  });
});

describe('carregando, vazio, erro e aviso', () => {
  it('carregando avisa o leitor de tela', () => {
    render(<Carregando rotulo="Carregando orçamentos" />);
    expect(screen.getByRole('status', { name: 'Carregando orçamentos' })).toBeTruthy();
  });

  it('vazio usa h2 dentro de uma tela e h1 quando é a tela inteira', () => {
    const { rerender } = render(<EmptyState titulo="Nada por aqui" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Nada por aqui' })).toBeTruthy();
    rerender(<EmptyState principal titulo="Nada por aqui" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Nada por aqui' })).toBeTruthy();
  });

  it('erro é anunciado e oferece tentar de novo', () => {
    let tentou = 0;
    render(<ErroEstado erro={new Error('falhou')} tentar={() => tentou++} />);
    expect(screen.getByRole('alert')).toBeTruthy();
    screen.getByRole('button', { name: 'Tentar de novo' }).click();
    expect(tentou).toBe(1);
  });

  it('aviso de problema interrompe; os outros só informam', () => {
    render(
      <>
        <Aviso tom="bad" titulo="Caixa negativo" />
        <Aviso tom="warn" titulo="Margem baixa" />
      </>
    );
    expect(screen.getByRole('alert').textContent).toContain('Caixa negativo');
    expect(screen.getByRole('status').textContent).toContain('Margem baixa');
  });
});

describe('barra de composição', () => {
  it('descreve as fatias em texto e pinta só com cores de série', () => {
    const itens = fatias({ material: '80', horaMaquina: '73.33', margem: '131.10', frete: 0 }, COR_ORCAMENTO);
    expect(itens.map((i) => i.chave)).toEqual(['material', 'horaMaquina', 'margem']);
    for (const i of itens) expect(i.cor).toMatch(/^var\(--pm-chart-/);

    render(<CompositionBar itens={itens} />);
    const barra = screen.getByRole('img');
    expect(barra.getAttribute('aria-label')).toContain('Material');
    expect(barra.getAttribute('aria-label')).toContain('Margem');
    // A legenda repete nome e valor: a cor nunca é a única pista.
    expect(screen.getByText('Hora-máquina (ciclo)')).toBeTruthy();
    expect(screen.getByText(/R\$\s?131,10/)).toBeTruthy();
  });
});
