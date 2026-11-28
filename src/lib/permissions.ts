import type {Page} from "../types";
export const roles:Record<string,string[]> = {
  "Administrador": [
    "*"
  ],
  "Gerente": [
    "*"
  ],
  "Recepcionista": [
    "dashboard",
    "agenda",
    "clientes",
    "servicos",
    "caixa"
  ],
  "Estoquista": [
    "dashboard",
    "estoque",
    "fornecedores",
    "compras",
    "inventario"
  ],
  "Financeiro": [
    "dashboard",
    "caixa",
    "financeiro",
    "profissionais"
  ],
  "Profissional": [
    "dashboard",
    "agenda",
    "servicos"
  ]
};
export const can=(role:string,page:Page)=>Boolean(roles[role]?.includes("*")||roles[role]?.includes(page));
