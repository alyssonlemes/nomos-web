import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Loader2,
  Plus,
  Edit2,
  Trash2,
  MessageSquare,
  Paperclip,
  CalendarDays,
  Clock,
  Settings,
  Search,
} from "lucide-react";
import { temPermissao } from "@/lib/rbac";
import { lerData } from "@/utils/formats";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

import {
  ActivityService,
  Activity,
  ActivityKanbanResponse,
  ActivityUser,
} from "@/services/activity.service";
import { UserService } from "@/services/user.service";

interface KanbanColumn {
  id?: number;
  status: string;
  label: string;
  color: string;
  order_index: number;
  is_default: boolean;
}

const DEFAULT_COLUMNS: KanbanColumn[] = [
  {
    status: "todo",
    label: "A Fazer",
    color: "#f2f2f2",
    order_index: 1,
    is_default: true,
  },
  {
    status: "in_progress",
    label: "Em Andamento",
    color: "#e6e6e6",
    order_index: 2,
    is_default: true,
  },
  {
    status: "done",
    label: "Concluído",
    color: "#ececec",
    order_index: 3,
    is_default: true,
  },
];

export default function ActivitiesPage() {
  const [, setLocation] = useLocation();
  const [kanbanData, setKanbanData] = useState<Map<string, Activity[]>>(
    new Map()
  );
  const [columns, setColumns] = useState<KanbanColumn[]>(DEFAULT_COLUMNS);
  const [isLoading, setIsLoading] = useState(true);
  const [orgId, setOrgId] = useState<number | null>(null);
  const [activityType, setActivityType] = useState<"all" | "task" | "event">(
    "all"
  );
  const [search, setSearch] = useState("");
  const [draggedActivity, setDraggedActivity] = useState<Activity | null>(null);
  const [dragOverColumnStatus, setDragOverColumnStatus] = useState<string | null>(null);
  const canCreateActivity = temPermissao("atividades", "criar");
  const canEditActivity = temPermissao("atividades", "editar");
  const canDeleteActivity = temPermissao("atividades", "excluir");

  useEffect(() => {
    const user = UserService.getStoredUser();
    if (!user?.organization_id) {
      toast.error("Nenhuma organização selecionada");
      setIsLoading(false);
      return;
    }

    setOrgId(user.organization_id);
    loadKanban(user.organization_id, true);
    loadColumns(user.organization_id);
  }, []);

  const loadKanban = async (organizationId: number, showSpinner = true) => {
    try {
      if (showSpinner) {
        setIsLoading(true);
      }
      const data: ActivityKanbanResponse[] =
        await ActivityService.getActivityKanban(organizationId);

      const grouped = new Map<string, Activity[]>();
      data.forEach(group => {
        grouped.set(group.status, group.activities);
      });

      setKanbanData(grouped);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Erro ao carregar atividades";
      toast.error(msg);
    } finally {
      if (showSpinner) {
        setIsLoading(false);
      }
    }
  };

  const loadColumns = async (organizationId: number) => {
    try {
      const customColumns = await ActivityService.listColumns(organizationId);
      if (customColumns && customColumns.length > 0) {
        const mappedColumns: KanbanColumn[] = customColumns.map((col: any) => ({
          id: col.id,
          status: col.status || `custom_${col.id}`,
          label: col.name,
          color: col.color || "#f3f4f6",
          order_index: col.order_index || 0,
          is_default: col.is_default || false,
        }));
        setColumns(mappedColumns);
      } else {
        setColumns(DEFAULT_COLUMNS);
      }
    } catch (err) {
      setColumns(DEFAULT_COLUMNS);
    }
  };

  const handleDelete = async (activityId: number) => {
    // Optimistic local deletion
    const previousKanbanData = new Map(
      Array.from(kanbanData.entries()).map(([k, v]) => [k, [...v]])
    );

    setKanbanData(prev => {
      const next = new Map<string, Activity[]>();
      prev.forEach((activities, status) => {
        next.set(
          status,
          activities.filter(a => a.id !== activityId)
        );
      });
      return next;
    });

    try {
      await ActivityService.deleteActivity(activityId);
      toast.success("Atividade deletada");
      if (orgId) await loadKanban(orgId, false);
    } catch (err) {
      setKanbanData(previousKanbanData);
      const msg = err instanceof Error ? err.message : "Erro ao deletar";
      toast.error(msg);
    }
  };

  const handleDragStart = (e: React.DragEvent, activity: Activity) => {
    setDraggedActivity(activity);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", activity.id.toString());
  };

  const handleDragEnd = () => {
    setDraggedActivity(null);
    setDragOverColumnStatus(null);
  };

  const handleDragOver = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverColumnStatus !== status) {
      setDragOverColumnStatus(status);
    }
  };

  const handleDragLeave = (e: React.DragEvent, status: string) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    if (dragOverColumnStatus === status) {
      setDragOverColumnStatus(null);
    }
  };

  const handleDropOnColumn = async (targetStatus: string) => {
    setDragOverColumnStatus(null);
    if (!draggedActivity) return;

    const sourceStatus = draggedActivity.status;
    const activityToMove = { ...draggedActivity, status: targetStatus };
    setDraggedActivity(null);

    if (sourceStatus === targetStatus) return;

    // Snapshot current state for rollback if network fails
    const previousKanbanData = new Map(
      Array.from(kanbanData.entries()).map(([k, v]) => [k, [...v]])
    );

    // Optimistic UI update
    setKanbanData(prev => {
      const next = new Map<string, Activity[]>();
      prev.forEach((activities, status) => {
        if (status === sourceStatus) {
          next.set(
            status,
            activities.filter(a => a.id !== activityToMove.id)
          );
        } else if (status === targetStatus) {
          next.set(status, [...activities, activityToMove]);
        } else {
          next.set(status, [...activities]);
        }
      });
      if (!next.has(targetStatus)) {
        next.set(targetStatus, [activityToMove]);
      }
      return next;
    });

    try {
      await ActivityService.moveActivity(activityToMove.id, targetStatus);
      toast.success("Atividade movida");
      // Refresh silently in background to keep data in sync
      if (orgId) await loadKanban(orgId, false);
    } catch (err) {
      // Rollback on error
      setKanbanData(previousKanbanData);
      const msg = err instanceof Error ? err.message : "Erro ao mover atividade";
      toast.error(msg);
    }
  };

  const searchQuery = search.trim().toLowerCase();
  const filteredKanban = new Map<string, Activity[]>();
  kanbanData.forEach((activities, status) => {
    const filtered = activities.filter(activity => {
      if (activityType !== "all" && activity.type !== activityType) return false;
      if (!searchQuery) return true;
      return (
        activity.title.toLowerCase().includes(searchQuery) ||
        (activity.description || "").toLowerCase().includes(searchQuery)
      );
    });
    filteredKanban.set(status, filtered);
  });

  return (
    <div className="p-8 min-h-full bg-neutral-50">
      <div className="max-w-full mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Atividades
          </h1>
          <p className="text-muted-foreground">
            Gerencie tarefas e eventos em um quadro Kanban
          </p>
        </div>

        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Buscar por título ou descrição..."
              className="h-10 rounded-xl pl-9 bg-background"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={activityType === "all" ? "default" : "outline"}
              className="h-10 rounded-xl"
              onClick={() => setActivityType("all")}
            >
              Todas
            </Button>
            <Button
              variant={activityType === "task" ? "default" : "outline"}
              className="h-10 rounded-xl"
              onClick={() => setActivityType("task")}
            >
              Tarefas
            </Button>
            <Button
              variant={activityType === "event" ? "default" : "outline"}
              className="h-10 rounded-xl"
              onClick={() => setActivityType("event")}
            >
              Eventos
            </Button>
            {canEditActivity && (
              <Button
                onClick={() => setLocation("/activities/columns-manager")}
                variant="outline"
                className="h-10 gap-2 rounded-xl bg-background"
              >
                <Settings className="w-4 h-4" />
                Gerenciar Colunas
              </Button>
            )}
            {canCreateActivity && (
            <Button
              onClick={() => setLocation("/activities/novo")}
              className="h-10 gap-2 rounded-xl"
            >
              <Plus className="w-4 h-4" />
              Nova Atividade
            </Button>
            )}
          </div>
        </div>


        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_18px_40px_-32px_rgb(0_0_0/0.35)]">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {columns.map(column => {
              const activities = filteredKanban.get(column.status) || [];
              const isDragOver = dragOverColumnStatus === column.status;
              const isDraggingFromOtherColumn =
                !!draggedActivity && draggedActivity.status !== column.status;

              return (
                <div
                  key={column.status}
                  className={`flex min-h-96 flex-col rounded-xl bg-neutral-100 p-2 transition-colors duration-200 ${
                    isDragOver && isDraggingFromOtherColumn
                      ? "bg-neutral-200/70 ring-1 ring-inset ring-neutral-300"
                      : ""
                  }`}
                  onDragOver={e => handleDragOver(e, column.status)}
                  onDragLeave={e => handleDragLeave(e, column.status)}
                  onDrop={e => {
                    e.preventDefault();
                    handleDropOnColumn(column.status);
                  }}
                >
                  <div className="flex items-center justify-between gap-2 px-1.5 pb-2 pt-1">
                    <div className="flex min-w-0 items-center gap-2">
                      {!column.is_default && (
                        <span
                          className="size-2 shrink-0 rounded-full border border-black/10"
                          style={{ backgroundColor: column.color }}
                          aria-hidden="true"
                        />
                      )}
                      <h2 className="truncate text-sm font-semibold text-foreground">
                        {column.label}
                      </h2>
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {activities.length}
                    </span>
                  </div>

                  <div className="flex-1 space-y-2 overflow-y-auto">
                    <AnimatePresence mode="popLayout">
                      {activities.length === 0 ? (
                        <motion.div
                          key="empty"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex h-24 items-center justify-center rounded-xl border border-dashed border-neutral-300 text-xs text-muted-foreground"
                        >
                          Nenhuma atividade
                        </motion.div>
                      ) : (
                        activities.map(activity => (
                          <motion.div
                            key={activity.id}
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ type: "spring", stiffness: 350, damping: 25 }}
                          >
                            <ActivityCard
                              activity={activity}
                              isDragging={draggedActivity?.id === activity.id}
                              canEdit={canEditActivity}
                              canDelete={canDeleteActivity}
                              onEdit={() => setLocation(`/activities/${activity.id}`)}
                              onDelete={() => handleDelete(activity.id)}
                              onDragStart={e => handleDragStart(e, activity)}
                              onDragEnd={handleDragEnd}
                            />
                          </motion.div>
                        ))
                      )}
                    </AnimatePresence>
                    {isDragOver &&
                      isDraggingFromOtherColumn &&
                      activities.length > 0 && (
                        <div className="h-16 rounded-xl border border-dashed border-neutral-300" />
                      )}
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface ActivityCardProps {
  activity: Activity;
  isDragging?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
}

