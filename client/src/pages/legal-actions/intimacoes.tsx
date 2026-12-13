import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { Eye, FilePlus2, Link2, Loader2, RefreshCw, Undo2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DataListing, Column, LISTING_PAGE_SIZE } from '@/components/listing/DataListing';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useNovidades } from '@/hooks/useNovidades';
import { temPermissao } from '@/lib/rbac';
import {
  Intimacao,
  IntimacaoService,
  SituacaoIntimacao,
  numeroDaIntimacao,
} from '@/services/intimacao.service';
import { formatarDataPublicacao } from './publicacao-leitura';

const FILTROS_SITUACAO: { value: SituacaoIntimacao; label: string }[] = [
  { value: 'a_vincular', label: 'A vincular' },
  { value: 'vinculadas', label: 'Vinculadas' },
  { value: 'descartadas', label: 'Descartadas' },
  { value: 'todas', label: 'Todas' },
];

export function textoPrazoIntimacao(item: Intimacao): string {
  if (item.prazo_status === 'aberto' && item.data_vencimento) {
    const vencimento = formatarDataPublicacao(item.data_vencimento);
    return item.dias_prazo != null ? `${item.dias_prazo} dias, vence em ${vencimento}` : `Vence em ${vencimento}`;
  }
  if (item.prazo_status === 'conferir') return 'Confira o prazo no texto';
  return 'Sem prazo';
}

function situacaoDa(item: Intimacao): string {
  if (item.descartada_em) return 'Descartada';
  if (item.legal_action_id) return 'Vinculada';
  return 'A vincular';
}

interface Acoes {
  podeEditar: boolean;
  ocupadoId: number | null;
  onLer: (item: Intimacao) => void;
  onVincular: (item: Intimacao) => void;
  onCadastrar: (item: Intimacao) => void;
  onAbrir: (legalActionId: number) => void;
  onDescartar: (item: Intimacao) => void;
  onRestaurar: (item: Intimacao) => void;
}

function BotaoIcone({
  titulo,
  ocupado,
  onClick,
  children,
}: {
  titulo: string;
  ocupado?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      title={titulo}
      disabled={ocupado}
      onClick={onClick}
      className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary"
    >
      {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : children}
    </Button>
  );
}

