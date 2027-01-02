import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { AuthedRequest, JwtAuthGuard } from '../common/jwt-auth.guard';
import { LocationDto } from './location.dto';
import { MeService } from './me.service';
import { MoodDto, PreferencesDto, ProfileUpdateDto } from './me.dto';

@Controller('me')
@UseGuards(JwtAuthGuard)
export class MeController {
  constructor(private readonly me: MeService) {}

  @Get()
  get(@Req() req: AuthedRequest) {
    return this.me.getOwnAccount(req.user.id);
  }

  @Patch('profile')
  @HttpCode(204)
  async updateProfile(@Req() req: AuthedRequest, @Body() dto: ProfileUpdateDto): Promise<void> {
    await this.me.updateProfile(req.user.id, dto);
  }

  @Put('preferences')
  @HttpCode(204)
  async updatePreferences(@Req() req: AuthedRequest, @Body() dto: PreferencesDto): Promise<void> {
    await this.me.updatePreferences(req.user.id, dto);
  }

  @Put('mood')
  @HttpCode(204)
  async setMood(@Req() req: AuthedRequest, @Body() dto: MoodDto): Promise<void> {
    await this.me.setMood(req.user.id, dto);
  }

  @Delete('mood')
  @HttpCode(204)
  async clearMood(@Req() req: AuthedRequest): Promise<void> {
    await this.me.clearMood(req.user.id);
  }

  @Put('location')
  @HttpCode(204)
  setLocation(@Req() req: AuthedRequest, @Body() dto: LocationDto) {
    return this.me.updateLocation(req.user.id, dto);
  }

  @Post('deactivate')
  @HttpCode(204)
  deactivate(@Req() req: AuthedRequest) {
    return this.me.deactivate(req.user.id);
  }

  @Delete()
  @HttpCode(202)
  async requestDeletion(@Req() req: AuthedRequest) {
    await this.me.requestDeletion(req.user.id);
    return { message: 'Your account is scheduled for deletion. Sign in within 7 days to cancel.' };
  }
}
