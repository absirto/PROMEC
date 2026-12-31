-- CreateTable
CREATE TABLE "FatoOS" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "osId" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "competencia" TEXT NOT NULL,
    "concluidaEm" TIMESTAMP(3) NOT NULL,
    "entregueEm" TIMESTAMP(3),
    "prazo" DATE NOT NULL,
    "status" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "clienteNome" TEXT NOT NULL,
    "segmento" TEXT NOT NULL,
    "orcamentistaId" TEXT,
    "orcamentistaNome" TEXT,
    "centroId" TEXT,
    "centroNome" TEXT,
    "tabelaVersao" TEXT NOT NULL,
    "preco" DECIMAL(18,10) NOT NULL,
    "impostos" DECIMAL(9,6) NOT NULL,
    "comissao" DECIMAL(9,6) NOT NULL,
    "custoOrcado" DECIMAL(18,10) NOT NULL,
    "custoReal" DECIMAL(18,10) NOT NULL,
    "custoRealVigente" DECIMAL(18,10) NOT NULL,
    "horasOrcadas" DECIMAL(14,6) NOT NULL,
    "horasReais" DECIMAL(14,6) NOT NULL,
    "materialOrcado" DECIMAL(18,10) NOT NULL,
    "materialReal" DECIMAL(18,10) NOT NULL,
    "margemOrcada" DECIMAL(18,10),
    "margemReal" DECIMAL(18,10),
    "margemRealVigente" DECIMAL(18,10),
    "noPrazo" BOOLEAN,
    "naoQualidade" DECIMAL(18,10) NOT NULL,
    "atualizadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FatoOS_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FatoOperacao" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "osId" TEXT NOT NULL,
    "operacaoId" TEXT NOT NULL,
    "operacao" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "centroId" TEXT NOT NULL,
    "centroNome" TEXT NOT NULL,
    "operadorId" TEXT,
    "operadorNome" TEXT,
    "data" DATE NOT NULL,
    "competencia" TEXT NOT NULL,
    "horasOrcadas" DECIMAL(14,6) NOT NULL,
    "horasReais" DECIMAL(14,6) NOT NULL,
    "retrabalho" BOOLEAN NOT NULL DEFAULT false,
    "refugo" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FatoOperacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FatoCentroMes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "centroId" TEXT NOT NULL,
    "centroNome" TEXT NOT NULL,
    "competencia" TEXT NOT NULL,
    "horasDisponiveis" DECIMAL(14,6) NOT NULL,
    "horasApontadas" DECIMAL(14,6) NOT NULL,
    "custoMaoDeObra" DECIMAL(18,10) NOT NULL,
    "custoManutencao" DECIMAL(18,10) NOT NULL,
    "custoInsumos" DECIMAL(18,10) NOT NULL,
    "custoEnergia" DECIMAL(18,10) NOT NULL,
    "custoDepreciacao" DECIMAL(18,10) NOT NULL,
    "custoRateio" DECIMAL(18,10) NOT NULL,
    "custoMes" DECIMAL(18,10) NOT NULL,
    "custoHoraTabelado" DECIMAL(18,10) NOT NULL,
    "refugo" INTEGER NOT NULL DEFAULT 0,
    "retrabalhoHoras" DECIMAL(14,6) NOT NULL,

    CONSTRAINT "FatoCentroMes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FatoComercialMes" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orcamentoId" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "competencia" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "segmento" TEXT NOT NULL,
    "vendedorId" TEXT,
    "vendedorNome" TEXT,
    "valor" DECIMAL(18,10) NOT NULL,
    "faixa" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "decidido" BOOLEAN NOT NULL,
    "aprovado" BOOLEAN NOT NULL,
    "motivoPerda" TEXT,

    CONSTRAINT "FatoComercialMes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BiEstado" (
    "tenantId" TEXT NOT NULL,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "dados" JSONB NOT NULL,

    CONSTRAINT "BiEstado_pkey" PRIMARY KEY ("tenantId")
);

-- CreateIndex
CREATE UNIQUE INDEX "FatoOS_osId_key" ON "FatoOS"("osId");

-- CreateIndex
CREATE INDEX "FatoOS_tenantId_competencia_idx" ON "FatoOS"("tenantId", "competencia");

-- CreateIndex
CREATE UNIQUE INDEX "FatoOperacao_operacaoId_key" ON "FatoOperacao"("operacaoId");

-- CreateIndex
CREATE INDEX "FatoOperacao_tenantId_competencia_idx" ON "FatoOperacao"("tenantId", "competencia");

-- CreateIndex
CREATE UNIQUE INDEX "FatoCentroMes_tenantId_centroId_competencia_key" ON "FatoCentroMes"("tenantId", "centroId", "competencia");

-- CreateIndex
CREATE UNIQUE INDEX "FatoComercialMes_orcamentoId_key" ON "FatoComercialMes"("orcamentoId");

-- CreateIndex
CREATE INDEX "FatoComercialMes_tenantId_competencia_idx" ON "FatoComercialMes"("tenantId", "competencia");

-- AddForeignKey
ALTER TABLE "FatoOS" ADD CONSTRAINT "FatoOS_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FatoOperacao" ADD CONSTRAINT "FatoOperacao_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FatoCentroMes" ADD CONSTRAINT "FatoCentroMes_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FatoComercialMes" ADD CONSTRAINT "FatoComercialMes_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BiEstado" ADD CONSTRAINT "BiEstado_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
