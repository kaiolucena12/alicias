import type {Config} from '../../types';
export const config:Config = {
  "name": "Inventário",
  "icon": "☷",
  "single": "contagem",
  "fields": [
    [
      "produto",
      "Produto",
      "ref:estoque"
    ],
    [
      "quantidade",
      "Quantidade contada",
      "number"
    ],
    [
      "data",
      "Data",
      "date"
    ],
    [
      "obs",
      "Observações",
      "text"
    ]
  ]
};
