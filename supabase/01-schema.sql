-- Argus Beauty / Alicia's Makeup - instalar em projeto novo
begin;
create extension if not exists btree_gist;
create table public.profissionais (
 id uuid primary key default gen_random_uuid(), nome text not null, especialidade text, telefone text, comissao numeric(5,2) not null default 0 check(comissao between 0 and 100), inicio time not null default '09:00', fim time not null default '18:00', dias text, status text not null default 'Ativo' check(status in ('Ativo','Inativo')), check(fim>inicio));
create table public.usuarios (
 id uuid primary key references auth.users(id) on delete cascade, nome text not null, username text unique not null check(username ~ '^[a-z0-9._-]+$'), perfil text not null check(perfil in ('Administrador','Gerente','Recepcionista','Estoquista','Financeiro','Profissional')), status text not null default 'Ativo' check(status in ('Ativo','Inativo')), profissional uuid references public.profissionais(id));
create table public.clientes (id uuid primary key default gen_random_uuid(), nome text not null, telefone text, email text, credito numeric(12,2) not null default 0 check(credito>=0), debito numeric(12,2) not null default 0 check(debito>=0), obs text);
create table public.servicos (id uuid primary key default gen_random_uuid(), nome text not null, categoria text not null, preco numeric(12,2) not null check(preco>=0), custo numeric(12,2) not null default 0 check(custo>=0), duracao integer not null check(duracao>0));
create table public.agenda (id uuid primary key default gen_random_uuid(), cliente uuid references public.clientes(id), profissional uuid not null references public.profissionais(id), servico uuid references public.servicos(id), data date not null, hora time not null, duracao integer not null check(duracao between 1 and 1440), status text not null default 'Agendado' check(status in ('Agendado','Confirmado','Em atendimento','Concluído','Cancelado','Bloqueado','Encaixe')), obs text, check(status='Bloqueado' or (cliente is not null and servico is not null)), exclude using gist (profissional with =, tsrange(data+hora, data+hora+duracao*interval '1 minute','[)') with &&) where (status <> 'Cancelado'));
create table public.sessoes_caixa (id uuid primary key default gen_random_uuid(), aberto boolean not null default true, inicial numeric(12,2) not null default 0 check(inicial>=0), aberto_em timestamptz not null default now(), fechado_em timestamptz, aberto_por uuid references public.usuarios(id), fechado_por uuid references public.usuarios(id), check((aberto and fechado_em is null) or (not aberto and fechado_em is not null)));
create unique index caixa_unico_aberto on public.sessoes_caixa(aberto) where aberto;
create table public.caixa (id uuid primary key default gen_random_uuid(), session uuid not null references public.sessoes_caixa(id), tipo text not null check(tipo in ('Suprimento','Sangria','Venda')), descricao text not null, valor numeric(12,2) not null check(valor>=0), pagamento text not null check(pagamento in ('Dinheiro','Pix','Cartão','Outro')), data date not null default current_date, agenda uuid unique references public.agenda(id));
create table public.fornecedores (id uuid primary key default gen_random_uuid(), nome text not null, telefone text, email text, obs text);
create table public.estoque (id uuid primary key default gen_random_uuid(), nome text not null, categoria text, quantidade numeric(12,3) not null default 0 check(quantidade>=0), minimo numeric(12,3) not null default 0 check(minimo>=0), custo numeric(12,2) not null default 0 check(custo>=0), preco numeric(12,2) not null default 0 check(preco>=0), fornecedor uuid references public.fornecedores(id));
create table public.compras (id uuid primary key default gen_random_uuid(), produto uuid not null references public.estoque(id), fornecedor uuid references public.fornecedores(id), quantidade numeric(12,3) not null check(quantidade>0), valor numeric(12,2) not null check(valor>=0), data date not null default current_date, status text not null default 'Pendente' check(status in ('Pendente','Recebido')));
create table public.financeiro (id uuid primary key default gen_random_uuid(), tipo text not null check(tipo in ('Receita','Despesa')), descricao text not null, categoria text, valor numeric(12,2) not null check(valor>=0), data date not null default current_date, status text not null default 'Pendente' check(status in ('Pago','Pendente')), agenda uuid references public.agenda(id), compra uuid unique references public.compras(id));
create unique index financeiro_agenda_tipo on public.financeiro(agenda,tipo) where agenda is not null;
create table public.inventario (id uuid primary key default gen_random_uuid(), produto uuid not null references public.estoque(id), quantidade numeric(12,3) not null check(quantidade>=0), data date not null default current_date, obs text);
-- Perfil consultado no servidor; nunca confiar no seletor de perfil do frontend.
create function public.meu_perfil() returns text language sql stable security definer set search_path='' as $$ select perfil from public.usuarios where id=auth.uid() and status='Ativo' $$;
create function public.meu_profissional() returns uuid language sql stable security definer set search_path='' as $$ select profissional from public.usuarios where id=auth.uid() and status='Ativo' $$;
revoke all on function public.meu_perfil(),public.meu_profissional() from public,anon;
grant execute on function public.meu_perfil(),public.meu_profissional() to authenticated;
do $$ declare t text; begin foreach t in array array['usuarios','clientes','profissionais','servicos','agenda','sessoes_caixa','caixa','financeiro','estoque','fornecedores','compras','inventario'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy admin_leitura on public.%I for select to authenticated using (public.meu_perfil() in (''Administrador'',''Gerente''))',t);
 end loop; end $$;
create policy usuario_proprio on public.usuarios for select to authenticated using(id=auth.uid());
-- Contas e perfis são provisionados pelo operador do Supabase; sem promoção via navegador.
-- Permissões de leitura específicas
create policy clientes_recepcao on public.clientes for select to authenticated using(public.meu_perfil()='Recepcionista');
create policy profissionais_leitura on public.profissionais for select to authenticated using(public.meu_perfil() in ('Recepcionista','Financeiro') or id=public.meu_profissional());
create policy servicos_leitura on public.servicos for select to authenticated using(public.meu_perfil() in ('Recepcionista','Profissional'));
create policy agenda_leitura on public.agenda for select to authenticated using(public.meu_perfil()='Recepcionista' or (public.meu_perfil()='Profissional' and profissional=public.meu_profissional()));
create policy sessoes_leitura on public.sessoes_caixa for select to authenticated using(public.meu_perfil() in ('Recepcionista','Financeiro'));
create policy caixa_leitura on public.caixa for select to authenticated using(public.meu_perfil() in ('Recepcionista','Financeiro'));
create policy financeiro_leitura on public.financeiro for select to authenticated using(public.meu_perfil()='Financeiro');
do $$ declare t text; begin foreach t in array array['estoque','fornecedores','compras','inventario'] loop execute format('create policy estoque_leitura on public.%I for select to authenticated using (public.meu_perfil()=''Estoquista'')',t); end loop; end $$;
-- Cadastros básicos; operações que movimentam dinheiro ou estoque exigem RPC transacional futura.
do $$ declare t text; r text; begin for t,r in select * from (values ('clientes','''Recepcionista'''),('profissionais','''Financeiro'''),('servicos','''Administrador'''),('fornecedores','''Estoquista''')) as v(t,r) loop
 execute format('grant insert,update on public.%I to authenticated',t);
 execute format('create policy cadastro_insert on public.%I for insert to authenticated with check (public.meu_perfil() in (''Administrador'',''Gerente'',%s))',t,r);
 execute format('create policy cadastro_update on public.%I for update to authenticated using (public.meu_perfil() in (''Administrador'',''Gerente'',%s)) with check (public.meu_perfil() in (''Administrador'',''Gerente'',%s))',t,r,r);
 end loop; end $$;
-- Não permitir que recepção altere saldos diretamente, nem financeiro altere cadastro profissional.
revoke insert,update on public.clientes,public.profissionais from authenticated;
grant insert(nome,telefone,email,obs),update(nome,telefone,email,obs) on public.clientes to authenticated;
-- cadastro de profissionais restrito à gerência/admin
 drop policy cadastro_insert on public.profissionais; drop policy cadastro_update on public.profissionais;
grant insert,update on public.profissionais to authenticated;
create policy profissional_insert on public.profissionais for insert to authenticated with check(public.meu_perfil() in ('Administrador','Gerente'));
create policy profissional_update on public.profissionais for update to authenticated using(public.meu_perfil() in ('Administrador','Gerente')) with check(public.meu_perfil() in ('Administrador','Gerente'));
-- Agenda: impedir conclusão direta sem a futura operação financeira atômica.
grant insert,update on public.agenda to authenticated;
create policy agenda_insert on public.agenda for insert to authenticated with check(public.meu_perfil() in ('Administrador','Gerente','Recepcionista') and status not in ('Concluído','Em atendimento'));
create policy agenda_update on public.agenda for update to authenticated using(public.meu_perfil() in ('Administrador','Gerente','Recepcionista') and status not in ('Concluído','Em atendimento')) with check(public.meu_perfil() in ('Administrador','Gerente','Recepcionista') and status not in ('Concluído','Em atendimento'));
commit;
