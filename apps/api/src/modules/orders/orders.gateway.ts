import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' }, namespace: '/orders' })
export class OrdersGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  handleConnection(client: Socket) {
    const restaurantId = client.handshake.query.restaurantId as string;
    if (restaurantId) void client.join(`restaurant:${restaurantId}`);
  }

  @SubscribeMessage('join')
  handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { restaurantId: string },
  ) {
    void client.join(`restaurant:${data.restaurantId}`);
    return { event: 'joined', data };
  }

  emitOrderCreated(restaurantId: string, order: any) {
    this.server?.to(`restaurant:${restaurantId}`).emit('order:created', order);
  }

  emitStatusChanged(restaurantId: string, order: any) {
    this.server?.to(`restaurant:${restaurantId}`).emit('order:status', order);
  }
}
