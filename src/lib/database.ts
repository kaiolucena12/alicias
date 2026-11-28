import type {Database,Module} from '../types';
import {supabase} from './supabase';
export const modules:Module[]=['agenda','clientes','profissionais','servicos','caixa','financeiro','estoque','fornecedores','compras','inventario','usuarios'];
export function empty():Database{const db=Object.fromEntries(modules.map(k=>[k,[]])) as unknown as Database;db.session={open:false,initial:0};return db;}
export async function load():Promise<Database>{const db=empty();await Promise.all(modules.map(async k=>{let start=0;for(;;){const {data,error}=await supabase.from(k).select('*').order('id').range(start,start+499);if(error)throw error;db[k].push(...(data??[]));if(!data||data.length<500)break;start+=500;}}));const {data,error}=await supabase.from('sessoes_caixa').select('*').eq('aberto',true).maybeSingle();if(error)throw error;if(data)db.session={id:data.id,open:true,initial:Number(data.inicial),openedAt:data.aberto_em};return db;}
export const ref=(db:Database,k:Module,id:unknown)=>String(db[k].find(x=>x.id===id)?.nome||'—');
export const total=(db:Database,type:string)=>db.financeiro.filter(x=>x.tipo===type&&x.status==='Pago').reduce((s,x)=>s+Number(x.valor),0);
