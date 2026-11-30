import { useStore } from '../lib/store';
import { date, money } from '../lib/format';
import { ref, total } from '../lib/database';
import { Metric } from '../components/ModulePage';
import { can } from '../lib/permissions';
import { ArrowUpRight, CalendarDays } from 'lucide-react';

export default function Dashboard() {
  const { db, go, role } = useStore();

  const today = db.agenda.filter(
    x => x.data === date()
  );

  const low = db.estoque.filter(
    x => Number(x.quantidade) <= Number(x.minimo)
  );

  const proximosAtendimentos = today
    .filter(
      x => !['Cancelado', 'Concluído', 'Bloqueado']
        .includes(String(x.status))
    )
    .sort(
      (a, b) => String(a.hora).localeCompare(String(b.hora))
    );

  return (
    <div className="space-y-6">

      {/* BANNER DE BOAS-VINDAS */}

      <div className="hero relative overflow-hidden">

        <div className="relative z-10 md:pr-[300px]">

          <p className="eyebrow">
            Alicia’s Makeup · Beauty & Wellness
          </p>

          <h1 className="mt-3">
            Bem-vinda à Alicia’s.
          </h1>

          <p className="mt-3 text-muted">
            Excelência em cada detalhe da sua operação.
          </p>

          {can(role, 'agenda') && (
            <button
              className="primary mt-6"
              onClick={() => go('agenda')}
            >
              <CalendarDays size={17} />

              Ver agenda de hoje

              <ArrowUpRight size={16} />
            </button>
          )}

        </div>

        {/* LOGO DA ALICIA'S MAKEUP */}

        <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden md:flex items-center justify-center pointer-events-none select-none">

          <img
            src="/images/alicia.png"
            alt="Alicia's Makeup"
            className="w-[260px] h-auto max-h-[190px] object-contain"
            draggable={false}
          />

        </div>

      </div>

      {/* INDICADORES DO DASHBOARD */}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">

        {can(role, 'agenda') && (
          <>
            <Metric
              label="Agenda de hoje"
              value={today.length}
            />

            <Metric
              label="Concluídos"
              value={
                today.filter(
                  x => x.status === 'Concluído'
                ).length
              }
            />
          </>
        )}

        {can(role, 'financeiro') && (
          <Metric
            label="Receitas recebidas"
            value={money(total(db, 'Receita'))}
          />
        )}

        {can(role, 'estoque') && (
          <Metric
            label="Alertas de estoque"
            value={low.length}
          />
        )}

      </div>

      {/* PAINÉIS OPERACIONAIS */}

      <div className="grid xl:grid-cols-2 gap-5">

        {/* PRÓXIMOS ATENDIMENTOS */}

        {can(role, 'agenda') && (
          <div className="panel">

            <h2 className="mb-5">
              Próximos atendimentos
            </h2>

            {proximosAtendimentos.map(x => (
              <div
                key={x.id}
                className="flex gap-4 items-center py-4 border-b border-line"
              >

                <span className="font-serif text-xl text-gold">
                  {x.hora}
                </span>

                <div className="flex-1">

                  <p className="font-medium">
                    {ref(db, 'clientes', x.cliente)}
                  </p>

                  <p className="text-muted text-sm">
                    {ref(db, 'servicos', x.servico)}
                    {' · '}
                    {ref(db, 'profissionais', x.profissional)}
                  </p>

                </div>

                <span className="tag">
                  {x.status}
                </span>

              </div>
            ))}

            {!proximosAtendimentos.length && (
              <p className="text-muted">
                Nenhum atendimento pendente hoje.
              </p>
            )}

          </div>
        )}

        {/* ALERTAS DE ESTOQUE */}

        {can(role, 'estoque') && (
          <div className="panel">

            <h2 className="mb-5">
              Atenção ao estoque
            </h2>

            {low.map(x => (
              <div
                key={x.id}
                className="flex justify-between border-b border-line py-4"
              >

                <span>
                  {x.nome}
                </span>

                <span className="tag bad">
                  {x.quantidade} restantes
                </span>

              </div>
            ))}

            {!low.length && (
              <p className="text-muted">
                Estoque em dia.
              </p>
            )}

          </div>
        )}

      </div>

    </div>
  );
}