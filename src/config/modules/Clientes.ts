import type {Config} from '../../types';
export const config:Config = {
  "name": "Clientes",
  "icon": "♙",
  "single": "cliente",
  "fields": [
    [
      "nome",
      "Nome",
      "text"
    ],
    [
      "telefone",
      "Telefone",
      "tel"
    ],
    [
      "email",
      "E-mail",
      "email"
    ],
    [
      "credito",
      "Crédito (R$)",
      "number"
    ],
    [
      "debito",
      "Débito (R$)",
      "number"
    ],
    [
      "obs",
      "Preferências e observações",
      "text"
    ]
  ]
};
