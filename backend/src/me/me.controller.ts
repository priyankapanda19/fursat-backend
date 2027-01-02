import { Body, Controller, Get, HttpCode, Put, Req, UseGuards } from '@nestjs/common';
import { AuthedRequest, JwtAuthGuard } from '../common/jwt-auth.guard';
import { LocationDto } from './location.dto';
import { MeService } from './me.service';

@Controller('me')
@UseGuards(JwtAuthGuard)
export class MeController {
  constructor(private readonly me: MeService) {}

  @Get()
  get(@Req() req: AuthedRequest) {
    return this.me.getOwnAccount(req.user.id);
  }

  @Put('location')
  @HttpCode(204)
  setLocation(@Req() req: AuthedRequest, @Body() dto: LocationDto) {
    return this.me.updateLocation(req.user.id, dto);
  }
}
