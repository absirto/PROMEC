import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AvisoRede } from './AvisoRede';
import { useInstalar } from './instalar';

afterEach(cleanup);

const rede = (ligada: boolean) => {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => ligada });
  window.dispatchEvent(new Event(ligada ? 'online' : 'offline'));
};

describe('aviso de rede', () => {
  afterEach(() => act(() => rede(true)));

  it('não aparece com a rede ligada', () => {
    render(<AvisoRede />);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('aparece quando a rede cai e some quando volta', () => {
    render(<AvisoRede />);
    act(() => rede(false));
    expect(screen.getByRole('status').textContent).toContain('Sem conexão');
    act(() => rede(true));
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('instalar o aplicativo', () => {
  it('só oferece depois que o navegador avisa que dá para instalar, e some depois de instalado', async () => {
    const { result } = renderHook(() => useInstalar());
    expect(result.current.disponivel).toBe(false);

    const prompt = vi.fn().mockResolvedValue(undefined);
    const evento = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt, userChoice: Promise.resolve({ outcome: 'accepted' as const }) });
    act(() => {
      window.dispatchEvent(evento);
    });
    expect(evento.defaultPrevented, 'segura a pergunta do navegador para oferecer no menu').toBe(true);
    expect(result.current.disponivel).toBe(true);

    await act(() => result.current.instalar());
    expect(prompt).toHaveBeenCalledOnce();
    expect(result.current.disponivel).toBe(false);
  });
});
