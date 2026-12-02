export interface AdminBrief {
  userId: number;
  username: string;
}

export interface WorkspaceVo {
  id: string;
  name: string;
  type: number;
  description: string;
  admins: AdminBrief[];
  memberNum: number;
  knowledgeNum: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMemberVo {
  id: string;
  userId: number;
  username: string;
  email: string;
  role: number;
  createdAt: string;
}
