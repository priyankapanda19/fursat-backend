import { IsIn, IsUUID } from 'class-validator';

export class SwipeDto {
  @IsUUID()
  targetId!: string;

  @IsIn(['like', 'pass'])
  action!: 'like' | 'pass';
}
