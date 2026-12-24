import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/framework/api";
import type { LevelActivity } from "@/framework/api/schemas";
import type { CityBuilding } from "@/world/cityMap";
import { Icon } from "@/ui/Icon";
import { kindOf } from "./kinds";
import { Modal } from "@/ui/Modal";

// Framework activity-list (PRD §7.2): hostedActivities × live per-activity status
// from the registry/progress APIs. This binds to the LIVE backend (GET
// /registry/{comp}/{level}).
export function ActivityListPanel({
  venue,
  onPlay,
  onClose,
}: {
  venue: CityBuilding;
  onPlay: (activity: LevelActivity) => void;
  onClose: () => void;
}) {
  const comp = venue.competency ?? "";
  const level = venue.level ?? "BEGINNER";
  const q = useQuery({
    queryKey: ["level", comp, level],
    queryFn: () => api.getLevel(comp, level),
    enabled: comp !== "",
    staleTime: 60_000,
  });

  // The server answers "none here" with a 404. That is an empty room, not a fault.
  const empty = q.error instanceof ApiError && q.error.httpStatus === 404;

  // A venue with explicit hostedActivities filters to them; otherwise the whole
  // competency level is offered.
  const hosted = new Set(venue.hostedActivities);
  const all = q.data?.activities ?? [];
  const activities = venue.hostedActivities.length > 0 ? all.filter((a) => hosted.has(a.id)) : all;

  return (
    <Modal onClose={onClose} width="md">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-semibold text-gold">{venue.displayName}</h2>
        <button
          onClick={onClose}
          className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-text"
          aria-label="Leave"
        >
          <Icon name="cross" className="h-3.5 w-3.5" />
        </button>
      </div>
      {activities.length > 0 && <p className="mt-1 text-xs text-muted">Choose an activity</p>}

      <div className="mt-5 space-y-2">
        {q.isLoading && <p className="text-sm text-muted">Loading activities…</p>}
        {q.isError && !empty && (
          <p className="text-sm text-danger">
            Couldn&apos;t load what&apos;s on here. Try again in a moment.
          </p>
        )}
        {(empty || (q.isSuccess && activities.length === 0)) && (
          <p className="text-sm text-muted">
            Nothing is open in here yet. The café and the bank are where things happen for now.
          </p>
        )}
        {activities.map((a) => (
          <div
            key={a.id}
            className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-text">{a.title}</p>
              <p className="text-xs text-muted">{kindOf(a.activityType)}</p>
            </div>
            <StatusChip status={a.status} best={a.bestProficiency ?? null} />
            <button
              onClick={() => onPlay(a)}
              className="rounded-lg bg-gold px-4 py-1.5 text-sm font-medium text-ink hover:brightness-110"
            >
              Play
            </button>
          </div>
        ))}
      </div>
    </Modal>
  );
}

function StatusChip({ status, best }: { status: string; best: number | null }) {
  if (status === "COMPLETED")
    return (
      <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs text-success">
        {best ? (
          <span className="inline-flex items-center gap-1">
            <Icon name="star" className="h-3 w-3" />
            {best}/3
          </span>
        ) : (
          "done"
        )}
      </span>
    );
  if (status === "IN_PROGRESS")
    return (
      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent">resume</span>
    );
  return <span className="rounded-full bg-line/40 px-2 py-0.5 text-xs text-muted">new</span>;
}
