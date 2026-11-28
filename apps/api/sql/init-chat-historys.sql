-- 1. 建表
CREATE TABLE IF NOT EXISTS chat_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL,
  workspace_id UUID NOT NULL,
  role VARCHAR(20) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. 加上注释（方便以后看表结构）
COMMENT ON TABLE chat_histories IS '聊天记录表';
COMMENT ON COLUMN chat_histories.id IS '聊天记录 ID';
COMMENT ON COLUMN chat_histories.session_id IS '会话 ID';
COMMENT ON COLUMN chat_histories.workspace_id IS '工作空间 ID';
COMMENT ON COLUMN chat_histories.role IS '角色 (user / assistant)';
COMMENT ON COLUMN chat_histories.content IS '内容';
COMMENT ON COLUMN chat_histories.created_at IS '创建时间';
COMMENT ON COLUMN chat_histories.updated_at IS '更新时间';

-- 3. 建立索引（非常重要，否则查询历史记录会极慢）
CREATE INDEX IF NOT EXISTS idx_chat_session ON chat_histories(session_id);
