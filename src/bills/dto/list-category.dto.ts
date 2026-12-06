import { Expose } from "class-transformer";

export class FilterBillCategory {}

export class ListCategoryResponse {
  @Expose()
  name: string;

  @Expose()
  category: string;
}
