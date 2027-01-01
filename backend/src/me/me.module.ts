import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MeController } from './me.controller';
import { MeService } from './me.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [MeController],
  providers: [MeService],
})
export class MeModule {}
