export type RosterInput = {
  schoolId: string;
  year: number;
  pdf?: File;
  xlsx?: File;
};

export type IssueCode = "NAME_MISMATCH" | "NOT_IN_PDF";

export type Preview = {
  review_id: string;
  can_commit: boolean;
  students: number;
  photos: number;
  issues: Array<{ slot: [number, number, number]; code: IssueCode }>;
  rows: Array<{
    grade: number;
    classroom: number;
    number: number;
    name: string;
    has_photo: boolean;
  }>;
};

export type CommitResult = { saved: number; photos_imported: number };

export type FieldName = "school_id" | "year" | "pdf" | "xlsx" | "review_id";
