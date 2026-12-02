import type { WorkspaceType } from "../constants/workspace";
import type { CommonPageDto } from "./commonPage.dto";

export interface WorkspacePageDto extends CommonPageDto {
  name?: string;
  type?: WorkspaceType;
}

export interface WorkspaceCreateDto {
  name: string;
  description?: string;
  type: WorkspaceType;
  adminIds?: number[];
}

export interface WorkspaceUpdateDto extends WorkspaceCreateDto {}
