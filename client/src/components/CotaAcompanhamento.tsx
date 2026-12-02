import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface CotaAcompanhamentoProps {
  emUso: number;
  limite: number;
  /** Versão de uma linha, para o topo de listagens. */
  compacto?: boolean;
}

/** Quanto da cota de acompanhamento de processos o escritório já usa. */
export function CotaAcompanhamento({ emUso, limite, compacto = false }: CotaAcompanhamentoProps) {
  const livres = Math.max(limite - emUso, 0);
  const esgotada = limite > 0 && livres === 0;
  const perto = !esgotada && limite > 0 && emUso / limite >= 0.8;
  const percentual = limite > 0 ? Math.min((emUso / limite) * 100, 100) : 0;

  if (esgotada) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Limite de acompanhamentos atingido: {emUso} de {limite} processos acompanhados. Para acompanhar outro,
          encerre o acompanhamento de um processo ou fale com o comercial do Nomos para ampliar o plano.
        </AlertDescription>
      </Alert>
    );
  }

  if (compacto) {
    return (
      <p className="text-sm text-muted-foreground">
        Acompanhamento automático: {emUso} de {limite} processos ({livres} {livres === 1 ? 'vaga livre' : 'vagas livres'}).
        {perto && ' Está perto do limite do plano.'}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-foreground">
          {emUso} de {limite} processos acompanhados
        </span>
        <span className="text-muted-foreground">
          {livres} {livres === 1 ? 'vaga livre' : 'vagas livres'}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-background" aria-hidden>
        <div
          className={`h-full rounded-full ${perto ? 'bg-amber-500' : 'bg-primary'}`}
          style={{ width: `${percentual}%` }}
        />
      </div>
      {perto && (
        <p className="text-xs text-muted-foreground">
          Está perto do limite do plano. Quando esgotar, novos processos não poderão ser acompanhados.
        </p>
      )}
    </div>
  );
}
