# Sistema Loteria

Aplicação para consultar resultados das loterias CAIXA, manter histórico local, calcular estatísticas descritivas e gerar combinações. O backend usa NestJS, Prisma, PostgreSQL, Redis/BullMQ e uma etapa analítica em Python. O frontend usa Next.js.

> Aviso: sorteios de loteria são aleatórios. Frequência, atraso e equilíbrio de uma combinação não aumentam sua probabilidade matemática. O sistema só publica uma estimativa de modelo quando ela supera uma baseline em validação cronológica fora da amostra.

## Pré-requisitos

- Node.js 20 ou superior
- Docker Desktop
- Python 3.11 ou superior com o launcher `py` no Windows

## Como executar

Na raiz do projeto, suba a infraestrutura:

```powershell
docker compose up -d
```

Prepare e inicie o backend:

```powershell
Set-Location backend
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm install
npm run db:setup
py -m pip install -r analysis/requirements.txt
npm run start:dev
```

Em outro terminal, inicie o frontend:

```powershell
Set-Location frontend
Copy-Item .env.example .env.local -ErrorAction SilentlyContinue
npm install
npm run dev
```

Acesse:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:3001`
- PostgreSQL do projeto: `127.0.0.1:5439`, container `sistema-loteria-postgres`
- Redis do projeto: `127.0.0.1:6380`, container `sistema-loteria-redis`

Os volumes, a rede e os containers têm nomes iniciados por `sistema-loteria`, evitando conflito com outros projetos.

## Carga de dados

O worker atualiza o concurso mais recente ao iniciar e depois a cada quatro horas. Para carregar histórico em desenvolvimento:

```powershell
Invoke-RestMethod -Method Post "http://localhost:3001/draws/backfill/megasena?limit=100"
```

Repita a chamada para buscar lotes anteriores. Em produção, configure `ADMIN_API_KEY` no backend e envie a chave no cabeçalho `x-admin-api-key`. As rotas de sincronização, recálculo e exclusão são protegidas.

## Comandos úteis

Backend:

```powershell
npm run lint
npm run build
npm test -- --runInBand
npm run db:status
npm run infra:logs
```

Frontend:

```powershell
npm run lint
npm run build
```

Infraestrutura:

```powershell
docker compose ps
docker compose down
```

`docker compose down` preserva os dados. Use remoção de volumes somente quando quiser apagar definitivamente o banco local.

## Variáveis principais

O backend é configurado por [backend/.env.example](backend/.env.example). O frontend usa [frontend/.env.example](frontend/.env.example). `NEXT_PUBLIC_API_URL` é incorporada ao bundle durante o build do Next.js.

Em Linux/macOS, ajuste `PYTHON_EXECUTABLE=python3`. Para produção, defina explicitamente `CORS_ORIGINS` e uma `ADMIN_API_KEY` forte.

## Estrutura

- `backend/src`: API, ingestão, estatísticas e gerador
- `backend/analysis`: análise descritiva e validação preditiva
- `backend/prisma/migrations`: histórico versionado do banco
- `frontend/src`: interface Next.js
- `compose.yaml`: PostgreSQL e Redis locais
