import type {Config} from '../../types';
export const config:Config = {
  "name": "Usuários e perfis",
  "icon": "⚙",
  "single": "usuário",
  "fields": [
    [
      "nome",
      "Nome",
      "text"
    ],
    [
      "username",
      "Usuário",
      "text"
    ],
    [
      "perfil",
      "Perfil",
      "select:Administrador|Gerente|Recepcionista|Estoquista|Financeiro|Profissional"
    ],
    [
      "status",
      "Status",
      "select:Ativo|Inativo"
    ]
  ]
};
