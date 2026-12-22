import { type SongInput, createActor } from "@/backend";
import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

/** Shared query keys so every screen invalidates the same song list. */
export const songKeys = {
  all: ["songs"] as const,
  detail: (id: bigint) => ["songs", id.toString()] as const,
};

/** Marker text the backend traps with when `baseVersion` is stale. */
const STALE_VERSION_MARKER = "This song was changed elsewhere";

/**
 * A save error the screen can distinguish. `kind === "stale"` means another
 * edit landed first and the user must reload before saving again.
 */
export class SongSaveError extends Error {
  readonly kind: "stale" | "unknown";

  constructor(kind: "stale" | "unknown", message: string) {
    super(message);
    this.name = "SongSaveError";
    this.kind = kind;
  }
}

/** True when an error is the backend's stale-version rejection. */
export function isStaleVersionError(error: unknown): boolean {
  if (error instanceof SongSaveError) return error.kind === "stale";
  const message = error instanceof Error ? error.message : String(error);
  return message.includes(STALE_VERSION_MARKER);
}

/** Wrap a backend call so a stale-version trap becomes a `SongSaveError`. */
async function runSongWrite<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (isStaleVersionError(error)) {
      throw new SongSaveError(
        "stale",
        "This song was changed elsewhere. Reload and try again.",
      );
    }
    throw error;
  }
}

/** The signed-in account's song library. */
export function useSongs() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: songKeys.all,
    queryFn: async () => {
      if (!actor) return [];
      return actor.listSongs();
    },
    enabled: !!actor && !isFetching,
  });
}

/** A single song by id; returns null when the account does not own it. */
export function useSong(id: bigint | undefined) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: songKeys.detail(id ?? 0n),
    queryFn: async () => {
      if (!actor || id === undefined) return null;
      return actor.getSong(id);
    },
    enabled: !!actor && !isFetching && id !== undefined,
  });
}

/** Create a song and refresh the library. */
export function useCreateSong() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SongInput) => {
      if (!actor) throw new Error("Backend is not ready");
      return runSongWrite(() => actor.createSong(input));
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: songKeys.all });
    },
  });
}

/** Update an existing song and refresh both the library and its detail. */
export function useUpdateSong() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: bigint; input: SongInput }) => {
      if (!actor) throw new Error("Backend is not ready");
      return runSongWrite(() => actor.updateSong(id, input));
    },
    onSuccess: (_song, variables) => {
      void queryClient.invalidateQueries({ queryKey: songKeys.all });
      void queryClient.invalidateQueries({
        queryKey: songKeys.detail(variables.id),
      });
    },
  });
}
