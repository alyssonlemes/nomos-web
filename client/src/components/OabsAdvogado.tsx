import { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { IntimacaoService, OabAdvogado, UFS_OAB } from '@/services/intimacao.service';

function formatarBusca(valor: string | null): string {
  if (!valor) return 'Primeira busca em andamento';
  const data = new Date(valor);
  return `Última busca: ${data.toLocaleDateString('pt-BR')} ${data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

/** OABs do advogado: é por elas que o Nomos busca as intimações no DJEN. */
export function OabsAdvogado() {
  const [oabs, setOabs] = useState<OabAdvogado[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [numero, setNumero] = useState('');
  const [uf, setUf] = useState('SP');
  const [salvando, setSalvando] = useState(false);
  const [removendo, setRemovendo] = useState<number | null>(null);

  const carregar = async () => {
    try {
      setOabs(await IntimacaoService.listarOabs());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao carregar as OABs');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const cadastrar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    if (!numero.trim()) return;
    setSalvando(true);
    try {
      await IntimacaoService.cadastrarOab(numero.trim(), uf);
      setNumero('');
      toast.success('OAB cadastrada. As intimações do último mês chegam em alguns instantes.');
      await carregar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao cadastrar a OAB');
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (id: number) => {
    setRemovendo(id);
    try {
      await IntimacaoService.removerOab(id);
      setOabs((atual) => atual.filter((oab) => oab.id !== id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao remover a OAB');
    } finally {
      setRemovendo(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Minhas OABs</CardTitle>
        <CardDescription>
          O Nomos busca suas intimações no Diário de Justiça Eletrônico Nacional (DJEN) várias vezes por dia,
          calcula o prazo e avisa você.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {carregando ? (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        ) : oabs.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma OAB cadastrada.</p>
        ) : (
          <ul className="divide-y divide-border rounded-md border border-border">
            {oabs.map((oab) => (
              <li key={oab.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div>
                  <p className="font-medium">
                    OAB {oab.numero}/{oab.uf}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatarBusca(oab.buscado_ate)}</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                  title="Remover OAB"
                  disabled={removendo === oab.id}
                  onClick={() => remover(oab.id)}
                >
                  {removendo === oab.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </Button>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={cadastrar} className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <label htmlFor="oab-numero" className="text-sm text-muted-foreground">
              Número
            </label>
            <Input
              id="oab-numero"
              inputMode="numeric"
              placeholder="123456"
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              className="w-40"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="oab-uf" className="text-sm text-muted-foreground">
              UF
            </label>
            <select
              id="oab-uf"
              value={uf}
              onChange={(e) => setUf(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-2 text-sm"
            >
              {UFS_OAB.map((sigla) => (
                <option key={sigla} value={sigla}>
                  {sigla}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" disabled={salvando || !numero.trim()}>
            {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Adicionar
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
