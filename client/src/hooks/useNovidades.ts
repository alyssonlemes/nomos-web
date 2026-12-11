import { useEffect, useRef } from 'react';
import type { NotificationResponse } from '@/services/notification.service';

/**
 * Notificações novas que chegam pelo WebSocket (TopBar) são repassadas
 * às telas abertas por este evento, para que atualizem sem recarregar.
 */
const EVENTO_NOVIDADES = 'nomos:novidades';

export function avisarNovidades(notificacoes: NotificationResponse[]) {
  if (notificacoes.length === 0) return;
  window.dispatchEvent(new CustomEvent<NotificationResponse[]>(EVENTO_NOVIDADES, { detail: notificacoes }));
}

/** Chama `aoChegar` a cada novidade; com `actionId`, só as daquele processo. */
export function useNovidades(aoChegar: () => void, actionId?: number | null) {
  const callback = useRef(aoChegar);
  callback.current = aoChegar;

  useEffect(() => {
    const ouvir = (evento: Event) => {
      const lista = (evento as CustomEvent<NotificationResponse[]>).detail ?? [];
      if (actionId !== undefined && !lista.some((item) => item.legal_action_id === actionId)) return;
      callback.current();
    };
    window.addEventListener(EVENTO_NOVIDADES, ouvir);
    return () => window.removeEventListener(EVENTO_NOVIDADES, ouvir);
  }, [actionId]);
}
