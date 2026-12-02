import { PageVo as PageVoShares } from '@my-rag-agent/shared';
import { ApiProperty } from '@nestjs/swagger';

export class PageVo<T> implements PageVoShares<T> {
  @ApiProperty({ description: '列表' })
  list: T[];

  @ApiProperty({ description: '是否有上一页' })
  havePrev: boolean;

  @ApiProperty({ description: '是否有下一页' })
  haveNext: boolean;

  @ApiProperty({ description: '当前页码' })
  pageNum: number;

  @ApiProperty({ description: '每页数量' })
  pageSize: number;

  @ApiProperty({ description: '总条数' })
  total: number;
}
