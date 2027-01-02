import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { AuthedRequest, JwtAuthGuard } from '../common/jwt-auth.guard';
import { ChatService } from './chat.service';
import { SendMessageDto } from './chat.dto';

@Controller('matches/:id/messages')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  list(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.chat.listMessages(req.user.id, id);
  }

  @Post()
  send(@Req() req: AuthedRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SendMessageDto) {
    return this.chat.sendMessage(req.user.id, id, dto.body);
  }
}