function colunas(acoes: Acoes): Column<Intimacao>[] {
  return [
    {
      id: 'processo',
      header: 'Processo',
      sortValue: (row) => row.numero_processo,
      exportValue: (row) => numeroDaIntimacao(row),
      cell: (row) => (
        <div className="min-w-[170px]">
          <p className="font-mono text-foreground">{numeroDaIntimacao(row)}</p>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
            {[row.sigla_tribunal, row.nome_orgao].filter(Boolean).join(' · ') || '—'}
          </p>
        </div>
      ),
    },
    {
      id: 'texto',
      header: 'Intimação',
      className: 'max-w-xl',
      sortValue: (row) => row.texto,
      exportValue: (row) => row.texto,
      cell: (row) => (
        <button type="button" onClick={() => acoes.onLer(row)} className="max-w-xl text-left hover:underline">
          <span className="text-xs font-medium text-muted-foreground">
            {[row.tipo_comunicacao, row.tipo_documento].filter(Boolean).join(' – ')}
          </span>
          <span className="line-clamp-2 text-foreground">{row.texto}</span>
        </button>
      ),
    },
    {
      id: 'data',
      header: 'Disponibilizada',
      className: 'whitespace-nowrap',
      sortValue: (row) => row.data_disponibilizacao,
      exportValue: (row) => formatarDataPublicacao(row.data_disponibilizacao),
      cell: (row) => formatarDataPublicacao(row.data_disponibilizacao),
    },
    {
      id: 'prazo',
      header: 'Prazo',
      sortValue: (row) => row.data_vencimento || '',
      exportValue: (row) => textoPrazoIntimacao(row),
      cell: (row) => <span className="whitespace-nowrap">{textoPrazoIntimacao(row)}</span>,
    },
    {
      id: 'situacao',
      header: 'Situação',
      sortValue: (row) => situacaoDa(row),
      exportValue: (row) => situacaoDa(row),
      cell: (row) => (
        <span className="inline-flex items-center whitespace-nowrap rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-800 dark:bg-neutral-800 dark:text-neutral-400">
          {situacaoDa(row)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Ações',
      sortable: false,
      hideable: false,
      headerClassName: 'text-right',
      className: 'text-right',
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <BotaoIcone titulo="Ler" onClick={() => acoes.onLer(row)}>
            <Eye className="h-4 w-4" />
          </BotaoIcone>
          {row.legal_action_id ? (
            <BotaoIcone titulo="Abrir processo" onClick={() => acoes.onAbrir(row.legal_action_id as number)}>
              <Link2 className="h-4 w-4" />
            </BotaoIcone>
          ) : (
            acoes.podeEditar &&
            !row.descartada_em && (
              <>
                <BotaoIcone
                  titulo="Vincular ao processo já cadastrado"
                  ocupado={acoes.ocupadoId === row.id}
                  onClick={() => acoes.onVincular(row)}
                >
                  <Link2 className="h-4 w-4" />
                </BotaoIcone>
                <BotaoIcone titulo="Cadastrar o processo" onClick={() => acoes.onCadastrar(row)}>
                  <FilePlus2 className="h-4 w-4" />
                </BotaoIcone>
              </>
            )
          )}
          {acoes.podeEditar && !row.legal_action_id && (
            row.descartada_em ? (
              <BotaoIcone titulo="Desfazer o descarte" onClick={() => acoes.onRestaurar(row)}>
                <Undo2 className="h-4 w-4" />
              </BotaoIcone>
            ) : (
              <BotaoIcone titulo="Descartar" onClick={() => acoes.onDescartar(row)}>
                <X className="h-4 w-4" />
              </BotaoIcone>
            )
          )}
        </div>
      ),
    },
  ];
}

export default function IntimacoesPage() {
  const [, setLocation] = useLocation();
  const podeEditar = temPermissao('processos', 'editar');
  const podeCriar = temPermissao('processos', 'criar');
  const [situacao, setSituacao] = useState<SituacaoIntimacao>('a_vincular');
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [itens, setItens] = useState<Intimacao[]>([]);
  const [total, setTotal] = useState(0);
  const [aVincular, setAVincular] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [buscandoDjen, setBuscandoDjen] = useState(false);
  const [ocupadoId, setOcupadoId] = useState<number | null>(null);
  const [leitura, setLeitura] = useState<Intimacao | null>(null);
  const pedido = useRef(0);
  const buscaDebounced = useDebouncedValue(busca, 300);

  const carregar = useCallback(async () => {
    const atual = ++pedido.current;
    try {
      setCarregando(true);
      const dados = await IntimacaoService.listar(
        situacao,
        (pagina - 1) * LISTING_PAGE_SIZE,
        LISTING_PAGE_SIZE,
        buscaDebounced || undefined,
      );
      if (atual !== pedido.current) return;
      setItens(dados.intimacoes);
      setTotal(dados.total);
      setAVincular(dados.a_vincular);
    } catch (err) {
      if (atual !== pedido.current) return;
      setItens([]);
      setTotal(0);
      toast.error(err instanceof Error ? err.message : 'Erro ao carregar as intimações');
    } finally {
      if (atual === pedido.current) setCarregando(false);
    }
  }, [situacao, pagina, buscaDebounced]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useNovidades(carregar);

  const executar = async (item: Intimacao, acao: () => Promise<Intimacao>, sucesso: string) => {
    setOcupadoId(item.id);
    try {
      const atualizado = await acao();
      toast.success(sucesso);
      setLeitura((atual) => (atual?.id === item.id ? atualizado : atual));
      await carregar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível concluir');
    } finally {
      setOcupadoId(null);
    }
  };

  const buscarAgora = async () => {
    setBuscandoDjen(true);
    try {
      const { novas, oabs } = await IntimacaoService.buscarAgora();
      toast.success(novas ? `${novas} intimações novas.` : 'Nenhuma intimação nova.');
      if (oabs === 0) {
        toast.info('Buscamos pelos seus processos. Cadastre sua OAB no perfil para receber também as de processos fora do Nomos.');
      }
      await carregar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao buscar as intimações');
    } finally {
      setBuscandoDjen(false);
    }
  };

  const acoes: Acoes = {
    podeEditar,
    ocupadoId,
    onLer: setLeitura,
    onAbrir: (id) => setLocation(`/legal-actions/${id}`),
    onVincular: (item) => executar(item, () => IntimacaoService.vincular(item.id), 'Intimação ligada ao processo.'),
    onCadastrar: (item) => {
      if (!podeCriar) {
        toast.error('Você não tem permissão para cadastrar processos.');
        return;
      }
      setLocation(`/legal-actions/novo?numero=${encodeURIComponent(numeroDaIntimacao(item))}`);
    },
    onDescartar: (item) => executar(item, () => IntimacaoService.descartar(item.id), 'Intimação descartada.'),
    onRestaurar: (item) => executar(item, () => IntimacaoService.restaurar(item.id), 'Descarte desfeito.'),
  };

  return (
    <>
      <DataListing
        storageKey="intimacoes"
        title="Intimações do DJEN"
        description={`Intimações das suas OABs no Diário de Justiça Eletrônico Nacional. ${aVincular} de processos ainda não cadastrados.`}
        badge={
          <span className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground">
            {total} intimaç{total === 1 ? 'ão' : 'ões'}
          </span>
        }
        extraActions={
          <Button type="button" variant="outline" onClick={buscarAgora} disabled={buscandoDjen}>
            {buscandoDjen ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Buscar agora
          </Button>
        }
        searchPlaceholder="Buscar por número, órgão ou texto..."
        searchValue={busca}
        onSearchChange={(valor) => {
          setBusca(valor);
          setPagina(1);
        }}
        filters={[
          {
            id: 'situacao',
            value: situacao,
            placeholder: 'Situação',
            onChange: (valor) => {
              setSituacao(valor as SituacaoIntimacao);
              setPagina(1);
            },
            options: FILTROS_SITUACAO,
          },
        ]}
        columns={colunas(acoes)}
        data={itens}
        isLoading={carregando}
        emptyTitle="Nenhuma intimação aqui"
        emptyDescription={
          situacao === 'a_vincular'
            ? 'Intimações de processos que ainda não estão no Nomos aparecem aqui. As dos processos cadastrados vão direto para Publicações.'
            : 'Tente outro termo ou filtro.'
        }
        pagination={{
          page: pagina,
          totalPages: Math.max(1, Math.ceil(total / LISTING_PAGE_SIZE)),
          total,
          pageSize: LISTING_PAGE_SIZE,
          onPageChange: setPagina,
        }}
        exportFilename="intimacoes"
      />

      <Dialog open={leitura !== null} onOpenChange={(aberto) => { if (!aberto) setLeitura(null); }}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-mono">{leitura ? numeroDaIntimacao(leitura) : 'Intimação'}</DialogTitle>
            <DialogDescription>
              {leitura && [leitura.sigla_tribunal, leitura.nome_orgao].filter(Boolean).join(' · ')}
            </DialogDescription>
          </DialogHeader>
          {leitura && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {[leitura.tipo_comunicacao, leitura.tipo_documento].filter(Boolean).join(' – ')} · disponibilizada em{' '}
                {formatarDataPublicacao(leitura.data_disponibilizacao)} · {textoPrazoIntimacao(leitura)}
              </p>
              <p className="max-h-[50vh] overflow-y-auto whitespace-pre-wrap text-sm text-foreground">{leitura.texto}</p>
              {leitura.link && (
                <a href={leitura.link} target="_blank" rel="noreferrer" className="text-sm text-primary hover:underline">
                  Abrir o documento no tribunal
                </a>
              )}
            </div>
          )}
          <DialogFooter>
            {leitura?.legal_action_id ? (
              <Button type="button" variant="outline" onClick={() => setLocation(`/legal-actions/${leitura.legal_action_id}`)}>
                Abrir processo
              </Button>
            ) : (
              leitura &&
              podeEditar &&
              !leitura.descartada_em && (
                <>
                  <Button type="button" variant="outline" onClick={() => acoes.onCadastrar(leitura)}>
                    Cadastrar processo
                  </Button>
                  <Button
                    type="button"
                    disabled={ocupadoId === leitura.id}
                    onClick={() => acoes.onVincular(leitura)}
                  >
                    {ocupadoId === leitura.id ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Vincular'}
                  </Button>
                </>
              )
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
