import type {Config} from '../../types';
export const config:Config = {
  "name": "Agenda",
  "icon": "▦",
  "single": "agendamento",
  "fields": [
    [
      "cliente",
      "Cliente",
      "ref:clientes"
    ],
    [
      "profissional",
      "Profissional",
      "ref:profissionais"
    ],
    [
      "servico",
      "Serviço",
      "ref:servicos"
    ],
    [
      "data",
      "Data",
      "date"
    ],
    [
      "hora",
      "Horário",
      "time"
    ],
    [
      "duracao",
      "Duração (min)",
      "number"
    ],
    [
      "status",
      "Status",
      "select:Agendado|Confirmado|Cancelado|Bloqueado|Encaixe"
    ],
    [
      "obs",
      "Observações",
      "text"
    ]
  ]
};
