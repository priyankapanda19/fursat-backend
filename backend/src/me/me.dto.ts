import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export const MOODS = ['Chill', 'Happy', 'Want to talk', 'Busy', 'Adventurous', 'Need space'] as const;

export class MoodDto {
  @IsIn(MOODS)
  mood!: string;
}

export class ProfileUpdateDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  interests?: string[];

  @IsOptional()
  @IsIn(['woman', 'man', 'other'])
  gender?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  relationshipGoal?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  lifestyle?: string;
}

export class PreferencesDto {
  @IsOptional()
  @IsIn(['woman', 'man', 'everyone'])
  interestedIn?: string;

  @IsInt()
  @Min(18)
  @Max(99)
  minAge!: number;

  @IsInt()
  @Min(18)
  @Max(99)
  maxAge!: number;

  @IsInt()
  @Min(1)
  @Max(100)
  maxDistanceKm!: number;
}
