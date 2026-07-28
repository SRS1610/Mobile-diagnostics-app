/** Generic envelope + pagination contracts shared by apps/api, packages/sdk,
 * and every frontend consumer. */

export interface ApiErrorBody {
  statusCode: number;
  message: string;
  error: string;
  /** Present for validation errors — one entry per invalid field. */
  details?: Array<{ field: string; message: string }>;
}

export interface PaginationQuery {
  page?: number;
  pageSize?: number;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

/** Standard success envelope for non-paginated single-resource responses. */
export interface ApiResponse<T> {
  data: T;
}
