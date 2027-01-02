import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Patch, Post, Put, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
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

  @Post('photo')
  @HttpCode(204)
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async uploadPhoto(@Req() req: AuthedRequest, @UploadedFile() file?: { buffer: Buffer; mimetype: string }): Promise<void> {
    if (!file) throw new BadRequestException('Choose a photo to upload.');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      throw new BadRequestException('Photos must be JPEG, PNG or WebP.');
    }
    await this.me.setPhoto(req.user.id, file.buffer, file.mimetype);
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
