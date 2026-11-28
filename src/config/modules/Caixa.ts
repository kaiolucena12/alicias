import type {Config} from '../../types';
export const config:Config = {
  "name": "Caixa",
  "icon": "▤",
  "single": "movimentação",
  "fields": [
    [
      "tipo",
      "Tipo",
      "select:Suprimento|Sangria|Venda"
    ],
    [
      "descricao",
      "Descrição",
      "text"
    ],
    [
      "valor",
      "Valor (R$)",
      "number"
    ],
    [
      "pagamento",
      "Pagamento",
      "select:Dinheiro|Pix|Cartão|Outro"
    ],
    [
      "data",
      "Data",
      "date"
    ]
  ]
};
