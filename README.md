# 🍀 Sistema de Gestão e Previsão de Loterias

Este é um sistema completo para gestão, análise estatística e geração de jogos de loteria. O projeto utiliza uma arquitetura moderna com **NestJS** no backend e **Next.js** no frontend, oferecendo uma plataforma robusta para entusiastas de loteria.

---

## 🚀 Tecnologias Utilizadas

### Backend
- **Framework:** [NestJS](https://nestjs.com/) (Node.js)
- **ORM:** [Prisma](https://www.prisma.io/)
- **Banco de Dados:** PostgreSQL
- **Processamento em Segundo Plano:** [BullMQ](https://docs.bullmq.io/) & Redis
- **Agendamento:** NestJS Schedule (Cron jobs)
- **Validação:** Class-validator & Class-transformer
- **Estatísticas:** Date-fns & Cálculos customizados

### Frontend
- **Framework:** [Next.js](https://nextjs.org/) (React 19)
- **Estilização:** CSS Moderno / Tailwind (configurável)
- **Ícones:** Lucide React
- **Consumo de API:** Axios

---

## 📂 Estrutura do Projeto

O projeto está dividido em um monorepo simplificado:

```bash
sistema-loteria/
├── backend/          # API NestJS e lógica de negócio
│   ├── prisma/       # Schema e migrações do banco de dados
│   └── src/          # Código fonte da API
├── frontend/         # Aplicação Next.js
│   ├── public/       # Ativos estáticos
│   └── src/          # Componentes e páginas
└── .gitignore        # Configurações de exclusão do Git
```

---

## ✨ Funcionalidades Principais

- **📊 Análise Estatística:** Cálculo de frequência de números, atraso (delay) desde o último sorteio e tendências.
- **🔄 Sincronização Automática:** Integração para busca de resultados oficiais e atualização do banco de dados.
- **🎲 Geração de Jogos:** Criação de jogos baseada em estratégias específicas (ex: números mais frequentes, equilibrados, etc.).
- **🛠️ Gestão de Estratégias:** Cadastro de diferentes regras para geração de apostas.
- **📈 Dashboard:** Visualização clara dos dados estatísticos de cada modalidade (Mega-Sena, Quina, etc.).

---

## ⚙️ Como Executar o Projeto

### Pré-requisitos
- Node.js (v18 ou superior)
- Docker (opcional, para PostgreSQL e Redis)
- NPM ou Yarn

### 1. Configuração do Backend

1. Navegue até a pasta `backend`:
   ```bash
   cd backend
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Configure o arquivo `.env` com suas credenciais do banco de dados (PostgreSQL) e Redis.
4. Execute as migrações do Prisma:
   ```bash
   npx prisma migrate dev
   ```
5. Inicie o servidor:
   ```bash
   npm run start:dev
   ```

### 2. Configuração do Frontend

1. Navegue até a pasta `frontend`:
   ```bash
   cd ../frontend
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Inicie a aplicação:
   ```bash
   npm run dev
   ```

Acesse o sistema em: `http://localhost:3000`

---

## Infraestrutura local com Docker

O PostgreSQL e o Redis rodam em containers identificados pelo projeto:

- PostgreSQL: `sistema-loteria-postgres`, disponível em `127.0.0.1:5439`
- Redis: `sistema-loteria-redis`, disponível em `127.0.0.1:6380`

Na pasta `backend`, execute:

```bash
npm run infra:up
npm run db:setup
```

Para encerrar os containers sem apagar os dados persistidos:

```bash
npm run infra:down
```

---

## 🗄️ Modelo de Dados (Prisma)

O sistema conta com as seguintes entidades principais:
- `Lottery`: Informações gerais sobre cada modalidade de loteria.
- `Draw`: Histórico completo de sorteios realizados.
- `NumberStats`: Estatísticas detalhadas por número de cada loteria.
- `GeneratedGame`: Jogos gerados pelo sistema para os usuários.
- `Strategy`: Regras de negócio para os algoritmos de geração de jogos.

---

## 📝 Licença

Este projeto é para fins de estudo e desenvolvimento pessoal.
