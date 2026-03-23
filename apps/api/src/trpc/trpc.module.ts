import { Module } from '@nestjs/common'
import { TrpcController } from './trpc.controller.js'

@Module({
  controllers: [TrpcController],
})
export class TrpcModule {}
