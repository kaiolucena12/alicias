import type {Config} from '../../types';
export const config:Config = {
  "name": "Estoque",
  "icon": "▣",
  "single": "produto",
  "fields": [
    [
      "nome",
      "Produto",
      "text"
    ],
    [
      "categoria",
      "Categoria",
      "text"
    ],
    [
      "quantidade",
      "Quantidade",
      "number"
    ],
    [
      "minimo",
      "Estoque mínimo",
      "number"
    ],
    [
      "custo",
      "Custo unitário (R$)",
      "number"
    ],
    [
      "preco",
      "Preço de venda (R$)",
      "number"
    ],
    [
      "fornecedor",
      "Fornecedor",
      "ref:fornecedores"
    ]
  ]
};
