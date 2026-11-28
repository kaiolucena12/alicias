# Argus Beauty 3.0 — Alicia’s Makeup
React + TypeScript + Vite + Tailwind + Supabase. Sem dados demonstrativos ou armazenamento local de registros. O SDK mantém a sessão de autenticação no navegador.

## Banco
1. Em um projeto Supabase novo, execute `supabase/01-schema.sql` no SQL Editor. Se já executou o SQL inicial da versão anterior, pule este passo.
2. Authentication > Users > Add user > Create new user. Use Auto Confirm User e senhas fortes diferentes. Crie admin.alicia, gerencia.alicia, recepcao.alicia, estoque.alicia e financeiro.alicia, todos com sufixo `@auth.alicia.invalid`. Se o painel rejeitar o domínio reservado, use um domínio válido que você controle e altere o sufixo tanto em Login.tsx quanto em 02-usuarios.sql.
3. Execute `supabase/02-usuarios.sql` (pode repetir se já executado). Desative cadastro público no Authentication. Verifique os cinco perfis ativos.
4. Execute `supabase/03-operacoes.sql` mesmo se já instalou o esquema anterior. Este script habilita as operações de escrita por RPC autorizada no banco. Não execute 01 novamente em banco existente.
5. Copie `.env.example` para `.env.local` e preencha com URL e chave pública anon/publishable. Nunca utilize service_role ou chave secreta no frontend.
6. `npm install` e `npm run dev`. Abra http://localhost:3000. Entre usando apenas o usuário e senha.

## Teste antes de produção
- `npm run build` (checagem de tipos e compilação).
- Entre como admin; cadastre cliente, profissional com horário válido, serviço e fornecedor; crie produto; abra caixa; agende e finalize atendimento. Confira caixa, receita e comissão.
- Receba uma compra e confira saldo de estoque e despesa; faça inventário; verifique que compra recebida não pode ser repetida.
- Teste usuários de recepção, estoque e financeiro e tentativa de acesso a módulos não autorizados. Teste duas sessões simultâneas, conflitos de horário e fechamento de caixa.
- Confira recuperação administrativa de senha e desativação de contas no Supabase. Contas virtuais não recebem e-mail. O módulo Usuários é somente consulta; criação e vínculo de contas ficam no painel/SQL. Não compartilhe contas entre funcionários em produção.
- As operações são transacionais no banco, mas os scripts não foram executados em PostgreSQL neste ambiente. Não houve compilação completa nem teste de navegador por indisponibilidade de dependências npm. Não utilizar com dados reais antes desses testes.
- Agenda usa expediente de início/fim e conflitos de horários; campo dias é informativo, não há calendário de feriados. Um serviço por agendamento. Não há pagamentos externos nem emissão fiscal. Profissionais veem a própria agenda quando vinculados no SQL; dados de clientes não são exibidos a eles.
- Atualização após gravação e a cada 30 segundos; não é realtime. Dados pré-existentes no localStorage não são migrados automaticamente. Cadastros e registros novos começam vazios.

## Arquivos
`src/pages` páginas por módulo; `src/config/modules` campos; `src/components` interface; `src/lib/supabase.ts` conexão; `src/lib/store.tsx` operações; `src/lib/database.ts` leitura; `supabase/03-operacoes.sql` regras servidor. Logo em `public/images/logo.png`.

## Vercel
Framework Vite, build `npm run build`, output `dist`. Configure as mesmas duas variáveis públicas na Vercel. Confira os termos do plano de hospedagem para uso comercial.
