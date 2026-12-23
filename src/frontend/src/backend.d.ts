import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Cell {
    value: Value;
    name: string;
}
export interface Chord {
    id: bigint;
    orphaned: boolean;
    line: bigint;
    anchorText: string;
    column: bigint;
    symbol: string;
}
export type Error_ = {
    __kind__: "FrontendOriginsNotConfigured";
    FrontendOriginsNotConfigured: null;
} | {
    __kind__: "MixedSsoSources";
    MixedSsoSources: {
        otherKeys: Array<string>;
        ssoKeys: Array<string>;
    };
} | {
    __kind__: "Stale";
    Stale: {
        ageNs: bigint;
    };
} | {
    __kind__: "MalformedCandid";
    MalformedCandid: null;
} | {
    __kind__: "AmbiguousAttribute";
    AmbiguousAttribute: {
        field: string;
        sources: Array<string>;
    };
} | {
    __kind__: "NoAttributes";
    NoAttributes: null;
} | {
    __kind__: "UnknownNonce";
    UnknownNonce: null;
} | {
    __kind__: "UntrustedSsoSource";
    UntrustedSsoSource: {
        domain: string;
    };
} | {
    __kind__: "MissingField";
    MissingField: string;
} | {
    __kind__: "FrontendOriginMismatch";
    FrontendOriginMismatch: {
        got: string;
        expected: Array<string>;
    };
};
export interface Result {
    hasMore: boolean;
    rows: Array<Array<Cell>>;
}
export type Result__1 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: Error_;
};
export interface Song {
    id: bigint;
    title: string;
    lyrics: string;
    owner: Principal;
    createdAt: bigint;
    language: Language;
    version: bigint;
    updatedAt: bigint;
    notes: Array<TechniqueNote>;
    artist: string;
    chords: Array<Chord>;
    readiness: Readiness;
}
export interface SongInput {
    title: string;
    lyrics: string;
    language: Language;
    notes: Array<TechniqueNote>;
    artist: string;
    chords: Array<Chord>;
    baseVersion?: bigint;
    readiness: Readiness;
}
export interface TechniqueNote {
    id: bigint;
    kind: NoteKind;
    text: string;
    stageCue: boolean;
}
export type Value = {
    __kind__: "int";
    int: bigint;
} | {
    __kind__: "nat";
    nat: bigint;
} | {
    __kind__: "float";
    float: number;
} | {
    __kind__: "bool";
    bool: boolean;
} | {
    __kind__: "null";
    null: null;
} | {
    __kind__: "text";
    text: string;
};
export enum Language {
    other = "other",
    portuguese = "portuguese",
    spanish = "spanish",
    french = "french",
    english = "english"
}
export enum NoteKind {
    strumming = "strumming",
    reminder = "reminder",
    other = "other",
    arpeggio = "arpeggio"
}
export enum Readiness {
    rehearsing = "rehearsing",
    learning = "learning",
    readyToPerform = "readyToPerform"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createSong(input: SongInput): Promise<Song>;
    execute(qJson: string): Promise<Result>;
    getApiDoc(): Promise<string>;
    getCallerUserRole(): Promise<UserRole>;
    getSong(id: bigint): Promise<Song | null>;
    isCallerAdmin(): Promise<boolean>;
    listSongs(): Promise<Array<Song>>;
    schema(): Promise<string>;
    updateSong(id: bigint, input: SongInput): Promise<Song>;
}
