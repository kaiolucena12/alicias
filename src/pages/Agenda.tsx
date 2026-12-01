import { useState, useMemo } from 'react';

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Filter,
  X,
  Clock,
  Pencil,
  Trash2,
  Download,
  UserRound
} from 'lucide-react';

import { useStore } from '../lib/store';
import { ref } from '../lib/database';
import { date, uid } from '../lib/format';
import { config } from '../config/modules/Agenda';
import type { Item, Module } from '../types';

const weekdays = [
  'Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'
];

function dayKey(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')
  ].join('-');
}

function parseDay(value: string) {
  const [year, month, day] = value.split('-').map(Number);

  return new Date(year, month - 1, day);
}

export default function Agenda() {

  const {
    db,
    act,
    role,
    busy,
    clientFilter,
    setClientFilter
  } = useStore();

  const today = date();

  const [month, setMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [selectedDay, setSelectedDay] = useState(today);

  const [query, setQuery] = useState('');
  const [professionalFilter, setProfessionalFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showFilters, setShowFilters] = useState(false);

  const [allDates, setAllDates] = useState(Boolean(clientFilter));

  const [form, setForm] = useState<Item | null>(null);

  const writable = [
    'Administrador',
    'Gerente',
    'Recepcionista'
  ].includes(role);

  // FILTROS

  const filtered = useMemo(() => {

    return db.agenda.filter(item => {

      const client = ref(db, 'clientes', item.cliente);
      const professional = ref(db, 'profissionais', item.profissional);
      const service = ref(db, 'servicos', item.servico);

      const text = [
        client,
        professional,
        service,
        item.obs,
        item.status
      ].join(' ').toLowerCase();

      return (
        (!query || text.includes(query.toLowerCase())) &&
        (!clientFilter || String(item.cliente) === clientFilter) &&
        (!professionalFilter || String(item.profissional) === professionalFilter) &&
        (!serviceFilter || String(item.servico) === serviceFilter) &&
        (!statusFilter || String(item.status) === statusFilter)
      );

    });

  }, [
    db,
    query,
    clientFilter,
    professionalFilter,
    serviceFilter,
    statusFilter
  ]);

  // CONTAGEM DE AGENDAMENTOS POR DIA

  const counts = useMemo(() => {

    const result: Record<string, number> = {};

    filtered.forEach(item => {

      const key = String(item.data);

      result[key] = (result[key] || 0) + 1;

    });

    return result;

  }, [filtered]);

  // CRIAÇÃO DAS CÉLULAS DO CALENDÁRIO

  const cells = useMemo(() => {

    const year = month.getFullYear();
    const currentMonth = month.getMonth();

    const firstDay = new Date(year, currentMonth, 1);

    const offset = firstDay.getDay();

    return Array.from({ length: 42 }, (_, index) => {

      const current = new Date(
        year,
        currentMonth,
        index - offset + 1
      );

      return {
        date: current,
        inMonth: current.getMonth() === currentMonth
      };

    });

  }, [month]);

  // AGENDAMENTOS DO DIA SELECIONADO

  const rows = useMemo(() => {

    return filtered
      .filter(item =>
        allDates || String(item.data) === selectedDay
      )
      .sort((a, b) =>
        `${a.data} ${a.hora}`.localeCompare(
          `${b.data} ${b.hora}`
        )
      );

  }, [filtered, selectedDay, allDates]);

  const hasFilters = Boolean(
    query ||
    clientFilter ||
    professionalFilter ||
    serviceFilter ||
    statusFilter
  );

  // NAVEGAÇÃO DO CALENDÁRIO

  function navigate(direction: number) {

    setMonth(previous =>
      new Date(
        previous.getFullYear(),
        previous.getMonth() + direction,
        1
      )
    );

  }

  function selectDay(day: Date) {

    setSelectedDay(dayKey(day));

    setMonth(
      new Date(day.getFullYear(), day.getMonth(), 1)
    );

    setAllDates(false);

  }

  function clearFilters() {

    setQuery('');
    setClientFilter('');
    setProfessionalFilter('');
    setServiceFilter('');
    setStatusFilter('');

  }

  // ABRIR FORMULÁRIO

  function open(item?: Item) {

    if (item) {

      setForm({ ...item });
      return;

    }

    setForm({
      id: uid(),
      cliente: clientFilter || '',
      profissional: professionalFilter || '',
      servico: serviceFilter || '',
      data: selectedDay,
      hora: '09:00',
      duracao: Number(
        db.servicos.find(s => s.id === serviceFilter)?.duracao || 30
      ),
      status: 'Agendado',
      obs: ''
    });

  }

  // EXPORTAÇÃO CSV

  function exportCsv() {

    const escape = (value: unknown) =>
      '"' + String(value ?? '').replaceAll('"', '""') + '"';

    const lines = [

      config.fields.map(field =>
        escape(field[1])
      ).join(';'),

      ...rows.map(item =>
        config.fields.map(([key, , type]) => {

          const value = type.startsWith('ref:')
            ? ref(db, type.slice(4) as Module, item[key])
            : item[key];

          return escape(value);

        }).join(';')
      )

    ];

    const blob = new Blob(
      ['\ufeff' + lines.join('\n')],
      { type: 'text/csv;charset=utf-8' }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = 'agenda-alicia.csv';
    link.click();

    URL.revokeObjectURL(url);

  }

  // ALTERAR STATUS DO ATENDIMENTO

  async function advance(item: Item) {

    const payment = item.status === 'Em atendimento'
      ? prompt(
          'Pagamento: Dinheiro, Pix, Cartão ou Outro',
          'Pix'
        )
      : '';

    if (payment === null) return;

    await act('avancar', 'agenda', {
      id: item.id,
      pagamento: payment
    });

  }

  function statusClass(status: string) {

    if (status === 'Cancelado') return 'tag bad';

    if (['Confirmado', 'Concluído'].includes(status)) {
      return 'tag ok';
    }

    return 'tag';

  }

  return (

    <div className="space-y-6">

      {/* CABEÇALHO */}

      <div className="flex flex-wrap items-end justify-between gap-4">

        <div>

          <p className="eyebrow">Gestão / Agenda</p>

          <h1>Agenda</h1>

          <p className="text-muted mt-2">
            Organize seus horários e acompanhe os atendimentos.
          </p>

        </div>

        <div className="flex flex-wrap gap-2">

          <button
            className="secondary"
            onClick={exportCsv}
          >
            <Download size={16} />
            Exportar
          </button>

          {writable && (

            <button
              className="primary"
              disabled={busy}
              onClick={() => open()}
            >
              <Plus size={18} />
              Novo agendamento
            </button>

          )}

        </div>

      </div>

      {/* INDICADORES */}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">

        <div className="panel">

          <p className="eyebrow">
            Agendamentos
          </p>

          <p className="font-serif text-3xl mt-3">
            {rows.length}
          </p>

        </div>

        <div className="panel">

          <p className="eyebrow">
            Confirmados
          </p>

          <p className="font-serif text-3xl mt-3 text-emerald-700">
            {rows.filter(x => x.status === 'Confirmado').length}
          </p>

        </div>

        <div className="panel">

          <p className="eyebrow">
            Em atendimento
          </p>

          <p className="font-serif text-3xl mt-3 text-gold">
            {rows.filter(x => x.status === 'Em atendimento').length}
          </p>

        </div>

        <div className="panel">

          <p className="eyebrow">
            Concluídos
          </p>

          <p className="font-serif text-3xl mt-3">
            {rows.filter(x => x.status === 'Concluído').length}
          </p>

        </div>

      </div>

      {/* PESQUISA E FILTROS */}

      <section className="panel space-y-4">

        <div className="flex flex-wrap gap-3">

          <div className="relative flex-1 min-w-[180px]">

            <Search
              size={17}
              className="absolute left-3 top-3 text-muted"
            />

            <input
              className="w-full pl-10"
              placeholder="Buscar cliente, profissional ou serviço..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />

          </div>

          <button
            className="secondary"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={16} />
            Filtros
          </button>

          {hasFilters && (

            <button
              className="secondary"
              onClick={clearFilters}
            >
              <X size={16} />
              Limpar
            </button>

          )}

        </div>

        {showFilters && (

          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">

            <label className="flex flex-col gap-2 text-sm text-muted">

              Cliente

              <select
                value={clientFilter}
                onChange={e =>
                  setClientFilter(e.target.value)
                }
              >

                <option value="">Todos os clientes</option>

                {db.clientes.map(client => (

                  <option key={client.id} value={client.id}>
                    {client.nome}
                  </option>

                ))}

              </select>

            </label>

            <label className="flex flex-col gap-2 text-sm text-muted">

              Profissional

              <select
                value={professionalFilter}
                onChange={e =>
                  setProfessionalFilter(e.target.value)
                }
              >

                <option value="">Todos os profissionais</option>

                {db.profissionais.map(professional => (

                  <option
                    key={professional.id}
                    value={professional.id}
                  >
                    {professional.nome}
                  </option>

                ))}

              </select>

            </label>

            <label className="flex flex-col gap-2 text-sm text-muted">

              Serviço

              <select
                value={serviceFilter}
                onChange={e =>
                  setServiceFilter(e.target.value)
                }
              >

                <option value="">Todos os serviços</option>

                {db.servicos.map(service => (

                  <option
                    key={service.id}
                    value={service.id}
                  >
                    {service.nome}
                  </option>

                ))}

              </select>

            </label>

            <label className="flex flex-col gap-2 text-sm text-muted">

              Status

              <select
                value={statusFilter}
                onChange={e =>
                  setStatusFilter(e.target.value)
                }
              >

                <option value="">Todos os status</option>

                {[
                  'Agendado',
                  'Confirmado',
                  'Em atendimento',
                  'Concluído',
                  'Cancelado',
                  'Bloqueado',
                  'Encaixe'
                ].map(status => (

                  <option key={status} value={status}>
                    {status}
                  </option>

                ))}

              </select>

            </label>

          </div>

        )}

        {clientFilter && (

          <div className="flex flex-wrap gap-2">

            <span className="tag">
              Cliente: {ref(db, 'clientes', clientFilter)}
            </span>

            <button
              className="iconbtn"
              title="Remover filtro de cliente"
              onClick={() => setClientFilter('')}
            >
              <X size={14} />
            </button>

          </div>

        )}

      </section>

      {/* CALENDÁRIO E ATENDIMENTOS */}

      <div className="grid gap-5 items-start xl:grid-cols-[340px_minmax(0,1fr)]">

        {/* CALENDÁRIO LATERAL */}

        <section className="panel min-w-0">

          <div className="flex items-center justify-between gap-2 mb-6">

            <button
              className="iconbtn"
              aria-label="Mês anterior"
              onClick={() => navigate(-1)}
            >
              <ChevronLeft size={20} />
            </button>

            <h2 className="capitalize text-center text-xl">

              {month.toLocaleDateString('pt-BR', {
                month: 'long',
                year: 'numeric'
              })}

            </h2>

            <button
              className="iconbtn"
              aria-label="Próximo mês"
              onClick={() => navigate(1)}
            >
              <ChevronRight size={20} />
            </button>

          </div>

          {/* DIAS DA SEMANA */}

          <div className="grid grid-cols-7 gap-1 mb-3">

            {weekdays.map(day => (

              <span
                key={day}
                className="text-center text-[11px] font-medium text-muted"
              >
                {day}
              </span>

            ))}

          </div>

          {/* DIAS DO CALENDÁRIO */}

          <div className="grid grid-cols-7 gap-1">

            {cells.map(cell => {

              const key = dayKey(cell.date);

              const selected =
                !allDates && key === selectedDay;

              const isToday = key === today;

              const count = counts[key] || 0;

              return (

                <button
                  key={key}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${cell.date.toLocaleDateString('pt-BR')}: ${count} registros`}
                  title={`${count} agendamento(s)`}
                  onClick={() => selectDay(cell.date)}
                  className={`
                    relative min-h-[54px]
                    flex flex-col items-center justify-center
                    rounded-lg transition-all duration-150
                    border text-sm
                    ${selected
                      ? 'bg-gold text-white border-gold shadow-sm'
                      : 'border-transparent hover:bg-champagne'
                    }
                    ${!cell.inMonth && !selected
                      ? 'opacity-30'
                      : ''
                    }
                    ${isToday && !selected
                      ? '!border-gold font-semibold'
                      : ''
                    }
                  `}
                >

                  <span>{cell.date.getDate()}</span>

                  {count > 0 && (

                    <span
                      className={`
                        text-[10px] font-semibold
                        rounded-full px-1.5 mt-1
                        ${selected
                          ? 'bg-white/20 text-white'
                          : 'bg-champagne text-gold'
                        }
                      `}
                    >
                      {count}
                    </span>

                  )}

                </button>

              );

            })}

          </div>

          {/* LEGENDA */}

          <div className="border-t border-line mt-5 pt-5 space-y-3">

            <div className="flex items-center gap-2 text-xs text-muted">

              <span className="w-3 h-3 rounded bg-gold" />

              Dia selecionado

            </div>

            <div className="flex items-center gap-2 text-xs text-muted">

              <span className="w-3 h-3 rounded border border-gold" />

              Dia atual

            </div>

            <div className="flex items-center gap-2 text-xs text-muted">

              <span className="bg-champagne text-gold px-2 py-0.5 rounded font-medium">
                3
              </span>

              Total de agendamentos

            </div>

          </div>

          <div className="flex gap-2 mt-5">

            <button
              className="primary flex-1"
              onClick={() => selectDay(new Date())}
            >
              Hoje
            </button>

            <button
              className="secondary flex-1"
              onClick={() => setAllDates(true)}
            >
              Todas as datas
            </button>

          </div>

          {hasFilters && (

            <p className="text-xs text-muted mt-4">
              O calendário está exibindo os resultados dos filtros selecionados.
            </p>

          )}

        </section>

        {/* PAINEL DE ATENDIMENTOS */}

        <section className="panel min-w-0">

          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">

            <div>

              <p className="eyebrow">
                Atendimentos
              </p>

              <h2 className="capitalize mt-2">

                {allDates
                  ? 'Todos os agendamentos'
                  : parseDay(selectedDay).toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long'
                    })
                }

              </h2>

              <p className="text-sm text-muted mt-2">
                {rows.length} agendamento(s) encontrado(s)
              </p>

            </div>

            {writable && (

              <button
                className="secondary"
                disabled={busy}
                onClick={() => open()}
              >
                <Plus size={17} />
                Agendar
              </button>

            )}

          </div>

          {/* LISTA DE AGENDAMENTOS */}

          <div className="space-y-3">

            {rows.map(item => {

              const status = String(item.status);

              const finished = [
                'Concluído',
                'Em atendimento'
              ].includes(status);

              const canAdvance = ![
                'Concluído',
                'Cancelado',
                'Bloqueado'
              ].includes(status);

              return (

                <article
                  key={item.id}
                  className="rounded-xl border border-line p-4 hover:bg-ivory/50 transition-colors"
                >

                  <div className="flex flex-wrap items-start gap-4">

                    {/* HORÁRIO */}

                    <div className="rounded-lg bg-champagne min-w-[68px] px-3 py-3 text-center">

                      <Clock
                        size={15}
                        className="mx-auto text-gold mb-1"
                      />

                      <p className="font-serif text-xl text-gold">
                        {String(item.hora).slice(0, 5)}
                      </p>

                      <p className="text-[10px] text-muted">
                        {item.duracao} min
                      </p>

                    </div>

                    {/* INFORMAÇÕES DO CLIENTE */}

                    <div className="flex-1 min-w-[120px]">

                      {allDates && (

                        <p className="text-xs text-muted mb-1">

                          {parseDay(String(item.data))
                            .toLocaleDateString('pt-BR')}

                        </p>

                      )}

                      <p className="font-semibold">

                        {status === 'Bloqueado'
                          ? 'Horário bloqueado'
                          : ref(db, 'clientes', item.cliente)
                        }

                      </p>

                      <p className="text-sm text-muted mt-1">
                        {ref(db, 'servicos', item.servico)}
                      </p>

                      <div className="flex items-center gap-1.5 text-sm text-muted mt-2">

                        <UserRound size={14} />

                        {ref(db, 'profissionais', item.profissional)}

                      </div>

                      {Boolean(item.obs) && (

                        <p className="text-xs text-muted mt-2">
                          {item.obs}
                        </p>

                      )}

                    </div>

                    {/* STATUS */}

                    <span className={statusClass(status)}>
                      {status}
                    </span>

                  </div>

                  {/* AÇÕES */}

                  {writable && (

                    <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-line">

                      {canAdvance && (

                        <>

                          <button
                            className="primary"
                            disabled={busy}
                            onClick={() => void advance(item)}
                          >

                            {status === 'Em atendimento'
                              ? 'Finalizar'
                              : 'Atender'
                            }

                          </button>

                          <button
                            className="secondary"
                            disabled={busy}
                            onClick={() => {

                              if (confirm('Cancelar agendamento?')) {

                                void act(
                                  'cancelar',
                                  'agenda',
                                  { id: item.id }
                                );

                              }

                            }}
                          >
                            Cancelar
                          </button>

                        </>

                      )}

                      <div className="flex-1" />

                      <button
                        className="iconbtn"
                        title="Editar"
                        disabled={busy || finished}
                        onClick={() => open(item)}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="iconbtn"
                        title="Excluir"
                        disabled={busy || finished}
                        onClick={() => {

                          if (confirm('Excluir agendamento?')) {

                            void act(
                              'excluir',
                              'agenda',
                              { id: item.id }
                            );

                          }

                        }}
                      >
                        <Trash2 size={16} />
                      </button>

                    </div>

                  )}

                </article>

              );

            })}

            {/* ESTADO VAZIO */}

            {!rows.length && (

              <div className="py-16 text-center">

                <div className="mx-auto w-16 h-16 rounded-full bg-champagne flex items-center justify-center mb-4">

                  <CalendarDays
                    size={28}
                    className="text-gold"
                  />

                </div>

                <h2 className="text-xl">
                  Nenhum agendamento
                </h2>

                <p className="text-sm text-muted mt-2">
                  Não existem atendimentos para a seleção atual.
                </p>

                {writable && (

                  <button
                    className="primary mt-5"
                    disabled={busy}
                    onClick={() => open()}
                  >
                    <Plus size={17} />
                    Novo agendamento
                  </button>

                )}

              </div>

            )}

          </div>

        </section>

      </div>

      {/* MODAL DE AGENDAMENTO */}

      {form && (

        <div
          className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-4"
          onClick={() => setForm(null)}
        >

          <form
            className="panel w-full max-w-xl max-h-[90vh] overflow-auto shadow-xl"
            onClick={e => e.stopPropagation()}
            onSubmit={async e => {

              e.preventDefault();

              const saved = await act(
                'salvar',
                'agenda',
                form
              );

              if (saved) {

                selectDay(parseDay(String(form.data)));

                setForm(null);

              }

            }}
          >

            <div className="flex justify-between items-center mb-6">

              <div>

                <p className="eyebrow">
                  Alicia’s Makeup
                </p>

                <h2 className="mt-2">

                  {db.agenda.some(x => x.id === form.id)
                    ? 'Editar agendamento'
                    : 'Novo agendamento'
                  }

                </h2>

              </div>

              <button
                type="button"
                className="iconbtn"
                onClick={() => setForm(null)}
              >
                <X size={20} />
              </button>

            </div>

            <div className="grid sm:grid-cols-2 gap-4">

              {config.fields.map(([key, label, type]) => {

                const options = type.startsWith('ref:')
                  ? db[type.slice(4) as Module].map(item => [
                      item.id,
                      String(item.nome)
                    ])
                  : type.startsWith('select:')
                    ? type.slice(7).split('|').map(value => [
                        value,
                        value
                      ])
                    : null;

                function change(value: string) {

                  setForm(previous => {

                    if (!previous) return previous;

                    const next = {
                      ...previous,
                      [key]: type === 'number'
                        ? Number(value)
                        : value
                    };

                    if (key === 'servico') {

                      const service = db.servicos.find(
                        item => item.id === value
                      );

                      if (service) {

                        next.duracao = service.duracao;

                      }

                    }

                    return next;

                  });

                }

                return (

                  <label
                    key={key}
                    className="flex flex-col gap-2 text-sm text-muted"
                  >

                    {label}

                    {options ? (

                      <select
                        value={form[key] ?? ''}
                        onChange={e => change(e.target.value)}
                      >

                        <option value="">
                          Selecione
                        </option>

                        {options.map(([value, name]) => (

                          <option key={value} value={value}>
                            {name}
                          </option>

                        ))}

                      </select>

                    ) : (

                      <input
                        type={type}
                        min={type === 'number' ? 0 : undefined}
                        step={type === 'number' ? 'any' : undefined}
                        required={['data', 'hora'].includes(key)}
                        value={form[key] ?? ''}
                        onChange={e => change(e.target.value)}
                      />

                    )}

                  </label>

                );

              })}

            </div>

            <div className="flex justify-end gap-2 mt-6">

              <button
                type="button"
                className="secondary"
                onClick={() => setForm(null)}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="primary"
                disabled={busy}
              >
                {busy ? 'Salvando...' : 'Salvar agendamento'}
              </button>

            </div>

          </form>

        </div>

      )}

    </div>

  );

}