import type {Config} from '../../types';
export const config:Config = {
  "name": "Compras",
  "icon": "＋",
  "single": "compra",
  "fields": [
    [
      "produto",
      "Produto",
      "ref:estoque"
    ],
    [
      "fornecedor",
      "Fornecedor",
      "ref:fornecedores"
    ],
    [
      "quantidade",
      "Quantidade",
      "number"
    ],
    [
      "valor",
      "Valor total (R$)",
      "number"
    ],
    [
      "data",
      "Data",
      "date"
    ],
    [
      "status",
      "Status",
      "select:Pendente|Recebido"
    ]
  ]
};
