import { Body, Controller, Get, Module, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';
import { Modulo, Sessao, SessaoAtual } from '../comum/sessao';
import { FinanceiroModule } from '../financeiro/financeiro.module';
import { BiService } from './bi.service';

class AtualizarBiDto {
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'Informe a competência inicial no formato AAAA-MM.' })
  desde?: string;
}

@ApiTags('bi')
@ApiBearerAuth()
@Modulo('bi')
@Controller('bi')
export class BiController {
  constructor(private readonly bi: BiService) {}

  @Post('atualizar')
  atualizar(@SessaoAtual() s: Sessao, @Body() dto: AtualizarBiDto) {
    return this.bi.atualizar(s.tenantId, dto.desde);
  }

  @Get('gestao')
  gestao(@SessaoAtual() s: Sessao, @Query('de') de?: string, @Query('ate') ate?: string, @Query('segmento') segmento?: string, @Query('base') base?: string) {
    return this.bi.gestao(s.tenantId, { de, ate, segmento, base });
  }

  @Get('orcamentos')
  orcamentos(@SessaoAtual() s: Sessao, @Query('de') de?: string, @Query('ate') ate?: string, @Query('segmento') segmento?: string, @Query('base') base?: string) {
    return this.bi.orcamentos(s.tenantId, { de, ate, segmento, base });
  }

  @Get('producao')
  producao(@SessaoAtual() s: Sessao, @Query('de') de?: string, @Query('ate') ate?: string, @Query('segmento') segmento?: string, @Query('base') base?: string) {
    return this.bi.producao(s.tenantId, { de, ate, segmento, base });
  }

  @Get('comercial')
  comercial(@SessaoAtual() s: Sessao, @Query('de') de?: string, @Query('ate') ate?: string, @Query('segmento') segmento?: string, @Query('base') base?: string) {
    return this.bi.comercial(s.tenantId, { de, ate, segmento, base });
  }

  @Get('custos')
  custos(@SessaoAtual() s: Sessao, @Query('de') de?: string, @Query('ate') ate?: string, @Query('segmento') segmento?: string, @Query('base') base?: string) {
    return this.bi.custos(s.tenantId, { de, ate, segmento, base });
  }

  @Get('relatorio-mensal')
  relatorio(@SessaoAtual() s: Sessao, @Query('competencia') competencia?: string) {
    return this.bi.relatorioMensal(s.tenantId, competencia || undefined);
  }

  @Get('os/:id')
  os(@SessaoAtual() s: Sessao, @Param('id') id: string) {
    return this.bi.os(s.tenantId, id);
  }
}

@Module({ imports: [FinanceiroModule], controllers: [BiController], providers: [BiService] })
export class BiModule {}
