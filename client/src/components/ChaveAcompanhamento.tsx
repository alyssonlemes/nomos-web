import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

interface ChaveAcompanhamentoProps {
  ligado: boolean;
  onAlterar: (ligado: boolean) => void;
  /** Número do processo digitado; o acompanhamento exige o CNJ com 20 dígitos. */
  numero: string;
  /** Uso da cota; null enquanto carrega ou se não deu para ler. */
  cota: { emUso: number; limite: number } | null;
  /** Este processo já ocupa uma vaga (edição de um processo acompanhado). */
  ocupaVaga?: boolean;
  desabilitado?: boolean;
}

/** Chave "acompanhar automaticamente" do cadastro e da edição do processo. */
export function ChaveAcompanhamento({
  ligado,
  onAlterar,
  numero,
  cota,
  ocupaVaga = false,
  desabilitado = false,
}: ChaveAcompanhamentoProps) {
  const cnjCompleto = numero.replace(/\D/g, '').length === 20;
  const esgotada = Boolean(cota && !ocupaVaga && cota.limite > 0 && cota.emUso >= cota.limite);
  const bloqueada = desabilitado || (!ligado && (!cnjCompleto || esgotada));

  let aviso: string | null = null;
  if (!ligado && esgotada) {
    aviso =
      'Limite de acompanhamentos do plano atingido. Encerre o acompanhamento de outro processo ou fale com o comercial do Nomos para ampliar o plano.';
  } else if (!ligado && !cnjCompleto) {
    aviso = 'Informe o número CNJ completo, com 20 dígitos, para poder acompanhar.';
  }

  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-4">
          <label htmlFor="acompanhar" className="cursor-pointer">
            <span className="block text-sm font-medium text-foreground">Acompanhar automaticamente</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              O Nomos consulta este processo todo dia no tribunal e avisa quando houver movimentação, publicação ou
              prazo.
            </span>
            {cota && (
              <span className="mt-2 block text-xs text-muted-foreground">
                Cota do plano: {cota.emUso} de {cota.limite} processos acompanhados.
              </span>
            )}
          </label>
          <Switch
            id="acompanhar"
            checked={ligado}
            onCheckedChange={onAlterar}
            disabled={bloqueada}
            aria-label="Acompanhar automaticamente"
          />
        </div>
        {aviso && (
          <p className={`mt-3 text-sm ${esgotada ? 'text-destructive' : 'text-muted-foreground'}`}>{aviso}</p>
        )}
      </CardContent>
    </Card>
  );
}
