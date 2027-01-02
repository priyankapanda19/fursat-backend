import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';

// Profile photos are public so the app can show them with a plain image URL.
@Controller('users')
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':id/photo')
  async photo(@Param('id') id: string, @Res() res: Response) {
    const profile = await this.prisma.profile.findUnique({ where: { userId: id }, select: { photo: true, photoMime: true } });
    if (!profile?.photo || !profile.photoMime) throw new NotFoundException();
    res.setHeader('Content-Type', profile.photoMime);
    res.setHeader('Cache-Control', 'public, max-age=300');
    // Helmet blocks cross-origin images by default; the app web build runs on another port.
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.send(Buffer.from(profile.photo));
  }
}
