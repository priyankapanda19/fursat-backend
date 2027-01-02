import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthedRequest, JwtAuthGuard } from '../common/jwt-auth.guard';
import { DiscoveryService } from './discovery.service';

@Controller('discovery')
@UseGuards(JwtAuthGuard)
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}

  @Get()
  discover(@Req() req: AuthedRequest) {
    return this.discovery.discover(req.user.id);
  }
}
