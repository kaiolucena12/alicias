import type {Config} from '../../types';
export const config:Config = {
  "name": "Financeiro",
  "icon": "↗",
  "single": "lançamento",
  "fields": [
    [
      "tipo",
      "Tipo",
      "select:Receita|Despesa"
    ],
    [
      "descricao",
      "Descrição",
      "text"
    ],
    [
      "categoria",
      "Categoria",
      "text"
    ],
    [
      "valor",
      "Valor (R$)",
      "number"
    ],
    [
      "data",
      "Data",
      "date"
    ],
    [
      "status",
      "Situação",
      "select:Pago|Pendente"
    ]
  ]
};
