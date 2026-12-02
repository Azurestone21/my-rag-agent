export interface UserInfo {
  userId: number;
  username: string;
  role: number;
}

export interface LoginVo extends UserInfo {
  token: string;
  workspaces: {
    id: string;
    name: string;
    type: number;
    role: number;
  }[];
}
