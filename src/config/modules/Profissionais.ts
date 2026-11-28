import type {Config} from '../../types';
export const config:Config = {
  "name": "Profissionais",
  "icon": "♧",
  "single": "profissional",
  "fields": [
    [
      "nome",
      "Nome",
      "text"
    ],
    [
      "especialidade",
      "Especialidade",
      "text"
    ],
    [
      "telefone",
      "Telefone",
      "tel"
    ],
    [
      "comissao",
      "Comissão (%)",
      "number"
    ],
    [
      "inicio",
      "Início do expediente",
      "time"
    ],
    [
      "fim",
      "Fim do expediente",
      "time"
    ],
    [
      "dias",
      "Dias disponíveis",
      "text"
    ],
    [
      "status",
      "Status",
      "select:Ativo|Inativo"
    ]
  ]
};
