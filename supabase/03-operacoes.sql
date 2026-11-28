-- Execute após 01 e 02. Pode ser aplicado novamente.
begin;
create or replace function public.beauty_operacao(acao text, modulo text, dados jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare r text:=public.meu_perfil(); ident uuid; cols text; vals text; sets text; allowed text[]; existing boolean; a public.agenda%rowtype; p public.profissionais%rowtype; s public.servicos%rowtype; c public.sessoes_caixa%rowtype; buy public.compras%rowtype; prod public.estoque%rowtype; pay text; dia date:=(now() at time zone 'America/Recife')::date; k text; amount numeric;
begin
 if r is null or modulo not in ('agenda','clientes','profissionais','servicos','caixa','financeiro','estoque','fornecedores','compras','inventario') or not (r in ('Administrador','Gerente') or (r='Recepcionista' and modulo in ('agenda','clientes','caixa')) or (r='Estoquista' and modulo in ('estoque','fornecedores','compras','inventario')) or (r='Financeiro' and modulo in ('caixa','financeiro'))) then raise exception 'Acesso não autorizado'; end if;
 -- Serializa operações para evitar conflitos de caixa, compra e inventário.
 perform pg_catalog.pg_advisory_xact_lock(725031);
 ident:=coalesce(nullif(dados->>'id','')::uuid,gen_random_uuid());
 if modulo='caixa' or (modulo='agenda' and acao='avancar') then select * into c from public.sessoes_caixa where aberto for update; end if;
 if acao='abrir' and modulo='caixa' then
   if c.id is not null then raise exception 'Caixa já aberto'; end if;
   insert into public.sessoes_caixa(inicial,aberto_por) values ((dados->>'inicial')::numeric,auth.uid()); return;
 elsif acao='fechar' and modulo='caixa' then
   if c.id is null then raise exception 'Caixa já fechado'; end if;
   update public.sessoes_caixa set aberto=false,fechado_em=now(),fechado_por=auth.uid() where id=c.id; return;
 elsif acao in ('avancar','cancelar') and modulo='agenda' then
   select * into a from public.agenda where id=ident for update;
   if not found or a.status in ('Concluído','Cancelado','Bloqueado') then raise exception 'Atendimento indisponível'; end if;
   if acao='cancelar' then update public.agenda set status='Cancelado' where id=ident; return; end if;
   if a.status<>'Em atendimento' then update public.agenda set status='Em atendimento' where id=ident; return; end if;
   if c.id is null then raise exception 'Abra o caixa antes de finalizar'; end if;
   pay:=dados->>'pagamento'; if pay is null or pay not in ('Dinheiro','Pix','Cartão','Outro') then raise exception 'Pagamento inválido'; end if;
   select * into strict s from public.servicos where id=a.servico; select * into strict p from public.profissionais where id=a.profissional;
   insert into public.caixa(session,tipo,descricao,valor,pagamento,data,agenda) values(c.id,'Venda',s.nome,s.preco,pay,dia,a.id);
   insert into public.financeiro(tipo,descricao,categoria,valor,data,status,agenda) values('Receita',s.nome,s.categoria,s.preco,dia,'Pago',a.id);
   if p.comissao>0 then insert into public.financeiro(tipo,descricao,categoria,valor,data,status,agenda) values('Despesa','Comissão: '||p.nome,'Comissões',round(s.preco*p.comissao/100,2),dia,'Pendente',a.id); end if;
   update public.agenda set status='Concluído' where id=ident; return;
 end if;
 execute format('select exists(select 1 from public.%I where id=$1)',modulo) into existing using ident;
 if modulo='agenda' then select * into a from public.agenda where id=ident; if a.status='Concluído' then raise exception 'Atendimento concluído preservado'; end if; end if;
 if modulo='compras' then select * into buy from public.compras where id=ident; if buy.status='Recebido' then raise exception 'Compra recebida preservada'; end if; end if;
 if acao='excluir' then
   if modulo in ('caixa','inventario','financeiro') then raise exception 'Registro financeiro ou operacional preservado'; end if;
   if modulo='agenda' and a.status='Em atendimento' then raise exception 'Cancele antes de excluir'; end if;
   execute format('delete from public.%I where id=$1',modulo) using ident; return;
 end if;
 if acao<>'salvar' then raise exception 'Operação inválida'; end if;
 allowed:=case modulo
 when 'clientes' then array['nome','telefone','email','obs','credito','debito']
 when 'profissionais' then array['nome','especialidade','telefone','comissao','inicio','fim','dias','status']
 when 'servicos' then array['nome','categoria','preco','custo','duracao']
 when 'agenda' then array['cliente','profissional','servico','data','hora','duracao','status','obs']
 when 'caixa' then array['tipo','descricao','valor','pagamento','data','session']
 when 'financeiro' then array['tipo','descricao','categoria','valor','data','status']
 when 'estoque' then array['nome','categoria','quantidade','minimo','custo','preco','fornecedor']
 when 'fornecedores' then array['nome','telefone','email','obs']
 when 'compras' then array['produto','fornecedor','quantidade','valor','data','status']
 when 'inventario' then array['produto','quantidade','data','obs'] end;
 if modulo='clientes' and r='Recepcionista' then allowed:=array['nome','telefone','email','obs']; end if;
 if modulo='agenda' then
   if dados->>'status' in ('Concluído','Em atendimento') or a.status='Em atendimento' then raise exception 'Utilize os botões Atender, Finalizar ou Cancelar'; end if;
   if dados->>'status'<>'Cancelado' then select * into p from public.profissionais where id=(dados->>'profissional')::uuid; if p.id is null or p.status<>'Ativo' or (dados->>'hora')::time<p.inicio or dia+(dados->>'hora')::time+(dados->>'duracao')::int*interval '1 minute'>dia+p.fim then raise exception 'Horário fora do expediente'; end if; end if;
 elsif modulo='caixa' then
   if existing or c.id is null then raise exception 'Abra o caixa; movimentações não podem ser editadas'; end if;
   if dados->>'tipo' in ('Suprimento','Sangria') and dados->>'pagamento'<>'Dinheiro' then raise exception 'Suprimento e sangria devem ser em dinheiro'; end if;
   if dados->>'tipo'='Sangria' then select c.inicial+coalesce(sum(case when tipo='Sangria' then -valor else valor end),0) into amount from public.caixa where session=c.id and pagamento='Dinheiro'; if (dados->>'valor')::numeric>amount then raise exception 'Saldo insuficiente'; end if; end if;
   dados:=dados||jsonb_build_object('session',c.id,'data',dia);
 elsif modulo='inventario' and existing then raise exception 'Registre uma nova contagem';
 elsif modulo='estoque' and existing then allowed:=array_remove(allowed,'quantidade');
 elsif modulo='financeiro' and existing then
   if exists(select 1 from public.financeiro where id=ident and (agenda is not null or compra is not null)) then allowed:=array['status']; end if;
 end if;
 -- Converte campos relacionais vazios em NULL. Apenas colunas explícitas são aceitas.
 foreach k in array array['cliente','profissional','servico','fornecedor','produto'] loop if dados->>k='' then dados:=jsonb_set(dados,array[k],'null'::jsonb); end if; end loop;
 select string_agg(format('%I',key),','),string_agg(format('x.%I',key),','),string_agg(format('%I=x.%I',key,key),',') into cols,vals,sets from jsonb_object_keys(dados) as j(key) where key=any(allowed);
 if cols is null then raise exception 'Nenhum campo permitido'; end if;
 if existing then execute format('update public.%I t set %s from jsonb_populate_record(null::public.%I,$1) x where t.id=$2',modulo,sets,modulo) using dados,ident;
 else execute format('insert into public.%I (id,%s) select $2,%s from jsonb_populate_record(null::public.%I,$1) x',modulo,cols,vals,modulo) using dados,ident; end if;
 if modulo='compras' and dados->>'status'='Recebido' then
   select * into strict buy from public.compras where id=ident;
   update public.estoque set quantidade=quantidade+buy.quantidade where id=buy.produto returning * into prod;
   insert into public.financeiro(tipo,descricao,categoria,valor,data,status,compra) values('Despesa','Compra: '||prod.nome,'Estoque',buy.valor,buy.data,'Pendente',buy.id);
 elsif modulo='inventario' then update public.estoque set quantidade=(dados->>'quantidade')::numeric where id=(dados->>'produto')::uuid;
 elsif modulo='caixa' and dados->>'tipo'='Venda' then insert into public.financeiro(tipo,descricao,categoria,valor,data,status) values('Receita',dados->>'descricao','Venda avulsa',(dados->>'valor')::numeric,dia,'Pago'); end if;
end $$;
revoke all on function public.beauty_operacao(text,text,jsonb) from public,anon;
grant execute on function public.beauty_operacao(text,text,jsonb) to authenticated;
-- Toda alteração passa pela operação autorizada, inclusive cadastros.
revoke insert,update,delete on public.clientes,public.profissionais,public.servicos,public.agenda,public.fornecedores from authenticated;
revoke insert(nome,telefone,email,obs),update(nome,telefone,email,obs) on public.clientes from authenticated;
commit;
