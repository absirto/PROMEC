import { Controller, Get, Module, Req } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Request } from 'express';
import request from 'supertest';
import { configurar } from './configurar';

@Controller('origem')
class OrigemController {
  @Get()
  origem(@Req() req: Request) {
    return { ip: req.ip };
  }
}

@Module({ controllers: [OrigemController] })
class OrigemModule {}

/** O endereço que a API enxerga quando o pedido chega com o cabeçalho dos proxies. */
async function ipVisto(proxies: string | undefined, encaminhado: string) {
  if (proxies === undefined) delete process.env.PROXIES;
  else process.env.PROXIES = proxies;
  const mod = await Test.createTestingModule({ imports: [OrigemModule] }).compile();
  const app = configurar(mod.createNestApplication());
  await app.init();
  try {
    const r = await request(app.getHttpServer()).get('/api/v1/origem').set('X-Forwarded-For', encaminhado);
    return String(r.body.ip);
  } finally {
    await app.close();
  }
}

describe('configurar: endereço de quem acessa', () => {
  const antes = process.env.PROXIES;
  afterAll(() => {
    if (antes === undefined) delete process.env.PROXIES;
    else process.env.PROXIES = antes;
  });

  it('sem proxy declarado, ignora o cabeçalho: ninguém escolhe o próprio endereço', async () => {
    expect(await ipVisto(undefined, '203.0.113.7')).not.toBe('203.0.113.7');
  });

  it('com dois proxies nossos na frente, usa o endereço que o primeiro deles viu', async () => {
    expect(await ipVisto('2', '203.0.113.7, 172.18.0.1')).toBe('203.0.113.7');
  });

  it('um endereço inventado por quem acessa fica para trás dos proxies e não vale', async () => {
    expect(await ipVisto('2', '198.51.100.9, 203.0.113.7, 172.18.0.1')).toBe('203.0.113.7');
  });
});
