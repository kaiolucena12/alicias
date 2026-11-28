export type Module = 'agenda'|'clientes'|'profissionais'|'servicos'|'caixa'|'financeiro'|'estoque'|'fornecedores'|'compras'|'inventario'|'usuarios';
export type Page = Module|'dashboard';
export type Item = {id:string; [key:string]:string|number};
export type Field = [string,string,string];
export type Config = {name:string;icon:string;single:string;fields:Field[]};
export type Session = {id?:string;open:boolean;initial:number;openedAt?:string;closedAt?:string};
export type Database = Record<Module,Item[]> & {session:Session};
