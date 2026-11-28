-- 知识库
CREATE TABLE IF NOT EXISTS knowledge_bases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE knowledge_bases IS '知识库';
COMMENT ON COLUMN knowledge_bases.id IS '知识库 ID';
COMMENT ON COLUMN knowledge_bases.name IS '知识库名称';
COMMENT ON COLUMN knowledge_bases.description IS '知识库描述';
COMMENT ON COLUMN knowledge_bases.created_at IS '创建时间';
COMMENT ON COLUMN knowledge_bases.updated_at IS '更新时间';

-- 文档
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  knowledge_base_id UUID REFERENCES knowledge_bases(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  file_path TEXT NOT NULL,
  chunk_count INTEGER DEFAULT 0,
  import_method INTEGER DEFAULT 1,
  strategy INTEGER DEFAULT 1,
  config JSONB,
  status INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE documents IS '文档';
COMMENT ON COLUMN documents.id IS '文档 ID';
COMMENT ON COLUMN documents.knowledge_base_id IS '知识库 ID';
COMMENT ON COLUMN documents.name IS '文档名称';
COMMENT ON COLUMN documents.file_path IS '文档路径';
COMMENT ON COLUMN documents.chunk_count IS '切片数量';
COMMENT ON COLUMN documents.import_method IS '导入方式（1: 本地上传，2: 从 URL 导入）';
COMMENT ON COLUMN documents.strategy IS '处理策略（1: 默认，2: 自定义分段）';
COMMENT ON COLUMN documents.config IS '文件处理配置（分段/表头/数据行等）';
COMMENT ON COLUMN documents.status IS '文档状态 (1:pending 2:processing 3:completed 4:failed 5:canceled）';
COMMENT ON COLUMN documents.created_at IS '创建时间';
COMMENT ON COLUMN documents.updated_at IS '更新时间';

-- 切片
CREATE TABLE IF NOT EXISTS chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  char_count INTEGER DEFAULT 0,
  chunk_index INTEGER DEFAULT 0,
  embedding vector(1024),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE chunks IS '切片';
COMMENT ON COLUMN chunks.id IS '切片 ID';
COMMENT ON COLUMN chunks.document_id IS '文档 ID';
COMMENT ON COLUMN chunks.content IS '切片内容';
COMMENT ON COLUMN chunks.char_count IS '字符数';
COMMENT ON COLUMN chunks.chunk_index IS '切片索引';
COMMENT ON COLUMN chunks.embedding IS '向量嵌入';
COMMENT ON COLUMN chunks.created_at IS '创建时间';
COMMENT ON COLUMN chunks.updated_at IS '更新时间';

-- 服务调用（API Key）
CREATE TABLE IF NOT EXISTS service_calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  knowledge_base_id UUID REFERENCES knowledge_bases(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  api_key VARCHAR(255) UNIQUE NOT NULL,
  top_k INTEGER DEFAULT 10,
  similarity_threshold FLOAT DEFAULT 0.0,
  dense_weight FLOAT DEFAULT 0.5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE service_calls IS '服务调用（API Key）';
COMMENT ON COLUMN service_calls.id IS '服务调用 ID';
COMMENT ON COLUMN service_calls.knowledge_base_id IS '知识库 ID';
COMMENT ON COLUMN service_calls.name IS '服务名称';
COMMENT ON COLUMN service_calls.api_key IS 'API Key';
COMMENT ON COLUMN service_calls.top_k IS '返回结果数量';
COMMENT ON COLUMN service_calls.similarity_threshold IS '相似度阈值';
COMMENT ON COLUMN service_calls.dense_weight IS '密集权重';
COMMENT ON COLUMN service_calls.created_at IS '创建时间';


-- 检索历史
CREATE TABLE IF NOT EXISTS search_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  knowledge_base_id UUID REFERENCES knowledge_bases(id) ON DELETE CASCADE,
  query TEXT NOT NULL,
  results_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE search_histories IS '检索历史';
COMMENT ON COLUMN search_histories.id IS '检索历史 ID';
COMMENT ON COLUMN search_histories.knowledge_base_id IS '知识库 ID';
COMMENT ON COLUMN search_histories.query IS '查询';
COMMENT ON COLUMN search_histories.results_count IS '结果数量';
COMMENT ON COLUMN search_histories.created_at IS '创建时间';

-- 创建向量索引
CREATE INDEX IF NOT EXISTS idx_chunks_embedding ON chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- 用户
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  username VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role INTEGER DEFAULT 2,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
)
