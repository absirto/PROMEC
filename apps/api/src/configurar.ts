import { INestApplication } from '@nestjs/common';
import { FiltroExcecoes } from './comum/filtro-excecoes';
import { pipeValidacao } from './comum/validacao';

export function configurar(app: INestApplication) {
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5273').split(','), credentials: true });
  app.useGlobalPipes(pipeValidacao());
  app.useGlobalFilters(new FiltroExcecoes());
  // Atrás do nginx, o endereço de quem acessa chega no cabeçalho X-Forwarded-For. PROXIES diz quantos
  // proxies nossos ficam na frente da API. Sem ele o cabeçalho é ignorado, e ninguém escolhe o próprio endereço.
  const proxies = Number(process.env.PROXIES ?? 0);
  if (Number.isInteger(proxies) && proxies > 0) app.getHttpAdapter().getInstance().set('trust proxy', proxies);
  return app;
}
