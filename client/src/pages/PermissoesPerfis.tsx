import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MatrizPermissoes } from '@/components/permissoes/matriz-permissoes';
import { ehAdministrador } from '@/lib/rbac';

/** Configurações › Permissões e perfis de usuário. Só administradores editam. */
export default function PermissoesPerfis() {
  return (
    <div className="h-full flex flex-col">
      <div className="w-full flex-1 px-8">
        <div className="mb-8 text-center max-w-2xl mx-auto pt-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Permissões e perfis de usuário</h1>
          <p className="text-muted-foreground">Defina o que cada perfil pode ver e fazer no escritório</p>
        </div>

        {ehAdministrador() ? (
          <div className="max-w-5xl mx-auto pb-8">
            <MatrizPermissoes />
          </div>
        ) : (
          <div className="max-w-2xl mx-auto">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>Somente administradores do escritório alteram permissões e perfis.</AlertDescription>
            </Alert>
          </div>
        )}
      </div>
    </div>
  );
}