const PRIORITY_LABELS: Record<string, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  critical: "Crítica",
};

function getInitials(user: ActivityUser) {
  const source = (user.full_name || user.email || "").trim();
  if (!source) return "?";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function ActivityCard({
  activity,
  isDragging,
  canEdit = true,
  canDelete = true,
  onEdit,
  onDelete,
  onDragStart,
  onDragEnd,
}: ActivityCardProps) {
  const priorityLabel = PRIORITY_LABELS[activity.priority] ?? "Crítica";
  const isCritical = !PRIORITY_LABELS[activity.priority] || activity.priority === "critical";
  const commentsCount = activity.comments?.length || 0;
  const attachmentsCount = activity.attachments?.length || 0;

  const people: ActivityUser[] = [];
  [activity.responsible, ...(activity.participants || [])].forEach(user => {
    if (user && !people.some(p => p.id === user.id)) people.push(user);
  });
  const visiblePeople = people.slice(0, 3);
  const hiddenPeople = people.length - visiblePeople.length;

  return (
    <div
      draggable={canEdit}
      onDragStart={canEdit ? onDragStart : undefined}
      onDragEnd={canEdit ? onDragEnd : undefined}
      className={`group relative select-none rounded-xl border border-neutral-200/80 bg-white p-3 shadow-[0_6px_16px_-12px_rgb(0_0_0/0.35)] transition-all duration-150 hover:border-neutral-300 hover:shadow-[0_10px_24px_-14px_rgb(0_0_0/0.4)] ${
        canEdit ? "cursor-grab active:cursor-grabbing" : ""
      } ${isDragging ? "opacity-40" : ""}`}
    >
      {(canEdit || canDelete) && (
        <div className="absolute right-2 top-2 flex gap-0.5 rounded-lg bg-white/90 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          {canEdit && (
            <button
              type="button"
              aria-label="Editar atividade"
              onClick={e => {
                e.stopPropagation();
                onEdit();
              }}
              className="rounded-md p-1 transition hover:bg-neutral-100"
            >
              <Edit2 className="size-3.5 text-muted-foreground" />
            </button>
          )}
          {canDelete && (
            <ConfirmDialog
              title="Deletar atividade"
              description="Tem certeza que deseja deletar esta atividade?"
              onConfirm={() => onDelete()}
              trigger={
                <button
                  type="button"
                  aria-label="Deletar atividade"
                  onClick={e => e.stopPropagation()}
                  className="rounded-md p-1 transition hover:bg-destructive/10"
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </button>
              }
            />
          )}
        </div>
      )}

      <p className="pr-12 text-sm font-medium leading-snug text-foreground">
        {activity.title}
      </p>

      {activity.end_date && (
        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
          {activity.type === "event" ? (
            <CalendarDays className="size-3" />
          ) : (
            <Clock className="size-3" />
          )}
          {lerData(activity.end_date).toLocaleDateString("pt-BR")}
        </p>
      )}

      <div className="mt-2.5 flex items-center justify-between gap-2 text-muted-foreground">
        <span
          className={`text-[11px] ${
            isCritical ? "font-medium text-destructive" : ""
          }`}
        >
          {priorityLabel}
        </span>

        <div className="flex items-center gap-2.5">
          {(commentsCount > 0 || attachmentsCount > 0) && (
            <span className="flex items-center gap-2 text-[11px]">
              {commentsCount > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <MessageSquare className="size-3" />
                  {commentsCount}
                </span>
              )}
              {attachmentsCount > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <Paperclip className="size-3" />
                  {attachmentsCount}
                </span>
              )}
            </span>
          )}

          {visiblePeople.length > 0 && (
            <span className="flex shrink-0 -space-x-1.5">
              {visiblePeople.map(user => (
                <span
                  key={user.id}
                  title={user.full_name || user.email || undefined}
                  className="inline-flex size-6 items-center justify-center rounded-full border-2 border-white bg-neutral-900 text-[9px] font-semibold text-white"
                >
                  {getInitials(user)}
                </span>
              ))}
              {hiddenPeople > 0 && (
                <span className="inline-flex size-6 items-center justify-center rounded-full border-2 border-white bg-neutral-200 text-[9px] font-semibold text-neutral-700">
                  +{hiddenPeople}
                </span>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
