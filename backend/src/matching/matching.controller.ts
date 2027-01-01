import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { AuthedRequest, JwtAuthGuard } from '../common/jwt-auth.guard';
import { MatchingService } from './matching.service';
import { SwipeDto } from './matching.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class MatchingController {
  constructor(private readonly matching: MatchingService) {}

  @Post('swipes')
  swipe(@Req() req: AuthedRequest, @Body() dto: SwipeDto) {
    return this.matching.swipe(req.user.id, dto.targetId, dto.action);
  }

  @Post('swipes/undo')
  @HttpCode(200)
  undo(@Req() req: AuthedRequest) {
    return this.matching.undoLastSwipe(req.user.id);
  }

  @Get('matches')
  list(@Req() req: AuthedRequest) {
    return this.matching.listMatches(req.user.id);
  }

  @Delete('matches/:id')
  @HttpCode(204)
  unmatch(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.matching.unmatch(req.user.id, id);
  }
}
