import type {Config} from '../../types';
export const config:Config = {
  "name": "Serviços",
  "icon": "✧",
  "single": "serviço",
  "fields": [
    [
      "nome",
      "Nome",
      "text"
    ],
    [
      "categoria",
      "Categoria",
      "select:Maquiagem|Cabelos|Unhas|Noivas|Estética|Wellness|Outros"
    ],
    [
      "preco",
      "Preço (R$)",
      "number"
    ],
    [
      "custo",
      "Custo (R$)",
      "number"
    ],
    [
      "duracao",
      "Duração (min)",
      "number"
    ]
  ]
};
