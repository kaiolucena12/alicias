-- Execute DEPOIS de criar as cinco contas em Authentication > Users.
insert into public.usuarios (id,username,nome,perfil)
select a.id, v.username,v.nome,v.perfil
from (values
 ('admin.alicia','Administração','Administrador'),
 ('gerencia.alicia','Gerência','Gerente'),
 ('recepcao.alicia','Recepção','Recepcionista'),
 ('estoque.alicia','Estoque','Estoquista'),
 ('financeiro.alicia','Financeiro','Financeiro')
) as v(username,nome,perfil)
join auth.users a on lower(a.email)=v.username || '@auth.alicia.invalid'
on conflict(id) do nothing;
select username,nome,perfil,status from public.usuarios order by username;
