-- 1. 创建 Workspaces 表
CREATE TABLE IF NOT EXISTS workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  type INTEGER NOT NULL DEFAULT 1, --  1:personal, 2:team
  owner_id integer REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

COMMENT ON TABLE workspaces IS '工作空间表（个人或团队）';
COMMENT ON COLUMN workspaces.id IS '工作空间ID（UUID）';
COMMENT ON COLUMN workspaces.name IS '工作空间名称';
COMMENT ON COLUMN workspaces.type IS '空间类型：1:personal(个人), 2:team(团队)';
COMMENT ON COLUMN workspaces.owner_id IS '拥有者ID（关联users表）';
COMMENT ON COLUMN workspaces.created_at IS '创建时间';
COMMENT ON COLUMN workspaces.updated_at IS '更新时间';

-- 2. 创建 Workspace Members 表（决定谁能访问哪个空间）
CREATE TABLE IF NOT EXISTS workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id integer REFERENCES users(id) ON DELETE CASCADE,
  role INTEGER NOT NULL DEFAULT 3, -- 1:owner, 2:admin, 3:member
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE("workspace_id", "user_id") -- 防止重复加入
);

COMMENT ON TABLE workspace_members IS '工作空间成员关联表';
COMMENT ON COLUMN workspace_members.id IS '成员记录ID（UUID）';
COMMENT ON COLUMN workspace_members.workspace_id IS '所属工作空间ID（UUID）';
COMMENT ON COLUMN workspace_members.user_id IS '用户ID（关联users表）';
COMMENT ON COLUMN workspace_members.role IS '空间内角色：1:owner(拥有者), 2:admin(管理员), 3:member(普通成员)';
COMMENT ON COLUMN workspace_members.created_at IS '加入时间';

-- 3. 给 knowledge_bases 换成 workspace_id
ALTER TABLE knowledge_bases ADD COLUMN workspace_id UUID;
COMMENT ON COLUMN knowledge_bases.workspace_id IS '所属工作空间ID（关联workspaces表）';

-- 4. 数据迁移：如果你的知识库表里已经有数据，先创建一个默认空间并把数据挂过去
-- (如果你表里是空的，这步直接跳过；如果有数据，先建个默认用户空间)
INSERT INTO workspaces (name, type, owner_id) VALUES ('默认空间', 1, 2);
UPDATE knowledge_bases SET workspace_id = 插入数据的空间ID WHERE workspace_id IS NULL;

-- 5. 设置非空和外键
ALTER TABLE knowledge_bases ALTER COLUMN workspace_id SET NOT NULL;

ALTER TABLE knowledge_bases 
ADD CONSTRAINT fk_workspace 
FOREIGN KEY (workspace_id) 
REFERENCES workspaces(id) 
ON DELETE CASCADE;


-- 6. 创建索引
CREATE INDEX IF NOT EXISTS idx_kb_workspaceId ON knowledge_bases(workspace_id);

ALTER TABLE service_calls ADD COLUMN workspace_id UUID;
COMMENT ON COLUMN service_calls.workspace_id IS '所属工作空间ID（关联workspaces表）';