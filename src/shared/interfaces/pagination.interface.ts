export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  size: number;
  hasMore: boolean;
}